/* Conexión del servidor con Supabase (la base de la plataforma interna).
   Variables en Netlify: SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.
   La clave de servicio NUNCA va en el navegador ni en el código. */
"use strict";
const env = (k) => (process.env[k] || "").trim();

exports.configurado = () => Boolean(env("SUPABASE_URL") && env("SUPABASE_SERVICE_ROLE_KEY"));

async function pedir(ruta, opciones = {}) {
  const clave = env("SUPABASE_SERVICE_ROLE_KEY");
  const r = await fetch(`${env("SUPABASE_URL").replace(/\/$/, "")}/rest/v1/${ruta}`, {
    ...opciones,
    headers: { apikey: clave, Authorization: `Bearer ${clave}`, "Content-Type": "application/json", ...(opciones.headers || {}) },
    signal: AbortSignal.timeout(15000),
  });
  const texto = await r.text();
  let datos; try { datos = texto ? JSON.parse(texto) : null; } catch { datos = texto; }
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${typeof datos === "string" ? datos : datos?.message || ""}`);
  return datos;
}

exports.rpc = (funcion, args = {}) => pedir(`rpc/${funcion}`, { method: "POST", body: JSON.stringify(args) });
exports.leer = (ruta) => pedir(ruta);
exports.actualizar = (tabla, filtro, cambios) =>
  pedir(`${tabla}?${filtro}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(cambios) });
