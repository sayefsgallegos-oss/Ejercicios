/* Conexión con Mercado Pago (Checkout Pro).
   Variables en Netlify:
     MP_ACCESS_TOKEN    → Access Token (de prueba o de producción) de "Tus integraciones"
     MP_WEBHOOK_SECRET  → "Clave secreta" de Webhooks en la misma aplicación (recomendado)
   Para pasar de la cuenta de prueba a la de la empresa solo se cambian estas variables. */
"use strict";
const crypto = require("crypto");
const API = "https://api.mercadopago.com";
const env = (k) => (process.env[k] || "").trim();

exports.configurado = () => Boolean(env("MP_ACCESS_TOKEN"));

async function llamar(ruta, opciones = {}) {
  const r = await fetch(API + ruta, {
    ...opciones,
    headers: { Authorization: `Bearer ${env("MP_ACCESS_TOKEN")}`, "Content-Type": "application/json", ...(opciones.headers || {}) },
    signal: AbortSignal.timeout(15000),
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Mercado Pago ${r.status}: ${datos.message || ""}`);
  return datos;
}

exports.crearPreferencia = (cuerpo) => llamar("/checkout/preferences", { method: "POST", body: JSON.stringify(cuerpo) });
exports.obtenerPago = (id) => llamar(`/v1/payments/${encodeURIComponent(id)}`);
exports.reembolsar = (id) => llamar(`/v1/payments/${encodeURIComponent(id)}/refunds`, {
  method: "POST", headers: { "X-Idempotency-Key": `reembolso-${id}` }, body: "{}",
});

/* Verifica que el aviso venga de Mercado Pago (cabecera x-signature).
   Si no hay clave configurada, devuelve null: igual se consulta el pago
   directamente a Mercado Pago antes de inscribir, así que no se confía
   en el contenido del aviso. */
exports.firmaValida = (headers, dataId) => {
  const secreto = env("MP_WEBHOOK_SECRET");
  if (!secreto) return null;
  const firma = headers["x-signature"] || "";
  if (!firma) return null;
  const partes = Object.fromEntries(firma.split(",").map((p) => p.split("=").map((s) => s.trim())));
  if (!partes.ts || !partes.v1) return false;
  const id = /^[a-z0-9]+$/i.test(dataId) ? String(dataId).toLowerCase() : dataId;
  let manifiesto = `id:${id};`;
  if (headers["x-request-id"]) manifiesto += `request-id:${headers["x-request-id"]};`;
  manifiesto += `ts:${partes.ts};`;
  const esperada = crypto.createHmac("sha256", secreto).update(manifiesto).digest("hex");
  return esperada.length === partes.v1.length && crypto.timingSafeEqual(Buffer.from(esperada), Buffer.from(partes.v1));
};
