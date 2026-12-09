/* =========================================================================
   main.js — contenido, navegación, cuadrícula, modales y collage
   ========================================================================= */
(function () {
  'use strict';

  const SITE = window.SITE || {};
  const PROJECTS = mergeProjects();

  /* Combina js/projects.js (manuales) con js/projects.behance.js (importados) */
  function mergeProjects() {
    const manual = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];
    const be = (SITE.behance || {});
    const imported = (Array.isArray(window.BEHANCE_PROJECTS) ? window.BEHANCE_PROJECTS : [])
      .map((p) => ({ ...p, ...((be.overrides || {})[p.behanceId] || {}) }))
      .filter((p) => !p.hidden);
    switch (be.mode) {
      case 'off': return manual;
      case 'replace': return imported.length ? imported : manual;
      case 'prepend': return [...imported, ...manual];
      default: return [...manual, ...imported];
    }
  }
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = () => mqReduced.matches;
  const pad = (n) => String(n).padStart(2, '0');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const projectPath = (p, file) => `assets/projects/${p.folder}/${file}`;

  /* ---------------------------------------------------------------------
     1. CONTENIDO DESDE config.js
     --------------------------------------------------------------------- */
  function fillContent() {
    const name = SITE.name || '';
    const glitch = $('[data-glitch]');
    if (glitch) { glitch.textContent = name; glitch.dataset.text = name; }
    $$('[data-name]').forEach((el) => (el.textContent = name));
    // cargo: cada título en su propio span (en móvil van uno por línea, sin barras)
    const roles = String(SITE.role || '').split('/').map((r) => r.trim()).filter(Boolean);
    $$('[data-role]').forEach((el) => {
      el.setAttribute('aria-label', roles.join(', '));
      el.innerHTML = roles.map((r) => `<span class="role" aria-hidden="true">${esc(r)}</span>`).join('<span class="role-sep" aria-hidden="true"> / </span>');
    });
    $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

    const av = SITE.avatar || {};
    // el avatar del hero lleva texto alternativo; los de nav/modal son decorativos (alt="")
    $$('img[data-avatar]').forEach((img) => { img.src = av.gif; img.alt = ''; });
    const heroImg = $('.hero__avatar img');
    if (heroImg) heroImg.alt = av.alt || '';
    $$('source[data-avatar-still]').forEach((s) => (s.srcset = av.still || av.gif));

    const cv = SITE.contact && SITE.contact.cv;
    const cvLi = $('.nav__cv');
    if (cv) $('[data-cv]', cvLi).href = cv;
    else cvLi.hidden = true;

    // About
    const a = SITE.about || {};
    const intro = $('[data-about-intro]');
    if (intro) intro.innerHTML = (a.intro || []).map((p) => `<p class="reveal">${esc(p)}</p>`).join('');
    const blocks = $('[data-about-blocks]');
    const colors = ['purple', 'green', 'orange', 'pink', 'teal'];
    if (blocks) blocks.innerHTML = (a.blocks || []).map((b, i) =>
      `<div class="about__block reveal" data-color="${colors[i % colors.length]}"><h3>${esc(b.title)}</h3><p>${esc(b.text)}</p></div>`).join('');
    const disc = $('[data-about-disciplines]');
    if (disc) disc.innerHTML = (a.disciplines || []).map((d) =>
      `<li class="chip" data-color="${esc(d.color || 'yellow')}">${esc(d.text)}</li>`).join('');
  }

  /* ---------------------------------------------------------------------
     2. NAVEGACIÓN — sección activa, indicador, avatar
     --------------------------------------------------------------------- */
  function initNav() {
    const nav = $('#nav');
    const dot = $('.nav__dot');
    const pill = $('.nav__pill');
    const avatarLink = $('.nav__avatar');
    const links = $$('[data-nav]');
    const dotColors = { home: 'var(--orange)', work: 'var(--purple)', about: 'var(--green)' };
    let current = null;

    function moveDot(link) {
      if (!link) return;
      const pr = pill.getBoundingClientRect();
      const lr = link.getBoundingClientRect();
      dot.style.setProperty('--dot-x', `${lr.left - pr.left + lr.width / 2 - 4.5}px`);
    }

    function setActive(id) {
      if (id === current) return;
      current = id;
      links.forEach((l) => {
        const on = l.dataset.nav === id;
        l.classList.toggle('is-active', on);
        on ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
      });
      moveDot(links.find((l) => l.dataset.nav === id));
      dot.style.setProperty('--dot', dotColors[id] || 'var(--yellow)');
      const showAvatar = id !== 'home';
      nav.classList.toggle('has-avatar', showAvatar);
      avatarLink.setAttribute('aria-hidden', String(!showAvatar));
      avatarLink.tabIndex = showAvatar ? 0 : -1;
      nav.classList.toggle('on-dark', id === 'work');
    }

    const sections = $$('[data-section]');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.dataset.section); });
      }, { rootMargin: '-45% 0px -54% 0px' });
      sections.forEach((s) => io.observe(s));
    }
    setActive('home');

    // Scroll suave también para usuarios de teclado: mover el foco a la sección
    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href').slice(1);
        const target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        history.replaceState(null, '', `#${id}`);
      });
    });

    window.addEventListener('resize', () => moveDot(links.find((l) => l.dataset.nav === current)));
    if (document.fonts) document.fonts.ready.then(() => moveDot(links.find((l) => l.dataset.nav === current)));
  }

  /* ---------------------------------------------------------------------
     3. CUADRÍCULA MASONRY
     --------------------------------------------------------------------- */
  const ratioValue = (r) => {
    if (!r) return 0.8;
    const [a, b] = String(r).split('/').map(Number);
    return b ? a / b : (a || 0.8);
  };

  /* Etiquetas de un proyecto: tags (varias) o category (una). Cada etiqueta tiene
     siempre el mismo color en todo el sitio, según su nombre. */
  const TAG_COLORS = ['purple', 'lime', 'green', 'orange', 'pink', 'teal', 'yellow', 'red'];
  const tagsOf = (p) => (Array.isArray(p.tags) && p.tags.length ? p.tags : (p.category ? [p.category] : []));
  const tagColor = (t) => {
    let h = 0;
    for (const c of String(t).toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return TAG_COLORS[h % TAG_COLORS.length];
  };
  const chipsHTML = (p) => tagsOf(p).map((t) => `<span class="chip" data-color="${tagColor(t)}">${esc(t)}</span>`).join('');

  function cardHTML(p, i) {
    const sub = [p.client, p.year].filter(Boolean).map(esc).join(' · ');
    const tags = tagsOf(p);
    return `
      <article class="card reveal" role="listitem" style="--delay:${(i % 4) * 0.06}s">
        <button class="card__btn" type="button" data-project="${i}" aria-label="Ver proyecto: ${esc(p.title)}${tags.length ? ' — ' + esc(tags.join(', ')) : ''}">
          <div class="card__media" style="--ratio:${esc(p.ratio || '4/5')}">
            <img src="${esc(projectPath(p, p.cover))}" alt="${esc(p.alt || p.title)}" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"${p.ratio ? '' : ' data-autoratio'}>
          </div>
          <span class="card__index" aria-hidden="true">${pad(i + 1)}</span>
          ${tags.length ? `<span class="card__chips">${chipsHTML(p)}</span>` : ''}
          <div class="card__info" aria-hidden="true">
            <div>
              <p class="card__title">${esc(p.title)}</p>
              ${sub ? `<p class="card__sub">${sub}</p>` : ''}
            </div>
            <span class="card__go"><svg class="icon"><use href="#i-arrow"/></svg></span>
          </div>
        </button>
      </article>`;
  }

  function initGrid() {
    const grid = $('#grid');
    if (!grid) return;
    const count = $('[data-work-count]');
    if (count) count.textContent = `${pad(PROJECTS.length)} proyectos`;
    if (!PROJECTS.length) { grid.innerHTML = '<p class="noscript">Aún no hay proyectos en js/projects.js</p>'; return; }

    const cards = PROJECTS.map((p, i) => {
      const t = document.createElement('template');
      t.innerHTML = cardHTML(p, i).trim();
      return t.content.firstChild;
    });
    const ratios = PROJECTS.map((p) => ratioValue(p.ratio));
    let cols = 0;

    function columnsFor(w) { return w < 640 ? 1 : 2; }

    function layout(force) {
      const n = columnsFor(window.innerWidth);
      if (n === cols && !force) return;
      cols = n;
      const columns = Array.from({ length: n }, () => {
        const c = document.createElement('div');
        c.className = 'grid__col';
        return c;
      });
      const heights = new Array(n).fill(0);
      // reparto voraz: cada proyecto va a la columna más corta (mantiene el orden de lectura)
      cards.forEach((card, i) => {
        let k = 0;
        for (let j = 1; j < n; j++) if (heights[j] < heights[k] - 0.01) k = j;
        columns[k].appendChild(card);
        heights[k] += 1 / ratios[i];
      });
      grid.replaceChildren(...columns);
    }
    layout(true);
    window.addEventListener('resize', () => layout(false));

    // proporción automática cuando no se definió en projects.js
    $$('img[data-autoratio]', grid).forEach((img) => {
      const apply = () => {
        if (!img.naturalWidth) return;
        const i = +img.closest('[data-project]').dataset.project;
        ratios[i] = img.naturalWidth / img.naturalHeight;
        img.parentElement.style.setProperty('--ratio', `${img.naturalWidth}/${img.naturalHeight}`);
        layout(true);
      };
      img.complete ? apply() : img.addEventListener('load', apply, { once: true });
    });

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-project]');
      if (btn) ProjectModal.open(+btn.dataset.project, btn);
    });

    // etiqueta de cursor "Ver proyecto"
    const label = $('.cursor-label');
    if (label && mqHover.matches) {
      let x = -200, y = -200, tx = x, ty = y, raf = 0;
      const tick = () => {
        x += (tx - x) * 0.22; y += (ty - y) * 0.22;
        label.style.setProperty('--x', `${x}px`);
        label.style.setProperty('--y', `${y}px`);
        raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(tick) : 0;
      };
      grid.addEventListener('pointermove', (e) => {
        tx = e.clientX; ty = e.clientY;
        if (reduced()) { x = tx; y = ty; }
        if (!raf) raf = requestAnimationFrame(tick);
        label.classList.toggle('is-on', !!e.target.closest('.card__btn'));
      });
      grid.addEventListener('pointerleave', () => label.classList.remove('is-on'));
      window.addEventListener('scroll', () => label.classList.remove('is-on'), { passive: true });
    }
  }

  /* ---------------------------------------------------------------------
     4. MODALES (dialog nativo con animación de salida)
     --------------------------------------------------------------------- */
  function makeModal(dialog, { onClose } = {}) {
    let opener = null;
    let closing = false;

    function open(trigger) {
      opener = trigger || document.activeElement;
      if (!dialog.open) {
        dialog.showModal();
        document.documentElement.classList.add('is-locked');
      }
    }
    function close() {
      if (!dialog.open || closing) return;
      closing = true;
      const finish = () => {
        dialog.classList.remove('is-closing');
        dialog.close();
        closing = false;
        document.documentElement.classList.remove('is-locked');
        if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
        onClose && onClose();
      };
      if (reduced()) return finish();
      dialog.classList.add('is-closing');
      setTimeout(finish, 300);
    }
    // ESC → animación de salida
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    // clic fuera del panel (sobre el backdrop)
    dialog.addEventListener('pointerdown', (e) => { dialog._downOnBackdrop = e.target === dialog; });
    dialog.addEventListener('click', (e) => { if (e.target === dialog && dialog._downOnBackdrop) close(); });
    $$('[data-close]', dialog).forEach((b) => b.addEventListener('click', close));
    return { open, close, dialog };
  }

  /* ----- Detalle de proyecto ----- */
  const ProjectModal = {
    init() {
      const dialog = $('#project-modal');
      if (!dialog) return;
      this.dialog = dialog;
      this.modal = makeModal(dialog);
      this.index = 0;
      // la vista de detalle es un "lienzo" a pantalla completa: el clic fuera es sobre el margen
      $('[data-pm-prev]', dialog).addEventListener('click', () => this.go(-1));
      $('[data-pm-next]', dialog).addEventListener('click', () => this.go(1));
      dialog.addEventListener('keydown', (e) => {
        if (e.target.matches('input, textarea')) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); this.go(-1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); this.go(1); }
      });
    },
    open(i, trigger) {
      this.render(i);
      this.modal.open(trigger);
      $('[data-close]', this.dialog).focus();
    },
    go(d) {
      const n = PROJECTS.length;
      this.render((this.index + d + n) % n);
    },
    render(i) {
      const p = PROJECTS[i];
      if (!p) return;
      this.index = i;
      const d = this.dialog;
      $('[data-pm-count]', d).textContent = `${pad(i + 1)} / ${pad(PROJECTS.length)}`;
      const chips = $('[data-pm-tags]', d);
      chips.innerHTML = chipsHTML(p);
      chips.hidden = !tagsOf(p).length;
      $('[data-pm-title]', d).textContent = p.title;
      const meta = [['Cliente', p.client], ['Año', p.year], ...(p.credits || []).map((c) => [c.label, c.value])]
        .filter(([, v]) => v);
      $('[data-pm-meta]', d).innerHTML = meta.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
      const desc = $('[data-pm-desc]', d);
      desc.textContent = p.description || '';
      const link = $('[data-pm-link]', d);
      if (p.link) { link.href = p.link; link.hidden = false; } else link.hidden = true;
      const imgs = [p.cover, ...(p.gallery || [])].filter(Boolean);
      const media = $('[data-pm-media]', d);
      media.innerHTML = imgs.map((f, k) =>
        `<figure><img src="${esc(projectPath(p, f))}" alt="${esc(p.title)} — imagen ${k + 1}" loading="${k ? 'lazy' : 'eager'}" decoding="async"></figure>`).join('');
      media.scrollTop = 0;
      const info = $('.project-modal__info', d);
      info.scrollTop = 0;
      // reinicia animaciones de entrada del contenido
      [...info.children].forEach((c) => { c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; });
    }
  };

  /* ----- Contacto ----- */
  function initContact() {
    const dialog = $('#contact-modal');
    if (!dialog) return;
    const c = SITE.contact || {};
    const modal = makeModal(dialog);

    $('[data-contact-heading]', dialog).textContent = c.heading || 'Contacto';
    const mail = $('[data-contact-email]', dialog);
    if (c.email) { mail.href = `mailto:${c.email}`; mail.textContent = c.email; }
    const phone = $('[data-contact-phone]', dialog);
    if (c.phone) {
      phone.textContent = c.phone;
      phone.href = `https://wa.me/${c.phone.replace(/\D/g, '')}`;
      phone.setAttribute('aria-label', `WhatsApp ${c.phone} (se abre en una pestaña nueva)`);
      phone.hidden = false;
    }
    else $('.contact-modal__email', dialog).hidden = true;

    const copyBtn = $('[data-copy-email]', dialog);
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(c.email);
        setStatus('Correo copiado al portapapeles.', 'ok');
      } catch (_) {
        setStatus(`Copia manualmente: ${c.email}`, '');
      }
    });

    const socials = $('[data-socials]', dialog);
    socials.innerHTML = (c.socials || []).filter((s) => s.url).map((s) =>
      `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.label)} (se abre en una pestaña nueva)"><svg class="icon" aria-hidden="true"><use href="#i-${esc(s.icon)}"/></svg></a></li>`).join('');

    $$('[data-open-contact]').forEach((b) => b.addEventListener('click', () => {
      modal.open(b);
      setTimeout(() => $('input[name="name"]', dialog).focus({ preventScroll: true }), reduced() ? 0 : 120);
    }));

    // Formulario
    const form = $('#contact-form');
    const status = $('.form__status', form);
    function setStatus(msg, type) {
      status.textContent = msg;
      status.className = `form__status${type ? ' is-' + type : ''}`;
    }
    // alternativa si el servicio falla: botón que abre el correo con el mensaje ya escrito
    function mailFallback(data) {
      const subject = `Proyecto — ${data.name}`;
      const body = `${data.message}\n\n— ${data.name}\n${data.email}`;
      const a = document.createElement('a');
      a.className = 'form__fallback';
      a.href = `mailto:${c.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      a.textContent = 'Enviar por correo';
      status.appendChild(document.createTextNode(' '));
      status.appendChild(a);
    }
    form.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      let firstBad = null;
      $$('[required]', form).forEach((f) => {
        const bad = !f.checkValidity() || !String(f.value).trim();
        f.setAttribute('aria-invalid', String(bad));
        if (bad && !firstBad) firstBad = f;
      });
      if (firstBad) { setStatus('Revisa los campos marcados.', 'error'); firstBad.focus(); return; }

      // campo trampa lleno = bot: se finge éxito y no se envía nada
      if (data._honey) { form.reset(); setStatus('¡Gracias! Tu mensaje fue enviado.', 'ok'); return; }

      // Servicio de formularios (config.js → contact):
      //   'web3forms'  → api.web3forms.com con la clave web3formsKey (recomendado)
      //   'formsubmit' → formsubmit.co con el correo de config.js
      //   formEndpoint → cualquier otro servicio; si se llena, tiene prioridad.
      const subjectLine = `Nuevo mensaje desde tu portafolio — ${data.name}`;
      let endpoint = '', payload = null;
      if (c.formEndpoint) {
        endpoint = c.formEndpoint;
        payload = { name: data.name, email: data.email, message: data.message, _subject: subjectLine };
      } else if (c.formService === 'web3forms' && c.web3formsKey) {
        endpoint = 'https://api.web3forms.com/submit';
        payload = { access_key: c.web3formsKey, subject: subjectLine, from_name: 'Portafolio — Javier Velásquez',
          name: data.name, email: data.email, replyto: data.email, message: data.message, botcheck: '' };
      } else if (c.formService === 'formsubmit' && c.email) {
        endpoint = `https://formsubmit.co/ajax/${encodeURIComponent(c.email)}`;
        payload = { nombre: data.name, email: data.email, mensaje: data.message, _replyto: data.email,
          _subject: subjectLine, _template: 'table', _captcha: 'false' };
      }
      if (endpoint) {
        const btn = form.querySelector('[type="submit"]');
        btn.disabled = true;
        setStatus('Enviando…', '');
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload)
          });
          const out = await res.json().catch(() => ({}));
          const msg = String(out.message || '');
          // primer uso de FormSubmit: el dueño debe activar el formulario desde su correo
          if (/activat/i.test(msg)) {
            setStatus('El formulario se está activando. Mientras tanto, puedes enviar tu mensaje por correo:', 'error');
            mailFallback(data);
            console.warn('FormSubmit:', msg);
            return;
          }
          if (!res.ok || out.success === 'false' || out.success === false) throw new Error(msg || `HTTP ${res.status}`);
          form.reset();
          setStatus('¡Gracias! Tu mensaje fue enviado. Te responderé pronto.', 'ok');
        } catch (err) {
          console.warn('No se pudo enviar el formulario:', err && err.message);
          setStatus('No se pudo enviar desde aquí. Puedes mandarlo por correo con un clic:', 'error');
          mailFallback(data);
        } finally {
          btn.disabled = false;
        }
        return;
      }
      // Sin servicio de formularios: abre el cliente de correo con el mensaje redactado
      const subject = `Proyecto — ${data.name}`;
      const body = `${data.message}\n\n— ${data.name}\n${data.email}`;
      window.location.href = `mailto:${c.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setStatus('Abriendo tu aplicación de correo…', 'ok');
    });
  }

  /* ---------------------------------------------------------------------
     5. COLLAGE "SOBRE MÍ"
     --------------------------------------------------------------------- */
  function initCollage() {
    const box = $('#collage');
    const photos = (SITE.about && SITE.about.photos) || [];
    if (!box || !photos.length) return;

    box.innerHTML = photos.map((p, i) => `
      <figure class="photo reveal" role="listitem" tabindex="0"
        style="--x:${p.x}%;--y:${p.y}%;--w:${p.w}%;--ratio:${esc(p.ratio || '87/100')};--rot0:${p.rotate || 0}deg;--rot:${p.rotate || 0}deg;--depth:${p.depth ?? 1};--z:${i + 1};--i:${i};--delay:${i * 0.12}s">
        <span class="photo__frame"><img src="${esc(p.src)}" alt="${esc(p.alt || '')}" loading="lazy" decoding="async"></span>
        ${p.caption ? `<figcaption class="photo__caption">${esc(p.caption)}</figcaption>` : ''}
      </figure>`).join('');

    const els = $$('.photo', box);

    function activate(el) {
      els.forEach((p) => {
        p.classList.toggle('is-active', p === el);
        p.style.removeProperty('--push-x');
        p.style.removeProperty('--push-y');
      });
      box.classList.toggle('has-active', !!el);
      if (!el || reduced()) return;
      // las fotos vecinas se apartan de la activa (sensación de profundidad)
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      els.forEach((p) => {
        if (p === el) return;
        const q = p.getBoundingClientRect();
        const dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy;
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.max(0, 1 - d / (r.width * 2.2)) * 26;
        p.style.setProperty('--push-x', `${(dx / d) * k}px`);
        p.style.setProperty('--push-y', `${(dy / d) * k}px`);
      });
    }

    if (mqHover.matches) {
      els.forEach((el) => {
        el.addEventListener('pointerenter', () => activate(el));
        el.addEventListener('focus', () => activate(el));
        el.addEventListener('blur', () => activate(null));
      });
      box.addEventListener('pointerleave', () => activate(null));

      // parallax según la posición del cursor dentro del collage
      if (!reduced()) {
        let raf = 0, mx = 0, my = 0;
        box.addEventListener('pointermove', (e) => {
          const r = box.getBoundingClientRect();
          mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
          my = ((e.clientY - r.top) / r.height - 0.5) * 2;
          if (!raf) raf = requestAnimationFrame(() => {
            box.style.setProperty('--mx', mx.toFixed(3));
            box.style.setProperty('--my', my.toFixed(3));
            raf = 0;
          });
        });
        box.addEventListener('pointerleave', () => { box.style.setProperty('--mx', 0); box.style.setProperty('--my', 0); });
      }
    } else {
      // táctil: tocar para traer al frente; tocar fuera o de nuevo para soltar
      els.forEach((el) => el.addEventListener('click', (e) => {
        e.stopPropagation();
        activate(el.classList.contains('is-active') ? null : el);
      }));
      document.addEventListener('click', () => activate(null));
      // inclinación ligera con el scroll para dar vida sin hover
      if (!reduced()) {
        let ticking = false;
        window.addEventListener('scroll', () => {
          if (ticking) return;
          ticking = true;
          requestAnimationFrame(() => {
            const r = box.getBoundingClientRect();
            const t = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
            box.style.setProperty('--my', (t * 1.2).toFixed(3));
            ticking = false;
          });
        }, { passive: true });
      }
    }
    // teclado: Enter/Espacio alterna la foto activa
    els.forEach((el) => el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(el.classList.contains('is-active') ? null : el); }
      if (e.key === 'Escape') activate(null);
    }));
  }

  /* ---------------------------------------------------------------------
     6. REVELADO AL HACER SCROLL
     --------------------------------------------------------------------- */
  function initReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window) || reduced()) { items.forEach((el) => el.classList.add('is-visible')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------------------------------------------------------------------
     7. ETIQUETAS CON FÍSICA (espera a las fuentes para medir bien)
     --------------------------------------------------------------------- */
  // en pantallas pequeñas se limita la cantidad para que la pila no tape el nombre
  function heroItems() {
    const tags = SITE.tags || [], skills = SITE.skills || [];
    const lim = SITE.heroMobile || {};
    if (window.innerWidth >= 640) return { tags, skills };
    return { tags: tags.slice(0, lim.tags || tags.length), skills: skills.slice(0, lim.skills || skills.length) };
  }

  function initTags() {
    const container = $('#tags');
    const binCfg = SITE.bin || {};
    const binEl = $('#bin');
    if (binEl && binCfg.enabled === false) binEl.remove();
    const go = () => window.TagPhysics && window.TagPhysics.init(
      container,
      heroItems(),
      {
        reducedMotion: reduced(),
        bin: binCfg.enabled === false ? null : binEl,
        capacity: binCfg.capacity || 10,
        statusEl: $('[data-bin-status]'),
        // coordenadas del hero → coordenadas de pantalla (la malla es fija)
        onExplode: (x, y) => {
          if (!mesh || !mesh.pulse) return;
          const r = container.getBoundingClientRect();
          mesh.pulse(x + r.left, y + r.top);
        }
      }
    );
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    // no esperar indefinidamente si las fuentes no cargan (offline)
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(() => setTimeout(go, 250));
  }

  /* --------------------------------------------------------------------- */
  let mesh = null;
  function initMesh() {
    if (window.MeshField) mesh = window.MeshField.init($('.site-mesh'), { reducedMotion: reduced() });
  }

  /* Profundidad del hero: el bloque del nombre y el avatar se inclina en 3D
     y cada capa se desplaza distinto según el cursor (parallax). */
  /* Desenfoque al hacer scroll: la sección que sale por arriba se desenfoca y la
     que entra por abajo llega desenfocada y se aclara. Solo se aplica filtro en
     las zonas de transición; el resto del tiempo no hay ningún efecto activo. */
  function initScrollBlur() {
    if (reduced()) return;
    const secs = $$('main > section');
    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      const maxScroll = document.documentElement.scrollHeight - vh;
      const left = Math.max(0, maxScroll - window.scrollY);       // cuánto se puede bajar aún
      const max = window.innerWidth < 640 ? 4 : 7;                 // px de desenfoque máximo
      secs.forEach((sec) => {
        const r = sec.getBoundingClientRect();
        const out = clamp01((vh * 0.55 - r.bottom) / (vh * 0.55));           // saliendo por arriba
        const target = Math.max(vh * 0.3, r.top - left);                      // donde llegará a quedar
        const inn = clamp01((r.top - target) / (vh * 0.7));                   // entrando por abajo
        const visible = r.bottom > 0 && r.top < vh;
        const t = visible ? Math.max(out, inn) : 0;
        if (t < 0.01) {
          if (sec.dataset.blur) { sec.style.filter = ''; sec.style.opacity = ''; delete sec.dataset.blur; }
          return;
        }
        const e = t * t * (3 - 2 * t);
        sec.style.filter = `blur(${(e * max).toFixed(2)}px)`;
        sec.style.opacity = (1 - e * 0.35).toFixed(3);
        sec.dataset.blur = '1';
      });
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  function initHeroDepth() {
    const hero = $('#home');
    const stage = $('.hero__stage');
    if (!hero || !stage || reduced() || !mqHover.matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const tick = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;      // suavizado: se siente con peso
      stage.style.setProperty('--hx', x.toFixed(4));
      stage.style.setProperty('--hy', y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
    hero.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;   // -1 … 1
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      go();
    });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; go(); });
  }

  /* ---------------------------------------------------------------------
     8. CLIENTES — carrusel infinito en un solo tono
     --------------------------------------------------------------------- */
  function initClients() {
    const cfg = SITE.clients || {};
    const box = $('[data-clients]');
    const section = $('#clientes');
    const list = (cfg.list || []).filter((c) => c && c.name);
    if (!box || !list.length) { if (section) section.remove(); return; }
    $('[data-clients-title]').textContent = cfg.title || 'Clientes';
    const item = (c, hidden) => `<li class="marquee__item"${hidden ? ' aria-hidden="true"' : ''}>${
      c.logo
        ? `<img class="marquee__logo" src="${esc(c.logo)}" alt="${hidden ? '' : esc(c.name)}" loading="lazy" decoding="async">`
        : `<span class="marquee__name">${esc(c.name)}</span>`
    }</li>`;
    // la lista se repite para que el giro no tenga cortes; la copia se oculta a lectores de pantalla
    let set = list.map((c) => item(c, false)).join('');
    let copy = list.map((c) => item(c, true)).join('');
    if (list.length < 6) { set += copy; copy += copy; }
    $('.marquee__track', box).innerHTML = set + copy;
    // equilibrio óptico: los logos anchos se reducen y los cuadrados crecen un poco
    box.querySelectorAll('.marquee__logo').forEach((img) => {
      const fit = () => {
        if (!img.naturalWidth) return;
        const k = Math.sqrt(2.6 / (img.naturalWidth / img.naturalHeight));
        img.style.setProperty('--k', Math.max(0.7, Math.min(1.45, k)).toFixed(3));
      };
      img.complete ? fit() : img.addEventListener('load', fit, { once: true });
    });
    box.style.setProperty('--speed', `${Number(cfg.speed) || 45}s`);
  }

  function boot() {
    fillContent();
    initMesh();
    initHeroDepth();
    initScrollBlur();
    initNav();
    initGrid();
    ProjectModal.init();
    initContact();
    initCollage();
    initClients();
    initReveal();
    initTags();
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
