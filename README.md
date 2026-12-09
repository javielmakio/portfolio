# Portafolio — Javier Velásquez

Landing page en HTML + CSS + JavaScript sin paso de compilación.
Única dependencia: **Matter.js** (física de las etiquetas), incluida localmente en `js/vendor/`.

## Ver el sitio

Abre `index.html` directamente, o sírvelo localmente:

```bash
cd portfolio && python3 -m http.server 8000
```

Luego visita http://localhost:8000. Para publicarlo, sube la carpeta tal cual a Netlify, Vercel, GitHub Pages o cualquier hosting estático.

## Estructura

```
portfolio/
├── index.html
├── css/
│   ├── styles.css       tokens (colores, fuentes), layout y componentes
│   └── animations.css   glitch, entradas, modales, movimiento reducido
├── js/
│   ├── config.js        ← TEXTOS, ETIQUETAS, AVATAR, FOTOS Y CONTACTO
│   ├── projects.js      ← LISTA DE PROYECTOS (manuales)
│   ├── projects.behance.js  generado desde Behance (no editar)
│   ├── physics.js       etiquetas, círculos y basurero
│   ├── mesh.js          malla interactiva del hero
│   ├── main.js          navegación, cuadrícula, modales, collage
│   └── vendor/matter.min.js
├── tools/
│   ├── behance-sync.mjs  importador de Behance
│   └── behance-sync.github-action.yml
└── assets/
    ├── gif/             avatar.gif + avatar-static.png
    ├── projects/<proyecto>/   portada y galería de cada proyecto
    ├── about/           fotos del collage
    ├── cv/              tu CV en PDF
    └── images/          favicon
```

## Agregar, quitar o editar proyectos

1. Crea una carpeta en `assets/projects/`, por ejemplo `assets/projects/mi-proyecto/`.
2. Copia ahí tus imágenes (`cover.jpg`, `01.jpg`, `02.jpg`…). WebP o JPG de ~1600 px de ancho es lo ideal.
3. Añade un objeto en `js/projects.js`:

```js
{
  folder: 'mi-proyecto',
  title: 'Nombre del proyecto',
  client: 'Cliente',
  category: 'Branding',
  color: 'yellow',          // green | yellow | purple | orange | lime | pink | teal | red
  year: '2026',
  ratio: '4/5',             // opcional; si lo omites se detecta solo
  cover: 'cover.jpg',
  gallery: ['01.jpg', '02.jpg'],
  description: 'Reto, idea y resultado.',
  credits: [{ label: 'Rol', value: 'Dirección de arte' }]
}
```

- **Quitar:** borra o comenta el objeto.
- **Reordenar:** cambia su posición en el array.
- La cuadrícula reparte los proyectos en columnas según su proporción, así que puedes mezclar formatos verticales, cuadrados y horizontales.

> Las imágenes actuales son **temporales** (archivos `.svg` de colores). Los 4 primeros nombres vienen de tu diseño de referencia; completa año, cliente y descripción reales. Los proyectos 05 y 06 son espacios libres: reemplázalos o bórralos.

## Proyectos desde Behance

Puedes importar tus proyectos de Behance sin escribirlos a mano. Se ven con la misma estética (tarjetas, etiquetas, vista de detalle) y conviven con los de `js/projects.js`.

1. En `js/config.js` → `behance.username`, pon tu usuario (el de `behance.net/USUARIO`).
2. Desde la carpeta del portafolio, con Node 18 o superior instalado, ejecuta:

```bash
node tools/behance-sync.mjs
```

3. Listo: se crea `js/projects.behance.js` y las imágenes se descargan en las carpetas `assets/projects/behance-<id>`. Recarga la página.

Vuelve a ejecutarlo cada vez que publiques algo nuevo en Behance. Las imágenes ya descargadas se reutilizan.

**Qué se importa**

| Dato | ¿Siempre? |
|---|---|
| Título, enlace, descripción y año | Sí (feed público del perfil) |
| Portada en alta y color de la etiqueta (según el color dominante del proyecto) | Sí (embed oficial del proyecto) |
| Galería de imágenes, categoría y herramientas | Solo si Behance permite leer la página del proyecto |

