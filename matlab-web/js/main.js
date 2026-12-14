/* =====================================================================
   LÓGICA DE LA WEB DE MATLAB
   No necesitas tocar este archivo para cambiar textos: usa
   js/config.js y js/datos.js (o Supabase cuando esté conectado).
   ===================================================================== */
(function () {
  "use strict";

  const C = window.MATLAB_CONFIG;
  const $ = (sel, raiz = document) => raiz.querySelector(sel);
  const $$ = (sel, raiz = document) => Array.from(raiz.querySelectorAll(sel));
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const enLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname);
  const supabaseActivo = Boolean(C.supabaseUrl && C.supabaseAnonKey);

  /* ------------------------------------------------------------------
     ÍCONOS
     ------------------------------------------------------------------ */
  const ICONOS = {
    clases: '<rect x="8" y="8" width="32" height="22" rx="2"/><path d="M4 36h40l-3 4H7z"/><path d="M24 13v13M24 13c-3-2-7-2-10 0v13c3-2 7-2 10 0 3-2 7-2 10 0V13c-3-2-7-2-10 0"/>',
    reloj: '<circle cx="24" cy="24" r="19"/><path d="M24 11v13l9 7"/><path d="M24 6v2M24 40v2M6 24h2M40 24h2"/>',
    virtual: '<rect x="4" y="6" width="30" height="22" rx="2"/><path d="M13 34h12M19 28v6"/><circle cx="19" cy="15" r="4"/><path d="M12 25c1.5-3 4-4.5 7-4.5s5.5 1.5 7 4.5"/><circle cx="37" cy="31" r="4"/><path d="M30 44c1-4 4-6 7-6s6 2 7 6"/>',
    seguimiento: '<path d="M4 40l10-12 8 6 9-12"/><circle cx="35" cy="14" r="8"/><path d="M41 20l5 5"/><path d="M35 10v4l3 2"/>',
    grupo: '<circle cx="24" cy="15" r="6"/><path d="M13 38c1-7 5.5-10 11-10s10 3 11 10"/><circle cx="10" cy="19" r="4.5"/><path d="M2 36c.6-5 3.5-7.5 8-7.5"/><circle cx="38" cy="19" r="4.5"/><path d="M46 36c-.6-5-3.5-7.5-8-7.5"/>',
    check: '<circle cx="24" cy="24" r="19"/><path d="M15 24.5l6 6 12-13"/>',
    colegio: '<path d="M6 42V22l18-10 18 10v20"/><path d="M2 42h44"/><path d="M19 42V32h10v10"/><path d="M24 12V4h8v4h-8"/><rect x="10" y="26" width="5" height="5"/><rect x="33" y="26" width="5" height="5"/><circle cx="24" cy="22" r="3"/>',
  };
  const icono = (nombre) => `<svg viewBox="0 0 48 48" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[nombre] || ICONOS.check}</svg>`;

  const SOCIAL = {
    whatsapp: '<path d="M12 2.2a9.8 9.8 0 0 0-8.4 14.8L2.2 21.8l4.9-1.3A9.8 9.8 0 1 0 12 2.2z" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.6 7.3c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.5.7c-.1.2-.2.3 0 .6.5.8 1.1 1.5 1.9 2 .3.2.6.4 1 .5.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.8.9c.2.1.4.2.4.3.1.2.1.9-.3 1.5-.4.6-1.4 1.1-2 1.1-.6 0-1.3.1-3.5-.9-2.6-1.2-4.2-3.9-4.3-4.1-.1-.2-1-1.3-1-2.6 0-1.2.6-1.8.9-2.1z"/>',
    facebook: '<path d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v7h4v-7h3l.5-4h-3.5V9c0-.6.4-1 1-1z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.3"/>',
    tiktok: '<path d="M16.5 3c.4 2.2 1.8 3.7 4 4v3.2c-1.5 0-2.9-.5-4-1.2V15a6 6 0 1 1-6-6h.6v3.3a2.8 2.8 0 1 0 2.2 2.7V3z"/>',
    youtube: '<path fill-rule="evenodd" d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1c.4-1.2.4-3.8.4-3.8s0-2.6-.4-3.8zM10 15V9l5.2 3z"/>',
    correo: '<rect x="2.5" y="5" width="19" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 6.5l9 6.5 9-6.5" fill="none" stroke="currentColor" stroke-width="2"/>',
  };
  const social = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SOCIAL[n]}</svg>`;

  /* ------------------------------------------------------------------
     WHATSAPP
     ------------------------------------------------------------------ */
  const linkWhatsapp = (texto) => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto || C.mensajes.general)}`;

  /* ------------------------------------------------------------------
     DATOS (Supabase o respaldo local)
     ------------------------------------------------------------------ */
  async function leerTabla(tabla, orden = "orden") {
    const local = (window.MATLAB_DATOS[tabla] || []).filter((x) => x.activo !== false).sort((a, b) => (a[orden] ?? 0) - (b[orden] ?? 0));
    if (!supabaseActivo) return local;
    try {
      const r = await fetch(`${C.supabaseUrl}/rest/v1/${tabla}?select=*&activo=eq.true&order=${orden}.asc`, {
        headers: { apikey: C.supabaseAnonKey, Authorization: `Bearer ${C.supabaseAnonKey}` },
      });
      if (!r.ok) throw new Error(r.status);
      const filas = await r.json();
      return filas.length ? filas : local;
    } catch (e) {
      console.warn(`No se pudo leer "${tabla}" de Supabase, uso datos locales.`, e);
      return local;
    }
  }
  let _programas;
  const programas = () => (_programas ||= leerTabla("programas"));

  /* ------------------------------------------------------------------
     MEDICIÓN (Analytics, Tag Manager, Pixel, Clarity)
     Solo en el dominio real.
     ------------------------------------------------------------------ */
  const M = C.medicion;
  const medicionActiva = M.dominios.includes(location.hostname);
  function cargarScript(src) { const s = document.createElement("script"); s.async = true; s.src = src; document.head.appendChild(s); }
  if (medicionActiva) {
    if (M.googleTagManager) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      cargarScript(`https://www.googletagmanager.com/gtm.js?id=${M.googleTagManager}`);
    }
    if (M.googleAnalytics) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", M.googleAnalytics);
      cargarScript(`https://www.googletagmanager.com/gtag/js?id=${M.googleAnalytics}`);
    }
    if (M.metaPixel) {
      /* eslint-disable */
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      /* eslint-enable */
      window.fbq("init", M.metaPixel);
      window.fbq("track", "PageView");
    }
    if (M.clarity) {
      window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      cargarScript(`https://www.clarity.ms/tag/${M.clarity}`);
    }
  }
  function medir(evento, datos = {}) {
    if (!medicionActiva) { console.info("[medición de prueba]", evento, datos); return; }
    try {
      const ga = { Lead: "generate_lead", Purchase: "purchase", InitiateCheckout: "begin_checkout" }[evento] || "contact";
      if (window.gtag) window.gtag("event", ga, datos);
      if (window.fbq) window.fbq("track", evento, datos);
    } catch (e) { /* nada */ }
  }

  /* Guardar de dónde vino la visita (anuncios con ?utm_source=...) */
  const UTM = (() => {
    const p = new URLSearchParams(location.search);
    let guardado = {};
    try { guardado = JSON.parse(sessionStorage.getItem("matlab_utm") || "{}"); } catch (e) { /* sin almacenamiento */ }
    const nuevo = {};
    ["utm_source", "utm_medium", "utm_campaign"].forEach((k) => { if (p.get(k)) nuevo[k] = p.get(k); });
    if (Object.keys(nuevo).length) { guardado = nuevo; try { sessionStorage.setItem("matlab_utm", JSON.stringify(nuevo)); } catch (e) { /* nada */ } }
    return guardado;
  })();

  /* ------------------------------------------------------------------
     CABECERA Y PIE (iguales en todas las páginas)
     ------------------------------------------------------------------ */
  async function pintarCabecera() {
    const lugar = $("#cabecera");
    if (!lugar) return;
    const progs = await programas();
    const ruta = location.pathname;
    const item = (p) => `<li><a href="${esc(p.url)}">${esc(p.nombre === "Clase S.O.S." ? "Clases de Emergencia S.O.S." : p.nombre)}</a></li>`;
    const individuales = progs.filter((p) => p.tipo === "individual" || p.tipo === "sos").map(item).join("");
    const grupales = progs.filter((p) => p.tipo === "grupal").map(item).join("");
    const activo = (cond) => (cond ? ' class="activo"' : "");

    lugar.outerHTML = `
      <header class="cabecera cuadricula" id="cabecera">
        <div class="contenedor">
          <a class="logo" href="/" aria-label="matLab - Inicio"><img src="/img/logo-matlab-14.webp" alt="matLab 14 años" width="465" height="294"></a>
          <button class="boton-menu" aria-label="Abrir menú" aria-expanded="false" aria-controls="menu-principal"><span></span><span></span><span></span></button>
          <nav aria-label="Menú principal">
            <ul class="menu" id="menu-principal">
              <li class="cerrar-menu"><button class="boton-menu" aria-label="Cerrar menú" style="display:block">✕</button></li>
              <li><a href="/"${activo(ruta === "/" || ruta === "/index.html")}>Inicio</a></li>
              <li>
                <button class="menu-desplegar${ruta.startsWith("/programas") || ruta.startsWith("/clases-de-emergencia") ? " activo" : ""}" aria-expanded="false">Programas <i class="flecha"></i></button>
                <ul class="submenu">
                  <li><a class="sub-titulo" href="/programas/integrales-individuales/">Individuales <i class="flecha-der"></i></a><ul class="submenu">${individuales}</ul></li>
                  <li><a class="sub-titulo" href="/programas/talleres-grupales/">Grupales <i class="flecha-der"></i></a><ul class="submenu">${grupales}</ul></li>
                </ul>
              </li>
              ${progs.filter((p) => p.en_menu).map((p) => `<li><a class="menu-destacado" href="${esc(p.url)}"${activo(ruta.startsWith(p.url))}>☀️ ${esc(p.nombre)}</a></li>`).join("")}
              <li><a href="/nosotros/"${activo(ruta.startsWith("/nosotros"))}>Nosotros</a></li>
              <li><a class="boton boton-rojo boton-reservar${ruta.startsWith("/reserva-tu-clase") ? " activo" : ""}" href="/reserva-tu-clase/">📅 Reserva tu clase</a></li>
              <li><a class="boton boton-verde" href="/contactanos/">Contáctanos</a></li>
            </ul>
          </nav>
        </div>
      </header>`;

    const cab = $("#cabecera");
    const menu = $("#menu-principal");
    const abrir = $(".contenedor > .boton-menu", cab);
    let fondo;
    const cerrarMenu = () => { menu.classList.remove("abierto"); abrir.setAttribute("aria-expanded", "false"); fondo?.remove(); fondo = null; document.body.style.overflow = ""; };
    abrir.addEventListener("click", () => {
      menu.classList.add("abierto"); abrir.setAttribute("aria-expanded", "true"); document.body.style.overflow = "hidden";
      fondo = document.createElement("div"); fondo.className = "fondo-menu"; fondo.addEventListener("click", cerrarMenu); cab.appendChild(fondo);
    });
    $(".cerrar-menu button", cab).addEventListener("click", cerrarMenu);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarMenu(); });

    // En celular, los títulos de submenú abren/cierran en vez de navegar.
    const esMovil = () => matchMedia("(max-width: 960px)").matches;
    $$(".menu-desplegar, .sub-titulo", cab).forEach((b) => b.addEventListener("click", (e) => {
      if (b.classList.contains("sub-titulo") && !esMovil()) return;
      e.preventDefault();
      const li = b.parentElement; const abierto = li.classList.toggle("abierto");
      if (b.matches("button")) b.setAttribute("aria-expanded", String(abierto));
    }));
    document.addEventListener("click", (e) => { if (!esMovil() && !e.target.closest(".menu")) $$(".menu li.abierto", cab).forEach((li) => li.classList.remove("abierto")); });

    const sombra = () => cab.classList.toggle("con-sombra", window.scrollY > 40);
    window.addEventListener("scroll", sombra, { passive: true }); sombra();
  }

  function pintarPie() {
    const lugar = $("#pie");
    if (!lugar) return;
    const r = C.redes;
    lugar.outerHTML = `
      <footer class="pie">
        <div class="contenedor">
          <div class="pie-arriba">
            <div class="pie-marca"><img src="/img/logo-matlab.webp" alt="matLab" width="256" height="256" loading="lazy"><span>© ${new Date().getFullYear()} matLab · Todos los derechos reservados</span></div>
            <ul class="pie-menu">
              <li><a href="/">Inicio</a></li>
              <li><a href="/programas/integrales-individuales/">Programas individuales</a></li>
              <li><a href="/programas/talleres-grupales/">Talleres grupales</a></li>
              <li><a href="/clases-de-emergencia/">Clases S.O.S.</a></li>
              <li><a href="/nosotros/">Nosotros</a></li>
              <li><a href="/reserva-tu-clase/">Reserva tu clase</a></li>
              <li><a class="boton boton-verde" href="/contactanos/">Contáctanos</a></li>
            </ul>
          </div>
          <div class="pie-abajo">
            <div>
              <a href="${esc(C.libroReclamaciones)}" target="_blank" rel="noopener">Libro de reclamaciones</a>
              <div class="pie-datos">WhatsApp: <a href="${linkWhatsapp(C.mensajes.general)}" data-medir="whatsapp" target="_blank" rel="noopener">${esc(C.telefonoVisible)}</a> · Empresas: <a href="mailto:${esc(C.correoEmpresas)}">${esc(C.correoEmpresas)}</a></div>
            </div>
            <div class="redes"><span>Síguenos en:</span>
              <a href="${esc(r.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${social("facebook")}</a>
              <a href="${esc(r.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${social("instagram")}</a>
              <a href="${esc(r.tiktok)}" target="_blank" rel="noopener" aria-label="TikTok">${social("tiktok")}</a>
              <a href="${esc(r.youtube)}" target="_blank" rel="noopener" aria-label="YouTube">${social("youtube")}</a>
            </div>
          </div>
        </div>
      </footer>`;
  }

  function pintarWhatsappFlotante() {
    const texto = document.body.dataset.whatsapp || C.mensajes.flotante;
    const a = document.createElement("a");
    a.className = "whatsapp-flotante";
    a.href = linkWhatsapp(texto);
    a.target = "_blank"; a.rel = "noopener";
    a.dataset.medir = "whatsapp";
    a.setAttribute("aria-label", "Escríbenos por WhatsApp");
    a.innerHTML = `${social("whatsapp")}<span>¡Contáctanos!</span>`;
    document.body.appendChild(a);
  }

  function activarMenuA() {
    const cab = $(".pa-cab"), btn = $(".pa-menu-btn");
    if (!cab || !btn) return;
    btn.addEventListener("click", () => { const ab = cab.classList.toggle("abierto"); btn.setAttribute("aria-expanded", String(ab)); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { cab.classList.remove("abierto"); btn.setAttribute("aria-expanded", "false"); } });
  }

  function pintarSelectorPropuestas() {
    if (!C.mostrarSelectorPropuestas) return;
    const enA = location.pathname.startsWith("/opcion-a");
    const nav = document.createElement("nav");
    nav.className = "selector-propuesta";
    nav.setAttribute("aria-label", "Cambiar de propuesta de diseño");
    nav.innerHTML = `<span>Propuesta:</span><a href="/opcion-a/"${enA ? ' class="activo" aria-current="page"' : ""}>C · Profesional</a><a href="/"${enA ? "" : ' class="activo" aria-current="page"'}>D · Esencia</a>`;
    document.body.appendChild(nav);
  }

  /* Enlaces con data-whatsapp="clave" o data-whatsapp-texto="..." */
  function activarEnlacesWhatsapp(raiz = document) {
    $$("[data-whatsapp], [data-whatsapp-texto]", raiz).forEach((a) => {
      if (a === document.body) return;
      const texto = a.dataset.whatsappTexto || C.mensajes[a.dataset.whatsapp] || C.mensajes.general;
      a.href = linkWhatsapp(texto); a.target = "_blank"; a.rel = "noopener"; a.dataset.medir = "whatsapp";
    });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-medir='whatsapp']");
    if (a) medir("Contact", { canal: "whatsapp", pagina: location.pathname });
  });

  /* ------------------------------------------------------------------
     CARRUSEL
     ------------------------------------------------------------------ */
  async function pintarCarrusel() {
    const lugar = $("#carrusel");
    if (!lugar) return;
    const banners = await leerTabla("banners");
    if (!banners.length) { lugar.remove(); return; }
    lugar.innerHTML = `
      <div class="carrusel-pista">${banners.map((b, i) => `
        <a class="carrusel-slide" href="${esc(b.link || "#")}" aria-label="${esc(b.titulo)}" ${i ? 'aria-hidden="true" tabindex="-1"' : ""}>
          <picture>
            ${b.imagen_movil ? `<source media="(max-width: 700px)" srcset="${esc(b.imagen_movil)}">` : ""}
            <img src="${esc(b.imagen)}" alt="${esc(b.titulo)}" width="1920" height="710" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>
          </picture>
        </a>`).join("")}
      </div>
      ${banners.length > 1 ? `
        <button class="carrusel-flecha izq" aria-label="Anterior">❮</button>
        <button class="carrusel-flecha der" aria-label="Siguiente">❯</button>
        <div class="carrusel-puntos">${banners.map((_, i) => `<button aria-label="Ir al banner ${i + 1}"${i ? "" : ' class="activo"'}></button>`).join("")}</div>` : ""}`;

    if (banners.length < 2) return;
    const pista = $(".carrusel-pista", lugar);
    const slides = $$(".carrusel-slide", lugar);
    const puntos = $$(".carrusel-puntos button", lugar);
    let actual = 0, timer;
    const ir = (n) => {
      actual = (n + slides.length) % slides.length;
      pista.style.transform = `translateX(-${actual * 100}%)`;
      puntos.forEach((p, i) => p.classList.toggle("activo", i === actual));
      slides.forEach((s, i) => { s.setAttribute("aria-hidden", String(i !== actual)); s.tabIndex = i === actual ? 0 : -1; });
    };
    const reiniciar = () => { clearInterval(timer); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) timer = setInterval(() => ir(actual + 1), 6000); };
    $(".izq", lugar).addEventListener("click", () => { ir(actual - 1); reiniciar(); });
    $(".der", lugar).addEventListener("click", () => { ir(actual + 1); reiniciar(); });
    puntos.forEach((p, i) => p.addEventListener("click", () => { ir(i); reiniciar(); }));
    lugar.addEventListener("mouseenter", () => clearInterval(timer));
    lugar.addEventListener("mouseleave", reiniciar);
    // deslizar con el dedo
    let x0 = null;
    lugar.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    lugar.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { ir(actual + (dx < 0 ? 1 : -1)); reiniciar(); }
      x0 = null;
    });
    reiniciar();
  }

  function pintarAviso() {
    const lugar = $("#aviso-temporada");
    if (!lugar) return;
    const a = C.avisoTemporada;
    if (!a || !a.activo) { lugar.remove(); return; }
    lugar.className = "aviso";
    lugar.innerHTML = `<div class="contenedor"><span>${a.texto}</span><a class="boton boton-blanco" href="${esc(a.link)}">${esc(a.boton)}</a></div>`;
  }

  /* ------------------------------------------------------------------
     TARJETAS DE PROGRAMAS
     ------------------------------------------------------------------ */
  // En la Propuesta A cada programa tiene su propia página dentro de /opcion-a/
  const urlA = (p) => p.slug === "mateverano" ? "/opcion-a/mateverano/" : p.slug === "clase-sos" ? "/opcion-a/clases-sos/" : `/opcion-a/programas/${p.slug}/`;

  async function pintarTarjetas() {
    for (const lugar of $$("[data-tarjetas]")) {
      const filtro = lugar.dataset.tarjetas; // "home" | "individual" | "grupal"
      const lista = (await programas()).filter((p) => filtro === "home" ? p.en_home : p.tipo === filtro || (filtro === "individual" && p.tipo === "sos"));
      const conFotos = lugar.hasAttribute("data-fotos");
      lugar.innerHTML = lista.map((p) => `
        <article class="cuaderno aparece${conFotos && p.foto_tarjeta ? " con-foto" : ""}">
          ${conFotos && p.foto_tarjeta ? `<img class="tarjeta-foto" src="${esc(p.foto_tarjeta)}" alt="" width="720" height="480" loading="lazy">` : ""}
          ${filtro === "home" ? `<span class="etiqueta">${p.tipo === "grupal" ? "Grupal" : "Individual"}</span>` : ""}
          <h3>${esc(p.nombre)}</h3>
          <p>${esc(p.resumen)}</p>
          <a class="boton boton-rojo" href="${esc(lugar.closest(".pa") ? urlA(p) : p.url)}">¡Quiero saber más!</a>
        </article>`).join("");
    }
    const pedido = $("#a-pedido");
    if (pedido && C.programasAPedido?.length) {
      pedido.innerHTML = `¿Buscas otro programa? También dictamos <strong>${C.programasAPedido.map(esc).join(", ")}</strong>. <a href="${linkWhatsapp(C.mensajes.otroPrograma)}" data-medir="whatsapp" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>`;
    }
  }

  /* ------------------------------------------------------------------
     VIDEOS DE YOUTUBE (se cargan solo al hacer clic: la web va más rápido)
     ------------------------------------------------------------------ */
  function htmlVideo(id, miniatura, titulo = "Ver video") {
    return `<button class="video" type="button" data-youtube="${esc(id)}" aria-label="${esc(titulo)}">
      <img src="${esc(miniatura || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`)}" onerror="this.onerror=null;this.src='/img/videos/home.webp'" alt="" loading="lazy"><span class="play"></span></button>`;
  }
  document.addEventListener("click", (e) => {
    const v = e.target.closest(".video[data-youtube]");
    if (!v) return;
    const marco = document.createElement("div");
    marco.className = "video";
    marco.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.dataset.youtube)}?autoplay=1&rel=0" title="Video de matLab" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    v.replaceWith(marco);
  });
  function activarVideos() {
    $$("[data-video]").forEach((d) => { d.outerHTML = htmlVideo(d.dataset.video, d.dataset.miniatura, d.dataset.titulo); });
  }

  /* ------------------------------------------------------------------
     FORMULARIOS
     ------------------------------------------------------------------ */
  const opciones = (lista, placeholder) => `<option value="">${esc(placeholder)}</option>` + lista.map((o) => `<option>${esc(o)}</option>`).join("");
  const campo = (html, error = "Completa este campo") => `<div class="campo">${html}<div class="mensaje-error">${error}</div></div>`;

  async function htmlFormulario(tipo, programa, prog) {
    const progs = await programas();
    let campos = "";
    const nombreCompleto = campo('<label class="solo-lectores" for="f-nombre">Nombres y apellidos</label><input id="f-nombre" name="nombre" placeholder="Nombres y apellidos" autocomplete="name" required>');
    const celular = campo('<label class="solo-lectores" for="f-celular">Celular</label><input id="f-celular" name="celular" type="tel" inputmode="tel" placeholder="Celular" autocomplete="tel" required pattern="[0-9+ ]{9,15}">', "Ingresa un celular válido (9 dígitos)");
    const grado = campo(`<label class="solo-lectores" for="f-grado">Grado</label><select id="f-grado" name="grado" required>${opciones(C.grados, "Grado*")}</select>`, "Elige el grado");

    if (tipo === "home") {
      campos = nombreCompleto + celular +
        campo(`<label class="solo-lectores" for="f-programa">Programa de interés</label><select id="f-programa" name="programa" required>${opciones([...progs.map((p) => p.nombre), "Otro programa"], "Programa de interés")}</select>`, "Elige un programa");
    } else if (tipo === "individual") {
      campos = nombreCompleto + celular + grado +
        campo(`<label class="solo-lectores" for="f-horario">Horario</label><select id="f-horario" name="horario" required>${opciones(C.horariosIndividuales, "Horario a elegir")}</select>`, "Elige un horario");
    } else if (tipo === "grupal") {
      campos = nombreCompleto + celular + grado +
        campo(`<label class="solo-lectores" for="f-frecuencia">Frecuencia</label><select id="f-frecuencia" name="frecuencia" required>${opciones(Object.keys(C.horariosGrupales), "Frecuencia de interés*")}</select>`, "Elige una frecuencia") +
        campo(`<label class="solo-lectores" for="f-horario">Horario</label><select id="f-horario" name="horario" required disabled><option value="">Horario de interés* (elige frecuencia)</option></select>`, "Elige un horario");
    } else if (tipo === "verano") {
      const grados = C.grados.slice(prog?.grados_desde || 0);
      campos = nombreCompleto + celular +
        campo('<label class="solo-lectores" for="f-correo">Correo</label><input id="f-correo" name="correo" type="email" placeholder="Correo electrónico*" autocomplete="email" required>', "Ingresa un correo válido") +
        campo(`<label class="solo-lectores" for="f-grado">Grado</label><select id="f-grado" name="grado" required>${opciones(grados, "Grado*")}</select>`, "Elige el grado") +
        campo(`<label class="solo-lectores" for="f-curso">Curso de interés</label><select id="f-curso" name="servicio" required>${opciones((prog?.cursos || []).map((c) => c.form || c.titulo), "Curso de interés*")}</select>`, "Elige un curso");
    } else if (tipo === "contacto") {
      campos =
        campo('<label class="solo-lectores" for="f-nombre">Nombres</label><input id="f-nombre" name="nombre" placeholder="Nombres" autocomplete="given-name" required>') +
        campo('<label class="solo-lectores" for="f-apellido">Apellidos</label><input id="f-apellido" name="apellido" placeholder="Apellidos" autocomplete="family-name" required>') +
        campo('<label class="solo-lectores" for="f-correo">Correo</label><input id="f-correo" name="correo" type="email" placeholder="Correo electrónico" autocomplete="email" required>', "Ingresa un correo válido") +
        celular +
        campo(`<label class="solo-lectores" for="f-servicio">Servicio</label><select id="f-servicio" name="servicio" required>${opciones(C.serviciosContacto, "Servicio de interés")}</select>`, "Elige un servicio");
    }
    return `
      <form class="formulario" novalidate data-tipo="${tipo}" ${programa ? `data-programa="${esc(programa)}"` : ""}>
        ${campos}
        <input class="trampa" name="sitio_web" tabindex="-1" autocomplete="off" aria-hidden="true">
        <label class="check"><input type="checkbox" name="acepta" required> <span>Acepto el uso de mis datos para que matLab me contacte.</span></label>
        <button class="boton boton-rojo" type="submit">Enviar</button>
        <div class="form-estado oculto" role="status" aria-live="polite"></div>
      </form>`;
  }

  async function enviarDatos(tabla, formNetlify, datos) {
    const intentos = [];
    if (supabaseActivo) {
      intentos.push(fetch(`${C.supabaseUrl}/rest/v1/${tabla}`, {
        method: "POST",
        headers: { apikey: C.supabaseAnonKey, Authorization: `Bearer ${C.supabaseAnonKey}`, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(datos),
      }).then((r) => { if (!r.ok) throw new Error("Supabase " + r.status); }));
    }
    if (!enLocal) { // Netlify Forms: avisa por correo
      const cuerpo = new URLSearchParams({ "form-name": formNetlify });
      Object.entries(datos).forEach(([k, v]) => cuerpo.append(k, v == null ? "" : String(v)));
      intentos.push(fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: cuerpo.toString() })
        .then((r) => { if (!r.ok) throw new Error("Netlify " + r.status); }));
    }
    if (!intentos.length) { console.info("[modo prueba] Datos que se enviarían:", tabla, datos); return true; }
    const res = await Promise.allSettled(intentos);
    res.filter((x) => x.status === "rejected").forEach((x) => console.warn(x.reason));
    return res.some((x) => x.status === "fulfilled");
  }

  function validar(form) {
    let ok = true;
    $$(".campo", form).forEach((c) => {
      const el = $("input, select", c);
      const valido = el.disabled ? true : el.checkValidity() && String(el.value).trim() !== "";
      c.classList.toggle("error", !valido);
      if (!valido && ok) { el.focus(); ok = false; }
    });
    const acepta = $('[name="acepta"]', form);
    if (acepta && !acepta.checked) { if (ok) acepta.focus(); acepta.closest(".check").style.color = "#fff3a6"; ok = false; }
    else if (acepta) acepta.closest(".check").style.color = "";
    return ok;
  }

  /* ------------------------------------------------------------------
     PAGOS EN LÍNEA (precios y modo en js/pagos.js)
     Opción 1 "link": botón al link de Vendemás.
     Opción 2 "automatico": formulario de Niubiz dentro de la web.
     ------------------------------------------------------------------ */
  let _pagos;
  const cargarPagos = () => (_pagos ||= new Promise((ok) => {
    if (window.MATLAB_PAGOS) return ok(window.MATLAB_PAGOS);
    const s = document.createElement("script");
    s.src = "/js/pagos.js";
    s.onload = () => ok(window.MATLAB_PAGOS || null);
    s.onerror = () => ok(null);
    document.head.appendChild(s);
  }));
  const soles = (n) => `S/ ${Number.isInteger(Number(n)) ? Number(n) : Number(n).toFixed(2)}`;
  const CANDADO = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  /* Devuelve { modo, html } o null si ese producto no se cobra en línea. */
  async function bloquePago(clave) {
    const P = await cargarPagos();
    const prod = P?.productos?.[clave];
    if (!P || P.modo === "apagado" || !prod || !(Number(prod.precio) > 0)) return null;
    const auto = P.modo === "automatico";
    if (!auto && !prod.link) return null;
    const monto = soles(prod.precio);
    const boton = auto
      ? `<button class="boton boton-rojo pago-btn" type="button" data-pagar="${esc(clave)}">Pagar ${monto} con tarjeta</button>`
      : `<a class="boton boton-rojo pago-btn" href="${esc(prod.link)}" target="_blank" rel="noopener" data-pago-link>Pagar ${monto} ahora</a>`;
    const nota = auto
      ? "Pago seguro con Niubiz. Visa, Mastercard, American Express y Diners. La confirmación es inmediata."
      : "Pago seguro con Niubiz. Al terminar, envíanos tu comprobante por WhatsApp y confirmamos tu cupo.";
    return {
      modo: auto ? "automatico" : "link",
      html: `<div class="pago-caja">
        <p class="pago-titulo">Paga en línea y asegura tu cupo</p>
        <p class="pago-monto"><b>${monto}</b><span>${esc(prod.nombre)}</span></p>
        ${boton}
        <p class="pago-nota">${CANDADO} ${nota}</p>
        <div class="pago-aviso oculto" role="alert"></div>
      </div>`,
    };
  }

  function cargarScriptUnaVez(src) {
    return new Promise((ok, mal) => {
      if (window.VisanetCheckout) return ok();
      const s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = () => mal(new Error("checkout.js"));
      document.head.appendChild(s);
    });
  }

  /* Activa el botón de la Opción 2. cliente = { nombre, correo, celular, detalle } */
  function activarPago(raiz, cliente) {
    $$("[data-pago-link]", raiz).forEach((a) => a.addEventListener("click", () => medir("InitiateCheckout", { metodo: "link" })));
    const boton = $("[data-pagar]", raiz);
    if (!boton) return;
    const aviso = $(".pago-aviso", raiz);
    const textoBoton = boton.textContent;
    boton.addEventListener("click", async () => {
      const clave = boton.dataset.pagar;
      boton.disabled = true; boton.textContent = "Abriendo pago seguro…";
      aviso.classList.add("oculto");
      try {
        const r = await fetch("/.netlify/functions/pago-iniciar", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ producto: clave, estilo: document.body.classList.contains("pa") ? "c" : "d", ...cliente }),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.sessionKey) throw new Error(d.error || "sin sesión");
        await cargarScriptUnaVez(d.checkoutJs);
        const [nombre, ...resto] = String(cliente.nombre || "").trim().split(/\s+/);
        window.VisanetCheckout.configure({
          sessiontoken: d.sessionKey, channel: "web", merchantid: d.comercio,
          purchasenumber: d.pedido, amount: d.monto,
          expirationminutes: "20", timeouttime: "300",
          merchantlogo: `${location.origin}/img/logo-matlab.png`,
          formbuttoncolor: document.body.classList.contains("pa") ? "#552E8F" : "#E4202B",
          cardholdername: nombre || "", cardholderlastname: resto.join(" "), cardholderemail: cliente.correo || "",
          action: d.accion,
        });
        medir("InitiateCheckout", { metodo: "niubiz", valor: d.monto });
        window.VisanetCheckout.open();
      } catch (e) {
        console.warn("Pago en línea no disponible:", e.message);
        const P = await cargarPagos();
        const link = P?.productos?.[clave]?.link;
        aviso.classList.remove("oculto");
        aviso.innerHTML = link
          ? `No pudimos abrir el pago aquí. Puedes pagar con este link seguro:<br><a class="boton boton-rojo pago-btn" href="${esc(link)}" target="_blank" rel="noopener">Pagar con link</a>`
          : "No pudimos abrir el pago en línea. Escríbenos por WhatsApp y te ayudamos a pagar.";
      } finally {
        boton.disabled = false; boton.textContent = textoBoton;
      }
    });
  }

  /* Página de resultado (/pago/ y /opcion-a/pago/) */
  function pintarResultadoPago() {
    const lugar = $("#resultado-pago");
    if (!lugar) return;
    const p = new URLSearchParams(location.search);
    const estado = p.get("estado") || "error";
    const enC = document.body.classList.contains("pa");
    const producto = p.get("producto") || "";
    const esSOS = /S\.O\.S/i.test(producto);
    const volver = enC ? (esSOS ? "/opcion-a/clases-sos/" : "/opcion-a/mateverano/") : (esSOS ? "/clases-de-emergencia/" : "/programas/talleres-grupales/mateverano/");
    const pedido = p.get("pedido") || "";
    const fila = (t, v) => (v ? `<dt>${t}</dt><dd>${esc(v)}</dd>` : "");
    const datos = `<dl class="pago-datos">${fila("N.° de pedido", pedido)}${fila("Nombre", p.get("nombre"))}${fila("Producto", producto)}${p.get("monto") ? fila("Importe", `${soles(p.get("monto"))} (PEN)`) : ""}${fila("Tarjeta", p.get("tarjeta"))}${fila("Fecha y hora", p.get("fecha"))}${fila("Motivo", p.get("motivo"))}</dl>`;
    const wa = (t) => `<a class="boton boton-verde" href="${linkWhatsapp(t)}" data-medir="whatsapp" target="_blank" rel="noopener">Escribir por WhatsApp</a>`;
    const textos = {
      aprobado: ["ok", "¡Pago aprobado!", "Gracias. Ya registramos tu pago y una asesora te escribirá para confirmar el horario y enviarte el enlace de la clase. Guarda esta pantalla como constancia.",
        wa(`Hola, acabo de pagar en la web. Pedido N.° ${pedido} · ${producto}.`)],
      rechazado: ["mal", "El pago no se completó", "Tu banco no aprobó la operación y no se realizó ningún cargo. Puedes intentarlo con otra tarjeta o escribirnos.",
        `<a class="boton boton-rojo" href="${volver}">Intentar de nuevo</a>${wa(`Hola, intenté pagar en la web y no se aprobó. Pedido N.° ${pedido}.`)}`],
      cancelado: ["mal", "Pago cancelado", "No se realizó ningún cargo. Tu reserva sigue registrada: puedes pagar después o escribirnos.",
        `<a class="boton boton-rojo" href="${volver}">Volver</a>${wa("Hola, reservé en la web y quiero pagar por otro medio.")}`],
      error: ["mal", "No pudimos confirmar el pago", "Si ves un cargo en tu tarjeta, escríbenos con el número de pedido y lo revisamos al momento.",
        wa(`Hola, tuve un problema al pagar en la web.${pedido ? ` Pedido N.° ${pedido}.` : ""}`)],
    };
    const [clase, titulo, texto, botones] = textos[estado] || textos.error;
    lugar.innerHTML = `<div class="pago-resultado ${clase}">
      <div class="pago-icono" aria-hidden="true">${clase === "ok" ? "✓" : "!"}</div>
      <h1>${titulo}</h1><p>${texto}</p>${pedido ? datos : ""}
      <div class="pago-botones">${botones}</div></div>`;
    if (estado === "aprobado") medir("Purchase", { value: Number(p.get("monto")) || 0, currency: "PEN", transaction_id: pedido });
  }

  /* ------------------------------------------------------------------
     MATEVERANO · INSCRIPCIÓN AUTOMÁTICA (talleres en vivo + Mercado Pago)
     Los grupos salen de la plataforma interna. Si el servicio no está
     disponible, se queda el formulario de contacto de siempre.
     ------------------------------------------------------------------ */
  const DIA_CORTO = { Lunes: "Lun", Martes: "Mar", "Miércoles": "Mié", Jueves: "Jue", Viernes: "Vie", "Sábado": "Sáb", Domingo: "Dom" };
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const fechaLarga = (iso) => { const [a, m, d] = String(iso || "").split("-").map(Number); return a ? `${d} de ${MESES[m - 1]}` : ""; };
  const nivelGrado = (indice) => (indice < 6 ? { nivel: "Primaria", grado: String(indice + 1) } : { nivel: "Secundaria", grado: String(indice - 5) });

  async function activarInscripcionVerano() {
    const forms = $$('form[data-tipo="verano"]');
    if (!forms.length) return;
    let lista;
    try {
      const r = await fetch("/.netlify/functions/verano-talleres", { headers: { Accept: "application/json" } });
      if (!r.ok) return;
      lista = (await r.json()).talleres;
    } catch (e) { return; }
    if (!Array.isArray(lista) || !lista.length) return;
    forms.forEach((form) => montarInscripcion(form.parentElement, lista));
  }

  function montarInscripcion(lugar, talleres) {
    const caja = lugar.closest(".caja-form");
    if (caja) {
      const h2 = $("h2", caja), p = $(":scope > p", caja);
      if (h2) h2.innerHTML = caja.classList.contains("pa-form") ? "Inscríbelo ahora" : '¡INSCRÍBELO <span class="amarillo">AHORA!</span>';
      if (p) p.textContent = "Elige el grado, el taller y el horario. Pagas en línea y queda inscrito al instante.";
      caja.classList.add("caja-inscripcion");
    }
    lugar.innerHTML = `
      <div class="iv">
        <div class="pasos-form"><span class="activo" data-iv-ind="1"><b>1</b> Taller</span><span data-iv-ind="2"><b>2</b> Datos</span><span data-iv-ind="3"><b>3</b> Pago</span></div>
        <div data-iv-paso="1">
          ${campo(`<label class="iv-etiqueta" for="iv-grado">¿En qué grado está en 2027?</label><select id="iv-grado" required>${opciones(C.grados, "Elige el grado")}</select>`)}
          <div class="iv-lista" aria-live="polite"></div>
          <button class="boton boton-rojo" type="button" data-iv-siguiente disabled>Continuar</button>
        </div>
        <form class="formulario" data-iv-paso="2" novalidate hidden>
          <div class="iv-elegido"></div>
          ${campo('<label class="solo-lectores" for="iv-alumno">Nombres y apellidos del alumno</label><input id="iv-alumno" name="alumno_nombre" placeholder="Nombres y apellidos del alumno*" required minlength="3" maxlength="120">', "Escribe el nombre del alumno")}
          ${campo('<label class="solo-lectores" for="iv-apoderado">Nombres y apellidos del apoderado</label><input id="iv-apoderado" name="apoderado" placeholder="Nombres y apellidos del apoderado*" autocomplete="name" required minlength="3" maxlength="120">', "Escribe tu nombre")}
          ${campo('<label class="solo-lectores" for="iv-celular">Celular</label><input id="iv-celular" name="telefono" type="tel" inputmode="tel" placeholder="Celular (WhatsApp)*" autocomplete="tel" required pattern="[0-9+ ]{9,15}">', "Ingresa un celular válido")}
          ${campo('<label class="solo-lectores" for="iv-correo">Correo</label><input id="iv-correo" name="email" type="email" placeholder="Correo electrónico*" autocomplete="email" required>', "Ingresa un correo válido")}
          <input class="trampa" name="sitio_web" tabindex="-1" autocomplete="off" aria-hidden="true">
          <label class="check"><input type="checkbox" name="acepta" required> <span>Acepto el uso de mis datos y las condiciones del taller.</span></label>
          <button class="boton boton-rojo" type="submit" data-iv-pagar>Pagar</button>
          <button class="iv-volver" type="button" data-iv-atras>← Cambiar de horario</button>
          <p class="pago-nota">${CANDADO} Pago seguro con Mercado Pago: tarjeta o Yape. Tu cupo queda apartado 15 minutos mientras pagas.</p>
          <div class="form-estado mal oculto" role="alert"></div>
        </form>
      </div>`;

    const raiz = $(".iv", lugar);
    const sel = $("#iv-grado", raiz), cont = $(".iv-lista", raiz), seguir = $("[data-iv-siguiente]", raiz);
    const form = $('form[data-iv-paso="2"]', raiz);
    let elegido = null, ng = null;

    const pasoIV = (n) => {
      $('[data-iv-paso="1"]', raiz).hidden = n !== 1;
      form.hidden = n !== 2;
      $$("[data-iv-ind]", raiz).forEach((s) => s.classList.toggle("activo", Number(s.dataset.ivInd) === n));
      raiz.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const pintarLista = () => {
      elegido = null; seguir.disabled = true;
      sel.closest(".campo").classList.remove("error");
      if (!sel.value) { cont.innerHTML = ""; return; }
      ng = nivelGrado(C.grados.indexOf(sel.value));
      const aptos = talleres.filter((t) => t.nivel === ng.nivel && (!t.grados.length || t.grados.includes(ng.grado)));
      if (!aptos.length) {
        cont.innerHTML = `<p class="iv-vacio">Por ahora no hay grupos abiertos para ese grado. <a href="${linkWhatsapp(`Hola, quiero inscribir a mi hijo(a) de ${sel.value} en matLab Verano.`)}" data-medir="whatsapp" target="_blank" rel="noopener">Escríbenos por WhatsApp</a> y te avisamos.</p>`;
        return;
      }
      const tipos = [...new Set(aptos.map((t) => t.tipo))];
      cont.innerHTML = tipos.map((tipo) => {
        const grupo = aptos.filter((t) => t.tipo === tipo);
        const g0 = grupo[0];
        const porSemana = g0.dias.length > 1 ? `${g0.dias.length} por semana` : "1 por semana";
        return `<fieldset class="iv-grupo"><legend>${esc(tipo)} <small>${g0.clases} clases · ${porSemana} · S/ ${esc(g0.precio)}</small></legend>
          ${grupo.map((t) => {
            const lleno = t.cupos <= 0;
            const cupo = lleno ? "Sin cupo por ahora" : t.cupos <= 3 ? `¡Quedan ${t.cupos}!` : `${t.cupos} cupos`;
            return `<label class="iv-opcion${lleno ? " lleno" : ""}">
              <input type="radio" name="iv-taller" value="${t.id}" ${lleno ? "disabled" : ""}>
              <span class="iv-hora"><b>${esc(t.dias.map((d) => DIA_CORTO[d] || d).join(" y "))}</b> <span class="iv-reloj">${esc(t.hora)}</span></span>
              <span class="iv-info">Inicia el ${esc(fechaLarga(t.inicio))}${t.precio !== g0.precio ? ` · S/ ${esc(t.precio)}` : ""}</span>
              <span class="iv-cupos${!lleno && t.cupos <= 3 ? " pocos" : ""}">${cupo}</span>
            </label>`;
          }).join("")}
        </fieldset>`;
      }).join("");
    };
    sel.addEventListener("change", pintarLista);
    cont.addEventListener("change", (e) => {
      if (e.target.name !== "iv-taller") return;
      elegido = talleres.find((t) => String(t.id) === e.target.value);
      seguir.disabled = !elegido;
    });
    seguir.addEventListener("click", () => {
      if (!elegido) return;
      $(".iv-elegido", form).innerHTML = `<span class="iv-tipo">${esc(elegido.tipo)} · ${esc(sel.value)}</span>
        <strong>${esc(elegido.dias.join(" y "))} · ${esc(elegido.hora)}</strong>
        <span>${elegido.clases} clases · inicia el ${esc(fechaLarga(elegido.inicio))}</span>
        <span class="iv-precio">${soles(elegido.precio)}</span>`;
      $("[data-iv-pagar]", form).textContent = `Pagar ${soles(elegido.precio)} e inscribir`;
      pasoIV(2);
    });
    $("[data-iv-atras]", form).addEventListener("click", () => pasoIV(1));
    $$("input", form).forEach((el) => el.addEventListener("input", () => el.closest(".campo")?.classList.remove("error")));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if ($(".trampa", form).value || !elegido) return;
      if (!validar(form)) return;
      const fd = new FormData(form);
      const boton = $("[data-iv-pagar]", form), texto = boton.textContent, aviso = $(".form-estado", form);
      boton.disabled = true; boton.textContent = "Apartando tu cupo…"; aviso.classList.add("oculto");
      try {
        const r = await fetch("/.netlify/functions/verano-inscribir", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            taller_id: elegido.id, nivel: ng.nivel, grado: ng.grado,
            alumno_nombre: fd.get("alumno_nombre"), apoderado: fd.get("apoderado"), telefono: fd.get("telefono"), email: fd.get("email"),
            estilo: document.body.classList.contains("pa") ? "c" : "d",
          }),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.url) throw Object.assign(new Error(d.error || "No se pudo iniciar el pago."), { motivo: d.motivo });
        medir("InitiateCheckout", { programa: "Mateverano", valor: elegido.precio });
        location.href = d.url;
      } catch (err) {
        boton.disabled = false; boton.textContent = texto;
        aviso.classList.remove("oculto");
        aviso.innerHTML = `${esc(err.message)}<br><a class="boton boton-verde" href="${linkWhatsapp(`Hola, quiero inscribir a ${fd.get("alumno_nombre")} en ${elegido.tipo} (${elegido.dias.join(" y ")} ${elegido.hora}).`)}" data-medir="whatsapp" target="_blank" rel="noopener">Inscribir por WhatsApp</a>`;
        if (err.motivo === "SIN_CUPO" || err.motivo === "NO_DISPONIBLE") {
          elegido.cupos = 0; pintarLista(); setTimeout(() => pasoIV(1), 2500);
        }
      }
    });
  }

  /* Pantalla de resultado (/inscripcion/ y /opcion-a/inscripcion/) */
  async function pintarResultadoInscripcion() {
    const lugar = $("#resultado-inscripcion");
    if (!lugar) return;
    const q = new URLSearchParams(location.search);
    const id = q.get("id") || "";
    const enC = document.body.classList.contains("pa");
    const volver = enC ? "/opcion-a/mateverano/" : "/programas/talleres-grupales/mateverano/";
    const caja = (clase, titulo, texto, extra = "") => {
      lugar.innerHTML = `<div class="pago-resultado ${clase}"><div class="pago-icono" aria-hidden="true">${clase === "ok" ? "✓" : clase === "espera" ? "…" : "!"}</div><h1>${titulo}</h1><p>${texto}</p>${extra}</div>`;
    };
    const wa = (t) => `<a class="boton boton-verde" href="${linkWhatsapp(t)}" data-medir="whatsapp" target="_blank" rel="noopener">Escribir por WhatsApp</a>`;
    caja("espera", "Confirmando tu pago…", "Esto toma unos segundos. No cierres esta página.");

    const extra = new URLSearchParams();
    ["payment_id", "collection_id"].forEach((k) => q.get(k) && extra.set(k, q.get(k)));
    let e = null;
    for (let intento = 0; intento < 12; intento++) {
      try {
        const r = await fetch(`/.netlify/functions/verano-estado?id=${encodeURIComponent(id)}&${extra}`);
        if (r.ok) e = await r.json();
      } catch (x) { /* reintenta */ }
      if (e && e.estado !== "separado") break;
      if (q.get("status") === "rejected" || q.get("collection_status") === "rejected") break;
      await new Promise((ok) => setTimeout(ok, 2500));
    }
    const datos = e ? `<dl class="pago-datos"><dt>Alumno</dt><dd>${esc(e.alumno)}</dd><dt>Taller</dt><dd>${esc(e.taller)}</dd><dt>Horario</dt><dd>${esc(e.dias)} · ${esc(e.hora)}</dd><dt>Inicio</dt><dd>${esc(e.inicio)} · ${esc(e.clases)} clases</dd><dt>Importe</dt><dd>${soles(e.monto)} (PEN)</dd><dt>N.° de inscripción</dt><dd>${esc(e.pedido)}</dd></dl>` : "";
    if (e?.estado === "pagado") {
      caja("ok", "¡Inscripción confirmada!", `${esc(e.alumno)} ya tiene su cupo. Te escribiremos por WhatsApp con el enlace de la clase antes del inicio. Guarda esta pantalla como constancia.`,
        `${datos}<div class="pago-botones">${wa(`Hola, inscribí a ${e.alumno} en ${e.taller} (${e.dias} ${e.hora}). N.° ${e.pedido}.`)}</div>`);
      medir("Purchase", { value: Number(e.monto) || 0, currency: "PEN", transaction_id: e.pedido });
    } else if (e?.estado === "reembolsado" || e?.estado === "sin_cupo" || e?.estado === "ya_inscrito") {
      caja("mal", e.estado === "ya_inscrito" ? "Ya estaba inscrito" : "El grupo se llenó", "Te devolvimos el pago completo automáticamente; lo verás en tu tarjeta o Yape en unos días. Elige otro horario o escríbenos.",
        `<div class="pago-botones"><a class="boton boton-rojo" href="${volver}">Elegir otro horario</a>${wa("Hola, mi pago de Mateverano fue devuelto porque el grupo se llenó. ¿Qué otro horario tienen?")}</div>`);
    } else if (e?.estado === "separado") {
      const rechazado = q.get("status") === "rejected" || q.get("collection_status") === "rejected";
      caja(rechazado ? "mal" : "espera", rechazado ? "El pago no se completó" : "Aún estamos confirmando tu pago",
        rechazado ? "No se realizó ningún cargo. Tu cupo sigue apartado por unos minutos: puedes intentar de nuevo." : "Si ya pagaste, en unos minutos te llegará la confirmación. Si tienes dudas, escríbenos.",
        `<div class="pago-botones"><a class="boton boton-rojo" href="${volver}">Volver a intentar</a>${wa(`Hola, tuve un problema al pagar Mateverano. N.° ${e.pedido}.`)}</div>`);
    } else {
      caja("mal", "El tiempo para pagar terminó", "El cupo apartado se liberó y no se realizó ningún cargo. Puedes volver a elegir el horario.",
        `<div class="pago-botones"><a class="boton boton-rojo" href="${volver}">Volver a Mateverano</a>${wa("Hola, quiero inscribir a mi hijo(a) en Mateverano.")}</div>`);
    }
  }

  function activarFormulario(form, programaObj) {
    // horarios dependientes (talleres grupales)
    const frec = $('[name="frecuencia"]', form);
    if (frec) frec.addEventListener("change", () => {
      const sel = $('[name="horario"]', form);
      const lista = C.horariosGrupales[frec.value] || [];
      sel.innerHTML = opciones(lista, lista.length ? "Horario de interés*" : "Horario de interés* (elige frecuencia)");
      sel.disabled = !lista.length;
    });
    $$("input, select", form).forEach((el) => el.addEventListener("input", () => el.closest(".campo")?.classList.remove("error")));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if ($(".trampa", form).value) return; // robot
      if (!validar(form)) return;
      const fd = new FormData(form);
      const datos = {
        nombre: fd.get("nombre")?.trim(),
        apellido: fd.get("apellido")?.trim() || null,
        celular: fd.get("celular")?.trim(),
        correo: fd.get("correo")?.trim() || null,
        programa: fd.get("programa") || form.dataset.programa || null,
        grado: fd.get("grado") || null,
        frecuencia: fd.get("frecuencia") || null,
        horario: fd.get("horario") || null,
        servicio: fd.get("servicio") || null,
        pagina: location.pathname,
        utm_source: UTM.utm_source || null, utm_medium: UTM.utm_medium || null, utm_campaign: UTM.utm_campaign || null,
        acepta: true,
      };
      const boton = $('button[type="submit"]', form);
      const estado = $(".form-estado", form);
      boton.disabled = true; boton.textContent = "Enviando…";
      const ok = await enviarDatos("leads", "contacto", datos);
      boton.disabled = false; boton.textContent = "Enviar";
      estado.classList.remove("oculto", "ok", "mal");
      const textoWa = programaObj?.whatsapp_mensaje || C.mensajes.reservar;
      if (ok) {
        estado.classList.add("ok");
        const P = form.dataset.tipo === "verano" ? await cargarPagos() : null;
        const clave = P && Object.keys(P.productos || {}).find((k) => P.productos[k].curso === datos.servicio);
        const pago = clave ? await bloquePago(clave) : null;
        if (pago) {
          const waPago = `Hola, me inscribí en la web a Mateverano: ${datos.servicio} (${datos.grado}). Nombre: ${datos.nombre}.` + (pago.modo === "link" ? " Ya realicé el pago, adjunto mi comprobante." : " ¿Puedo pagar por otro medio?");
          estado.innerHTML = `<strong>¡Listo, ${esc(datos.nombre.split(" ")[0])}! Recibimos tu inscripción.</strong>${pago.html}<a class="boton boton-verde" href="${linkWhatsapp(waPago)}" data-medir="whatsapp" target="_blank" rel="noopener">${pago.modo === "link" ? "Enviar comprobante por WhatsApp" : "¿Otro medio de pago? Escríbenos"}</a>`;
          activarPago(estado, { nombre: datos.nombre, correo: datos.correo, celular: datos.celular, detalle: `Mateverano · ${datos.servicio} · ${datos.grado} · Cel. ${datos.celular}` });
        } else {
          estado.innerHTML = `<strong>¡Gracias, ${esc(datos.nombre.split(" ")[0])}!</strong><br>Una asesora te escribirá muy pronto.<br><a class="boton boton-verde" href="${linkWhatsapp(textoWa)}" data-medir="whatsapp" target="_blank" rel="noopener">¿Apurado? Escríbenos ya</a>`;
        }
        $$(".campo, .check, button[type=submit]", form).forEach((el) => el.classList.add("oculto"));
        medir("Lead", { programa: datos.programa || datos.servicio || "", pagina: datos.pagina });
      } else {
        estado.classList.add("mal");
        estado.innerHTML = `No pudimos enviar tus datos. Por favor escríbenos por WhatsApp.<br><a class="boton boton-verde" href="${linkWhatsapp(textoWa)}" data-medir="whatsapp" target="_blank" rel="noopener">Abrir WhatsApp</a>`;
      }
    });
  }

  async function pintarFormularios() {
    for (const lugar of $$("[data-formulario]")) {
      const tipo = lugar.dataset.formulario;
      const prog = lugar.dataset.programa ? (await programas()).find((p) => p.slug === lugar.dataset.programa) : null;
      lugar.innerHTML = await htmlFormulario(tipo, prog?.nombre, prog);
      activarFormulario($("form", lugar), prog);
    }
  }

  /* ------------------------------------------------------------------
     PÁGINA DE PROGRAMA (plantilla única)
     ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------
     PÁGINA DE PROGRAMA — PROPUESTA A (misma ficha de js/datos.js)
     ------------------------------------------------------------------ */
  async function pintarProgramaA() {
    const lugar = $("#programa-a");
    if (!lugar) return;
    const p = (await programas()).find((x) => x.slug === lugar.dataset.slug);
    if (!p) { lugar.innerHTML = '<section class="pa-seccion"><div class="pa-ancho"><h1>Programa no disponible</h1></div></section>'; return; }
    document.body.dataset.whatsapp = p.whatsapp_mensaje;
    const datos = p.datos || [];
    lugar.innerHTML = `
      <section class="pa-hero pa-hero-simple">
        <div class="pa-ancho pa-hero-in">
          <div class="pa-hero-texto">
            <p class="pa-eyebrow">${esc(p.etiqueta)} · 100% virtual</p>
            <h1>${esc(p.nombre)}</h1>
            <p class="pa-lead">${esc(p.descripcion)}</p>
            <div class="pa-hero-botones">
              <a class="pa-btn pa-btn-primario pa-btn-grande" href="#inscripcion">Quiero información <span aria-hidden="true">→</span></a>
              <a class="pa-btn pa-btn-borde pa-btn-grande" href="/opcion-a/reserva/?programa=${encodeURIComponent(p.slug)}">Reservar una clase</a>
            </div>
          </div>
          <div class="pa-hero-foto"><img src="${esc(p.foto_tarjeta || p.imagen)}" alt="Alumno del programa ${esc(p.nombre)}" width="720" height="480" fetchpriority="high"></div>
        </div>
      </section>
      ${datos.length ? `<section class="pa-datos-verano" aria-label="Detalles del programa"><div class="pa-ancho pa-datos-in" style="grid-template-columns:repeat(${Math.min(datos.length, 4)},1fr)">${datos.map((d) => `<div><b>${esc(d.texto)}</b></div>`).join("")}</div></section>` : ""}
      <section class="pa-seccion" id="inscripcion">
        <div class="pa-ancho pa-inscripcion">
          <div>
            <p class="pa-eyebrow">El programa</p>
            <h2 class="pa-h2">Qué incluye <span>${esc(p.nombre)}</span></h2>
            ${p.video_youtube ? htmlVideo(p.video_youtube, p.video_miniatura, `Ver video de ${p.nombre}`) : ""}
            ${p.beneficios?.length ? `<ul class="pa-lista-check pa-beneficios">${p.beneficios.map((b) => `<li>${esc(b.replace(/\.$/, ""))}</li>`).join("")}</ul>` : ""}
            ${p.libros?.length ? `<div class="pa-libros">${p.libros.map((l) => `<img src="${esc(l.imagen)}" alt="Libro ${esc(l.titulo)}" loading="lazy">`).join("")}<p>Basado en los libros ${p.libros.map((l) => `<em>${esc(l.titulo)}</em>`).join(" y ")}, de Marco Loret de Mola.</p></div>` : ""}
            <dl class="pa-specs"><div><dt>Para alumnos de</dt><dd>${esc(p.para_quien)}</dd></div><div><dt>Disponibilidad</dt><dd>${esc(p.disponibilidad)}</dd></div></dl>
          </div>
          <div class="pa-lateral">
            <div class="caja-form pa-form">
              <h2>Te contactamos</h2>
              <p>Déjanos tus datos y una asesora te escribe hoy.</p>
              <div data-formulario="${esc(p.formulario)}" data-programa="${esc(p.slug)}"></div>
            </div>
            <p class="pa-o-wa">¿Prefieres WhatsApp? <a data-whatsapp-texto="${esc(p.whatsapp_mensaje)}">Escríbenos aquí</a></p>
          </div>
        </div>
      </section>`;
    activarEnlacesWhatsapp(lugar);
  }

  async function pintarPrograma() {
    const lugar = $("#programa");
    if (!lugar) return;
    const p = (await programas()).find((x) => x.slug === lugar.dataset.slug);
    if (!p) { lugar.innerHTML = '<div class="contenedor seccion pagina-simple"><h1 class="titulo">Programa no disponible</h1><p>Escríbenos por WhatsApp y te contamos.</p></div>'; return; }
    document.body.dataset.whatsapp = p.whatsapp_mensaje;
    const datos = p.datos || [];
    lugar.innerHTML = `
      <section class="hero-programa">
        <div class="contenedor">
          <div class="texto">
            <span class="etiqueta">${esc(p.etiqueta)}</span>
            <h1>${esc(p.nombre)}</h1>
            <p>${esc(p.descripcion)}</p>
            <a class="boton boton-rojo" href="/reserva-tu-clase/?programa=${encodeURIComponent(p.slug)}">📅 ¡Reserva tu clase!</a>
          </div>
          <div class="imagen"><img src="${esc(p.imagen)}" alt="Alumno de ${esc(p.nombre)}" width="700" height="964" fetchpriority="high"></div>
        </div>
      </section>
      ${datos.length ? `<div class="barra-datos" style="--n:${datos.length}">${datos.map((d) => `<div class="dato">${icono(d.icono)}<span>${esc(d.texto)}</span></div>`).join("")}</div>` : ""}
      <section class="seccion cuadricula">
        <div class="contenedor cuerpo-programa">
          <div class="principal">
            <p class="frase">El aprendizaje se convierte en un emocionante viaje compartido.<br>¡Despierta la magia de los números con su <span class="amarillo">compañero de clase</span>!</p>
            ${p.video_youtube ? htmlVideo(p.video_youtube, p.video_miniatura, `Ver video de ${p.nombre}`) : ""}
            ${p.beneficios?.length ? `<ul class="checks chicos beneficios">${p.beneficios.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
            ${p.cursos?.length ? `<h2 class="cursos-titulo">¡Nuestros cursos!</h2><div class="cursos">${p.cursos.map((c) => `<article class="curso"><h3>${esc(c.titulo)}</h3><p>${esc(c.texto)}</p></article>`).join("")}</div>` : ""}
            ${p.libros?.length ? `<div class="libros"><div class="portadas">${p.libros.map((l) => `<img src="${esc(l.imagen)}" alt="Libro ${esc(l.titulo)}" loading="lazy">`).join("")}</div>
              <p>Programa desarrollado a partir de los libros ${p.libros.map((l) => `<strong>“${esc(l.titulo)}”</strong>`).join(" y ")} de Marco Loret de Mola.</p></div>` : ""}
            <div class="especificaciones">
              <h3>Especificaciones</h3>
              <div class="items">
                <div class="item">${icono("colegio")}<span>Para alumnos de<br><strong>${esc(p.para_quien)}</strong></span></div>
                <div class="item">${icono("reloj")}<span>Disponibilidad para<br><strong>${esc(p.disponibilidad)}</strong></span></div>
              </div>
            </div>
          </div>
          <aside class="lateral" id="reservar">
            <div class="caja-form">
              <h2>¡TE <span class="amarillo">CONTACTAMOS!</span></h2>
              <p>Déjanos tus datos para que una asesora se comunique contigo.</p>
              <div data-formulario="${esc(p.formulario)}" data-programa="${esc(p.slug)}"></div>
            </div>
            <div class="o-whatsapp"><p>O escríbenos directo al WhatsApp 👇</p>
              <a class="boton boton-verde" data-whatsapp-texto="${esc(p.whatsapp_mensaje)}">¡Quiero reservar ahora!</a></div>
          </aside>
        </div>
      </section>`;
    activarEnlacesWhatsapp(lugar);
  }

  /* ------------------------------------------------------------------
     EQUIPO (Nosotros) — cinta animada
     ------------------------------------------------------------------ */
  async function pintarEquipo() {
    const lugar = $("#equipo");
    if (!lugar) return;
    const excluir = (lugar.dataset.excluir || "").split(",").filter(Boolean); // ej. data-excluir="direccion"
    const equipo = (await leerTabla("equipo")).filter((x) => !excluir.includes(x.grupo));
    const tarjeta = (x, copia) => `
      <figure class="persona"${copia ? ' aria-hidden="true"' : ""}>
        <img src="${esc(x.foto)}" alt="${copia ? "" : esc(x.nombre)}" width="190" height="190" loading="lazy">
        <h3>${esc(x.nombre)}</h3>${x.cargo ? `<p>${esc(x.cargo)}</p>` : ""}
      </figure>`;
    // Se duplica la lista para que la cinta sea infinita.
    lugar.innerHTML = `<div class="equipo-pista" style="--duracion:${Math.max(20, equipo.length * 4)}s">${equipo.map((x) => tarjeta(x)).join("")}${equipo.map((x) => tarjeta(x, true)).join("")}</div>`;
  }

  /* ------------------------------------------------------------------
     CLASES S.O.S. — reserva en 2 pasos
     ------------------------------------------------------------------ */
  function pintarReservaSOS() {
    const lugar = $("#reserva-sos");
    if (!lugar) return;
    const S = C.sos;
    const dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
    lugar.innerHTML = `
      <div class="pasos-form"><span class="activo" data-paso-ind="1"><b>1</b> Datos</span><span data-paso-ind="2"><b>2</b> Confirmación</span></div>
      <form class="formulario" novalidate>
        <div data-paso="1">
          <div class="aviso-mediodia">Toda reserva de clase hecha después del mediodía se programa para el día siguiente.</div>
          ${campo('<label class="solo-lectores" for="s-apoderado">Nombres y apellidos del apoderado</label><input id="s-apoderado" name="apoderado" placeholder="Nombres y apellidos (apoderado)*" autocomplete="name" required>')}
          ${campo('<label class="solo-lectores" for="s-correo">Correo</label><input id="s-correo" name="correo" type="email" placeholder="Correo electrónico*" autocomplete="email" required>', "Ingresa un correo válido")}
          ${campo('<label class="solo-lectores" for="s-celular">Celular</label><input id="s-celular" name="celular" type="tel" inputmode="tel" placeholder="Celular de contacto*" autocomplete="tel" required pattern="[0-9+ ]{9,15}">', "Ingresa un celular válido")}
          ${campo('<label class="solo-lectores" for="s-estudiante">Nombre del estudiante</label><input id="s-estudiante" name="estudiante" placeholder="Nombre del estudiante*" required>')}
          ${campo(`<label class="solo-lectores" for="s-grado">Grado</label><select id="s-grado" name="grado" required>${opciones(C.grados, "Grado del estudiante*")}</select>`, "Elige el grado")}
          ${campo(`<label class="solo-lectores" for="s-dia">Día</label><select id="s-dia" name="dia" required>${opciones(dias, "Día de la clase*")}</select>`, "Elige el día")}
          ${campo(`<label class="solo-lectores" for="s-horas">Horas</label><select id="s-horas" name="horas" required>${`<option value="">¿Cuántas horas?*</option>` + S.precios.map((p) => `<option value="${p.horas}">${esc(p.etiqueta)} (S/ ${p.precio})</option>`).join("")}</select>`, "Elige la cantidad de horas")}
          ${campo('<label class="solo-lectores" for="s-rango">Rango de horas</label><select id="s-rango" name="rango" required disabled><option value="">Rango de horas* (elige día y horas)</option></select>', "Elige el rango de horas")}
          <input class="trampa" name="sitio_web" tabindex="-1" autocomplete="off" aria-hidden="true">
          <label class="check"><input type="checkbox" name="acepta" required> <span>Acepto el uso de mis datos para que matLab me contacte.</span></label>
          <button class="boton boton-rojo" type="button" data-siguiente>Siguiente</button>
        </div>
        <div data-paso="2" class="oculto">
          <div class="resumen"></div>
          <div class="dos-botones"><button class="boton boton-blanco" type="button" data-atras>Retroceder</button><button class="boton boton-rojo" type="submit">Confirmar reserva</button></div>
        </div>
        <div class="form-estado oculto" role="status" aria-live="polite"></div>
      </form>`;

    const form = $("form", lugar);
    const dia = $('[name="dia"]', form), horas = $('[name="horas"]', form), rango = $('[name="rango"]', form);
    const actualizarRangos = () => {
      const finde = ["Sábado", "Domingo"].includes(dia.value);
      const lista = dia.value && horas.value ? (finde ? S.rangos.finDeSemana : S.rangos.semana)[horas.value] || [] : [];
      rango.innerHTML = opciones(lista, lista.length ? "Rango de horas*" : "Rango de horas* (elige día y horas)");
      rango.disabled = !lista.length;
    };
    dia.addEventListener("change", actualizarRangos); horas.addEventListener("change", actualizarRangos);
    $$("input, select", form).forEach((el) => el.addEventListener("input", () => el.closest(".campo")?.classList.remove("error")));

    const paso = (n) => {
      $$("[data-paso]", form).forEach((d) => d.classList.toggle("oculto", d.dataset.paso !== String(n)));
      $$("[data-paso-ind]", lugar).forEach((d) => d.classList.toggle("activo", d.dataset.pasoInd === String(n)));
      lugar.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    let reserva;
    $("[data-siguiente]", form).addEventListener("click", () => {
      if (!validar($('[data-paso="1"]', form))) return;
      const fd = new FormData(form);
      const precio = S.precios.find((p) => String(p.horas) === fd.get("horas"));
      reserva = {
        apoderado: fd.get("apoderado").trim(), correo: fd.get("correo").trim(), celular: fd.get("celular").trim(),
        estudiante: fd.get("estudiante").trim(), grado: fd.get("grado"), dia: fd.get("dia"),
        horas: Number(fd.get("horas")), rango: fd.get("rango"), total: precio.precio, estado: "pendiente",
        pagina: location.pathname, utm_source: UTM.utm_source || null, utm_medium: UTM.utm_medium || null, utm_campaign: UTM.utm_campaign || null,
      };
      $(".resumen", form).innerHTML = `<strong>¡Este es el resumen de tu reserva!</strong><dl style="margin-top:.8rem">
        <dt>Apoderado</dt><dd>${esc(reserva.apoderado)}</dd><dt>Estudiante</dt><dd>${esc(reserva.estudiante)}</dd>
        <dt>Grado</dt><dd>${esc(reserva.grado)}</dd><dt>Día</dt><dd>${esc(reserva.dia)}</dd>
        <dt>Horario</dt><dd>${esc(reserva.rango)} (${reserva.horas} h)</dd><dt>Celular</dt><dd>${esc(reserva.celular)}</dd></dl>
        <div class="total">Total: S/ ${reserva.total}</div>`;
      paso(2);
    });
    $("[data-atras]", form).addEventListener("click", () => paso(1));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if ($(".trampa", form).value || !reserva) return;
      const boton = $('button[type="submit"]', form);
      boton.disabled = true; boton.textContent = "Enviando…";
      const ok = await enviarDatos("reservas_sos", "reserva-sos", reserva);
      boton.disabled = false; boton.textContent = "Confirmar reserva";
      const textoWa = `Hola, acabo de reservar una Clase S.O.S. 🚨 en la web:\n• Estudiante: ${reserva.estudiante} (${reserva.grado})\n• Día: ${reserva.dia}, ${reserva.rango} (${reserva.horas} h)\n• Total: S/ ${reserva.total}\n• Apoderado: ${reserva.apoderado}\n¿Cómo realizo el pago?`;
      const estado = $(".form-estado", form);
      estado.classList.remove("oculto", "ok", "mal");
      if (ok) {
        $('[data-paso="2"]', form).classList.add("oculto");
        estado.classList.add("ok");
        const pago = await bloquePago(`sos-${reserva.horas}h`);
        if (pago) {
          const waPago = textoWa.replace("¿Cómo realizo el pago?", pago.modo === "link" ? "Ya realicé el pago, adjunto mi comprobante." : "¿Puedo pagar por otro medio?");
          estado.innerHTML = `<strong>¡Reserva registrada!</strong>${pago.html}<a class="boton boton-verde" href="${linkWhatsapp(waPago)}" data-medir="whatsapp" target="_blank" rel="noopener">${pago.modo === "link" ? "Enviar comprobante por WhatsApp" : "¿Otro medio de pago? Escríbenos"}</a>`;
          activarPago(estado, { nombre: reserva.apoderado, correo: reserva.correo, celular: reserva.celular, detalle: `S.O.S. · ${reserva.estudiante} (${reserva.grado}) · ${reserva.dia} ${reserva.rango} · Cel. ${reserva.celular}` });
        } else {
          estado.innerHTML = `<strong>¡Reserva registrada!</strong><br>Último paso: envíanos el resumen por WhatsApp y una asesora te confirma el horario y te indica cómo pagar.<br><a class="boton boton-verde" href="${linkWhatsapp(textoWa)}" data-medir="whatsapp" target="_blank" rel="noopener">Enviar por WhatsApp</a>`;
        }
        medir("Lead", { programa: "Clase S.O.S.", valor: reserva.total, pagina: location.pathname });
      } else {
        estado.classList.add("mal");
        estado.innerHTML = `No pudimos registrar la reserva, pero puedes enviarla directo por WhatsApp.<br><a class="boton boton-verde" href="${linkWhatsapp(textoWa)}" data-medir="whatsapp" target="_blank" rel="noopener">Enviar por WhatsApp</a>`;
      }
    });
  }

  /* ------------------------------------------------------------------
     RESERVA TU CLASE — grado + condición -> calendario -> confirmar
     ------------------------------------------------------------------ */
  async function pintarReservaClase() {
    const lugar = $("#reserva-clase");
    if (!lugar) return;
    const R = C.reservas;
    const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
    const DIAS_C = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    const pad = (n) => String(n).padStart(2, "0");
    const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const corta = (d) => `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
    // "Ahora" en hora de Lima, aunque el papá esté en otro país.
    const ahora = () => new Date(new Date().toLocaleString("en-US", { timeZone: R.zonaHoraria }));
    const lunes = () => { const d = ahora(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
    const diaDe = (sem, i) => { const d = lunes(); d.setDate(d.getDate() + sem * 7 + i); return d; };

    const progs = await programas();
    const progParam = new URLSearchParams(location.search).get("programa");
    const programa = progs.find((p) => p.slug === progParam) || null;
    const st = { grado: "", nivel: "", condicion: "", semana: 0, elegido: null, diaMovil: null, ocupados: {}, dispo: null };

    /* Disponibilidad: Supabase (tabla "disponibilidad") o config.js */
    async function cargarDisponibilidad() {
      if (st.dispo) return;
      st.dispo = R.disponibilidad;
      st.cupos = { ...R.cupos };
      if (!supabaseActivo) return;
      try {
        const r = await fetch(`${C.supabaseUrl}/rest/v1/disponibilidad?select=nivel,dia_semana,hora,cupos&activo=eq.true`, { headers: { apikey: C.supabaseAnonKey, Authorization: `Bearer ${C.supabaseAnonKey}` } });
        if (!r.ok) throw new Error(r.status);
        const filas = await r.json();
        if (!filas.length) return;
        const d = { primaria: {}, secundaria: {} }; const cupos = {};
        filas.forEach((f) => { (d[f.nivel][f.dia_semana] ||= []).push(f.hora); cupos[`${f.nivel}|${f.dia_semana}|${f.hora}`] = f.cupos; });
        Object.values(d).forEach((n) => Object.values(n).forEach((l) => l.sort((a, b) => a - b)));
        st.dispo = d; st.cuposDetalle = cupos;
      } catch (e) { console.warn("No se pudo leer la disponibilidad de Supabase, uso config.js", e); }
    }
    async function cargarOcupados() {
      st.ocupados = {};
      if (!supabaseActivo) return;
      try {
        const r = await fetch(`${C.supabaseUrl}/rest/v1/rpc/horarios_ocupados`, {
          method: "POST", headers: { apikey: C.supabaseAnonKey, Authorization: `Bearer ${C.supabaseAnonKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ desde: iso(diaDe(st.semana, 0)), hasta: iso(diaDe(st.semana, 6)) }),
        });
        if (!r.ok) throw new Error(r.status);
        (await r.json()).forEach((f) => { st.ocupados[`${f.nivel}|${f.fecha}|${f.hora}`] = f.total; });
      } catch (e) { console.warn("No se pudieron leer los horarios ocupados", e); }
    }
    const cuposDe = (i, hora) => st.cuposDetalle?.[`${st.nivel}|${i}|${hora}`] ?? st.cupos[st.nivel] ?? 1;

    function horariosDelDia(i) {
      const fecha = diaDe(st.semana, i);
      const limite = ahora(); limite.setHours(limite.getHours() + R.anticipacionHoras);
      return (st.dispo[st.nivel][i] || []).map((hora) => {
        const inicio = new Date(fecha); inicio.setHours(hora, 0, 0, 0);
        const usados = st.ocupados[`${st.nivel}|${iso(fecha)}|${hora}`] || 0;
        const estado = inicio < limite ? "pasado" : usados >= cuposDe(i, hora) ? "ocupado" : "libre";
        return { fecha, hora, estado, id: `${iso(fecha)}|${hora}` };
      }).filter((s) => s.estado !== "pasado");
    }

    const condiciones = R.condiciones.map((c, i) => `
      <label class="chip-opcion" for="rc-cond-${i}"><input type="radio" name="condicion" id="rc-cond-${i}" value="${esc(c.valor)}"${i ? "" : " checked"}>
        <span><strong>${esc(c.valor)}</strong><small>${esc(c.detalle)}</small></span></label>`).join("");

    lugar.innerHTML = `
      <ol class="rc-pasos" aria-label="Pasos de la reserva">
        <li data-p="1" class="activo"><span>1</span>Alumno</li><li data-p="2"><span>2</span>Horario</li><li data-p="3"><span>3</span>Confirmar</li>
      </ol>

      <section class="rc-tarjeta" id="rc-paso1">
        <h2>Sobre el alumno</h2>
        <p class="rc-ayuda">${programa ? `Reserva para <strong>${esc(programa.nombre)}</strong>. ` : ""}Con esto te mostramos solo los horarios de los profesores de su nivel.</p>
        <div class="rc-preguntas">
          ${campo(`<label class="rc-etq" for="rc-grado">Grado del alumno</label><select id="rc-grado" required>${opciones(C.grados, "Elige el grado")}</select>`, "Elige el grado para ver los horarios")}
          <fieldset class="rc-fieldset"><legend class="rc-etq">Condición del alumno</legend><div class="chips-opcion">${condiciones}</div></fieldset>
        </div>
        <div class="rc-acciones"><span></span><button class="boton boton-rojo" type="button" id="rc-ir2">Ver horarios disponibles →</button></div>
      </section>

      <section class="rc-tarjeta" id="rc-paso2" hidden>
        <div class="rc-cal-top">
          <div><h2>Elige un horario</h2><div class="rc-filtro">Horarios para <span class="rc-etiqueta" id="rc-et-grado"></span><span class="rc-etiqueta" id="rc-et-cond"></span> · Hora de Lima (Perú)</div></div>
          <div class="rc-semana">
            <button class="rc-icono" type="button" id="rc-ant" aria-label="Semana anterior">‹</button>
            <strong id="rc-rango"></strong>
            <button class="rc-icono" type="button" id="rc-sig" aria-label="Semana siguiente">›</button>
            <button class="rc-link" type="button" id="rc-hoy">Semana actual</button>
          </div>
        </div>
        <p class="rc-desliza">Desliza la tabla hacia los lados para ver toda la semana →</p>
        <div class="rc-cal-scroll"><div class="rc-cal" id="rc-cal"></div></div>
        <div class="rc-movil"><div class="rc-tabs" id="rc-tabs"></div><div class="rc-lista" id="rc-lista"></div></div>
        <div class="rc-leyenda"><span><i class="rc-libre-i"></i>Disponible</span><span><i class="rc-ocupado-i"></i>Ocupado</span><span><i class="rc-elegido-i"></i>Tu elección</span></div>
        <div class="rc-seleccion" id="rc-seleccion" hidden><p id="rc-sel-texto"></p><button class="boton boton-rojo" type="button" id="rc-ir3">Continuar →</button></div>
        <div class="rc-acciones"><button class="boton boton-blanco" type="button" id="rc-volver1">← Cambiar grado</button></div>
      </section>

      <section class="rc-tarjeta" id="rc-paso3" hidden>
        <div id="rc-p3">
          <h2>Confirma tu reserva</h2>
          <p class="rc-ayuda">Último paso: déjanos tus datos para confirmar la clase.</p>
          <div class="rc-confirmar">
            <div class="rc-resumen"><dl id="rc-resumen"></dl></div>
            <form class="formulario" id="rc-form" novalidate>
              ${campo('<label class="rc-etq" for="rc-apoderado">Nombre del padre, madre o apoderado</label><input id="rc-apoderado" name="apoderado" autocomplete="name" required minlength="2">')}
              ${campo('<label class="rc-etq" for="rc-alumno">Nombre del alumno</label><input id="rc-alumno" name="alumno" required minlength="2">')}
              ${campo('<label class="rc-etq" for="rc-celular">Celular (WhatsApp)</label><input id="rc-celular" name="celular" type="tel" inputmode="tel" autocomplete="tel" required pattern="[0-9+ ]{9,15}">', "Ingresa un celular válido (9 dígitos)")}
              <input class="trampa" name="sitio_web" tabindex="-1" autocomplete="off" aria-hidden="true">
              <label class="check"><input type="checkbox" name="acepta" required> <span>Acepto el uso de mis datos para que matLab me contacte.</span></label>
              <div class="rc-acciones"><button class="boton boton-blanco" type="button" id="rc-volver2">← Otro horario</button><button class="boton boton-rojo" type="submit">Confirmar reserva</button></div>
              <div class="form-estado oculto" role="status" aria-live="polite"></div>
            </form>
          </div>
        </div>
        <div class="rc-listo" id="rc-listo" hidden></div>
      </section>`;

    const irPaso = (n) => {
      [1, 2, 3].forEach((p) => { $("#rc-paso" + p).hidden = p !== n; });
      $$(".rc-pasos li", lugar).forEach((li) => { const p = Number(li.dataset.p); li.classList.toggle("activo", p === n); li.classList.toggle("hecho", p < n); });
      $("#rc-paso" + n).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    };
    const textoClase = () => { const d = st.elegido.fecha; return `${DIAS[(d.getDay() + 6) % 7]} ${d.getDate()}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(st.elegido.hora)}:00 - ${pad(st.elegido.hora + 1)}:00`; };

    function bloque(s) {
      const rango = `${pad(s.hora)}:00 - ${pad(s.hora + 1)}:00`;
      const fila = s.hora - R.horaInicio + 1;
      if (s.estado === "ocupado") return `<div class="rc-bloque rc-ocupado" style="grid-row:${fila}"><b>${rango}</b>Ocupado</div>`;
      const el = st.elegido?.id === s.id;
      return `<button type="button" class="rc-bloque rc-libre${el ? " rc-elegido" : ""}" data-id="${s.id}" style="grid-row:${fila}" aria-pressed="${el}"
        aria-label="${DIAS[(s.fecha.getDay() + 6) % 7]} ${s.fecha.getDate()}, ${rango}, disponible"><b>${rango}</b>${el ? "Tu elección" : "Disponible"}</button>`;
    }

    async function pintarSemana() {
      $("#rc-cal").innerHTML = '<p class="rc-cargando">Cargando horarios…</p>';
      await cargarOcupados();
      const n = R.horaFin - R.horaInicio, hoy = ahora();
      $("#rc-rango").textContent = `${corta(diaDe(st.semana, 0))} – ${corta(diaDe(st.semana, 6))}`;
      $("#rc-ant").disabled = st.semana <= 0; $("#rc-sig").disabled = st.semana >= R.semanasAdelante; $("#rc-hoy").hidden = st.semana === 0;

      let html = '<div class="rc-cab"></div>';
      for (let i = 0; i < 7; i++) { const d = diaDe(st.semana, i); html += `<div class="rc-cab${iso(d) === iso(hoy) ? " rc-hoy" : ""}">${DIAS_C[i]}<b>${pad(d.getDate())}/${pad(d.getMonth() + 1)}</b></div>`; }
      html += `<div class="rc-horas" style="--n:${n}">${Array.from({ length: n }, (_, k) => `<div>${pad(R.horaInicio + k)}:00</div>`).join("")}</div>`;
      for (let i = 0; i < 7; i++) {
        const d = diaDe(st.semana, i);
        let linea = "";
        if (iso(d) === iso(hoy)) { const m = (hoy.getHours() - R.horaInicio) * 60 + hoy.getMinutes(); if (m > 0 && m < n * 60) linea = `<div class="rc-ahora" style="top:calc(${m / 60} * var(--rc-hora))"></div>`; }
        html += `<div class="rc-dia${(st.dispo[st.nivel][i] || []).length ? "" : " rc-cerrado"}" style="--n:${n}">${linea}${horariosDelDia(i).map(bloque).join("")}</div>`;
      }
      $("#rc-cal").innerHTML = html;

      const dias = Array.from({ length: 7 }, (_, i) => ({ i, d: diaDe(st.semana, i), libres: horariosDelDia(i).filter((s) => s.estado === "libre").length }));
      if (st.diaMovil === null || !dias[st.diaMovil].libres) st.diaMovil = (dias.find((x) => x.libres) || dias[0]).i;
      $("#rc-tabs").innerHTML = dias.map((x) => `<button type="button" data-dia="${x.i}" class="${x.i === st.diaMovil ? "activo" : ""}" aria-pressed="${x.i === st.diaMovil}"><small>${DIAS_C[x.i]}</small><b>${pad(x.d.getDate())}</b><em>${x.libres ? x.libres + " libres" : "—"}</em></button>`).join("");
      const slots = horariosDelDia(st.diaMovil);
      $("#rc-lista").innerHTML = slots.length ? slots.map(bloque).join("") : '<p class="rc-vacio">No hay clases este día. Prueba con otro.</p>';

      const sel = $("#rc-seleccion");
      if (st.elegido) { const d = st.elegido.fecha; $("#rc-sel-texto").innerHTML = `Elegiste <strong>${DIAS[(d.getDay() + 6) % 7]} ${d.getDate()}/${pad(d.getMonth() + 1)}, de ${pad(st.elegido.hora)}:00 a ${pad(st.elegido.hora + 1)}:00</strong>.`; sel.hidden = false; }
      else sel.hidden = true;
    }

    $("#rc-grado").addEventListener("change", () => $("#rc-grado").closest(".campo").classList.remove("error"));
    $("#rc-ir2").addEventListener("click", async () => {
      st.grado = $("#rc-grado").value;
      if (!st.grado) { $("#rc-grado").closest(".campo").classList.add("error"); $("#rc-grado").focus(); return; }
      st.nivel = /Primaria/i.test(st.grado) ? "primaria" : "secundaria";
      st.condicion = $('input[name="condicion"]:checked', lugar).value;
      st.semana = 0; st.elegido = null; st.diaMovil = null;
      $("#rc-et-grado").textContent = st.grado; $("#rc-et-cond").textContent = st.condicion;
      await cargarDisponibilidad();
      irPaso(2); pintarSemana();
    });
    $("#rc-volver1").addEventListener("click", () => irPaso(1));
    $("#rc-volver2").addEventListener("click", () => irPaso(2));
    $("#rc-ant").addEventListener("click", () => { st.semana--; st.diaMovil = null; pintarSemana(); });
    $("#rc-sig").addEventListener("click", () => { st.semana++; st.diaMovil = null; pintarSemana(); });
    $("#rc-hoy").addEventListener("click", () => { st.semana = 0; st.diaMovil = null; pintarSemana(); });
    lugar.addEventListener("click", (e) => {
      const b = e.target.closest(".rc-libre");
      if (b) { const [f, h] = b.dataset.id.split("|"); const [y, m, d] = f.split("-").map(Number); st.elegido = { id: b.dataset.id, fecha: new Date(y, m - 1, d), hora: Number(h) }; pintarSemana(); return; }
      const t = e.target.closest("[data-dia]");
      if (t) { st.diaMovil = Number(t.dataset.dia); pintarSemana(); }
    });
    $("#rc-ir3").addEventListener("click", () => {
      $("#rc-resumen").innerHTML = `${programa ? `<dt>Programa</dt><dd>${esc(programa.nombre)}</dd>` : ""}<dt>Grado</dt><dd>${esc(st.grado)}</dd><dt>Condición</dt><dd>${esc(st.condicion)}</dd><dt>Clase</dt><dd>${textoClase()}</dd><dt>Duración</dt><dd>50 minutos, virtual</dd>`;
      $("#rc-p3").hidden = false; $("#rc-listo").hidden = true;
      irPaso(3);
    });

    const form = $("#rc-form");
    $$("input", form).forEach((el) => el.addEventListener("input", () => el.closest(".campo")?.classList.remove("error")));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if ($(".trampa", form).value || !validar(form)) return;
      const fd = new FormData(form);
      const reserva = {
        fecha: st.elegido.id.split("|")[0], hora: st.elegido.hora, nivel: st.nivel, grado: st.grado, condicion: st.condicion,
        programa: programa?.nombre || null, apoderado: fd.get("apoderado").trim(), alumno: fd.get("alumno").trim(), celular: fd.get("celular").trim(),
        pagina: location.pathname, utm_source: UTM.utm_source || null, utm_medium: UTM.utm_medium || null, utm_campaign: UTM.utm_campaign || null,
      };
      const boton = $('button[type="submit"]', form), estado = $(".form-estado", form);
      boton.disabled = true; boton.textContent = "Reservando…";
      let ok = false, lleno = false;
      if (supabaseActivo) {
        try {
          const r = await fetch(`${C.supabaseUrl}/rest/v1/reservas_clase`, { method: "POST", headers: { apikey: C.supabaseAnonKey, Authorization: `Bearer ${C.supabaseAnonKey}`, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(reserva) });
          if (r.ok) ok = true; else { const t = await r.text(); lleno = /horario_lleno|horario_pasado|horario_no_disponible/.test(t); console.warn("Supabase", r.status, t); }
        } catch (err) { console.warn(err); }
      }
      if (!lleno && !enLocal) {
        const cuerpo = new URLSearchParams({ "form-name": "reserva-clase" });
        Object.entries(reserva).forEach(([k, v]) => cuerpo.append(k, v == null ? "" : String(v)));
        try { const r = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: cuerpo.toString() }); ok = ok || r.ok; } catch (err) { console.warn(err); }
      }
      if (!supabaseActivo && enLocal) { console.info("[modo prueba] Reserva:", reserva); ok = true; }
      boton.disabled = false; boton.textContent = "Confirmar reserva";

      if (lleno) {
        estado.className = "form-estado mal";
        estado.innerHTML = "Ese horario se acaba de ocupar. Por favor elige otro.";
        st.elegido = null; setTimeout(() => { irPaso(2); pintarSemana(); estado.className = "form-estado oculto"; }, 2200);
        return;
      }
      const textoWa = `Hola, reservé una clase desde la web 📅\n• Alumno: ${reserva.alumno} (${reserva.grado})\n• Condición: ${reserva.condicion}${reserva.programa ? `\n• Programa: ${reserva.programa}` : ""}\n• Clase: ${textoClase()}\n• Apoderado: ${reserva.apoderado}`;
      if (ok) {
        medir("Lead", { programa: reserva.programa || "Reserva de clase", pagina: location.pathname });
        $("#rc-p3").hidden = true;
        const listo = $("#rc-listo");
        listo.hidden = false;
        listo.innerHTML = `<div class="rc-check">✓</div><h2>¡Clase reservada!</h2>
          <p>Te esperamos el <strong>${textoClase()}</strong>.<br>Envíanos este mensaje por WhatsApp para que tu asesora te confirme y te pase el enlace de la clase.</p>
          <a class="boton boton-verde" href="${linkWhatsapp(textoWa)}" data-medir="whatsapp" target="_blank" rel="noopener">Enviar por WhatsApp</a>`;
      } else {
        estado.className = "form-estado mal";
        estado.innerHTML = `No pudimos registrar la reserva, pero puedes enviarla directo por WhatsApp.<br><a class="boton boton-verde" href="${linkWhatsapp(textoWa)}" data-medir="whatsapp" target="_blank" rel="noopener">Enviar por WhatsApp</a>`;
      }
    });
  }

  /* ------------------------------------------------------------------
     PORTADA EN CARRUSEL (Propuesta A)
     ------------------------------------------------------------------ */
  function activarPortadas() {
    const car = $(".pa-carrusel");
    if (!car) return;
    const slides = $$(".pa-slide", car), puntos = $$(".pa-puntos button", car);
    const ctrl = $(".pa-carrusel-ctrl", car);
    if (slides.length < 2) { if (ctrl) ctrl.hidden = true; return; }
    let actual = 0, timer;
    const ir = (n) => {
      actual = (n + slides.length) % slides.length;
      slides.forEach((s, i) => {
        const on = i === actual;
        s.classList.toggle("activa", on);
        s.setAttribute("aria-hidden", String(!on));
        $$("a, button", s).forEach((el) => { el.tabIndex = on ? 0 : -1; });
      });
      puntos.forEach((p, i) => {
        p.classList.toggle("activo", i === actual);
        if (i === actual) p.setAttribute("aria-current", "true"); else p.removeAttribute("aria-current");
      });
    };
    const reiniciar = () => {
      clearInterval(timer);
      // En celular no cambia sola: cada portada tiene distinta altura y movería la página
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches && !matchMedia("(max-width: 960px)").matches) timer = setInterval(() => ir(actual + 1), 7000);
    };
    $$(".pa-flecha", car).forEach((b) => b.addEventListener("click", () => { ir(actual + Number(b.dataset.dir)); reiniciar(); }));
    puntos.forEach((p, i) => p.addEventListener("click", () => { ir(i); reiniciar(); }));
    car.addEventListener("mouseenter", () => clearInterval(timer));
    car.addEventListener("mouseleave", reiniciar);
    car.addEventListener("focusin", () => clearInterval(timer));
    let x0 = null;
    car.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    car.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) { ir(actual + (dx < 0 ? 1 : -1)); reiniciar(); }
      x0 = null;
    });
    ir(0);
    reiniciar();
  }

  /* ------------------------------------------------------------------
     INFORME DE EJEMPLO (Propuesta A): las pestañas cambian los números
     ------------------------------------------------------------------ */
  function activarInformeDemo() {
    const inf = $("#informe-demo");
    if (!inf) return;
    const DATOS = {
      todo: { actitud: 95, puntualidad: 88, asistidas: 34, total: 36, faltas: 2 },
      mes: { actitud: 97, puntualidad: 92, asistidas: 8, total: 8, faltas: 0 },
      ocho: { actitud: 98, puntualidad: 90, asistidas: 8, total: 8, faltas: 0 },
    };
    const etiqueta = (v) => (v >= 95 ? "¡Excelente!" : v >= 85 ? "Muy bien" : "Puede mejorar");
    const pintar = (clave) => {
      const d = DATOS[clave];
      ["actitud", "puntualidad"].forEach((m) => {
        $(`[data-met="${m}"]`, inf).textContent = d[m] + "%";
        $(`[data-etq="${m}"]`, inf).textContent = etiqueta(d[m]);
        const llenos = Math.round((d[m] / 100) * 20);
        $$(`[data-seg="${m}"] i`, inf).forEach((i, k) => i.classList.toggle("on", k < llenos));
      });
      ["asistidas", "total", "faltas"].forEach((m) => { $(`[data-met="${m}"]`, inf).textContent = d[m]; });
    };
    $$(".inf-tabs button", inf).forEach((b) => b.addEventListener("click", () => {
      $$(".inf-tabs button", inf).forEach((x) => { const on = x === b; x.classList.toggle("activo", on); x.setAttribute("aria-selected", String(on)); });
      pintar(b.dataset.periodo);
    }));
  }

  /* ------------------------------------------------------------------
     TESTIMONIOS DE PADRES (capturas) — <div data-testimonios></div>
     ------------------------------------------------------------------ */
  function pintarTestimonios() {
    const lugares = $$("[data-testimonios]");
    if (!lugares.length) return;
    const lista = (window.MATLAB_DATOS.testimonios || []).filter((t) => t.activo !== false).sort((a, b) => a.orden - b.orden);
    lugares.forEach((lugar) => {
      const chat = Boolean(lugar.closest(".pa")); // Propuesta A: solo el chat recortado + frase
      lugar.innerHTML = `
        <div class="testi-pista" tabindex="0" aria-label="Testimonios de padres de familia">
          ${lista.map((t, i) => chat && t.chat
            ? `<button type="button" class="testi testi-chat" data-i="${i}" aria-label="Ver mensaje completo: ${esc(t.titulo)}"><span class="testi-img"><img src="${esc(t.chat)}" alt="Mensaje de WhatsApp de una familia" loading="lazy"></span><span class="testi-tit">${esc(t.titulo)}</span></button>`
            : `<button type="button" class="testi" data-i="${i}" aria-label="Ver testimonio: ${esc(t.titulo)}"><img src="${esc(t.imagen)}" alt="${esc(t.titulo)}" width="540" height="960" loading="lazy"></button>`).join("")}
        </div>
        <div class="testi-ctrl"><button type="button" class="testi-flecha" data-dir="-1" aria-label="Anteriores">‹</button><button type="button" class="testi-flecha" data-dir="1" aria-label="Siguientes">›</button></div>`;
      const pista = $(".testi-pista", lugar);
      $$(".testi-flecha", lugar).forEach((b) => b.addEventListener("click", () => pista.scrollBy({ left: Number(b.dataset.dir) * pista.clientWidth * 0.8, behavior: "smooth" })));
    });
    let dlg = $("#testi-dialogo");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "testi-dialogo";
      dlg.innerHTML = '<button type="button" class="testi-cerrar" aria-label="Cerrar">✕</button><img alt="">';
      document.body.appendChild(dlg);
      dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".testi-cerrar")) dlg.close(); });
    }
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".testi");
      if (!b) return;
      const t = lista[Number(b.dataset.i)];
      const img = $("img", dlg); img.src = (b.classList.contains("testi-chat") && t.chat) || t.imagen; img.alt = t.titulo;
      if (dlg.showModal) dlg.showModal(); else window.open(t.imagen, "_blank");
    });
  }

  /* ------------------------------------------------------------------
     EFECTOS: contadores y aparición al hacer scroll
     ------------------------------------------------------------------ */
  function activarEfectos() {
    const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!("IntersectionObserver" in window)) { $$(".aparece").forEach((el) => el.classList.add("visible")); return; }
    const obs = new IntersectionObserver((entradas) => entradas.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("visible");
      obs.unobserve(en.target);
    }), { threshold: .15 });
    $$(".aparece").forEach((el) => obs.observe(el));

    const obsNum = new IntersectionObserver((entradas) => entradas.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target, fin = Number(el.dataset.contar);
      obsNum.unobserve(el);
      if (reducir) { el.textContent = fin; return; }
      const t0 = performance.now(), dur = 1400;
      const paso = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    }), { threshold: .5 });
    if (!reducir) $$("[data-contar]").forEach((el) => { el.textContent = "0"; obsNum.observe(el); });
  }

  /* ------------------------------------------------------------------
     ARRANQUE
     ------------------------------------------------------------------ */
  async function iniciar() {
    await Promise.all([pintarCabecera(), pintarCarrusel(), pintarTarjetas(), pintarPrograma(), pintarProgramaA(), pintarEquipo()]);
    pintarPie();
    pintarAviso();
    activarVideos();
    await pintarFormularios();
    await activarInscripcionVerano();
    pintarReservaSOS();
    pintarResultadoPago();
    pintarResultadoInscripcion();
    await pintarReservaClase();
    activarEnlacesWhatsapp();
    pintarWhatsappFlotante();
    pintarSelectorPropuestas();
    activarMenuA();
    activarPortadas();
    activarInformeDemo();
    pintarTestimonios();
    activarEfectos();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
