# Web de matLab (matlab.com.pe)

Web en HTML puro, sin WordPress. Se publica en **Netlify**, guarda los formularios en **Supabase** y los cambios se suben con **GitHub**.

## ¿Qué archivo toco para cambiar…?

| Quiero cambiar… | Archivo |
|---|---|
| Teléfono, WhatsApp, correos, redes, libro de reclamaciones | `js/config.js` |
| Aviso de temporada (la franja roja debajo del carrusel) | `js/config.js` → `avisoTemporada` |
| Horarios, grados y precios S.O.S. de los formularios | `js/config.js` |
| **Horarios disponibles para "Reserva tu clase"** y cupos por horario | `js/config.js` → `reservas` *(o Supabase, tabla `disponibilidad`)* |
| Banners del carrusel | `js/datos.js` → `banners` *(o Supabase, tabla `banners`)* |
| Textos, video, beneficios o mensaje de WhatsApp de un programa | `js/datos.js` → `programas` *(o Supabase, tabla `programas`)* |
| Activar o quitar un programa | `activo: true/false` y `en_home: true/false` en el programa |
| **Profesores y equipo** (entran o salen) | `js/datos.js` → `equipo` *(o Supabase, tabla `equipo`)* |
| Textos fijos del inicio, Nosotros, S.O.S., Contáctanos | El `index.html` de cada carpeta |
| **Pagos en línea**: precios, links de Vendemás y modo (link / automático) | `js/pagos.js` |
| Colores de la marca | `css/estilos.css`, al inicio (`:root`) |
| Imágenes | Carpeta `img/` (usa formato `.webp`, máximo ~300 KB) |

### Agregar o quitar un profesor
1. Sube su foto cuadrada a `img/equipo/` (ej. `juan-perez.webp`).
2. En `js/datos.js`, dentro de `equipo`, copia una línea y cambia los datos:
   ```js
   { nombre: "Juan Pérez", cargo: "Profesor de Matemática", foto: "/img/equipo/juan-perez.webp", orden: 17, activo: true },
   ```
3. Si alguien se va, cambia su `activo: true` por `activo: false`.

### Cambiar un banner
Cada banner necesita 2 imágenes: escritorio (2560×947) y celular (1313×1563). Súbelas a `img/banners/` y edita la lista `banners` en `js/datos.js`.

## Estructura (las mismas URLs de la web anterior)

```
index.html                                   Inicio
programas/integrales-individuales/           Lista de programas individuales
  programa-anual-elite/                      Anual Élite
  programa-mensual-power/                    Mensual Power
programas/talleres-grupales/                 Lista de talleres grupales
  mateinnovando/                             Mateinnovando
  finanzas-para-jovenes/                     Taller Financiero
clases-de-emergencia/                        Clases S.O.S. (reserva en 2 pasos)
reserva-tu-clase/                            Reserva tu clase: grado + condición -> calendario semanal -> confirmar
nosotros/                                    Nosotros + equipo
contactanos/                                 Contáctanos
css/estilos.css · js/config.js · js/datos.js · js/main.js
supabase/esquema.sql · supabase/datos-iniciales.sql
```

Todas las páginas de programa usan **la misma plantilla**: para crear un programa nuevo se copia la carpeta de uno existente, se cambia el `data-slug` y se agrega el programa en `datos.js`.

## Probar en tu computadora

```bash
cd matlab-web
python3 -m http.server 8000
```
Abre http://localhost:8000. En modo local los formularios **no se envían** (se ven en la consola del navegador), y Analytics/Pixel no se activan.

## Publicar en Netlify
1. Netlify → *Add new site* → *Import from GitHub* → elige el repositorio.
2. **Base directory:** `matlab-web` · **Build command:** (vacío) · **Publish directory:** `matlab-web`.
3. *Forms* → activar detección de formularios → *Form notifications* → correo a `administracionsb@matlab.com.pe` para los formularios `contacto` y `reserva-sos`.
4. Al final, *Domain management* → conectar `matlab.com.pe`.

