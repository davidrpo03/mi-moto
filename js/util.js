'use strict';
// Utilidades: formato de números, fechas en español, unidades e imágenes.
(function (g) {
  const MM = g.MM = g.MM || {};
  const U = MM.U = {};
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  U.MES = MES; U.MESL = MESL;

  const pad = n => String(n).padStart(2, '0');
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ---- fechas (texto ISO "AAAA-MM-DD", siempre hora local) ----
  U.now = () => (MM.fakeToday ? U.parse(MM.fakeToday) : new Date());
  U.iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  U.today = () => U.iso(U.now());
  U.parse = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  U.ym = s => String(s).slice(0, 7);
  U.thisYm = () => U.ym(U.today());
  U.fdate = s => { if (!s) return '—'; const d = U.parse(s); return `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}`; };
  U.fdateShort = s => { if (!s) return '—'; const d = U.parse(s); return `${d.getDate()} ${MES[d.getMonth()]}`; };
  U.fday = s => { const d = U.parse(s); return `${DIA[d.getDay()]}, ${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}`; };
  U.fym = ym => { const [y, m] = ym.split('-').map(Number); return `${MESL[m - 1]} ${y}`; };
  U.fymShort = ym => { const [y, m] = ym.split('-').map(Number); return `${MES[m - 1]} ${y}`; };
  U.days = (a, b) => Math.round((U.parse(b) - U.parse(a)) / 864e5);
  U.addDays = (s, n) => { const d = U.parse(s); d.setDate(d.getDate() + n); return U.iso(d); };
  U.addMonths = (s, n) => {
    const d = U.parse(s); const day = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last)); return U.iso(d);
  };
  U.ymAdd = (ym, n) => U.ym(U.addMonths(ym + '-01', n));
  // meses entre dos "AAAA-MM": a=2030-01, b=2030-12 -> 11
  U.ymDiff = (a, b) => { const [y1, m1] = a.split('-').map(Number), [y2, m2] = b.split('-').map(Number); return (y2 - y1) * 12 + (m2 - m1); };
  U.isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');

  // ---- números ----
  U.group = n => { const s = String(Math.round(Math.abs(n))); return (n < 0 && Math.round(Math.abs(n)) ? '−' : '') + s.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  U.dec = (n, d = 1) => {
    if (n == null || !isFinite(n)) return '—';
    const f = Math.abs(n).toFixed(d).split('.');
    return (n < 0 ? '−' : '') + f[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + f[1] : '');
  };
  U.money = n => {
    if (n == null || !isFinite(n)) return '—';
    const cur = (MM.state && MM.state.settings.currency) || 'COP';
    if (cur === 'COP') return (n < 0 ? '−' : '') + '$' + U.group(Math.abs(n));
    try { return new Intl.NumberFormat('es-CO', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n); }
    catch (e) { return cur + ' ' + U.group(n); }
  };
  U.moneyShort = n => {
    const cur = (MM.state && MM.state.settings.currency) || 'COP';
    if (cur !== 'COP' || Math.abs(n) < 10000) return U.money(n);
    if (Math.abs(n) >= 1e6) return '$' + U.dec(n / 1e6, Math.abs(n) >= 1e7 ? 0 : 1).replace(/,0$/, '') + ' M';
    return '$' + U.group(Math.round(n / 1000)) + ' mil';
  };
  U.parseInt = s => { const d = String(s == null ? '' : s).replace(/[^\d]/g, ''); return d === '' ? null : Number(d); };
  U.parseDec = s => {
    let t = String(s == null ? '' : s).trim().replace(/\s/g, '');
    if (!t) return null;
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    const n = Number(t); return isFinite(n) ? n : NaN;
  };
  U.plural = (n, a, b) => `${U.group(n)} ${Math.abs(n) === 1 ? a : b}`;

  // ---- unidades: internamente siempre km y galones ----
  const KM_MI = 0.621371, GAL_L = 3.78541;
  const st = () => (MM.state && MM.state.settings) || {};
  U.distU = () => (st().dist === 'mi' ? 'mi' : 'km');
  U.volU = () => (st().vol === 'l' ? 'L' : 'gal');
  U.toDist = km => (st().dist === 'mi' ? km * KM_MI : km);
  U.fromDist = v => (st().dist === 'mi' ? v / KM_MI : v);
  U.toVol = gal => (st().vol === 'l' ? gal * GAL_L : gal);
  U.fromVol = v => (st().vol === 'l' ? v / GAL_L : v);
  U.dist = km => (km == null || !isFinite(km) ? '—' : `${U.group(U.toDist(km))} ${U.distU()}`);
  U.distN = km => U.group(U.toDist(km));
  U.vol = gal => `${U.dec(U.toVol(gal), 2)} ${U.volU()}`;
  U.effU = () => `${U.distU()}/${U.volU()}`;
  U.eff = kmPerGal => U.toDist(kmPerGal) / U.toVol(1);
  U.perDist = v => (st().dist === 'mi' ? v / KM_MI : v); // $ por km -> $ por milla

  // ---- imágenes: comprimir y guardar como texto en el dispositivo ----
  U.compress = (file, max = 1280, q = 0.6) => new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * r), h = Math.round(img.height * r);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se pudo leer la imagen.')); };
    img.src = url;
  });
  // recorte cuadrado centrado (para la foto de la moto en el encabezado)
  U.squareThumb = (file, size = 256) => new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      const c = document.createElement('canvas'); c.width = c.height = size;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se pudo leer la imagen.')); };
    img.src = url;
  });

  U.icon = (n, c = 'i') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
})(typeof window !== 'undefined' ? window : globalThis);