Behance bloquea a veces la lectura de la página completa desde scripts. Cuando pasa, el proyecto se importa igual con su portada, y en la vista de detalle aparece el botón **Ver proyecto completo en Behance**. Puedes reintentarlo más tarde con `--force`.

**Opciones útiles**

```bash
node tools/behance-sync.mjs --user otro-usuario
```

```bash
node tools/behance-sync.mjs --url https://www.behance.net/gallery/123456/Nombre
```

```bash
node tools/behance-sync.mjs --force --prune
```

- `--url`: importa un proyecto suelto. También puedes listarlos en `behance.extra`.
- `--force`: vuelve a descargar todo.
- `--prune`: borra las carpetas de proyectos que ya no están en tu perfil.
- `--max-images 20`: cambia el número máximo de imágenes de galería por proyecto (12 por defecto).

**Ajustes en `js/config.js` → `behance`**

- `mode`: `'append'` (manuales primero y luego Behance), `'prepend'`, `'replace'` (solo Behance) u `'off'`.
- `defaultCategory`: categoría cuando Behance no la entrega.
- `overrides`: corrige un proyecto importado sin tocar el archivo generado. La clave es su `behanceId`:

```js
overrides: {
  '123456789': { category: 'Branding', color: 'pink', client: 'Marca', hidden: false }
}
```

Con `hidden: true` el proyecto deja de mostrarse.

**Sincronización automática (opcional)**

- **GitHub Pages:** copia `tools/behance-sync.github-action.yml` a `.github/workflows/` y se sincroniza solo cada día.
- **Netlify:** usa `node tools/behance-sync.mjs` como *build command*.

> El feed público de Behance muestra los proyectos más recientes del perfil. Si tienes más, añade los antiguos con `--url` o en `behance.extra`.

## Basurero del hero

Arrastra etiquetas o círculos sobre el basurero (o lánzalos hacia él) y se los traga. Cada elemento añade una franja de su color. Cerca de llenarse, el basurero tiembla. Al llenarse, explota: todo sale disparado, la malla recibe una onda expansiva y el contador vuelve a 0. Con teclado, enfoca un elemento y pulsa `Supr` o `Retroceso`.

Configuración en `js/config.js` → `bin`: `capacity` (elementos antes de explotar) y `enabled: false` para quitarlo.

## Cambiar el GIF del avatar

1. Copia tu GIF a `assets/gif/` (por ejemplo `avatar.gif`).
2. Exporta su primer fotograma como PNG/WebP (por ejemplo `avatar-static.png`). Se muestra a quien tenga activado "reducir movimiento".
3. Si usas otros nombres, actualízalos en `js/config.js` → `avatar.gif` / `avatar.still`.

El mismo GIF se usa en el hero, en la barra de navegación (solo en WORK y ABOUT) y en el modal de contacto. Se muestra tal cual, sin filtros ni inversión de color. Como la barra en WORK y el modal de contacto tienen fondo oscuro, conviene que tu GIF tenga fondo propio o un trazo que contraste con ese fondo.