Cada vez que se sube un cambio a GitHub, Netlify publica solo en ~1 minuto.

## Conectar Supabase
1. Crear proyecto en https://supabase.com (región São Paulo, la más cercana a Perú).
2. *SQL Editor* → pegar `supabase/esquema.sql` → *Run*. Luego `supabase/datos-iniciales.sql` → *Run*.
3. *Project Settings → API*: copiar **Project URL** y **anon public key** en `js/config.js` (`supabaseUrl`, `supabaseAnonKey`). Esa clave es pública a propósito: la seguridad está en las reglas (RLS) del esquema, que solo permiten a la web **crear** contactos y **leer** contenido.
4. Desde ese momento:
   - Los contactos llegan a la tabla **`leads`** (con programa, grado, horario, página y campaña de anuncio). Tu equipo puede marcar `estado` y `asesora`.
   - Las reservas S.O.S. llegan a **`reservas_sos`**.
   - Las reservas de "Reserva tu clase" llegan a **`reservas_clase`**. Cada horario tiene `cupos` (tabla `disponibilidad`): cuando se llenan, el horario aparece como **Ocupado** y la base de datos impide reservarlo dos veces. La web nunca ve nombres ni celulares de otras reservas, solo cuántas hay por horario.
   - Banners, programas y equipo se editan desde *Table Editor*, como una hoja de cálculo, sin tocar código.

## Pagos en línea
Todo se maneja en **`js/pagos.js`**. Aparece un botón **"Pagar"** justo después de reservar una **Clase S.O.S.** o de inscribirse a un taller de **Mateverano** (en las dos propuestas, C y D).

### Opción 1 · Links de Vendemás (`modo: "link"`)
1. En Vendemás crea un link de pago por producto (S.O.S. 1 h, S.O.S. 2 h y cada taller de Mateverano).
2. Pega cada link en `link: "..."` y pon el precio en `precio`.
3. Listo. El papá paga en Niubiz y envía su comprobante por WhatsApp. Una asesora lo verifica en Vendemás.

Un producto sin link o sin precio no muestra botón: sigue cerrándose por WhatsApp como antes.

### Opción 2 · Pago automático con Niubiz (`modo: "automatico"`)
El papá paga con tarjeta **dentro de la web** y el pago se confirma solo. Ve una pantalla de "Pago aprobado" con su número de pedido, y a ustedes les llega un correo **"PAGO APROBADO"** (formulario `pago` de Netlify).

Requisitos:
1. Afiliar en Niubiz el **Botón de Pago Web** (e-commerce). Les entregan un usuario, una contraseña y un código de comercio, primero de **prueba**.
2. En Netlify → *Site configuration → Environment variables*, crear:
   | Variable | Valor |
   |---|---|
   | `NIUBIZ_USUARIO` | usuario que da Niubiz |
   | `NIUBIZ_CLAVE` | contraseña que da Niubiz |
   | `NIUBIZ_COMERCIO` | código de comercio (merchant ID) |
   | `NIUBIZ_ENTORNO` | `prueba` (cambiar a `produccion` cuando Niubiz lo apruebe) |
   | `PAGOS_SECRETO` | un texto largo cualquiera, inventado |
   | `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` | opcional: guarda cada pago en la tabla `pagos` |
   **Nunca** se escriben estas claves en el código ni se envían por chat.
3. Publicar con **GitHub conectado a Netlify** (Netlify Drop no siempre instala las funciones del servidor).
4. Poner `modo: "automatico"` en `js/pagos.js` y hacer un pago de prueba con las tarjetas de prueba de Niubiz.

Si la pasarela falla, la web ofrece el link de la Opción 1 (si existe) o WhatsApp. El precio que se cobra siempre sale de `js/pagos.js` en el servidor: nadie puede cambiarlo desde el navegador.

Archivos: `netlify/functions/pago-iniciar.js`, `netlify/functions/pago-confirmar.js` y `netlify/lib/niubiz.js`. Las páginas de resultado son `/pago/` (D) y `/opcion-a/pago/` (C).

