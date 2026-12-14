/* Opción 2 · Paso 1: prepara el pago en Niubiz y devuelve los datos
   para abrir el formulario de tarjeta en la web. */
"use strict";
const N = require("../lib/niubiz");
const { productos } = require("../../js/pagos.js");

const responder = (status, datos) => ({
  statusCode: status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  body: JSON.stringify(datos),
});

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return responder(405, { error: "Método no permitido" });
  if (!N.configurado()) return responder(503, { error: "La pasarela aún no está configurada" });

  let b;
  try { b = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString() : event.body || "{}"); }
  catch { return responder(400, { error: "Datos no válidos" }); }

  const clave = N.limpiar(b.producto, 40);
  const prod = Object.prototype.hasOwnProperty.call(productos, clave) ? productos[clave] : null;
  if (!prod || !(Number(prod.precio) > 0)) return responder(400, { error: "Producto no disponible para pago en línea" });

  const correo = N.limpiar(b.correo, 160);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return responder(400, { error: "Correo no válido" });
  const nombre = N.limpiar(b.nombre, 120);
  const celular = N.limpiar(b.celular, 20);
  const detalle = N.limpiar(b.detalle, 400);
  const estilo = b.estilo === "c" ? "c" : "d";
  const monto = Number(prod.precio).toFixed(2);
  const pedido = N.nuevoPedido();
  const ip = event.headers["x-nf-client-connection-ip"] || String(event.headers["x-forwarded-for"] || "").split(",")[0].trim() || "127.0.0.1";

  try {
    const token = await N.tokenSeguridad();
    const sesion = await N.crearSesion(token, { monto, ip, correo });

    await N.registrar({ pedido, producto: clave, descripcion: prod.nombre, monto, estado: "iniciado", nombre, correo, celular, detalle });

    // Los datos viajan firmados hasta la confirmación: nadie puede cambiar el producto ni el monto.
    const d = Buffer.from(JSON.stringify({ nombre, correo, celular, detalle })).toString("base64url");
    const f = N.firmar(`${pedido}|${clave}|${estilo}|${d}`);
    const accion = `${N.sitio(event)}/.netlify/functions/pago-confirmar?` +
      new URLSearchParams({ pedido, producto: clave, e: estilo, d, f }).toString();

    return responder(200, {
      sessionKey: sesion.sessionKey,
      comercio: N.comercio(),
      pedido,
      monto,
      producto: prod.nombre,
      checkoutJs: N.checkoutJs(),
      accion,
    });
  } catch (e) {
    console.error("pago-iniciar", e.message);
    return responder(502, { error: "No pudimos conectar con la pasarela" });
  }
};
