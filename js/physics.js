/* =========================================================================
   physics.js — etiquetas, círculos de habilidades y basurero (Matter.js)
   - Etiquetas (rectángulos) y círculos con icono comparten el mismo mundo.
   - Caen desde distintas alturas, rebotan, ruedan y rotan.
   - Se arrastran con mouse / touch (Pointer Events) y se pueden lanzar.
   - Al agarrar un círculo aparece su % de manejo (anillo + popup).
   - BASURERO: suelta o lanza un elemento sobre él y se lo traga. Cuando se
     llena, explota y todo vuelve a salir disparado. El contador vuelve a 0.
   - Teclado: Enter/Espacio lanza, flechas empujan, Supr/Retroceso → basurero.
   - El bucle se pausa fuera de pantalla, con la pestaña oculta o en reposo.
   ========================================================================= */
(function () {
  'use strict';

  const RING_R = 46;
  const RING_C = 2 * Math.PI * RING_R;
  const THROW_WINDOW = 2500;   // ms tras soltar en los que un lanzamiento puede caer en el basurero

  function makeTag(t) {
    const li = document.createElement('li');
    li.className = 'tag';
    li.textContent = t.text;
    li.dataset.color = t.color || 'yellow';
    li.tabIndex = 0;
    li.setAttribute('role', 'button');
    li.setAttribute('aria-label', `${t.text}. Enter para lanzarla, Suprimir para tirarla al basurero`);
    return li;
  }

  function makeSkill(s) {
    const li = document.createElement('li');
    const level = Math.max(0, Math.min(100, Number(s.level) || 0));
    li.className = 'skill';
    li.dataset.color = s.color || 'yellow';
    li.tabIndex = 0;
    li.setAttribute('role', 'button');
    li.setAttribute('aria-label', `${s.name}: ${level}% de manejo`);
    li.innerHTML = `
      <svg class="skill__ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle class="skill__track" cx="50" cy="50" r="${RING_R}"/>
        <circle class="skill__bar" cx="50" cy="50" r="${RING_R}"
          stroke-dasharray="${RING_C.toFixed(2)}" style="--off:${(RING_C * (1 - level / 100)).toFixed(2)};--full:${RING_C.toFixed(2)}"/>
      </svg>
      <svg class="skill__icon" aria-hidden="true"><use href="#s-${s.icon}"/></svg>`;
    return li;
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const rand = (a, b) => a + Math.random() * (b - a);

  const TagPhysics = {
    init(container, data = {}, opts = {}) {
      const tags = data.tags || [];
      const skills = data.skills || [];
      if (!container || !(tags.length + skills.length)) return null;
      const reduced = !!opts.reducedMotion;
      const section = container.parentElement;

      // ---------- DOM ----------
      const defs = [
        ...tags.map((t) => ({ kind: 'tag', data: t, el: makeTag(t) })),
        ...skills.map((s) => ({ kind: 'skill', data: s, el: makeSkill(s) }))
      ];
      defs.forEach((d) => container.appendChild(d.el));

      const pop = document.createElement('div');
      pop.className = 'skill-pop';
      pop.setAttribute('aria-hidden', 'true');
      pop.innerHTML = '<span class="skill-pop__name"></span><span class="skill-pop__val"><b>0</b>%</span><span class="skill-pop__bar"><i></i></span>';
      section.appendChild(pop);
      const popName = pop.querySelector('.skill-pop__name');
      const popVal = pop.querySelector('b');
      const popBar = pop.querySelector('i');

      if (typeof window.Matter === 'undefined') {
        container.classList.add('is-static');
        if (opts.bin) opts.bin.hidden = true;
        layoutStatic(container, defs.map((d) => d.el));
        window.addEventListener('resize', () => layoutStatic(container, defs.map((d) => d.el)));
        return null;
      }

      const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = window.Matter;
      const engine = Engine.create({ enableSleeping: true });
      engine.gravity.y = 1.05;
      engine.positionIterations = 8;
      engine.velocityIterations = 6;
      const world = engine.world;

      let W = container.clientWidth;
      let H = container.clientHeight;
      let walls = [];
      const WALL = 400;

      function buildWalls() {
        if (walls.length) Composite.remove(world, walls);
        const opt = { isStatic: true, friction: 0.6, restitution: 0.2 };
        walls = [
          Bodies.rectangle(W / 2, H + WALL / 2, W * 3, WALL, opt),          // suelo
          Bodies.rectangle(-WALL / 2, H / 2 - H, WALL, H * 4, opt),         // izquierda
          Bodies.rectangle(W + WALL / 2, H / 2 - H, WALL, H * 4, opt),      // derecha
          Bodies.rectangle(W / 2, -H * 2 - WALL / 2, W * 3, WALL, opt)      // techo lejano
        ];
        Composite.add(world, walls);
      }

      // ---------- Basurero ----------
      const binEl = opts.bin || null;
      const total = defs.length;
      const capacity = Math.max(1, Math.min(total, Number(opts.capacity) || 10));
      const bin = { el: binEl, body: null, L: 0, T: 0, R: 0, B: 0, cx: 0, count: 0, open: false };
      const binFill = binEl && binEl.querySelector('[data-bin-fill]');
      const binCount = binEl && binEl.querySelector('[data-bin-count]');
      const binCap = binEl && binEl.querySelector('[data-bin-cap]');
      const binStatus = opts.statusEl || null;
      if (binCap) binCap.textContent = capacity;

      function buildBin() {
        if (!binEl) return;
        if (bin.body) Composite.remove(world, bin.body);
        const shell = binEl.querySelector('.bin__can') || binEl;
        const br = shell.getBoundingClientRect();
        const cr = container.getBoundingClientRect();
        bin.L = br.left - cr.left; bin.R = br.right - cr.left;
        bin.T = br.top - cr.top; bin.B = br.bottom - cr.top;
        bin.cx = (bin.L + bin.R) / 2;
        const w = bin.R - bin.L, h = bin.B - bin.T;
        bin.body = Bodies.rectangle(bin.cx, bin.T + h / 2, w, h, { isStatic: true, friction: 0.5, restitution: 0.3, chamfer: { radius: 6 } });
        Composite.add(world, bin.body);
      }
      // zona "boca" del basurero (encima de la tapa)
      function inMouth(it, extra = 0) {
        if (!binEl) return false;
        const { x, y } = it.body.position;
        return x > bin.L - 14 && x < bin.R + 14 && y > bin.T - 80 - extra && y < bin.T + 24;
      }
      function setOpen(v) {
        if (!binEl || v === bin.open) return;
        bin.open = v;
        binEl.classList.toggle('is-open', v);
      }
      function updateBinUI() {
        if (!binEl) return;
        binCount.textContent = bin.count;
        const ratio = bin.count / capacity;
        binEl.classList.toggle('is-warn', ratio >= 0.7 && ratio < 1);
        binEl.style.setProperty('--fill', ratio.toFixed(3));
      }
      function announce(msg) { if (binStatus) binStatus.textContent = msg; }

      // ---------- Cuerpos ----------
      buildWalls();
      buildBin();

      const order = shuffle(defs.slice());
      const items = order.map((d, i) => {
        const w = d.el.offsetWidth;
        const h = d.el.offsetHeight;
        let x = 0, y = 0, angle = 0;
        if (!reduced) {
          const margin = Math.min(120, W * 0.1);
          x = margin + Math.random() * (W - margin * 2);
          // evita nacer justo encima del basurero
          if (binEl && x > bin.L - w / 2 - 10 && x < bin.R + w / 2 + 10) x = Math.max(w, bin.L - w / 2 - 20 - Math.random() * W * 0.4);
          y = -h - 40 - i * (H * 0.045) - Math.random() * H * 0.3;
          angle = (Math.random() - 0.5) * 0.6;
        }
        const common = { frictionAir: 0.012, density: 0.0018, angle };
        const body = d.kind === 'skill'
          ? Bodies.circle(x, y, w / 2, { ...common, restitution: 0.5, friction: 0.12, frictionStatic: 0.4 })
          : Bodies.rectangle(x, y, w, h, { ...common, chamfer: { radius: Math.min(7, h / 2) }, restitution: 0.42, friction: 0.35, frictionStatic: 0.6 });
        if (!reduced) Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.035);
        return { ...d, body, w, h, trashed: false, thrownAt: 0 };
      });

      function placeOnFloor() {
        let cx = 16, base = H, rowH = 0;
        const limit = binEl ? bin.L - 12 : W - 16;
        const sorted = items.filter((it) => !it.trashed).sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'skill' ? 1 : -1));
        sorted.forEach((it) => {
          if (cx + it.w > limit) { cx = 16; base -= rowH + 6; rowH = 0; }
          Body.setPosition(it.body, { x: cx + it.w / 2, y: base - it.h / 2 - 2 });
          Body.setAngle(it.body, 0);
          Body.setVelocity(it.body, { x: 0, y: 0 });
          rowH = Math.max(rowH, it.h);
          cx += it.w + 8;
        });
      }
      if (reduced) placeOnFloor();

      Composite.add(world, items.map((i) => i.body));
      container.classList.add('is-physics');

      // ---------- Popup ----------
      let popItem = null, countRaf = 0;
      function showPop(it) {
        if (it.kind !== 'skill' || it.trashed) return;
        const level = Math.max(0, Math.min(100, Number(it.data.level) || 0));
        if (popItem !== it) {
          popItem = it;
          popName.textContent = it.data.name;
          pop.style.setProperty('--c', `var(--${it.data.color || 'yellow'})`);
          cancelAnimationFrame(countRaf);
          const t0 = performance.now(), dur = reduced ? 0 : 650;
          const tick = (t) => {
            const p = dur ? Math.min(1, (t - t0) / dur) : 1;
            const e = 1 - Math.pow(1 - p, 3);
            popVal.textContent = Math.round(level * e);
            popBar.style.transform = `scaleX(${(level / 100) * e})`;
            if (p < 1) countRaf = requestAnimationFrame(tick);
          };
          countRaf = requestAnimationFrame(tick);
        }
        placePop();
        pop.classList.add('is-on');
      }
      function hidePop(it) {
        if (it && popItem !== it) return;
        pop.classList.remove('is-on');
        popItem = null;
      }
      function placePop() {
        if (!popItem) return;
        const { x, y } = popItem.body.position;
        const half = (pop.offsetWidth || 120) / 2;
        const px = Math.max(half + 8, Math.min(W - half - 8, x));
        const above = y - popItem.h / 2 - 14;
        const py = above < 70 ? y + popItem.h / 2 + 14 + pop.offsetHeight : above;
        pop.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }

      // ---------- Render ----------
      function render() {
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          if (it.trashed) continue;
          const { x, y } = it.body.position;
          it.el.style.transform = `translate3d(${(x - it.w / 2).toFixed(2)}px, ${(y - it.h / 2).toFixed(2)}px, 0) rotate(${it.body.angle.toFixed(4)}rad)`;
        }
        placePop();
      }

      const drags = new Map(); // pointerId -> { constraint, item }

      // ---------- Tragar / explotar ----------
      let exploding = false;

      function trash(it) {
        if (it.trashed || !binEl || exploding) return;
        // suelta cualquier arrastre activo sobre este elemento
        for (const [id, d] of drags) if (d.item === it) { Composite.remove(world, d.constraint); drags.delete(id); }
        it.trashed = true;
        it.el.classList.remove('is-dragging');
        Composite.remove(world, it.body);
        hidePop(it);
        const wasFocused = document.activeElement === it.el;
        it.el.tabIndex = -1;
        it.el.setAttribute('aria-hidden', 'true');

        const { x, y } = it.body.position;
        const finish = () => { it.el.classList.add('is-trashed'); };
        if (reduced || !it.el.animate) finish();
        else {
          const from = `translate3d(${x - it.w / 2}px, ${y - it.h / 2}px, 0) rotate(${it.body.angle}rad) scale(1)`;
          const mid = `translate3d(${bin.cx - it.w / 2}px, ${bin.T - it.h / 2 - 40}px, 0) rotate(${it.body.angle + 1.4}rad) scale(.7)`;
          const to = `translate3d(${bin.cx - it.w / 2}px, ${bin.T - it.h / 2 + 18}px, 0) rotate(${it.body.angle + 2.4}rad) scale(.15)`;
          const a = it.el.animate([{ transform: from, opacity: 1 }, { transform: mid, opacity: 1, offset: 0.55 }, { transform: to, opacity: 0 }],
            { duration: 420, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
          a.onfinish = () => { finish(); a.cancel(); };
        }

        // franja de color dentro del basurero
        if (binFill) {
          const band = document.createElement('span');
          band.className = 'bin__band';
          band.dataset.color = it.data.color || 'yellow';
          band.style.height = `${100 / capacity}%`;
          binFill.appendChild(band);
        }
        bin.count++;
        updateBinUI();
        binEl.classList.remove('is-gulp'); void binEl.offsetWidth; binEl.classList.add('is-gulp');
        const label = it.kind === 'skill' ? it.data.name : it.data.text;
        announce(`${label} al basurero. ${bin.count} de ${capacity}.`);
        if (wasFocused) {
          const next = items.find((o) => !o.trashed);
          if (next) next.el.focus({ preventScroll: true });
        }
        if (bin.count >= capacity) setTimeout(explode, reduced ? 0 : 380);
        start();
      }

      function explode() {
        if (exploding) return;
        exploding = true;
        const mouthY = bin.T;
        binEl.classList.remove('is-warn');
        if (!reduced) {
          binEl.classList.add('is-boom');
          burst(bin.cx, mouthY);
          if (typeof opts.onExplode === 'function') opts.onExplode(bin.cx, mouthY);
        }
        announce('¡El basurero explotó! Todo vuelve a empezar.');

        const release = () => {
          const out = items.filter((it) => it.trashed);
          out.forEach((it, k) => {
            it.trashed = false;
            it.el.classList.remove('is-trashed');
            it.el.getAnimations && it.el.getAnimations().forEach((a) => a.cancel());
            it.el.tabIndex = 0;
            it.el.removeAttribute('aria-hidden');
            const x = bin.cx + rand(-bin.R + bin.L, bin.R - bin.L) * 0.3;
            const y = mouthY - it.h / 2 - 12 - k * 6;
            Body.setPosition(it.body, { x, y });
            Body.setAngle(it.body, rand(-1, 1));
            Composite.add(world, it.body);
            if (reduced) {
              Body.setVelocity(it.body, { x: 0, y: 0 });
            } else {
              // sale disparado, sobre todo hacia el lado con más espacio
              const dir = bin.cx > W / 2 ? -1 : 1;
              Body.setVelocity(it.body, { x: dir * rand(3, 17) + rand(-3, 3), y: -rand(15, 27) });
              Body.setAngularVelocity(it.body, rand(-0.35, 0.35));
            }
            Sleeping.set(it.body, false);
          });
          // onda expansiva sobre los elementos cercanos
          if (!reduced) items.forEach((it) => {
            if (it.trashed || out.includes(it)) return;
            const dx = it.body.position.x - bin.cx, dy = it.body.position.y - mouthY;
            const d = Math.hypot(dx, dy);
            if (d > 320) return;
            const k = (1 - d / 320) * 0.05 * it.body.mass;
            Sleeping.set(it.body, false);
            Body.applyForce(it.body, it.body.position, { x: (dx / (d || 1)) * k, y: -Math.abs(dy / (d || 1)) * k - k * 0.6 });
          });
          if (reduced) placeOnFloor();
          bin.count = 0;
          if (binFill) binFill.replaceChildren();
          updateBinUI();
          render();
          start();
          setTimeout(() => { binEl.classList.remove('is-boom'); exploding = false; }, reduced ? 0 : 650);
        };
        reduced ? release() : setTimeout(release, 230);
      }

      // partículas y onda (DOM + Web Animations, se eliminan solas)
      function burst(x, y) {
        if (!section.animate) return;
        const colors = ['green', 'yellow', 'purple', 'orange', 'lime', 'pink', 'teal', 'red'];
        const frag = document.createDocumentFragment();
        const ring = document.createElement('span');
        ring.className = 'boom-ring';
        ring.style.left = `${x}px`; ring.style.top = `${y}px`;
        frag.appendChild(ring);
        ring.animate([{ transform: 'translate(-50%,-50%) scale(.1)', opacity: 0.9 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }],
          { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => ring.remove();
        for (let i = 0; i < 26; i++) {
          const p = document.createElement('span');
          p.className = 'boom-bit';
          p.dataset.color = colors[i % colors.length];
          if (i % 3 === 0) p.classList.add('is-round');
          p.style.left = `${x}px`; p.style.top = `${y}px`;
          frag.appendChild(p);
          const ang = rand(-Math.PI, 0) + rand(-0.3, 0.3);
          const dist = rand(90, 260);
          const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
          const r = rand(-540, 540);
          p.animate([
            { transform: 'translate(-50%,-50%) translate(0,0) rotate(0) scale(1)', opacity: 1 },
            { transform: `translate(-50%,-50%) translate(${dx}px, ${dy}px) rotate(${r * 0.6}deg) scale(1)`, opacity: 1, offset: 0.55 },
            { transform: `translate(-50%,-50%) translate(${dx * 1.25}px, ${dy + 160}px) rotate(${r}deg) scale(.6)`, opacity: 0 }
          ], { duration: rand(800, 1200), easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => p.remove();
        }
        section.appendChild(frag);
      }

      // ---------- Bucle con paso fijo ----------
      let running = false, visible = true, raf = 0, last = 0, acc = 0;
      const STEP = 1000 / 60;
      function loop(t) {
        if (!running) return;
        const dt = Math.min(t - (last || t), 100);
        last = t;
        acc += dt;
        let n = 0;
        while (acc >= STEP && n < 4) { Engine.update(engine, STEP); acc -= STEP; n++; }
        if (n === 4) acc = 0;

        // basurero: tapa abierta si algo arrastrado está cerca; tragar lanzamientos
        if (binEl && !exploding) {
          let near = false;
          for (const d of drags.values()) if (inMouth(d.item, 60)) near = true;
          setOpen(near);
          const now = performance.now();
          for (const it of items) {
            if (it.trashed || !it.thrownAt) continue;
            if (now - it.thrownAt > THROW_WINDOW) { it.thrownAt = 0; continue; }
            if (inMouth(it)) trash(it);
          }
        }

        render();
        if (!drags.size && items.every((it) => it.trashed || it.body.isSleeping) && !items.some((it) => it.thrownAt)) {
          running = false; return;
        }
        raf = requestAnimationFrame(loop);
      }
      function start() {
        if (running || !visible || document.hidden) return;
        running = true; last = 0; acc = 0;
        raf = requestAnimationFrame(loop);
      }
      function stop() { running = false; cancelAnimationFrame(raf); }

      render();
      updateBinUI();
      requestAnimationFrame(() => items.forEach((it) => it.el.classList.add('is-ready')));
      start();

      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          visible = entries[0].isIntersecting;
          visible ? start() : stop();
        }).observe(container);
      }
      document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

      // ---------- Puntero ----------
      function local(e) {
        const r = container.getBoundingClientRect();
        return {
          x: Math.max(4, Math.min(W - 4, e.clientX - r.left)),
          y: Math.max(-H, Math.min(H - 4, e.clientY - r.top))
        };
      }
      function wake(body) { Sleeping.set(body, false); }

      items.forEach((it) => {
        const el = it.el;
        el.addEventListener('pointerdown', (e) => {
          if (it.trashed || exploding) return;
          if (e.button !== undefined && e.button !== 0) return;
          e.preventDefault();
          el.setPointerCapture(e.pointerId);
          const p = local(e);
          const b = it.body;
          wake(b);
          const constraint = Constraint.create({
            pointA: { x: p.x, y: p.y },
            bodyB: b,
            pointB: { x: p.x - b.position.x, y: p.y - b.position.y },
            length: 0,
            stiffness: 0.18,
            damping: 0.08
          });
          Composite.add(world, constraint);
          drags.set(e.pointerId, { constraint, item: it });
          el.classList.add('is-dragging');
          it.thrownAt = 0;
          Body.setAngularVelocity(b, b.angularVelocity * 0.3);
          showPop(it);
          start();
        });
        el.addEventListener('pointermove', (e) => {
          const d = drags.get(e.pointerId);
          if (!d) return;
          const p = local(e);
          d.constraint.pointA.x = p.x;
          d.constraint.pointA.y = p.y;
          wake(d.item.body);
        });
        const release = (e) => {
          const d = drags.get(e.pointerId);
          if (!d) return;
          Composite.remove(world, d.constraint);
          drags.delete(e.pointerId);
          el.classList.remove('is-dragging');
          setOpen(false);
          // soltado encima del basurero → directo adentro
          if (inMouth(it, 60)) { trash(it); return; }
          const v = it.body.velocity;
          const max = 38, sp = Math.hypot(v.x, v.y);
          if (sp > max) Body.setVelocity(it.body, { x: (v.x / sp) * max, y: (v.y / sp) * max });
          it.thrownAt = performance.now();   // si cae en la boca en los próximos segundos, se lo traga
          if (e.pointerType === 'mouse') { if (!el.matches(':hover')) hidePop(it); }
          else setTimeout(() => { if (!el.classList.contains('is-dragging')) hidePop(it); }, 1400);
        };
        el.addEventListener('pointerup', release);
        el.addEventListener('pointercancel', release);
        el.addEventListener('lostpointercapture', release);

        el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') showPop(it); });
        el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !el.classList.contains('is-dragging')) hidePop(it); });
        el.addEventListener('focus', () => showPop(it));
        el.addEventListener('blur', () => hidePop(it));

        el.addEventListener('keydown', (e) => {
          if (it.trashed) return;
          const b = it.body;
          const k = e.key;
          if ((k === 'Delete' || k === 'Backspace') && binEl) { e.preventDefault(); trash(it); return; }
          let f = null;
          if (k === 'Enter' || k === ' ') f = { x: (Math.random() - 0.5) * 0.02, y: -0.06 };
          else if (k === 'ArrowLeft') f = { x: -0.03, y: -0.01 };
          else if (k === 'ArrowRight') f = { x: 0.03, y: -0.01 };
          else if (k === 'ArrowUp') f = { x: 0, y: -0.045 };
          if (!f) return;
          e.preventDefault();
          wake(b);
          Body.applyForce(b, b.position, { x: f.x * b.mass, y: f.y * b.mass });
          Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.25);
          it.thrownAt = performance.now();
          start();
        });
      });

      // ---------- Reacción al cursor ----------
      if (!reduced) {
        let lx = null, ly = null, lt = 0;
        section.addEventListener('pointermove', (e) => {
          if (e.pointerType !== 'mouse' || drags.size) return;
          const p = local(e);
          const now = performance.now();
          if (lx === null) { lx = p.x; ly = p.y; lt = now; return; }
          const dt = Math.max(8, now - lt);
          const vx = (p.x - lx) / dt, vy = (p.y - ly) / dt;
          lx = p.x; ly = p.y; lt = now;
          const speed = Math.hypot(vx, vy);
          if (speed < 0.15) return;
          const R = 110;
          for (const it of items) {
            if (it.trashed) continue;
            const b = it.body;
            const dx = b.position.x - p.x, dy = b.position.y - p.y;
            const dist = Math.hypot(dx, dy);
            const reach = R + Math.max(it.w, it.h) / 2;
            if (dist > reach) continue;
            const fall = 1 - dist / reach;
            const k = Math.min(speed, 3) * fall * 0.0022 * b.mass;
            const nx = dx / (dist || 1), ny = dy / (dist || 1);
            wake(b);
            Body.applyForce(b, { x: p.x, y: p.y }, {
              x: (nx * 0.6 + (vx / (speed || 1)) * 0.4) * k,
              y: (ny * 0.6 + (vy / (speed || 1)) * 0.4) * k - k * 0.5
            });
          }
          start();
        });
        section.addEventListener('pointerleave', () => { lx = null; });
      }

      // ---------- Resize ----------
      let rt;
      window.addEventListener('resize', () => {
        clearTimeout(rt);
        rt = setTimeout(() => {
          const nW = container.clientWidth, nH = container.clientHeight;
          if (nW === W && nH === H) return;
          W = nW; H = nH;
          buildWalls();
          buildBin();
          items.forEach((it) => {
            const w = it.el.offsetWidth, h = it.el.offsetHeight;
            if (w && h && (Math.abs(w - it.w) > 1 || Math.abs(h - it.h) > 1)) {
              Body.scale(it.body, w / it.w, h / it.h);
              it.w = w; it.h = h;
            }
            if (it.trashed) return;
            const b = it.body;
            const x = Math.max(it.w / 2 + 2, Math.min(W - it.w / 2 - 2, b.position.x));
            const y = Math.min(H - it.h / 2 - 2, b.position.y);
            Body.setPosition(b, { x, y });
            wake(b);
          });
          if (reduced) placeOnFloor();
          render();
          start();
        }, 150);
      });

      return { engine, items, start, stop, explode };
    }
  };

  function layoutStatic(container, els) {
    const W = container.clientWidth, H = container.clientHeight;
    let cx = 16, base = H, rowH = 0;
    els.forEach((el) => {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (cx + w > W - 16) { cx = 16; base -= rowH + 6; rowH = 0; }
      el.style.transform = `translate(${cx}px, ${base - h - 2}px)`;
      rowH = Math.max(rowH, h);
      cx += w + 8;
    });
  }

  window.TagPhysics = TagPhysics;
})();
