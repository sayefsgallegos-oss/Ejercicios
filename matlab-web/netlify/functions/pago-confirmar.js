/* Opción 2 · Paso 2: Niubiz envía aquí el token de la tarjeta.
   Se autoriza el cobro, se guarda el resultado y se lleva al papá
   a la página de resultado (estilo C o D según desde dónde pagó). */
"use strict";
const N = require("../lib/niubiz");
const { productos } = require("../../js/pagos.js");

const ir = (sitio, estilo, params) => ({
  statusCode: 303,
  headers: { Location: `${sitio}${estilo === "c" ? "/opcion-a/pago/" : "/pago/"}?${new URLSearchParams(params)}`, "Cache-Control": "no-store" },
  body: "",
});

/* "260114153012" (aammddhhmmss) → "14/01/2026 15:30" */
function fechaLegible(t) {
  const m = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/.exec(String(t));
  if (m) return `${m[3]}/${m[2]}/20${m[1]} ${m[4]}:${m[5]}`;
  return new Date().toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "short", timeStyle: "short" });
}

exports.handler = async (event) => {
  const q = event.queryStringParameters || {};
  const estilo = q.e === "c" ? "c" : "d";
  const sitio = N.sitio(event);

  if (event.httpMethod !== "POST") return ir(sitio, estilo, { estado: "error" });
  if (!N.configurado()) return ir(sitio, estilo, { estado: "error" });

  const pedido = String(q.pedido || "");
  const clave = String(q.producto || "");
  const d = String(q.d || "");
  if (!/^\d{1,12}$/.test(pedido) || !N.firmaValida(`${pedido}|${clave}|${estilo}|${d}`, q.f)) {
    return ir(sitio, estilo, { estado: "error" });
  }
  const prod = Object.prototype.hasOwnProperty.call(productos, clave) ? productos[clave] : null;
  if (!prod || !(Number(prod.precio) > 0)) return ir(sitio, estilo, { estado: "error", pedido });

  let cliente = {};
  try { cliente = JSON.parse(Buffer.from(d, "base64url").toString()); } catch { /* sin datos extra */ }

  const cuerpo = event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString() : event.body || "";
  const form = new URLSearchParams(cuerpo);
  const transactionToken = form.get("transactionToken");
  const monto = Number(prod.precio).toFixed(2);
  if (!transactionToken) return ir(sitio, estilo, { estado: "cancelado", pedido });

  let r;
  try {
    const token = await N.tokenSeguridad();
    r = await N.autorizar(token, { pedido, monto, transactionToken });
  } catch (e) {
    console.error("pago-confirmar", e.message);
    return ir(sitio, estilo, { estado: "error", pedido });
  }

  const fecha = fechaLegible(r.fecha);
  const estado = r.aprobado ? "aprobado" : "rechazado";

  await N.registrar({
    pedido, producto: clave, descripcion: prod.nombre, monto, estado,
    nombre: cliente.nombre || null, correo: cliente.correo || form.get("customerEmail") || null,
    celular: cliente.celular || null, detalle: cliente.detalle || null,
    tarjeta: r.tarjeta || null, marca: r.marca || null, codigo: r.codigo, motivo: r.motivo || null,
    respuesta: r.respuesta,
  });

  if (r.aprobado) {
    await N.avisar(sitio, {
      estado: "PAGO APROBADO", pedido, producto: prod.nombre, monto: `S/ ${monto}`, fecha,
      nombre: cliente.nombre, correo: cliente.correo, celular: cliente.celular, detalle: cliente.detalle,
      tarjeta: `${r.marca} ${r.tarjeta}`.trim(),
    });
  }

  return ir(sitio, estilo, {
    estado, pedido, monto, producto: prod.nombre, fecha,
    nombre: cliente.nombre || "",
    ...(r.aprobado ? { tarjeta: `${r.marca} ${r.tarjeta}`.trim() } : { motivo: r.motivo || "" }),
  });
};
