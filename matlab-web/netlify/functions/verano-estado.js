/* Estado de una inscripción para la pantalla de resultado.
   Si Mercado Pago devolvió a la familia con un pago aprobado y el aviso
   automático aún no llegó, confirma el pago aquí mismo. */
"use strict";
const SB = require("../lib/supabase");
const MP = require("../lib/mercadopago");
const { procesarPago, sitio, UUID } = require("../lib/verano");

const resp = (status, datos) => ({ statusCode: status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(datos) });

exports.handler = async (event) => {
  const q = event.queryStringParameters || {};
  const id = String(q.id || "");
  if (!UUID.test(id)) return resp(400, { error: "Inscripción no válida" });
  if (!SB.configurado()) return resp(503, { error: "no configurado" });
  try {
    let e = await SB.rpc("estado_inscripcion_web", { p_id: id });
    if (!e) return resp(404, { error: "No encontramos la inscripción" });
    const pagoId = String(q.payment_id || q.collection_id || "");
    if (e.estado === "separado" && /^\d+$/.test(pagoId) && MP.configurado()) {
      await procesarPago(pagoId, sitio(event), id).catch((x) => console.warn("verano-estado", x.message));
      e = await SB.rpc("estado_inscripcion_web", { p_id: id });
    }
    return resp(200, e);
  } catch (x) {
    console.error("verano-estado", x.message);
    return resp(502, { error: "sin conexión" });
  }
};
