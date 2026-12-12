'use strict';
// Interfaz común: navegación, encabezado, hojas inferiores, avisos y formularios.
(function () {
  const MM = window.MM;
  const U = MM.U;
  const ui = MM.ui = {};
  const $ = (q, el = document) => el.querySelector(q);
  ui.$ = $;
  MM.screens = {};
  MM.actions = {};
  MM.view = 'inicio';
  MM.parent = null;
  const TABS = ['inicio', 'mant', 'gas', 'costos'];
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- navegación ----------
  MM.go = function (view, opts = {}) {
    const sub = !TABS.includes(view);
    if (sub && !opts.keepParent) MM.parent = TABS.includes(MM.view) ? MM.view : (MM.parent || 'inicio');
    MM.view = view;
    MM.viewOpts = opts;
    MM.render();
    window.scrollTo(0, 0);
    if (!opts.noFocus) $('#main').focus({ preventScroll: true });
  };
  MM.back = () => MM.go(MM.parent || 'inicio');

  MM.render = function () {
    const s = MM.state;
    const scr = MM.screens[MM.view] || MM.screens.inicio;
    const main = $('#main');
    const y = window.scrollY;
    main.innerHTML = scr.render(s, MM.viewOpts || {});
    scr.bind && scr.bind(main, s);
    if (MM._keepScroll) { window.scrollTo(0, y); MM._keepScroll = false; }
    // pestañas
    const isTab = TABS.includes(MM.view);
    document.querySelectorAll('.tab').forEach(b => {
      const on = b.dataset.tab === (isTab ? MM.view : MM.parent);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('#fab').hidden = !isTab;
    // encabezado: logo o volver
    const lead = $('#lead');
    if (isTab) {
      lead.innerHTML = `<img class="logo" src="${s.bike.photo || 'iconos/moto-192.png'}" alt="">`;
      lead.setAttribute('aria-label', 'Ir a Inicio');
      lead.dataset.mode = 'logo';
    } else {
      lead.innerHTML = U.icon('back');
      lead.setAttribute('aria-label', 'Volver');
      lead.dataset.mode = 'back';
    }
    $('#mini').textContent = scr.title;
    document.title = MM.view === 'inicio' ? 'Mi moto' : `${scr.title} · Mi moto`;
    ui.onScroll();
  };

  // título grande que se compacta en la barra al hacer scroll
  let ticking = false;
  ui.onScroll = function () {
    const lt = $('#main .lt');
    const hdr = $('#hdr');
    const limit = lt ? lt.offsetTop + lt.offsetHeight - hdr.offsetHeight : 8;
    hdr.classList.toggle('stuck', window.scrollY > Math.max(4, limit));
  };
  window.addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; ui.onScroll(); });
  }, { passive: true });

  // delegación de eventos: data-act="nombre"
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = MM.actions[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  });

  // ---------- avisos (toast) con Deshacer ----------
  let toastTimer = null;
  ui.toast = function (msg, opts = {}) {
    const t = $('#toast');
    clearTimeout(toastTimer);
    t.className = 'toast show' + (opts.error ? ' err' : '');
    t.innerHTML = `<span>${U.esc(msg)}</span>` + (opts.undo ? '<button class="tbtn" type="button">Deshacer</button>' : '');
    if (opts.undo) t.querySelector('button').onclick = () => { opts.undo(); ui.hideToast(); ui.toast('Se deshizo el cambio.'); };
    toastTimer = setTimeout(ui.hideToast, opts.undo ? 6000 : opts.error ? 6000 : 3000);
  };
  ui.hideToast = () => { $('#toast').classList.remove('show'); };

  // Acción destructiva con Deshacer: guarda una copia, aplica, ofrece restaurar.
  ui.destroy = function (msg, fn) {
    const snap = JSON.stringify(MM.state);
    MM.commit(fn);
    ui.toast(msg, { undo: () => { MM.state = JSON.parse(snap); MM.save(); MM.render(); } });
  };

  // ---------- hojas inferiores ----------
  const stack = [];
  ui.sheets = stack;
  ui.sheet = function ({ title, body = '', onMount, onClose, cls = '' }) {
    const opener = document.activeElement;
    const id = 'sh' + U.id();
    const wrap = document.createElement('div');
    wrap.className = 'sh-wrap ' + cls;
    wrap.innerHTML = `<div class="sh-bd"></div>
      <div class="sh-panel" role="dialog" aria-modal="true" aria-labelledby="${id}" tabindex="-1">
        <div class="grab" aria-hidden="true"></div>
        <div class="sh-head"><h2 id="${id}">${U.esc(title)}</h2>
          <button class="ib sh-x" type="button" aria-label="Cerrar">${U.icon('x')}</button></div>
        <div class="sh-body"></div>
      </div>`;
    $('#sheets').appendChild(wrap);
    const panel = $('.sh-panel', wrap), bodyEl = $('.sh-body', wrap), bd = $('.sh-bd', wrap);
    const h = { el: wrap, body: bodyEl, panel, closed: false };
    h.setTitle = t => { $('h2', wrap).textContent = t; };
    h.setBody = html => { bodyEl.innerHTML = html; bodyEl.scrollTop = 0; };
    h.close = (velocity = 0) => {
      if (h.closed) return; h.closed = true;
      const i = stack.indexOf(h); if (i >= 0) stack.splice(i, 1);
      const dur = reduced() ? 200 : Math.max(180, Math.min(380, velocity ? 260 / Math.max(0.6, velocity) : 340));
      panel.style.transition = reduced() ? `opacity ${dur}ms ease` : `transform ${dur}ms cubic-bezier(.32,.72,0,1)`;
      bd.style.transition = `opacity ${dur}ms ease`;
      wrap.classList.remove('open');
      panel.style.transform = '';
      setTimeout(() => { wrap.remove(); if (!stack.length) document.documentElement.classList.remove('lock'); }, dur + 20);
      onClose && onClose();
      if (opener && opener.focus && document.contains(opener)) opener.focus({ preventScroll: true });
    };
    h.setBody(body);
    stack.push(h);
    document.documentElement.classList.add('lock');
    bd.addEventListener('click', () => h.close());
    $('.sh-x', wrap).addEventListener('click', () => h.close());
    wrap.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); h.close(); }
      if (e.key === 'Tab') trap(e, panel);
    });
    drag(h);
    onMount && onMount(h);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      wrap.classList.add('open');
      panel.focus({ preventScroll: true }); // el teclado no se abre solo
    }));
    return h;
  };
  ui.closeAll = () => stack.slice().forEach(h => h.close());
  ui.top = () => stack[stack.length - 1];

  function trap(e, panel) {
    const f = [...panel.querySelectorAll('button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  // Arrastrar hacia abajo para cerrar (con velocidad), resistencia elástica hacia arriba.
  function drag(h) {
    const panel = h.panel, body = h.body, bd = $('.sh-bd', h.el);
    let y0 = 0, x0 = 0, dy = 0, active = false, decided = false, samples = [];
    const fromBody = t => body.contains(t);
    const start = (x, y, target) => {
      if (target.closest('input,textarea,select,.noswipe')) return false;
      if (fromBody(target) && body.scrollTop > 0) return false;
      y0 = y; x0 = x; dy = 0; active = true; decided = false; samples = [{ y, t: performance.now() }];
      return true;
    };
    const move = (x, y, ev) => {
      if (!active) return;
      const d = y - y0;
      if (!decided) {
        if (Math.abs(d) < 6 && Math.abs(x - x0) < 6) return;
        decided = true;
        if (Math.abs(x - x0) > Math.abs(d) || (fromBody(ev.target) && d < 0)) { active = false; return; }
        panel.style.transition = 'none'; bd.style.transition = 'none';
      }
      ev.cancelable && ev.preventDefault();
      dy = d > 0 ? d : -Math.sqrt(-d) * 3; // elástico hacia arriba
      if (!reduced()) panel.style.transform = `translateY(${dy}px)`;
      bd.style.opacity = String(Math.max(0, 1 - Math.max(0, dy) / (panel.offsetHeight || 1)));
      samples.push({ y, t: performance.now() }); if (samples.length > 5) samples.shift();
    };
    const end = () => {
      if (!active) return; active = false;
      if (!decided) return;
      const a = samples[0], b = samples[samples.length - 1];
      const v = b && a && b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0; // px/ms
      if (dy > panel.offsetHeight * 0.3 || (v > 0.5 && dy > 10)) h.close(v);
      else {
        panel.style.transition = 'transform .45s cubic-bezier(.32,.72,0,1)';
        bd.style.transition = 'opacity .3s ease';
        panel.style.transform = ''; bd.style.opacity = '';
      }
    };
    panel.addEventListener('touchstart', e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
    panel.addEventListener('touchmove', e => move(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
    panel.addEventListener('touchend', end);
    panel.addEventListener('touchcancel', end);
    panel.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.target.closest('.grab,.sh-head')) { start(e.clientX, e.clientY, e.target); const mv = ev => move(ev.clientX, ev.clientY, ev); const up = () => { end(); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); } });
  }

  // Confirmación en hoja. Devuelve una promesa con true/false.
  ui.confirm = ({ title, text = '', ok = 'Confirmar', danger = false, typed = null }) => new Promise(res => {
    let done = false;
    const h = ui.sheet({
      title,
      body: `<p class="lead">${text}</p>
        ${typed ? `<label class="fld"><span class="lbl">Escribe <b>${U.esc(typed)}</b> para confirmar</span><input name="typed" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>` : ''}
        <div class="acts"><button class="btn ghost" type="button" data-c="no">Cancelar</button><button class="btn ${danger ? 'danger' : 'acc'}" type="button" data-c="yes" ${typed ? 'disabled' : ''}>${U.esc(ok)}</button></div>`,
      onClose: () => { if (!done) res(false); },
      onMount: hh => {
        const yes = $('[data-c=yes]', hh.body);
        if (typed) $('input', hh.body).addEventListener('input', e => { yes.disabled = e.target.value.trim().toUpperCase() !== typed; });
        $('[data-c=no]', hh.body).onclick = () => hh.close();
        yes.onclick = () => { done = true; res(true); hh.close(); };
      }
    });
  });

  // ---------- formularios ----------
  ui.field = ({ name, label, value = '', type = 'text', mode, hint = '', placeholder = '', req = false, attrs = '', suffix = '' }) => {
    const v = value == null ? '' : value;
    const im = mode ? ` inputmode="${mode}"` : '';
    const input = type === 'textarea'
      ? `<textarea name="${name}" rows="2" ${attrs}>${U.esc(v)}</textarea>`
      : `<input name="${name}" type="${type}"${im} value="${U.esc(v)}" placeholder="${U.esc(placeholder)}" ${req ? 'aria-required="true"' : ''} ${attrs} autocomplete="off">`;
    return `<label class="fld" data-f="${name}"><span class="lbl">${U.esc(label)}${req ? '' : ' <i>(opcional)</i>'}</span>
      <span class="inw${suffix ? ' suf' : ''}">${input}${suffix ? `<em>${U.esc(suffix)}</em>` : ''}</span>
      ${hint ? `<small class="hint">${hint}</small>` : ''}<small class="err" role="alert"></small></label>`;
  };
  ui.moneyField = o => ui.field(Object.assign({ mode: 'numeric', attrs: 'data-fmt="money"', placeholder: '$0' }, o, { value: o.value != null && o.value !== '' ? '$' + U.group(o.value) : '' }));
  ui.intField = o => ui.field(Object.assign({ mode: 'numeric', attrs: 'data-fmt="int"' }, o, { value: o.value != null && o.value !== '' ? U.group(o.value) : '' }));
  ui.decField = o => ui.field(Object.assign({ mode: 'decimal' }, o, { value: o.value != null && o.value !== '' ? U.dec(o.value, 2).replace(/,00$/, '') : '' }));
  ui.dateField = o => ui.field(Object.assign({ type: 'date' }, o));
  ui.toggle = (name, label, on, sub = '') => `<label class="tgl"><span><span class="t">${U.esc(label)}</span>${sub ? `<br><small class="muted">${sub}</small>` : ''}</span><input type="checkbox" role="switch" name="${name}" ${on ? 'checked' : ''}><i aria-hidden="true"></i></label>`;
  ui.seg = (name, opts, val) => `<div class="seg" role="radiogroup" data-seg="${name}">${opts.map(([v, l]) => `<button type="button" role="radio" aria-checked="${v === val}" aria-pressed="${v === val}" data-v="${v}">${U.esc(l)}</button>`).join('')}</div>`;

  // formateo en vivo de montos y enteros
  document.addEventListener('input', e => {
    const el = e.target;
    if (!el.dataset || !el.dataset.fmt) return;
    const n = U.parseInt(el.value);
    el.value = n == null ? '' : (el.dataset.fmt === 'money' ? '$' : '') + U.group(n);
    ui.clearErr(el);
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-seg] button');
    if (!b) return;
    b.parentElement.querySelectorAll('button').forEach(x => { x.setAttribute('aria-pressed', x === b); x.setAttribute('aria-checked', x === b); });
    b.parentElement.dispatchEvent(new CustomEvent('segchange', { detail: b.dataset.v, bubbles: true }));
  });

  ui.val = (root, name) => {
    const el = root.querySelector(`[name="${name}"]`);
    if (!el) return null;
    if (el.type === 'checkbox') return el.checked;
    if (el.dataset.fmt) return U.parseInt(el.value);
    if (el.inputMode === 'decimal') return U.parseDec(el.value);
    return el.value.trim();
  };
  ui.segVal = (root, name) => { const b = root.querySelector(`[data-seg="${name}"] [aria-pressed="true"]`); return b ? b.dataset.v : null; };
  ui.err = (root, name, msg) => {
    const f = root.querySelector(`[data-f="${name}"]`);
    if (!f) return;
    f.classList.add('bad');
    f.querySelector('.err').textContent = msg;
    const inp = f.querySelector('input,textarea,select'); if (inp) inp.setAttribute('aria-invalid', 'true');
  };
  ui.clearErr = el => { const f = el.closest('.fld'); if (f) { f.classList.remove('bad'); f.querySelector('.err').textContent = ''; el.removeAttribute('aria-invalid'); } };
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('.fld.bad')) ui.clearErr(e.target); });
  ui.focusFirstErr = root => { const b = root.querySelector('.fld.bad input, .fld.bad textarea'); if (b) b.focus(); };

  // ---------- piezas de pantalla ----------
  ui.title = (t, sub = '') => `<h2 class="lt">${U.esc(t)}</h2>${sub ? `<p class="lsub">${sub}</p>` : '<div class="lgap"></div>'}`;
  ui.sh = (t, link = '', act = '', extra = '') => `<div class="sh"><h2>${U.esc(t)}</h2>${link ? `<button class="lk" data-act="${act}" ${extra}>${U.esc(link)}</button>` : ''}</div>`;
  ui.pill = (status, text) => `<span class="pill ${status}">${U.esc(text)}</span>`;
  ui.empty = (icon, title, text, btn = '', act = '') => `<div class="empty">${U.icon(icon)}<b>${U.esc(title)}</b><p>${text}</p>${btn ? `<button class="btn acc press" data-act="${act}">${U.esc(btn)}</button>` : ''}</div>`;
  ui.bar = (pct, cls = '', color = '') => `<div class="pbar"><i class="${cls}" style="width:${Math.round(Math.max(0, Math.min(1, pct || 0)) * 100)}%${color ? ';background:' + color : ''}"></i></div>`;
  ui.statusText = { red: 'Vencido', amber: 'Pronto', green: 'Al día', none: 'Sin datos' };

  // compartir o descargar un archivo
  ui.shareFile = async (name, text, mime) => {
    const blob = new Blob([text], { type: mime });
    try {
      const file = new File([blob], name, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
        return 'shared';
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancel';
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return 'downloaded';
  };
})();
