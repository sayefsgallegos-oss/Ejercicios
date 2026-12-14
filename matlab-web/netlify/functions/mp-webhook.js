/* Aviso automático de Mercado Pago: cuando un pago se aprueba,
   inscribe al alumno y avisa al equipo académico. */
"use strict";
const MP = require("../lib/mercadopago");
const SB = require("../lib/supabase");
const { procesarPago, sitio } = require("../lib/verano");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "" };
  const q = event.queryStringParameters || {};
  let b = {};
  try { b = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString() : event.body || "{}"); } catch { /* aviso sin cuerpo */ }
  const tipo = b.type || q.type || q.topic;
  const id = String(q["data.id"] || b.data?.id || q.id || "");
  if (tipo !== "payment" || !/^\d+$/.test(id)) return { statusCode: 200, body: "ignorado" };

  const cab = Object.fromEntries(Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
  if (MP.firmaValida(cab, id) === false) return { statusCode: 401, body: "firma no válida" };
  if (!MP.configurado() || !SB.configurado()) return { statusCode: 503, body: "no configurado" };

  try {
    const r = await procesarPago(id, sitio(event));
    return { statusCode: 200, body: r.estado };
  } catch (e) {
    console.error("mp-webhook", id, e.message);
    return { statusCode: 500, body: "reintentar" }; // Mercado Pago vuelve a avisar
  }
};
