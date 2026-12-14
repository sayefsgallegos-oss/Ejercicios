/* Lista de talleres de verano abiertos, con cupos libres y precio.
   Sale en vivo de la plataforma: si Académica abre, cierra o llena un
   grupo, la web lo muestra al instante. */
"use strict";
const SB = require("../lib/supabase");

exports.handler = async () => {
  const cabeceras = { "Content-Type": "application/json", "Cache-Control": "public, max-age=20" };
  if (!SB.configurado()) return { statusCode: 503, headers: cabeceras, body: '{"error":"no configurado"}' };
  try {
    const filas = await SB.rpc("talleres_web");
    const talleres = (filas || []).map((t) => ({
      id: t.id, tipo: t.tipo || "Taller", nombre: t.nombre, grados_texto: t.niveles_grados,
      nivel: t.nivel_taller, grados: t.grados_taller || [], dias: t.dias_semana || [], hora: t.hora,
      clases: t.cantidad_clases, inicio: t.fecha_inicio, fin: t.fecha_fin_estimada,
      precio: Number(t.precio), cupos: t.cupos_libres,
    }));
    return { statusCode: 200, headers: cabeceras, body: JSON.stringify({ talleres }) };
  } catch (e) {
    console.error("verano-talleres", e.message);
    return { statusCode: 502, headers: { ...cabeceras, "Cache-Control": "no-store" }, body: '{"error":"sin conexión"}' };
  }
};
