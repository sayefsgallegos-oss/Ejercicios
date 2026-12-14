/* Conexión con Niubiz (Botón de Pago Web) y registro del pago.
   Variables que se configuran en Netlify (Site configuration > Environment variables):
     NIUBIZ_USUARIO, NIUBIZ_CLAVE, NIUBIZ_COMERCIO   → las entrega Niubiz
     NIUBIZ_ENTORNO = "prueba" | "produccion"         → empezar en "prueba"
     PAGOS_SECRETO                                    → texto largo cualquiera (firma interna)
     SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY          → opcional, guarda cada pago
   Nunca se escriben claves en el código. */
"use strict";
const crypto = require("crypto");

const env = (k) => (process.env[k] || "").trim();
const produccion = () => env("NIUBIZ_ENTORNO") === "produccion";
const API = () => (produccion() ? "https://apiprod.vnforapps.com" : "https://apisandbox.vnforappstest.com");

exports.checkoutJs = () => (produccion()
  ? "https://static-content.vnforapps.com/v2/js/checkout.js"
  : "https://static-content-qas.vnforapps.com/v2/js/checkout.js?qa=true");
exports.comercio = () => env("NIUBIZ_COMERCIO");
exports.configurado = () => Boolean(env("NIUBIZ_USUARIO") && env("NIUBIZ_CLAVE") && env("NIUBIZ_COMERCIO") && secreto());

function secreto() { return env("PAGOS_SECRETO") || env("NIUBIZ_CLAVE"); }

exports.firmar = (texto) => crypto.createHmac("sha256", secreto()).update(texto).digest("hex").slice(0, 32);
exports.firmaValida = (texto, firma) => {
  const esperada = Buffer.from(exports.firmar(texto));
  const recibida = Buffer.from(String(firma || ""));
  return esperada.length === recibida.length && crypto.timingSafeEqual(esperada, recibida);
};

/* Número de pedido: solo dígitos, máximo 12, único. */
exports.nuevoPedido = () => String(Date.now()).slice(-10) + String(crypto.randomInt(10, 100));

async function llamar(ruta, opciones) {
  const r = await fetch(API() + ruta, { ...opciones, signal: AbortSignal.timeout(20000) });
  const texto = await r.text();
  let datos; try { datos = JSON.parse(texto); } catch { datos = texto; }
  return { ok: r.ok, status: r.status, datos };
}

exports.tokenSeguridad = async () => {
  const basico = Buffer.from(`${env("NIUBIZ_USUARIO")}:${env("NIUBIZ_CLAVE")}`).toString("base64");
  const r = await llamar("/api.security/v1/security", { method: "GET", headers: { Authorization: `Basic ${basico}` } });
  if (!r.ok || typeof r.datos !== "string" || !r.datos) throw new Error(`Niubiz seguridad ${r.status}`);
  return r.datos;
};

exports.crearSesion = async (token, { monto, ip, correo }) => {
  const r = await llamar(`/api.ecommerce/v2/ecommerce/token/session/${exports.comercio()}`, {
    method: "POST",
    headers: { Authorization: token, "Content-Type": "application/json" },
    body: JSON.stringify({
      channel: "web",
      amount: Number(monto),
      antifraud: { clientIp: ip, merchantDefineData: { MDD4: correo, MDD21: 0, MDD32: correo, MDD75: "Invitado", MDD77: 0 } },
    }),
  });
  if (!r.ok || !r.datos?.sessionKey) throw new Error(`Niubiz sesión ${r.status}`);
  return r.datos;
};

exports.autorizar = async (token, { pedido, monto, transactionToken }) => {
  const r = await llamar(`/api.authorization/v3/authorization/ecommerce/${exports.comercio()}`, {
    method: "POST",
    headers: { Authorization: token, "Content-Type": "application/json" },
    body: JSON.stringify({
      channel: "web",
      captureType: "manual",
      countable: true,
      order: { tokenId: transactionToken, purchaseNumber: pedido, amount: Number(monto), currency: "PEN" },
    }),
  });
  const mapa = r.datos?.dataMap || r.datos?.data || {};
  return {
    aprobado: r.ok && mapa.ACTION_CODE === "000",
    codigo: mapa.ACTION_CODE || String(r.status),
    motivo: mapa.ACTION_DESCRIPTION || (r.ok ? "" : "Operación no autorizada"),
    tarjeta: mapa.CARD || "",
    marca: mapa.BRAND ? mapa.BRAND.charAt(0).toUpperCase() + mapa.BRAND.slice(1).toLowerCase() : "",
    fecha: mapa.TRANSACTION_DATE || "",
    respuesta: r.datos,
  };
};

/* Guarda el pago en Supabase (si está configurado). Nunca rompe el flujo. */
exports.registrar = async (fila) => {
  const url = env("SUPABASE_URL"), clave = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !clave) return;
  try {
    await fetch(`${url}/rest/v1/pagos?on_conflict=pedido`, {
      method: "POST",
      headers: { apikey: clave, Authorization: `Bearer ${clave}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(fila),
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) { console.warn("No se pudo guardar el pago en Supabase", e.message); }
};

/* Avisa por correo usando el formulario "pago" de Netlify Forms. */
exports.avisar = async (sitio, campos) => {
  try {
    const cuerpo = new URLSearchParams({ "form-name": "pago" });
    Object.entries(campos).forEach(([k, v]) => cuerpo.append(k, v == null ? "" : String(v)));
    await fetch(`${sitio}/`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: cuerpo.toString(), signal: AbortSignal.timeout(8000) });
  } catch (e) { console.warn("No se pudo enviar el aviso del pago", e.message); }
};

exports.sitio = (event) => {
  const host = event.headers?.host || event.headers?.Host;
  return env("SITIO_URL") || (host ? `https://${host}` : env("URL"));
};

exports.limpiar = (v, max) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