## Mateverano · inscripción automática (Mercado Pago)
La familia elige grado, taller y horario, paga y **queda inscrita sola** en la plataforma interna, sin asesora. Los grupos salen **en vivo** de la base de datos de la plataforma (Supabase): si Académica abre, cierra o llena un grupo, la web lo muestra al instante.

**Cómo funciona**
1. La web muestra los grupos con estado *Abierto*, `visible_web = true` y con **precio**, junto con sus cupos libres.
2. Al pulsar "Pagar", el cupo queda **apartado 15 minutos**. Si dos familias van por el último cupo, la segunda recibe "sin cupo" antes de pagar.
3. Mercado Pago avisa del pago aprobado. Entonces el alumno se crea en `alumnos` (o se reutiliza si ya existe con el mismo nombre y el mismo correo o celular), se inscribe en `talleres_inscripciones` y el taller pasa a *Lleno* si corresponde.
4. Académica recibe el aviso en la campana de la plataforma y un correo (formulario `inscripcion-verano` de Netlify).
5. Si un pago llega con el grupo ya lleno (caso muy raro), **se devuelve solo** y se avisa.

**Puesta en marcha (una sola vez)**
1. En Supabase de la plataforma → *SQL Editor*: ejecutar `supabase/mateverano-inscripcion-web.sql`. Solo agrega cosas; no borra nada.
2. Poner el **precio** a los talleres (columna `precio` en `talleres`; el script trae un ejemplo por tipo). Sin precio, el grupo no aparece en la web.
3. En Netlify (sitio de la web pública) → *Environment variables*:
   | Variable | Valor |
   |---|---|
   | `SUPABASE_URL` | `https://uahaujoxwtndxdiakjwm.supabase.co` |
   | `SUPABASE_SERVICE_ROLE_KEY` | clave secreta de Supabase (*Project Settings → API Keys*, la `sb_secret_…`) |
   | `MP_ACCESS_TOKEN` | Access Token de Mercado Pago (*Tus integraciones → tu aplicación → Credenciales*). Empezar con el de **prueba** |
   | `MP_WEBHOOK_SECRET` | en la misma aplicación → *Webhooks*: URL `https://TU-SITIO/.netlify/functions/mp-webhook`, evento **Pagos**, y copiar la "clave secreta" |
4. En Netlify → *Forms → inscripcion-verano → Form notifications*: agregar el correo de Académica.
5. Publicar con **GitHub conectado a Netlify** (base directory `matlab-web`): las funciones del servidor no se instalan arrastrando la carpeta.

Para pasar de tu cuenta de Mercado Pago de prueba a la de la empresa, **solo se cambian** `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET`.

Si el servicio no está configurado o falla, la página de Mateverano muestra el formulario de contacto de siempre.

Archivos: `netlify/functions/verano-*.js`, `netlify/functions/mp-webhook.js`, `netlify/lib/{supabase,mercadopago,verano}.js`. Las páginas de resultado son `/inscripcion/` (D) y `/opcion-a/inscripcion/` (C).

## Medición
Se mantienen los mismos códigos de la web anterior (Google Analytics `G-15QK6CYNE1`, Tag Manager, Meta Pixel y Microsoft Clarity). **Solo se activan en `matlab.com.pe`**, para que las pruebas no ensucien las estadísticas. Además, se registra un evento **Lead** al enviar un formulario, **Contact** al hacer clic en WhatsApp, **InitiateCheckout** al abrir el pago y **Purchase** cuando un pago se aprueba.

## Pendientes
- [ ] Confirmar grados de Mateinnovando (`para_quien` en `datos.js`).
- [ ] Cargos del equipo (`cargo` en `datos.js`).
- [ ] Links de Vendemás y precios de Mateverano (`js/pagos.js`).
- [ ] Afiliación Niubiz Botón de Pago Web para la Opción 2.
