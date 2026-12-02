/* =========================================================================
   mesh.js — malla de fondo de TODO el sitio que se deforma con el cursor
   - Un solo <canvas> fijo detrás del contenido.
   - Las secciones marcadas con data-mesh="dark" se pintan oscuras dentro del
     canvas y ahí las líneas se dibujan en blanco; en el resto, en gris.
   - Cada intersección es un punto con resorte: el cursor (o el dedo, o una
     etiqueta arrastrada) los empuja y vuelven a su sitio con un rebote.
   - Solo anima mientras hay movimiento; al hacer scroll solo se redibuja.
   Ajustes rápidos en DEFAULTS.
   ========================================================================= */
(function () {
  'use strict';

  const DEFAULTS = {
    spacing: 42,          // separación de la malla en px (escritorio)
    spacingMobile: 30,
    radius: 190,          // radio de influencia del cursor
    strength: 34,         // desplazamiento máximo en px
    stiffness: 0.11,      // fuerza del resorte
    damping: 0.8,         // amortiguación (más alto = más "gelatina")
    light: { bg: null,      line: 'rgba(21, 21, 21, 0.075)',  dot: '21, 21, 21' },
    dark:  { bg: '#1d1d1d', line: 'rgba(255, 255, 255, 0.075)', dot: '255, 255, 255' }
  };

  const MeshField = {
    init(canvas, opts = {}) {
      if (!canvas || !canvas.getContext) return null;
      const cfg = { ...DEFAULTS, ...opts };
      const reduced = !!opts.reducedMotion;
      const ctx = canvas.getContext('2d');
      const darkEls = () => Array.from(document.querySelectorAll('[data-mesh="dark"]'));
      let W = 0, H = 0, dpr = 1, cols = 0, rows = 0, S = cfg.spacing, pts = 0;
      let ox, oy, px, py, vx, vy;
      const pointer = { x: -9999, y: -9999, active: false };
      let running = false, raf = 0, drawQueued = false;

      document.documentElement.classList.add('has-mesh');

      function build() {
        W = window.innerWidth; H = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        S = W < 640 ? cfg.spacingMobile : cfg.spacing;
        cols = Math.ceil(W / S) + 3;
        rows = Math.ceil(H / S) + 3;
        const offX = (W - (cols - 1) * S) / 2;
        const offY = -S;
        pts = cols * rows;
        ox = new Float32Array(pts); oy = new Float32Array(pts);
        px = new Float32Array(pts); py = new Float32Array(pts);
        vx = new Float32Array(pts); vy = new Float32Array(pts);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          ox[k] = px[k] = offX + i * S;
          oy[k] = py[k] = offY + j * S;
        }
        draw();
      }

      function step() {
        const R = cfg.radius, R2 = R * R, F = cfg.strength;
        const k = cfg.stiffness, d = cfg.damping;
        let energy = 0;
        for (let i = 0; i < pts; i++) {
          let tx = ox[i], ty = oy[i];
          if (pointer.active) {
            const dx = ox[i] - pointer.x, dy = oy[i] - pointer.y;
            const dist2 = dx * dx + dy * dy;
            if (dist2 < R2) {
              const dist = Math.sqrt(dist2) || 1;
              const f = 1 - dist / R;
              const push = f * f * (3 - 2 * f) * F;      // smoothstep: lente suave
              tx += (dx / dist) * push;
              ty += (dy / dist) * push;
            }
          }
          vx[i] = (vx[i] + (tx - px[i]) * k) * d;
          vy[i] = (vy[i] + (ty - py[i]) * k) * d;
          px[i] += vx[i]; py[i] += vy[i];
          energy += Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(px[i] - tx) + Math.abs(py[i] - ty);
        }
        return energy;
      }

      function gridPath() {
        ctx.beginPath();
        for (let j = 0; j < rows; j++) {
          const b = j * cols;
          ctx.moveTo(px[b], py[b]);
          for (let i = 1; i < cols; i++) ctx.lineTo(px[b + i], py[b + i]);
        }
        for (let i = 0; i < cols; i++) {
          ctx.moveTo(px[i], py[i]);
          for (let j = 1; j < rows; j++) ctx.lineTo(px[j * cols + i], py[j * cols + i]);
        }
      }

      function draw() {
        drawQueued = false;
        ctx.clearRect(0, 0, W, H);
        // zonas oscuras visibles (en coordenadas de la pantalla)
        const rects = [];
        for (const el of darkEls()) {
          const r = el.getBoundingClientRect();
          if (r.bottom > 0 && r.top < H) rects.push([r.left, Math.max(0, r.top), r.width, Math.min(H, r.bottom) - Math.max(0, r.top)]);
        }
        ctx.fillStyle = cfg.dark.bg;
        for (const r of rects) ctx.fillRect(r[0], r[1], r[2], r[3]);

        ctx.lineWidth = 1;
        // líneas grises fuera de las zonas oscuras
        ctx.save();
        if (rects.length) {
          ctx.beginPath(); ctx.rect(0, 0, W, H);
          for (const r of rects) ctx.rect(r[0], r[1], r[2], r[3]);
          ctx.clip('evenodd');
        }
        gridPath(); ctx.strokeStyle = cfg.light.line; ctx.stroke();
        ctx.restore();
        // líneas blancas dentro de las zonas oscuras
        if (rects.length) {
          ctx.save();
          ctx.beginPath();
          for (const r of rects) ctx.rect(r[0], r[1], r[2], r[3]);
          ctx.clip();
          gridPath(); ctx.strokeStyle = cfg.dark.line; ctx.stroke();
          ctx.restore();
        }

        // puntos en las intersecciones desplazadas
        for (let i = 0; i < pts; i++) {
          const dx = px[i] - ox[i], dy = py[i] - oy[i];
          const m = Math.abs(dx) + Math.abs(dy);
          if (m < 1.5) continue;
          const inDark = rects.some((r) => px[i] >= r[0] && px[i] <= r[0] + r[2] && py[i] >= r[1] && py[i] <= r[1] + r[3]);
          ctx.fillStyle = `rgba(${inDark ? cfg.dark.dot : cfg.light.dot}, ${Math.min(0.35, m / 90).toFixed(3)})`;
          ctx.fillRect(px[i] - 1.25, py[i] - 1.25, 2.5, 2.5);
        }
      }

      function queueDraw() {
        if (running || drawQueued) return;
        drawQueued = true;
        requestAnimationFrame(draw);
      }

      function loop() {
        if (!running) return;
        const e = step();
        draw();
        if (!pointer.active && e < pts * 0.002) { running = false; return; }
        raf = requestAnimationFrame(loop);
      }
      function start() {
        if (reduced || running || document.hidden) return;
        running = true;
        raf = requestAnimationFrame(loop);
      }

      // onda expansiva (la usa el basurero al explotar). x, y en coordenadas de pantalla.
      function pulse(x, y, force = 26, R = 460) {
        if (reduced) return;
        const R2 = R * R;
        for (let i = 0; i < pts; i++) {
          const dx = px[i] - x, dy = py[i] - y;
          const d2 = dx * dx + dy * dy;
          if (d2 > R2) continue;
          const d = Math.sqrt(d2) || 1;
          const f = 1 - d / R;
          vx[i] += (dx / d) * force * f * f;
          vy[i] += (dy / d) * force * f * f;
        }
        start();
      }

      build();
      window.addEventListener('scroll', queueDraw, { passive: true });
      let rt;
      window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 120); });
      if (reduced) return { rebuild: build, pulse };

      function move(e) {
        pointer.x = e.clientX; pointer.y = e.clientY;
        pointer.active = true;
        start();
      }
      const leave = () => { pointer.active = false; start(); };
      window.addEventListener('pointermove', move, { passive: true });
      window.addEventListener('pointerdown', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', leave);
      window.addEventListener('blur', leave);
      window.addEventListener('pointercancel', leave);
      window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') leave(); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) queueDraw(); });

      return { rebuild: build, pulse };
    }
  };

  window.MeshField = MeshField;
})();
