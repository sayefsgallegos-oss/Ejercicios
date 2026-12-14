/* =====================================================================
   PAGOS EN LÍNEA (precios y links)
   ---------------------------------------------------------------------
   modo:
     "link"        → Opción 1. Después de reservar aparece "Pagar ahora",
                     que abre el link de Vendemás de ese producto.
                     Una asesora verifica el pago en Vendemás.
     "automatico"  → Opción 2. El pago se hace dentro de la web con
                     Niubiz (Botón de Pago Web) y se confirma solo.
                     Necesita las claves de Niubiz en Netlify (ver README).
                     Si algo falla, usa el link de la Opción 1 como respaldo.
     "apagado"     → No se muestra ningún botón de pago (solo WhatsApp).

   productos:
     precio → en soles. Si está vacío (null), ese producto no muestra
              botón de pago y se sigue cerrando por WhatsApp.
     link   → link de pago creado en Vendemás para ese producto.
     curso  → (Mateverano) texto del curso tal como sale en el formulario.

   Este mismo archivo lo usa el servidor para cobrar: el precio que vale
   es el de aquí, nunca el que llegue desde el navegador.
   ===================================================================== */
(function (raiz) {
  var PAGOS = {
    modo: "link",

    productos: {
      "sos-1h": { nombre: "Clase S.O.S. · 1 hora", precio: 60, link: "" },
      "sos-2h": { nombre: "Clase S.O.S. · 2 horas", precio: 100, link: "" },

      "verano-razonamiento": { nombre: "Mateverano · Razonamiento Matemático", curso: "Razonamiento Matemático", precio: null, link: "" },
      "verano-calculo":      { nombre: "Mateverano · Cálculo Mental",          curso: "Cálculo Mental",          precio: null, link: "" },
      "verano-finanzas":     { nombre: "Mateverano · Finanzas",                curso: "Finanzas Verano",         precio: null, link: "" },
      "verano-cole":         { nombre: "Mateverano · Listos para el Cole",     curso: "Listos para el Cole",     precio: null, link: "" },
    },
  };

  if (typeof module === "object" && module.exports) module.exports = PAGOS;
  else raiz.MATLAB_PAGOS = PAGOS;
})(typeof window !== "undefined" ? window : globalThis);
