#!/usr/bin/env node
/* =========================================================================
   behance-sync.mjs — importa tus proyectos de Behance al portafolio
   -------------------------------------------------------------------------
   Uso (desde la carpeta del portafolio, Node 18 o superior):

     node tools/behance-sync.mjs                    usa behance.username de js/config.js
     node tools/behance-sync.mjs --user tuusuario
     node tools/behance-sync.mjs --url https://www.behance.net/gallery/123/Nombre
     node tools/behance-sync.mjs --force            vuelve a descargar las imágenes
     node tools/behance-sync.mjs --prune            borra carpetas de proyectos que ya no están

   Qué hace:
     1. Lee el feed público de tu perfil (título, enlace, portada, descripción, fecha).
     2. Pide el "embed" oficial de cada proyecto (portada en alta y color dominante).
     3. Intenta leer la página del proyecto para traer la galería y las categorías.
        Behance a veces bloquea esto: si pasa, el proyecto queda con su portada y un
        botón "Ver en Behance" en la vista de detalle.
     4. Descarga las imágenes a assets/projects/behance-<id>/ (el sitio no depende de
        Behance para cargar y conserva su velocidad).
     5. Escribe js/projects.behance.js, que la web combina con js/projects.js.

   No necesita dependencias ni claves de API.
   ========================================================================= */
