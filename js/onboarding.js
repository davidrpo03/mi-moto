'use strict';
(function () {
  const MM = window.MM, U = MM.U, C = MM.C, ui = MM.ui;
  const $ = ui.$;
  const O = MM.onboarding = {};
  let steps = [], idx = 0, photo = null;

  const needBike = s => !s.bike.brand || !s.bike.model || C.currentKm(s) == null;
  const needPlans = s => !s.plans.length;
  const MAIN_DOCS = ['soat', 'rtm', 'seguro', 'impuesto'];
  const needDocs = s => MAIN_DOCS.some(k => { const d = s.docs.find(x => x.key === k); return !d || !d.due || (d.estimate == null && d.lastPaid == null); });

  O.start = function () {
    const s = MM.state;
    steps = [];
    if (needBike(s)) steps.push('bike');
    if (needPlans(s)) steps.push('plans');
    if (needDocs(s)) steps.push('docs');
    if (!steps.length) return O.finish();
    idx = 0; photo = s.bike.photo || null;
    const el = $('#onb');
    el.hidden = false;
    document.documentElement.classList.add('lock', 'onb-on');
    draw();
  };

  O.finish = function () {
    MM.state.settings.onboarded = true;
    MM.save();
    const el = $('#onb');
    el.hidden = true; el.innerHTML = '';
    document.documentElement.classList.remove('onb-on');
    if (!ui.sheets.length) document.documentElement.classList.remove('lock');
    MM.go('inicio');
  };

  function frame(title, sub, body, last) {
    const total = steps.length;
    return `<div class="onb-in">
      <div class="onb-top">
        ${idx > 0 ? `<button class="ib" data-o="back" aria-label="Paso anterior">${U.icon('back')}</button>` : '<img class="logo" src="iconos/moto-192.png" alt="">'}
        <div class="dots" aria-label="Paso ${idx + 1} de ${total}">${steps.map((_, i) => `<i class="${i <= idx ? 'on' : ''}"></i>`).join('')}</div>
        ${steps[idx] !== 'bike' ? '<button class="lk" data-o="skip">Omitir</button>' : '<span class="sp"></span>'}
      </div>
      <h1 class="lt">${title}</h1><p class="lsub">${sub}</p>
      <form class="form" novalidate>${body}
        <div class="onb-foot"><button class="btn acc big press" type="submit">${last ? 'Empezar' : 'Siguiente'}</button></div>
      </form></div>`;
  }

  function draw() {
    const s = MM.state, el = $('#onb'), step = steps[idx], last = idx === steps.length - 1;
    let html = '';
    if (step === 'bike') {
      const b = s.bike, has = b.brand && b.model;
      const km = C.currentKm(s);
      html = frame(has ? 'Tu kilometraje' : 'Tu moto', has ? `${U.esc(b.brand)} ${U.esc(b.model)}${b.year ? ' · ' + b.year : ''}${b.plate ? ' · ' + U.esc(b.plate) : ''}` : 'Paso ' + (idx + 1) + ' de ' + steps.length + ' · Tus datos se guardan solo en este celular.',
        `${has ? '' : `<div class="photo-row"><span class="avbig" id="oph">${photo ? `<img src="${photo}" alt="">` : U.icon('moto')}</span><label class="btn ghost sm press">${U.icon('camera')}Foto <i>(opcional)</i><input type="file" accept="image/*" name="photo" class="sr"></label></div>
        <div class="two">${ui.field({ name: 'brand', label: 'Marca', value: b.brand, req: true, placeholder: 'Ej.: Honda' })}${ui.field({ name: 'model', label: 'Modelo', value: b.model, req: true, placeholder: 'Ej.: CB 190R' })}</div>
        <div class="two">${ui.field({ name: 'year', label: 'Año (modelo)', value: b.year || '', mode: 'numeric', req: true, attrs: 'maxlength="4"', placeholder: String(new Date().getFullYear()) })}${ui.intField({ name: 'cc', label: 'Cilindraje', value: b.cc, suffix: 'cc' })}</div>
        ${ui.field({ name: 'plate', label: 'Placa', value: b.plate, attrs: 'autocapitalize="characters" spellcheck="false"' })}`}
        ${ui.intField({ name: 'km', label: 'Kilometraje actual', value: km, req: true, suffix: U.distU(), hint: 'Lo que marca hoy el odómetro del tablero.' })}
        ${idx === 0 && !has ? `<p class="k center">¿Tienes un respaldo o datos iniciales? <button type="button" class="lnk" data-o="import">Importar</button></p>` : ''}`, last);
    } else if (step === 'plans') {
      html = frame('Mantenimientos', 'Activa los que quieres seguir y ajusta cada cuánto. <span class="warn-t">Son sugerencias: verifícalas con el manual del fabricante.</span>',
        `<div class="tlist">${MM.PLAN_TEMPLATES.filter(t => !t.once).map(t => `<div class="tgl2"><label class="tgl"><span class="ti"><span class="dot ${t.cat}">${U.icon(t.icon)}</span><span class="t">${U.esc(t.name)}</span></span><input type="checkbox" role="switch" name="on-${t.key}" ${t.active ? 'checked' : ''}><i aria-hidden="true"></i></label>
          <label class="mini-in"><span>Cada</span><input name="iv-${t.key}" inputmode="numeric" data-fmt="int" value="${t.everyKm ? U.group(Math.round(U.toDist(t.everyKm))) : t.everyMonths}" aria-label="Intervalo de ${U.esc(t.name)}"><span>${t.everyKm ? U.distU() : 'meses'}</span></label></div>`).join('')}</div>
        ${ui.toggle('on-garantia', 'Revisiones de garantía', false, 'Para motos nuevas: agrega luego la fecha o el kilometraje de cada una.')}`, last);
    } else if (step === 'docs') {
      const rows = MM.DOC_TEMPLATES.map(t => {
        const d = s.docs.find(x => x.key === t.key) || {};
        return `<div class="docin"><div class="t">${U.icon(t.icon)}${U.esc(t.name)}</div>
          <div class="two">${ui.dateField({ name: 'due-' + t.key, label: 'Vence', value: d.due || '' })}${t.noCost ? '<span></span>' : ui.moneyField({ name: 'est-' + t.key, label: 'Valor', value: d.estimate ?? d.lastPaid ?? null })}</div>
          ${t.hint && !d.estimate ? `<small class="hint">${t.hint}</small>` : ''}</div>`;
      }).join('');
      const hasFunds = s.funds.length > 0;
      html = frame('Documentos', 'Las fechas de vencimiento y lo que cuestan. Lo que no sepas, déjalo vacío y complétalo después.',
        rows + (hasFunds ? '' : ui.toggle('mkfunds', 'Crear fondos de ahorro para pagarlos', true, 'Te sugiero cuánto apartar cada mes hasta el vencimiento.')), last);
    }
    el.innerHTML = html;
    el.scrollTop = 0;
    bind(el, step);
    const h1 = $('h1', el); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  }

  function bind(el, step) {
    const f = $('form', el), s = MM.state;
    el.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      const o = b.dataset.o;
      if (o === 'back') { idx--; draw(); }
      if (o === 'skip') next();
      if (o === 'import') MM.actions['import-paste']();
    });
    if (f.photo) f.photo.onchange = async () => {
      const file = f.photo.files[0]; if (!file) return;
      try { photo = await U.squareThumb(file, 256); $('#oph', el).innerHTML = `<img src="${photo}" alt="">`; } catch (e) { ui.toast('No se pudo leer la foto.', { error: true }); }
    };
    f.onsubmit = e => {
      e.preventDefault();
      const v = n => ui.val(f, n);
      if (step === 'bike') {
        let bad = false;
        const has = s.bike.brand && s.bike.model;
        if (!has) {
          if (!v('brand')) { ui.err(f, 'brand', 'Escribe la marca de tu moto.'); bad = true; }
          if (!v('model')) { ui.err(f, 'model', 'Escribe el modelo.'); bad = true; }
          const y = U.parseInt(v('year'));
          if (y == null || y < 1950 || y > new Date().getFullYear() + 2) { ui.err(f, 'year', 'Escribe el año con 4 dígitos, por ejemplo 2024.'); bad = true; }
        }
        if (v('km') == null) { ui.err(f, 'km', 'Escribe el kilometraje que marca el tablero (puede ser 0 si es nueva).'); bad = true; }
        if (bad) return ui.focusFirstErr(f);
        const km = Math.round(U.fromDist(v('km')));
        const prev = C.currentKm(s);
        if (prev != null && km < prev) { ui.err(f, 'km', `Es menor que el último registrado (${U.dist(prev)}).`); return ui.focusFirstErr(f); }
        if (!has) Object.assign(s.bike, { brand: v('brand'), model: v('model'), year: U.parseInt(v('year')), cc: v('cc'), plate: (v('plate') || '').toUpperCase(), photo });
        if (prev !== km) {
          const same = s.odo.find(x => x.date === U.today());
          if (same) same.km = km; else s.odo.push({ id: U.id(), date: U.today(), km });
        }
        // planes importados sin base de kilometraje: arrancan desde hoy
        s.plans.forEach(p => { if (!p.once && p.everyKm && p.lastKm == null) { p.lastKm = km; p.lastDate = p.lastDate || U.today(); } });
      }
      if (step === 'plans') {
        const km = C.currentKm(s);
        MM.PLAN_TEMPLATES.forEach(t => {
          const on = f.querySelector(`[name="on-${t.key}"]`);
          if (!on || !on.checked) { if (t.key !== 'garantia' && on) s.plans.push(MM.planFromTemplate(Object.assign({}, t, { active: false }), km)); return; }
          const p = MM.planFromTemplate(Object.assign({}, t, { active: true }), km);
          const iv = f.querySelector(`[name="iv-${t.key}"]`);
          if (iv) { const n = U.parseInt(iv.value); if (n) { if (t.everyKm) p.everyKm = Math.round(U.fromDist(n)); else p.everyMonths = n; } }
          s.plans.push(p);
        });
        if (!s.plans.some(p => p.key === 'garantia')) s.plans.push(MM.planFromTemplate(Object.assign({}, MM.PLAN_TEMPLATES.find(t => t.key === 'garantia'), { active: !!(f['on-garantia'] && f['on-garantia'].checked) }), km));
      }
      if (step === 'docs') {
        MM.DOC_TEMPLATES.forEach(t => {
          const due = v('due-' + t.key), est = t.noCost ? null : v('est-' + t.key);
          let d = s.docs.find(x => x.key === t.key);
          if (!due && est == null) return;
          if (!d) { d = MM.docFromTemplate(t); s.docs.push(d); }
          if (due) d.due = due;
          if (est != null) d.estimate = est;
        });
        if (f.mkfunds && f.mkfunds.checked) {
          const nextYm = U.ymAdd(U.thisYm(), 1);
          s.docs.forEach(d => {
            if (d.fund || !d.due || !d.estimate || d.due < U.today()) return;
            const fu = { id: U.id(), key: d.key, name: C.docName(d), monthly: 0, from: nextYm <= U.ym(d.due) ? nextYm : U.thisYm(), to: U.ym(d.due), goal: d.estimate, moves: [] };
            s.funds.push(fu); d.fund = fu.key;
            fu.monthly = C.doc(s, d).suggested || 0;
          });
        }
      }
      MM.save();
      next();
    };
  }

  function next() {
    if (idx < steps.length - 1) { idx++; draw(); }
    else O.finish();
  }
})();