**Optimización:** mantén el GIF por debajo de ~500 KB (240–400 px, paleta reducida). Por ejemplo con [gifsicle](https://www.lcdf.org/gifsicle/):

```bash
gifsicle -O3 --colors 64 --resize-width 400 entrada.gif -o assets/gif/avatar.gif
```

## Cambiar los datos de contacto

En `js/config.js` → `contact`:

- `email`: aparece en el modal y es el destino del formulario. **Reemplaza `tu-correo@ejemplo.com`.**
- `socials`: cambia las URLs de LinkedIn y WhatsApp (ahora tienen valores de ejemplo). Las redes con `url: ''` no se muestran. Iconos disponibles: `linkedin`, `whatsapp`, `instagram`, `behance`, `dribbble`, `x`.
- `cv`: ruta al PDF del botón **CV** de la barra (se abre en una pestaña nueva). Para subir tu CV basta con reemplazar `assets/cv/cv-javier-velasquez.pdf` por tu archivo con el mismo nombre. Si lo dejas vacío, el botón se oculta.
- `formEndpoint`: vacío = al enviar se abre el correo del visitante con el mensaje ya redactado. Para recibir mensajes sin que se abra el cliente de correo, crea un formulario en un servicio como Formspree y pega aquí su URL.

## Otros ajustes rápidos

- **Etiquetas del hero:** `config.js` → `tags` (texto y color).
- **Círculos de habilidades:** `config.js` → `skills`. Cada uno tiene `name`, `icon`, `level` (0–100) y `color`. Al agarrarlo (o al pasar el cursor) se llena el anillo y aparece un popup con el porcentaje. **Los porcentajes actuales son de ejemplo: pon los reales.** Iconos disponibles: `illustrator`, `photoshop`, `aftereffects`, `premiere`, `indesign`, `lightroom`, `xd`, `creativecloud`, `adobe`, `figma`, `blender`, `cinema4d`, `vscode`, `powerpoint`, `canva`, `notion`, `camera`, `pen`, `motion`.
  Para añadir otro icono, copia un `<symbol id="s-nombre" viewBox="0 0 24 24">…</symbol>` en el sprite de `index.html` (por ejemplo desde [simpleicons.org](https://simpleicons.org), licencia CC0) y usa `icon: 'nombre'`.
- **Malla del hero:** valores en `DEFAULTS` al inicio de `js/mesh.js`: `spacing` (tamaño de la cuadrícula), `radius` (alcance del cursor), `strength` (cuánto se deforma), `line` (color de las líneas).
- **Texto "Sobre mí", disciplinas y fotos del collage:** `config.js` → `about`. En cada foto, `x`, `y` y `w` son porcentajes del contenedor, `rotate` son grados y `depth` es la intensidad del parallax.
- **Colores y tipografías:** variables al inicio de `css/styles.css`.

## Accesibilidad y rendimiento

- Navegación completa por teclado: `Tab` recorre todo. Las etiquetas se lanzan con `Enter` o `Espacio`, se empujan con las flechas y van al basurero con `Supr`. En la vista de proyecto, `←` y `→` cambian de proyecto. `Esc` cierra los modales.
- Con "reducir movimiento" activado: sin glitch, avatar estático, etiquetas ya apoyadas en el suelo (se pueden seguir arrastrando) y sin parallax.
- La física se detiene cuando el hero sale de pantalla, cuando la pestaña está oculta y cuando todas las etiquetas están en reposo.
- Las imágenes de proyectos usan carga diferida (`loading="lazy"`).

## Versión de los archivos (caché del navegador)

En `index.html`, los archivos CSS y JS llevan `?v=AAAAMMDDx` al final. GitHub Pages permite que el navegador guarde una copia por 10 minutos. Cuando cambies estilos o código, sube ese número en todas las líneas (por ejemplo, de `20261202b` a `20261203a`) para que los visitantes vean la versión nueva de inmediato.

## Herramientas privadas (no aparecen en el menú)

- **Firma de correo:** `/firma/`. Vista previa, botón para copiarla e instrucciones para Gmail, Outlook y Apple Mail.
- **Cuenta de cobro:** `/cuenta-de-cobro/`. Formulario que genera el PDF con el membrete: escribe el valor en letras, permite varios conceptos con total, datos para el pago, firma manuscrita (imagen) y notas.
  - Todo se genera en el navegador con jsPDF (`js/vendor/jspdf.umd.min.js`) y la fuente Montserrat incrustada (`assets/fonts`, licencia OFL).
  - Los datos personales (cédula, dirección, banco, firma) **no están en el código**: se guardan solo en el navegador de quien usa la herramienta (`localStorage`). El botón "Borrar mis datos guardados" los elimina.
  - El encabezado y el pie salen de `assets/membrete/encabezado.png` y `pie.png`.

Ambas páginas tienen `noindex`, así que no aparecen en los buscadores.
