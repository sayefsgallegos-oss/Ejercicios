/* Aparta el cupo 15 minutos y crea el pago en Mercado Pago.
   Devuelve la dirección de pago a la que se envía a la familia. */
"use strict";
const SB = require("../lib/supabase");
const MP = require("../lib/mercadopago");
const { sitio: sitioDe } = require("../lib/verano");

const resp = (status, datos) => ({ statusCode: status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(datos) });
const limpio = (v, max) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const MENSAJES = {
  SIN_CUPO: "Ese grupo se acaba de llenar. Elige otro horario.",
  NO_DISPONIBLE: "Ese grupo ya no está disponible. Elige otro horario.",
  DEMASIADOS: "Ya tienes cupos apartados pendientes de pago. Termina esos pagos o espera 15 minutos.",
};

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return resp(405, { error: "Método no permitido" });
  if (!SB.configurado() || !MP.configurado()) return resp(503, { error: "La inscripción en línea aún no está activa." });

  let b;
  try { b = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString() : event.body || "{}"); }
  catch { return resp(400, { error: "Datos no válidos" }); }
  if (b.sitio_web) return resp(400, { error: "Datos no válidos" }); // robot

  const datos = {
    taller_id: Number.parseInt(b.taller_id, 10),
    alumno_nombre: limpio(b.alumno_nombre, 120),
    nivel: b.nivel === "Secundaria" ? "Secundaria" : b.nivel === "Primaria" ? "Primaria" : "",
    grado: /^[1-6]$/.test(String(b.grado)) ? String(b.grado) : "",
    apoderado: limpio(b.apoderado, 120),
    telefono: limpio(b.telefono, 20),
    email: limpio(b.email, 160).toLowerCase(),
  };
  if (!(datos.taller_id > 0) || datos.alumno_nombre.length < 3 || !datos.nivel || !datos.grado ||
      datos.apoderado.length < 3 || !/^[0-9+ ]{9,15}$/.test(datos.telefono) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(datos.email) ||
      (datos.nivel === "Secundaria" && Number(datos.grado) > 5)) {
    return resp(400, { error: "Revisa los datos del formulario." });
  }
  const estilo = b.estilo === "c" ? "c" : "d";
  const sitio = sitioDe(event);

  let sep;
  try { sep = await SB.rpc("separar_cupo_web", { p: datos }); }
  catch (e) { console.error("separar", e.message); return resp(502, { error: "No pudimos conectar con el sistema de inscripciones." }); }
  if (!sep?.ok) return resp(409, { error: MENSAJES[sep?.motivo] || "No se pudo apartar el cupo.", motivo: sep?.motivo });

  const vuelta = `${sitio}${estilo === "c" ? "/opcion-a" : ""}/inscripcion/?id=${sep.id}`;
  try {
    const pref = await MP.crearPreferencia({
      items: [{ id: `taller-${datos.taller_id}`, title: `matLab Verano · ${sep.taller}`.slice(0, 250), quantity: 1, currency_id: "PEN", unit_price: Number(sep.monto) }],
      payer: { name: datos.apoderado, email: datos.email },
      external_reference: sep.id,
      notification_url: `${sitio}/.netlify/functions/mp-webhook`,
      back_urls: { success: vuelta, pending: vuelta, failure: vuelta },
      auto_return: "approved",
      binary_mode: true,                                   // solo aprobado o rechazado, sin pagos "pendientes"
      expires: true,
      expiration_date_from: new Date().toISOString(),
      expiration_date_to: new Date(sep.vence_en).toISOString(),   // el link vence junto con el cupo apartado
      payment_methods: { excluded_payment_types: [{ id: "ticket" }, { id: "atm" }], installments: 1 },
      statement_descriptor: "MATLAB",
    });
    await SB.actualizar("inscripciones_web", `id=eq.${sep.id}`, { mp_preferencia: pref.id }).catch(() => {});
    return resp(200, { url: pref.init_point, id: sep.id });
  } catch (e) {
    console.error("preferencia", e.message);
    await SB.actualizar("inscripciones_web", `id=eq.${sep.id}`, { estado: "vencido" }).catch(() => {}); // libera el cupo
    return resp(502, { error: "No pudimos abrir el pago. Inténtalo de nuevo en un momento." });
  }
};
