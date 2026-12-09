/* =========================================================================
   Generador de cuentas de cobro — Javier Velásquez
   - Todo ocurre en el navegador: nada se envía a ningún servidor.
   - Tus datos personales (cédula, dirección, banco, firma) se guardan solo
     en este navegador (localStorage) para no escribirlos cada vez.
   - El PDF se dibuja con jsPDF usando el membrete del portafolio y la fuente
     Montserrat incrustada (texto nítido y seleccionable).
   ========================================================================= */
(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* modo privado */ } },
    del(k) { try { localStorage.removeItem(k); } catch (_) { /* */ } }
  };
  const K = { perfil: 'cobro:perfil', ultimo: 'cobro:ultimo', clientes: 'cobro:clientes' };

  /* ---------------------------------------------------------------------
     Números a letras (español de Colombia)
     --------------------------------------------------------------------- */
  const U = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
  const D10 = ['DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
  const D20 = ['VEINTE', 'VEINTIÚN', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
  const DEC = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const CEN = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
  function decenas(n) {
    if (n < 10) return U[n];
    if (n < 20) return D10[n - 10];
    if (n < 30) return D20[n - 20];
    const d = Math.floor(n / 10), u = n % 10;
    return DEC[d] + (u ? ' Y ' + U[u] : '');
  }
  function centenas(n) {
    if (n === 100) return 'CIEN';
    const c = Math.floor(n / 100), r = n % 100;
    return [CEN[c], decenas(r)].filter(Boolean).join(' ');
  }
  function miles(n) {             // 0 … 999.999
    const m = Math.floor(n / 1000), r = n % 1000;
    const a = m === 0 ? '' : m === 1 ? 'MIL' : centenas(m) + ' MIL';
    return [a, centenas(r)].filter(Boolean).join(' ');
  }
  function numeroALetras(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'CERO PESOS M/CTE';
    if (n === 1) return 'UN PESO M/CTE';
    const mill = Math.floor(n / 1e6), r = n % 1e6;
    let t = '';
    if (mill) t = mill === 1 ? 'UN MILLÓN' : miles(mill) + ' MILLONES';
    if (r) t = [t, miles(r)].filter(Boolean).join(' ');
    return t + (mill && !r ? ' DE PESOS' : ' PESOS') + ' M/CTE';
  }
  const pesos = (n) => '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const soloDigitos = (s) => Number(String(s || '').replace(/\D/g, '')) || 0;

  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  function fechaLarga(iso) {
    const [y, m, d] = String(iso || '').split('-').map(Number);
    if (!y) return '';
    return `${MESES[m - 1]} ${d} de ${y}`;
  }
  const hoyISO = () => { const t = new Date(); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); return t.toISOString().slice(0, 10); };

  /* ---------------------------------------------------------------------
     Formulario
     --------------------------------------------------------------------- */
  const form = $('#form');
  const itemsBox = $('#items');
  const PERFIL_FIELDS = ['nombre', 'cc', 'ccLugar', 'direccion', 'telefono', 'actividad', 'firmaNombre', 'firmaCargo', 'banco', 'tipoCuenta', 'numeroCuenta'];

  function addItem(desc = '', valor = '') {
    const row = document.createElement('div');
    row.className = 'item';
    row.innerHTML = `
      <label class="field grow"><span>Concepto</span><textarea name="desc" rows="2" placeholder="Ej.: Material editorial, didáctico y audiovisual para el proyecto…"></textarea></label>
      <label class="field money"><span>Valor (COP)</span><input name="valor" inputmode="numeric" placeholder="1.500.000"></label>
      <button type="button" class="icon-btn" data-remove aria-label="Quitar este concepto">×</button>`;
    $('textarea', row).value = desc;
    $('input', row).value = valor ? pesos(soloDigitos(valor)).slice(1) : '';
    itemsBox.appendChild(row);
    updateRemoveButtons();
    return row;
  }
  function updateRemoveButtons() {
    const rows = itemsBox.querySelectorAll('.item');
    rows.forEach((r) => { r.querySelector('[data-remove]').hidden = rows.length === 1; });
  }
  itemsBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (!b) return;
    b.closest('.item').remove(); updateRemoveButtons(); schedule();
  });
  // formato de miles mientras se escribe
  itemsBox.addEventListener('input', (e) => {
    if (e.target.name !== 'valor') return;
    const n = soloDigitos(e.target.value);
    e.target.value = n ? pesos(n).slice(1) : '';
  });
  $('#add-item').addEventListener('click', () => { $('textarea', addItem()).focus(); schedule(); });

  function read() {
    const f = Object.fromEntries(new FormData(form));
    f.items = [...itemsBox.querySelectorAll('.item')].map((r) => ({
      desc: $('textarea', r).value.trim(),
      valor: soloDigitos($('input', r).value)
    })).filter((i) => i.desc || i.valor);
    f.total = f.items.reduce((s, i) => s + i.valor, 0);
    f.firmaImg = store.get(K.perfil, {}).firmaImg || '';
    return f;
  }

  function saveAll(f) {
    const perfil = store.get(K.perfil, {});
    PERFIL_FIELDS.forEach((k) => { perfil[k] = f[k] || ''; });
    store.set(K.perfil, perfil);
    store.set(K.ultimo, { ciudad: f.ciudad, ref: f.ref, cliente: f.cliente, clienteTipo: f.clienteTipo, clienteId: f.clienteId, items: f.items, notas: f.notas });
  }

  function fill() {
    const perfil = store.get(K.perfil, {});
    const ult = store.get(K.ultimo, {});
    const set = (n, v) => { const el = form.elements[n]; if (el && v !== undefined && v !== null && v !== '') el.value = v; };
    PERFIL_FIELDS.forEach((k) => set(k, perfil[k]));
    set('ciudad', ult.ciudad); set('ref', ult.ref); set('cliente', ult.cliente);
    set('clienteTipo', ult.clienteTipo); set('clienteId', ult.clienteId); set('notas', ult.notas);
    form.elements.fecha.value = hoyISO();
    (ult.items && ult.items.length ? ult.items : [{}]).forEach((i) => addItem(i.desc || '', i.valor || ''));
    showFirma(perfil.firmaImg);
    refreshClientes();
  }

  /* clientes usados antes (autocompletar nombre → NIT) */
  function refreshClientes() {
    const list = store.get(K.clientes, []);
    $('#clientes-list').innerHTML = list.map((c) => `<option value="${c.nombre.replace(/"/g, '&quot;')}">`).join('');
  }
  form.elements.cliente.addEventListener('change', () => {
    const c = store.get(K.clientes, []).find((x) => x.nombre === form.elements.cliente.value);
    if (c) { form.elements.clienteTipo.value = c.tipo; form.elements.clienteId.value = c.id; schedule(); }
  });
  function rememberCliente(f) {
    if (!f.cliente) return;
    const list = store.get(K.clientes, []).filter((c) => c.nombre !== f.cliente);
    list.unshift({ nombre: f.cliente, tipo: f.clienteTipo, id: f.clienteId });
    store.set(K.clientes, list.slice(0, 30));
    refreshClientes();
  }

  /* firma manuscrita opcional: se reduce y se guarda solo en este navegador */
  function showFirma(src) {
    const box = $('#firma-preview');
    box.innerHTML = src ? `<img src="${src}" alt="Tu firma">` : '<span>Sin firma</span>';
    $('#firma-quitar').hidden = !src;
  }
  $('#firma-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const max = 600, k = Math.min(1, max / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL('image/png');
      const perfil = store.get(K.perfil, {}); perfil.firmaImg = data; store.set(K.perfil, perfil);
      showFirma(data); schedule();
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  });
  $('#firma-quitar').addEventListener('click', () => {
    const perfil = store.get(K.perfil, {}); delete perfil.firmaImg; store.set(K.perfil, perfil);
    $('#firma-file').value = ''; showFirma(''); schedule();
  });

  /* ---------------------------------------------------------------------
     Recursos del PDF (fuentes e imágenes del membrete)
     --------------------------------------------------------------------- */
  const toB64 = (buf) => {
    let s = ''; const b = new Uint8Array(buf);
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const toDataURL = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  let assets = null;
  async function loadAssets() {
    if (assets) return assets;
    const base = '../assets/';
    const [reg, semi, bold, head, foot] = await Promise.all([
      fetch(base + 'fonts/Montserrat-Regular.ttf').then((r) => r.arrayBuffer()),
      fetch(base + 'fonts/Montserrat-SemiBold.ttf').then((r) => r.arrayBuffer()),
      fetch(base + 'fonts/Montserrat-Bold.ttf').then((r) => r.arrayBuffer()),
      fetch(base + 'membrete/encabezado.png').then((r) => r.blob()).then(toDataURL),
      fetch(base + 'membrete/pie.png').then((r) => r.blob()).then(toDataURL)
    ]);
    assets = { reg: toB64(reg), semi: toB64(semi), bold: toB64(bold), head, foot };
    return assets;
  }

  /* ---------------------------------------------------------------------
     Dibujo del PDF (A4, mm)
     --------------------------------------------------------------------- */
  const INK = [21, 21, 21], GRAY = [85, 85, 82], LINE = [210, 210, 206], YELLOW_SOFT = [250, 247, 196];
  const X = 18, W = 174, TOP = 62, BOTTOM = 262;

  function buildPDF(f, a) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    doc.addFileToVFS('M-R.ttf', a.reg); doc.addFont('M-R.ttf', 'Mont', 'normal');
    doc.addFileToVFS('M-B.ttf', a.bold); doc.addFont('M-B.ttf', 'Mont', 'bold');
    doc.addFileToVFS('M-S.ttf', a.semi); doc.addFont('M-S.ttf', 'MontSemi', 'normal');
    doc.setProperties({ title: `Cuenta de cobro ${f.ref || ''}`.trim(), author: f.firmaNombre || 'Javier Velásquez', creator: 'javielmakio.github.io/portfolio' });

    const frame = () => {
      doc.addImage(a.head, 'PNG', 0, 0, 210, 46, 'head', 'FAST');
      doc.addImage(a.foot, 'PNG', 0, 297 - 24, 210, 24, 'foot', 'FAST');
    };
    frame();
    let y = TOP;
    const ensure = (h) => { if (y + h > BOTTOM) { doc.addPage(); frame(); y = TOP; } };
    const font = (style, size, color = INK) => {
      if (style === 'semi') doc.setFont('MontSemi', 'normal'); else doc.setFont('Mont', style);
      doc.setFontSize(size); doc.setTextColor(...color);
    };
    const text = (str, size, style = 'normal', color = INK, width = W, lh = 1.45) => {
      font(style, size, color);
      const lines = doc.splitTextToSize(String(str), width);
      const step = size * 0.3528 * lh;
      lines.forEach((ln) => { ensure(step); doc.text(ln, X, y + size * 0.3528 * 0.8); y += step; });
    };
    const label = (str) => {
      ensure(10); y += 2;
      doc.setDrawColor(...INK); doc.setLineWidth(0.5); doc.line(X, y + 1.6, X + 6, y + 1.6);
      font('bold', 7.6); doc.text(str.toUpperCase(), X + 8.5, y + 2.6);
      y += 6.5;
    };

    // fecha y referencia
    text([f.ciudad, fechaLarga(f.fecha)].filter(Boolean).join(', '), 10, 'normal', GRAY);
    if (f.ref) { font('bold', 10); doc.text('REF COBRO ' + f.ref, X, y + 2.8); y += 5; }
    y += 6;

    // cliente
    label('Cuenta de cobro');
    text(f.cliente || '[Cliente]', 12.5, 'bold');
    if (f.clienteId) text(`${f.clienteTipo} ${f.clienteId}`, 10);
    y += 3;

    // prestador
    label('Debe a');
    text(f.nombre || '[Tu nombre completo]', 11, 'bold');
    const datos = [
      f.cc ? `C.C. ${f.cc}${f.ccLugar ? ' de ' + f.ccLugar : ''}` : '',
      f.direccion ? `Dirección: ${f.direccion}` : '',
      f.telefono ? `Tel. ${f.telefono}` : '',
      f.actividad ? `Actividad económica: ${f.actividad}` : ''
    ].filter(Boolean);
    datos.forEach((d) => text(d, 10, 'normal', GRAY));
    y += 3;

    // la suma de
    label('La suma de');
    font('bold', 10.5);
    const words = numeroALetras(f.total);
    const wl = doc.splitTextToSize(words, W - 12);
    const boxH = 9 + wl.length * 5 + 9;
    ensure(boxH + 2);
    doc.setFillColor(...YELLOW_SOFT); doc.setDrawColor(...INK); doc.setLineWidth(0.3);
    doc.roundedRect(X, y, W, boxH, 3, 3, 'FD');
    font('bold', 18); doc.text(pesos(f.total), X + 6, y + 9.5);
    font('semi', 10); wl.forEach((ln, i) => doc.text(ln, X + 6, y + 16 + i * 5));
    y += boxH + 4;

    // por concepto de
    label('Por concepto de');
    if (f.items.length <= 1) {
      text((f.items[0] && f.items[0].desc) || '[Describe el trabajo realizado]', 10);
    } else {
      const colV = 40;
      f.items.forEach((it) => {
        font('normal', 10);
        const lines = doc.splitTextToSize(it.desc || '—', W - colV - 6);
        const h = lines.length * 5 + 3;
        ensure(h);
        lines.forEach((ln, i) => doc.text(ln, X, y + 3.6 + i * 5));
        font('bold', 10); doc.text(pesos(it.valor), X + W, y + 3.6, { align: 'right' });
        y += h;
        doc.setDrawColor(...LINE); doc.setLineWidth(0.25); doc.line(X, y - 1, X + W, y - 1);
      });
      ensure(8);
      font('bold', 10); doc.text('Total', X, y + 4); doc.text(pesos(f.total), X + W, y + 4, { align: 'right' });
      y += 8;
    }
    y += 2;

    // datos para el pago
    if (f.banco || f.numeroCuenta) {
      label('Datos para el pago');
      text([f.banco, f.tipoCuenta && `Cuenta de ${f.tipoCuenta.toLowerCase()}`, f.numeroCuenta && `N.º ${f.numeroCuenta}`].filter(Boolean).join(' · '), 10);
      if (f.nombre) text(`Titular: ${f.nombre}${f.cc ? ' · C.C. ' + f.cc : ''}`, 9, 'normal', GRAY);
      y += 2;
    }
    if (f.notas) { label('Notas'); text(f.notas, 9.5, 'normal', GRAY); y += 2; }

    // firma
    ensure(f.firmaImg ? 44 : 26);
    y += 6;
    text('Atentamente,', 10);
    if (f.firmaImg) {
      const p = doc.getImageProperties(f.firmaImg);
      const h = 18, w = Math.min(60, p.width / p.height * h);
      doc.addImage(f.firmaImg, 'PNG', X, y + 1, w, h, 'firma', 'FAST');
      y += h + 2;
    } else y += 9;
    doc.setDrawColor(...INK); doc.setLineWidth(0.3); doc.line(X, y, X + 62, y); y += 2;
    text(f.firmaNombre || f.nombre || 'Javier Velásquez', 10.5, 'bold');
    if (f.firmaCargo) text(f.firmaCargo, 9, 'normal', GRAY);
    if (f.cc) text(`C.C. ${f.cc}`, 9, 'normal', GRAY);
    return doc;
  }

  /* ---------------------------------------------------------------------
     Vista previa y descarga
     --------------------------------------------------------------------- */
  const frameEl = $('#preview');
  const status = $('#status');
  const canPreview = navigator.pdfViewerEnabled === true;
  if (!canPreview) {
    const msg = document.createElement('div');
    msg.className = 'no-preview';
    msg.innerHTML = '<b>Vista previa no disponible en este navegador.</b><span>Llena los datos y presiona <b>Descargar PDF</b> para ver el resultado.</span>';
    frameEl.replaceWith(msg);
  }
  let url = null, timer = 0;
  function fileName(f) {
    const clean = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '');
    return ['Cuenta-de-cobro', clean(f.ref), clean(f.cliente)].filter(Boolean).join('_') + '.pdf';
  }
  async function render() {
    const f = read();
    $('#total').textContent = pesos(f.total);
    $('#total-letras').textContent = numeroALetras(f.total);
    saveAll(f);
    try {
      const doc = buildPDF(f, await loadAssets());
      // solo se previsualiza si el navegador muestra PDFs dentro de la página;
      // si no (p. ej. Chrome en Android), el iframe descargaría el archivo con cada cambio
      if (canPreview) {
        const blobUrl = doc.output('bloburl');
        if (url) URL.revokeObjectURL(url);
        url = blobUrl;
        frameEl.src = url + '#toolbar=0&view=FitH';
      }
      return doc;
    } catch (e) {
      status.textContent = 'No se pudo generar la vista previa. Revisa tu conexión y recarga la página.';
      throw e;
    }
  }
  const schedule = () => { clearTimeout(timer); timer = setTimeout(render, 450); };
  form.addEventListener('input', schedule);
  form.addEventListener('change', schedule);

  $('#descargar').addEventListener('click', async () => {
    const f = read();
    if (!f.cliente || !f.total) {
      status.textContent = 'Falta el nombre del cliente o el valor.';
      (f.cliente ? $('input[name="valor"]', itemsBox) : form.elements.cliente).focus();
      return;
    }
    const doc = await render();
    rememberCliente(f);
    // descarga con nombre propio (más fiable que doc.save en todos los navegadores)
    const a = document.createElement('a');
    a.href = URL.createObjectURL(doc.output('blob'));
    a.download = fileName(f);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    status.textContent = 'PDF descargado.';
  });
  $('#nueva').addEventListener('click', () => {
    ['ref', 'cliente', 'clienteId', 'notas'].forEach((n) => { form.elements[n].value = ''; });
    itemsBox.innerHTML = ''; addItem();
    form.elements.fecha.value = hoyISO();
    status.textContent = 'Lista para una cuenta nueva (tus datos personales se mantienen).';
    schedule();
  });
  $('#olvidar').addEventListener('click', () => {
    if (!confirm('¿Borrar de este navegador tus datos guardados (cédula, dirección, banco, firma y clientes)?')) return;
    Object.values(K).forEach(store.del);
    location.reload();
  });

  fill();
  render();

  // para pruebas
  window.__cobro = { numeroALetras, pesos, fechaLarga };
})();
