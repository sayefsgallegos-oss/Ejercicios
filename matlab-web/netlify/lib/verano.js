/* Lógica compartida: procesar un pago de Mercado Pago de Mateverano.
   Lo usan el aviso automático (mp-webhook) y la pantalla de resultado
   (verano-estado), así la inscripción se confirma aunque uno de los dos
   llegue tarde. Es seguro llamarlo varias veces con el mismo pago. */
"use strict";
const SB = require("./supabase");
const MP = require("./mercadopago");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
exports.UUID = UUID;

exports.sitio = (event) => {
  const host = event.headers?.host || event.headers?.Host;
  return (process.env.SITIO_URL || "").trim() || (host ? `https://${host}` : process.env.URL);
};

/* Correo al equipo académico usando el formulario "inscripcion-verano" de Netlify Forms. */
async function avisar(sitio, campos) {
  try {
    const cuerpo = new URLSearchParams({ "form-name": "inscripcion-verano" });
    Object.entries(campos).forEach(([k, v]) => cuerpo.append(k, v == null ? "" : String(v)));
    await fetch(`${sitio}/`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: cuerpo.toString(), signal: AbortSignal.timeout(8000) });
  } catch (e) { console.warn("No se pudo enviar el aviso", e.message); }
}

async function datosInscripcion(id) {
  const filas = await SB.leer(`inscripciones_web?id=eq.${id}&select=*,talleres(nombre,dias_semana,hora,fecha_inicio,cantidad_clases)`);
  return filas?.[0] || null;
}

exports.procesarPago = async (pagoId, sitio, idEsperado) => {
  const pago = await MP.obtenerPago(pagoId);
  const ref = String(pago.external_reference || "");
  if (!UUID.test(ref)) return { estado: "ajeno" };                  // no es un pago de Mateverano
  if (idEsperado && ref !== idEsperado) return { estado: "ajeno" };
  if (pago.status !== "approved" || pago.currency_id !== "PEN") return { estado: pago.status || "desconocido" };

  const detalle = {
    estado: pago.status, metodo: pago.payment_method_id, tipo: pago.payment_type_id,
    monto: pago.transaction_amount, aprobado: pago.date_approved, cuotas: pago.installments,
  };
  const r = await SB.rpc("confirmar_inscripcion_web", { p_id: ref, p_pago: String(pago.id), p_monto: pago.transaction_amount, p_detalle: detalle });
  if (r?.repetido) return { estado: r.ok ? "pagado" : "devuelto" };

  const w = await datosInscripcion(ref);
  const t = w?.talleres || {};
  const base = {
    alumno: w?.alumno_nombre, grado: w ? `${w.grado}° ${w.nivel}` : "",
    taller: t.nombre, horario: `${(t.dias_semana || []).join(" y ")} ${t.hora || ""}`.trim(), inicio: t.fecha_inicio,
    apoderado: w?.apoderado, telefono: w?.telefono, email: w?.email,
    monto: `S/ ${pago.transaction_amount}`, pago: pago.id, pedido: ref.slice(0, 8),
  };

  if (r?.ok) {
    await avisar(sitio, { estado: "INSCRIPCIÓN PAGADA", ...base });
    return { estado: "pagado" };
  }

  // Pagó pero no se pudo inscribir (sin cupo, ya inscrito o monto menor): se devuelve el dinero solo.
  let devuelto = false;
  try { await MP.reembolsar(pago.id); devuelto = true; } catch (e) { console.error("Reembolso falló", pago.id, e.message); }
  if (devuelto) await SB.actualizar("inscripciones_web", `id=eq.${ref}`, { estado: "reembolsado", actualizado_en: new Date().toISOString() }).catch(() => {});
  await avisar(sitio, {
    estado: devuelto ? `DEVOLUCIÓN AUTOMÁTICA (${r?.motivo})` : `REVISAR: NO SE PUDO DEVOLVER (${r?.motivo})`,
    ...base,
  });
  return { estado: "devuelto", motivo: r?.motivo };
};
