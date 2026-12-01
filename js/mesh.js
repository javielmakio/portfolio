/* =========================================================================
   mesh.js — malla gris del HERO que se deforma con el cursor
   Cada intersección de la malla es un punto con resorte: el cursor (o el
   dedo, o una etiqueta arrastrada) los empuja y vuelven a su sitio con un
   pequeño rebote. Canvas 2D, se detiene cuando la malla está en reposo.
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
    line: 'rgba(21, 21, 21, 0.075)',
    dot: '21, 21, 21'     // color de los puntos que aparecen al deformar
  };

  const MeshField = {
    init(canvas, section, opts = {}) {
      if (!canvas || !canvas.getContext) return null;
      const cfg = { ...DEFAULTS, ...opts };
      const reduced = !!opts.reducedMotion;
      const ctx = canvas.getContext('2d');
      let W = 0, H = 0, dpr = 1, cols = 0, rows = 0, S = cfg.spacing;
      let pts = [];                     // Float32Array por propiedad para rendimiento
      let ox, oy, px, py, vx, vy;
      const pointer = { x: -9999, y: -9999, active: false };
      let running = false, raf = 0, visible = true;

      function build() {
        const r = section.getBoundingClientRect();
        W = Math.round(r.width); H = Math.round(r.height);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = W * dpr; canvas.height = H * dpr;
        canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        S = W < 640 ? cfg.spacingMobile : cfg.spacing;
        // centra la malla horizontalmente
        cols = Math.ceil(W / S) + 3;
        rows = Math.ceil(H / S) + 3;
        const offX = (W - (cols - 1) * S) / 2;
        const offY = -S;
        const n = cols * rows;
        ox = new Float32Array(n); oy = new Float32Array(n);
        px = new Float32Array(n); py = new Float32Array(n);
        vx = new Float32Array(n); vy = new Float32Array(n);
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const k = j * cols + i;
            ox[k] = px[k] = offX + i * S;
            oy[k] = py[k] = offY + j * S;
          }
        }
        pts = n;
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

      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.lineWidth = 1;
        ctx.strokeStyle = cfg.line;
        ctx.beginPath();
        // horizontales
        for (let j = 0; j < rows; j++) {
          const b = j * cols;
          ctx.moveTo(px[b], py[b]);
          for (let i = 1; i < cols; i++) ctx.lineTo(px[b + i], py[b + i]);
        }
        // verticales
        for (let i = 0; i < cols; i++) {
          ctx.moveTo(px[i], py[i]);
          for (let j = 1; j < rows; j++) ctx.lineTo(px[j * cols + i], py[j * cols + i]);
        }
        ctx.stroke();

        // puntos en las intersecciones desplazadas (detalle sutil)
        for (let i = 0; i < pts; i++) {
          const dx = px[i] - ox[i], dy = py[i] - oy[i];
          const m = Math.abs(dx) + Math.abs(dy);
          if (m < 1.5) continue;
          const a = Math.min(0.35, m / 90);
          ctx.fillStyle = `rgba(${cfg.dot}, ${a.toFixed(3)})`;
          ctx.fillRect(px[i] - 1.25, py[i] - 1.25, 2.5, 2.5);
        }
      }

      function loop() {
        if (!running) return;
        const e = step();
        draw();
        if (!pointer.active && e < pts * 0.002) { running = false; return; }
        raf = requestAnimationFrame(loop);
      }
      function start() {
        if (reduced || running || !visible || document.hidden) return;
        running = true;
        raf = requestAnimationFrame(loop);
      }

      // onda expansiva (la usa el basurero al explotar)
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
      if (reduced) return { rebuild: build, pulse };

      function move(e) {
        const r = section.getBoundingClientRect();
        pointer.x = e.clientX - r.left;
        pointer.y = e.clientY - r.top;
        pointer.active = pointer.y >= 0 && pointer.y <= H;
        start();
      }
      section.addEventListener('pointermove', move, { passive: true });
      section.addEventListener('pointerdown', move, { passive: true });
      section.addEventListener('pointerleave', () => { pointer.active = false; start(); });
      section.addEventListener('pointercancel', () => { pointer.active = false; start(); });
      window.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') { pointer.active = false; start(); } });
      // al hacer scroll el cursor "se mueve" respecto a la malla
      window.addEventListener('scroll', () => { if (pointer.active) start(); }, { passive: true });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver((en) => {
          visible = en[0].isIntersecting;
          if (!visible) { running = false; cancelAnimationFrame(raf); } else start();
        }).observe(section);
      }
      document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });

      let rt;
      window.addEventListener('resize', () => {
        clearTimeout(rt);
        rt = setTimeout(build, 120);
      });

      return { rebuild: build, pulse };
    }
  };

  window.MeshField = MeshField;
})();