import { readFile, writeFile, mkdir, access, rm, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/* ---------------- argumentos ---------------- */
const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i > -1 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const many = (n) => args.reduce((a, v, i) => (v === `--${n}` && args[i + 1] ? [...a, args[i + 1]] : a), []);
const rootArg = opt('root', null);
const BASE = rootArg ? resolve(rootArg) : ROOT;
const FORCE = flag('force');
const PRUNE = flag('prune');
const MAX_IMAGES = Number(opt('max-images', 12));
const VERBOSE = flag('verbose');
const HI_MAX_BYTES = 900 * 1024;   // peso máximo para usar la portada en alta

const log = (...a) => console.log(...a);
const dbg = (...a) => VERBOSE && console.log('  ·', ...a);

/* ---------------- configuración desde js/config.js ---------------- */
async function readConfig() {
  try {
    const src = await readFile(join(BASE, 'js/config.js'), 'utf8');
    const block = src.match(/behance\s*:\s*\{([\s\S]*?)\n\s*\}/);
    if (!block) return {};
    const username = (block[1].match(/username\s*:\s*['"]([^'"]*)['"]/) || [])[1] || '';
    const defaultCategory = (block[1].match(/defaultCategory\s*:\s*['"]([^'"]*)['"]/) || [])[1] || '';
    const extra = [...(block[1].match(/extra\s*:\s*\[([\s\S]*?)\]/) || ['', ''])[1].matchAll(/['"](https?:[^'"]+)['"]/g)].map((m) => m[1]);
    return { username, defaultCategory, extra };
  } catch { return {}; }
}

/* ---------------- red ---------------- */
async function get(url, type = 'text') {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: type === 'text' ? 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' : '*/*', 'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8' }, redirect: 'follow' });
  if (!res.ok) { const e = new Error(`HTTP ${res.status}`); e.status = res.status; throw e; }
  return type === 'buffer' ? Buffer.from(await res.arrayBuffer()) : res.text();
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const exists = (p) => access(p).then(() => true, () => false);

/* ---------------- utilidades ---------------- */
const decode = (s) => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const stripHtml = (s) => decode(s).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
const idFromUrl = (u) => (String(u).match(/gallery\/(\d+)/) || [])[1];
const slugFromUrl = (u) => (String(u).match(/gallery\/\d+\/([^/?#]+)/) || [])[1] || '';

function storeState(html) {
  const m = html.match(/<script[^>]*id="beconfig-store_state"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}
function deepFind(obj, test, out = [], depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 14) return out;
  for (const [k, v] of Object.entries(obj)) {
    if (test(k, v)) out.push(v);
    if (v && typeof v === 'object') deepFind(v, test, out, depth + 1);
  }
  return out;
}

/* Paleta del sitio: el color de la etiqueta se elige según el color dominante del proyecto */
const PALETTE = { green: [44, 229, 167], yellow: [244, 238, 85], purple: [200, 140, 244], orange: [249, 161, 58], lime: [211, 244, 90], pink: [246, 166, 238], red: [255, 90, 46], teal: [22, 169, 193] };
function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function nearestColor(rgb, i) {
  const keys = Object.keys(PALETTE);
  if (!rgb) return keys[i % keys.length];
  const [h, s] = rgbToHsl(rgb);
  if (s < 0.12) return keys[i % keys.length];          // grises: alterna
  let best = keys[0], bd = 1e9;
  for (const k of keys) {
    const [ph] = rgbToHsl(PALETTE[k]);
    const d = Math.min(Math.abs(ph - h), 360 - Math.abs(ph - h));
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}

/* Dimensiones de imagen sin dependencias (JPEG / PNG / WebP) */
function imageSize(buf) {
  try {
    if (buf.toString('ascii', 0, 3) === 'GIF') return [buf.readUInt16LE(6), buf.readUInt16LE(8)];
    if (buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG') return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
    if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
      const kind = buf.toString('ascii', 12, 16);
      if (kind === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
      if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1]; }
      if (kind === 'VP8X') return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
    }
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      let o = 2;
      while (o < buf.length) {
        if (buf[o] !== 0xff) { o++; continue; }
        const m = buf[o + 1];
        const len = buf.readUInt16BE(o + 2);
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [buf.readUInt16BE(o + 7), buf.readUInt16BE(o + 5)];
        o += 2 + len;
      }
    }
  } catch { /* formato raro */ }
  return null;
}
const extOf = (url, buf) => {
  if (buf && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (buf && buf[0] === 0x89) return 'png';
  if (buf && buf[0] === 0xff && buf[1] === 0xd8) return 'jpg';
  if (buf && buf.toString('ascii', 0, 3) === 'GIF') return 'gif';
  return (url.match(/\.(webp|jpe?g|png|gif)(?:$|\?)/i) || [, 'jpg'])[1].toLowerCase().replace('jpeg', 'jpg');
};
const ratioOf = ([w, h]) => {
  const g = (a, b) => (b ? g(b, a % b) : a);
  const d = g(w, h);
  return `${w / d}/${h / d}`;
};

/* ---------------- fuentes de datos ---------------- */
async function fromFeed(username) {
  const xml = await get(`https://www.behance.net/feeds/user?username=${encodeURIComponent(username)}`);
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
  return items.map((it) => {
    const tag = (n) => decode((it.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`)) || [])[1] || '').trim();
    const link = tag('link');
    const desc = tag('description');
    return {
      id: idFromUrl(link),
      link,
      title: tag('title'),
      description: stripHtml(desc),
      cover: (desc.match(/<img[^>]+src=['"]([^'"]+)['"]/) || [])[1] || '',
      date: tag('pubDate') ? new Date(tag('pubDate')) : null
    };
  }).filter((p) => p.id);
}

async function fromEmbed(id) {
  const html = await get(`https://www.behance.net/embed/project/${id}?ilo0=1`);
  const st = storeState(html);
  const p = st && st.embedStore && st.embedStore.project;
  if (!p) return {};
  const c = p.covers || {};
  const pick = (...keys) => { for (const k of keys) if (c[k] && c[k].url) return c[k].url; return ''; };
  return {
    title: p.name,
    link: p.url,
    // 808 = portada con el recorte elegido en Behance (siempre liviana).
    // original = archivo subido tal cual: puede no tener recorte o pesar decenas de MB.
    cover: pick('size_808_webp', 'size_max_808_webp', 'size_808', 'size_max_808', 'size_404_webp'),
    coverHi: pick('size_original_webp', 'size_original'),
    rgb: p.colors ? [p.colors.r, p.colors.g, p.colors.b] : null,
    owners: (p.owners || []).map((o) => o.displayName).filter(Boolean)
  };
}

const MODULE_SIZES = ['1400_webp', '1400', 'max_1200_webp', 'max_1200', 'fs_webp', 'fs', 'max_3840_webp', 'max_3840', 'disp_webp', 'disp', 'source'];
async function fromPage(link) {
  const html = await get(link);
  // galería: todas las imágenes de módulos, en orden, quedándose con el mejor tamaño
  const re = /https:\/\/mir-s3-cdn-cf\.behance\.net\/project_modules\/([a-z0-9_]+)\/([A-Za-z0-9._-]+?\.(?:webp|jpe?g|png|gif))/g;
  const byFile = new Map();
  for (const m of html.matchAll(re)) {
    const [url, size, file] = m;
    const key = file.replace(/\.(webp|jpe?g|png|gif)$/i, '');
    const rank = MODULE_SIZES.indexOf(size);
    if (rank < 0) continue;
    const cur = byFile.get(key);
    if (!cur || rank < cur.rank) byFile.set(key, { url, rank, order: cur ? cur.order : byFile.size });
  }
  const gallery = [...byFile.values()].sort((a, b) => a.order - b.order).map((v) => v.url);

  const st = storeState(html) || {};
  const fields = deepFind(st, (k, v) => k === 'fields' && Array.isArray(v) && v.length && typeof v[0] === 'object' && (v[0].label || v[0].name))[0] || [];
  const tools = deepFind(st, (k, v) => k === 'tools' && Array.isArray(v) && v.length && typeof v[0] === 'object' && (v[0].title || v[0].name))[0] || [];
  const published = deepFind(st, (k, v) => /^(publishedOn|published_on)$/.test(k) && typeof v === 'number')[0];
  const description = deepFind(st, (k, v) => k === 'description' && typeof v === 'string' && v.length > 20)[0];
  return {
    gallery,
    fields: fields.map((f) => f.label || f.name).filter(Boolean),
    tools: tools.map((t) => t.title || t.name).filter(Boolean),
    date: published ? new Date(published * 1000) : null,
    description: description ? stripHtml(description) : ''
  };
}

async function download(url, dir, base) {
  // si ya existe (cualquier extensión) y no hay --force, se reutiliza
  if (!FORCE && await exists(dir)) {
    const files = await readdir(dir);
    const hit = files.find((f) => f.startsWith(base + '.'));
    if (hit) {
      const buf = await readFile(join(dir, hit));
      return { file: hit, size: imageSize(buf), reused: true };
    }
  }
  const buf = await get(url, 'buffer');
  const file = `${base}.${extOf(url, buf)}`;
  await writeFile(join(dir, file), buf);
  return { file, size: imageSize(buf) };
}

/* ---------------- principal ---------------- */
async function main() {
  const cfg = await readConfig();
  const user = opt('user', cfg.username);
  const urls = [...many('url'), ...(cfg.extra || [])];
  const defaultCategory = cfg.defaultCategory || '';

  if (!user && !urls.length) {
    log('✗ Falta tu usuario de Behance.\n  Ponlo en js/config.js → behance.username, o ejecuta:\n  node tools/behance-sync.mjs --user tuusuario');
    process.exit(1);
  }

  let list = [];
  if (user) {
    log(`→ Leyendo el feed de behance.net/${user} …`);
    try { list = await fromFeed(user); }
    catch (e) { log(`✗ No se pudo leer el feed (${e.message}). ¿El usuario es correcto y el perfil es público?`); }
    log(`  ${list.length} proyecto(s) en el feed`);
  }
  for (const u of urls) {
    const id = idFromUrl(u);
    if (id && !list.some((p) => p.id === id)) list.push({ id, link: u, title: slugFromUrl(u).replace(/-/g, ' '), description: '', cover: '', date: null });
  }
  if (!list.length) { log('✗ No hay proyectos que importar.'); process.exit(1); }

  const out = [];
  let blocked = 0;
  for (const [i, base] of list.entries()) {
    const p = { ...base };
    log(`\n[${i + 1}/${list.length}] ${p.title || p.id}`);
    try { Object.assign(p, Object.fromEntries(Object.entries(await fromEmbed(p.id)).filter(([, v]) => v && (!Array.isArray(v) || v.length)))); dbg('embed ok'); }
    catch (e) { dbg(`embed: ${e.message}`); }
    let page = { gallery: [], fields: [], tools: [] };
    try { page = await fromPage(p.link); dbg(`página ok · ${page.gallery.length} imágenes`); }
    catch (e) { blocked++; dbg(`página: ${e.message}`); }

    // portada: si solo hay la del feed (404 px), se pide la versión grande
    let cover = p.cover || '';
    if (/\/projects\/404\//.test(cover)) cover = cover.replace('/projects/404/', '/projects/max_808/');
    if (!cover) { log('  ✗ sin portada, se omite'); continue; }

    const folder = `behance-${p.id}`;
    const dir = join(BASE, 'assets/projects', folder);
    await mkdir(dir, { recursive: true });
    // --force solo borra lo que descarga el script (cover.* y be-*); tus imágenes se respetan.
    // Las imágenes be-* solo se borran si esta vez sí se pudo leer la galería de Behance.
    if (FORCE) for (const f of await readdir(dir)) {
      if (/^cover\./.test(f) || (/^be-\d+\./.test(f) && page.gallery.length)) await rm(join(dir, f), { force: true });
    }
    let coverInfo;
    try { coverInfo = await download(cover, dir, 'cover'); }
    catch (e) { log(`  ✗ no se pudo descargar la portada (${e.message})`); continue; }
    // versión en alta: solo si conserva el mismo recorte, no es GIF y pesa poco
    if (p.coverHi && coverInfo.size && (FORCE || !coverInfo.reused)) {
      try {
        const buf = await get(p.coverHi, 'buffer');
        const hs = imageSize(buf);
        const ext = extOf(p.coverHi, buf);
        const same = hs && Math.abs(hs[0] / hs[1] - coverInfo.size[0] / coverInfo.size[1]) < 0.02;
        if (same && ext !== 'gif' && buf.length < HI_MAX_BYTES && hs[0] > coverInfo.size[0]) {
          await rm(join(dir, coverInfo.file), { force: true });
          coverInfo = { file: `cover.${ext}`, size: hs };
          await writeFile(join(dir, coverInfo.file), buf);
          dbg(`portada en alta ${hs[0]}×${hs[1]}`);
        } else dbg(`portada en alta descartada (${hs ? hs.join('×') : '?'}, ${Math.round(buf.length / 1024)} KB)`);
      } catch (e) { dbg(`portada en alta: ${e.message}`); }
    }

    // Galería: si pusiste imágenes propias en la carpeta del proyecto, se usan esas
    // (en orden alfabético: 01.jpg, 02.jpg…). Si no, las que se puedan leer de Behance.
    const own = (await readdir(dir))
      .filter((f) => /\.(jpe?g|png|webp|gif|avif)$/i.test(f) && !/^(cover|be-\d+)\./i.test(f))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    // galería descargada antes (be-*) que se conserva si Behance bloquea esta vez
    const saved = (await readdir(dir))
      .filter((f) => /^be-\d+\.(jpe?g|png|webp|gif|avif)$/i.test(f))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const gallery = [...own];
    if (!own.length && !page.gallery.length) gallery.push(...saved);
    if (!own.length) for (const [k, url] of page.gallery.slice(0, MAX_IMAGES).entries()) {
      try { gallery.push((await download(url, dir, `be-${String(k + 1).padStart(2, '0')}`)).file); await sleep(120); }
      catch (e) { dbg(`imagen ${k + 1}: ${e.message}`); }
    }

    const date = page.date || p.date;
    const description = page.description || p.description || '';
    const credits = [];
    if (page.tools.length) credits.push({ label: 'Herramientas', value: page.tools.join(', ') });
    if (p.owners && p.owners.length > 1) credits.push({ label: 'Equipo', value: p.owners.join(', ') });

    out.push({
      folder,
      title: p.title,
      client: '',
      category: page.fields[0] || defaultCategory,
      color: nearestColor(p.rgb, i),
      year: date && !isNaN(date) ? String(date.getFullYear()) : '',
      ratio: coverInfo.size ? ratioOf(coverInfo.size) : '',
      cover: coverInfo.file,
      gallery,
      description,
      credits,
      link: p.link,
      behanceId: p.id,
      source: 'behance'
    });
    log(`  ✓ portada${gallery.length ? ` + ${gallery.length} imágenes${own.length ? ' (tuyas)' : ''}` : ' (galería no disponible: se enlaza a Behance)'}`);
    await sleep(300);
  }

  // prune: elimina carpetas behance-* que ya no existen en Behance
  if (PRUNE) {
    const keep = new Set(out.map((p) => p.folder));
    for (const d of await readdir(join(BASE, 'assets/projects'))) {
      if (d.startsWith('behance-') && !keep.has(d)) { await rm(join(BASE, 'assets/projects', d), { recursive: true, force: true }); log(`  − eliminado ${d}`); }
    }
  }

  if (!out.length) { log('✗ No se pudo importar ningún proyecto; no se modifica js/projects.behance.js'); process.exit(1); }

  const header = `/* =========================================================================
   PROYECTOS IMPORTADOS DE BEHANCE
   Archivo generado por tools/behance-sync.mjs el ${new Date().toISOString().slice(0, 16).replace('T', ' ')}.
   No lo edites a mano: se sobrescribe en cada sincronización.
   Para cambiar categoría, color, título u ocultar un proyecto usa
   js/config.js → behance.overrides (clave = behanceId).
   ========================================================================= */\n`;
  // solo se escribe si cambió algo (evita commits vacíos en la sincronización automática)
  const body = `window.BEHANCE_PROJECTS = ${JSON.stringify(out, null, 2)};\n`;
  const prev = await readFile(join(BASE, 'js/projects.behance.js'), 'utf8').catch(() => '');
  if (prev.endsWith(body)) { log(`\n✓ Sin cambios: ${out.length} proyecto(s) ya estaban al día`); return; }
  await writeFile(join(BASE, 'js/projects.behance.js'), header + body);
  log(`\n✓ ${out.length} proyecto(s) escritos en js/projects.behance.js`);
  if (blocked) log(`ℹ Behance bloqueó la página completa de ${blocked} proyecto(s): se importaron con portada y enlace.\n  Puedes volver a intentarlo más tarde o desde otra red con --force.`);
}

main().catch((e) => { console.error('✗ Error inesperado:', e); process.exit(1); });
