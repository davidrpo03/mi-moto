'use strict';
(function () {
  const MM = window.MM, U = MM.U, C = MM.C, ui = MM.ui;
  const $ = ui.$;

  // valida que el km no sea menor a una lectura anterior a esa fecha
  function kmCheck(s, km, date, ignoreId) {
    const pts = [];
    s.odo.forEach(r => r.id !== ignoreId && pts.push(r));
    s.fuel.forEach(r => r.id !== ignoreId && pts.push(r));
    s.services.forEach(r => r.id !== ignoreId && r.km != null && pts.push(r));
    const before = pts.filter(p => p.date <= date && +p.km > km).sort((a, b) => b.km - a.km)[0];
    if (before) return `Es menor que ${U.dist(before.km)}, registrado el ${U.fdate(before.date)}. Revisa el número o la fecha.`;
    const after = pts.filter(p => p.date > date && +p.km < km).sort((a, b) => a.km - b.km)[0];
    if (after) return `Es mayor que ${U.dist(after.km)}, registrado después (${U.fdate(after.date)}). Revisa el número o la fecha.`;
    return null;
  }

  const OPTIONS = [
    { k: 'fuel', icon: 'fuel', t: 'Tanqueo', s: 'Gasolina', cat: 'c-blue' },
    { k: 'service', icon: 'wrench', t: 'Servicio', s: 'Mantenimiento hecho', cat: 'c-cyan' },
    { k: 'expense', icon: 'receipt', t: 'Gasto', s: 'Parqueadero, peajes…', cat: 'c-pink' },
    { k: 'km', icon: 'gauge', t: 'Kilometraje', s: 'Lectura del tablero', cat: 'c-violet' }
  ];

  MM.openRegistrar = function () {
    ui.sheet({
      title: 'Registrar',
      body: `<div class="regs">${OPTIONS.map(o => `<button class="reg press" data-k="${o.k}"><span class="dot ${o.cat}">${U.icon(o.icon)}</span><b>${o.t}</b><small>${o.s}</small></button>`).join('')}</div>`,
      onMount: h => h.body.querySelectorAll('[data-k]').forEach(b => b.onclick = () => FORMS[b.dataset.k](null, h))
    });
  };

  // ---------- tanqueo ----------
  function fuelForm(r, h) {
    const s = MM.state, fu = C.fuel(s);
    const isNew = !r;
    const price = fu.price;
    const title = isNew ? 'Tanqueo' : 'Editar tanqueo';
    const last = C.currentKm(s);
    const body = `<form class="form" novalidate>
      ${ui.intField({ name: 'km', label: 'Kilometraje del odómetro', value: r ? Math.round(U.toDist(r.km)) : null, req: true, suffix: U.distU(), placeholder: last != null ? `Último: ${U.distN(last)}` : '' })}
      ${ui.moneyField({ name: 'cost', label: 'Valor pagado', value: r ? r.cost : null, req: true })}
      ${ui.decField({ name: 'gal', label: U.volU() === 'gal' ? 'Galones' : 'Litros', value: r ? U.toVol(r.gal) : null, req: !price, suffix: U.volU(), hint: price && isNew ? `Se calcula con el último precio (${U.money(price / U.toVol(1))} por ${U.volU()}). Cámbialo si tu recibo dice otra cosa.` : 'Está en el recibo o en el surtidor.' })}
      ${ui.toggle('full', 'Tanque lleno', r ? r.full : true, 'El rendimiento se calcula entre tanques llenos.')}
      ${ui.dateField({ name: 'date', label: 'Fecha', value: r ? r.date : U.today(), req: true })}
      <div class="acts">${!isNew ? `<button type="button" class="btn ghost danger-t" data-x="del">${U.icon('trash')}Eliminar</button>` : '<span></span>'}<button class="btn acc press" type="submit">Guardar</button></div></form>`;
    const mount = hh => {
      const f = $('form', hh.body);
      const gal = f.gal;
      let touched = !isNew;
      gal.addEventListener('input', () => { touched = gal.value.trim() !== ''; });
      f.cost.addEventListener('input', () => {
        if (touched || !price) return;
        const c = U.parseInt(f.cost.value);
        gal.value = c ? U.dec(U.toVol(c / price), 2) : '';
      });
      f.onsubmit = e => {
        e.preventDefault();
        const v = n => ui.val(f, n);
        let bad = false;
        const kmV = v('km'), cost = v('cost'), g = v('gal'), date = v('date');
        if (kmV == null) { ui.err(f, 'km', 'Escribe el número que marca el odómetro.'); bad = true; }
        if (!cost) { ui.err(f, 'cost', 'Escribe cuánto pagaste.'); bad = true; }
        if (g == null || !(g > 0)) { ui.err(f, 'gal', `Escribe ${U.volU() === 'gal' ? 'los galones' : 'los litros'} (por ejemplo 2,5).`); bad = true; }
        if (!date) { ui.err(f, 'date', 'Elige la fecha.'); bad = true; }
        const km = kmV != null ? Math.round(U.fromDist(kmV)) : null;
        if (!bad) { const m = kmCheck(s, km, date, r && r.id); if (m) { ui.err(f, 'km', m); bad = true; } }
        if (bad) return ui.focusFirstErr(f);
        const rec = r || { id: U.id() };
        Object.assign(rec, { date, km, gal: Math.round(U.fromVol(g) * 1000) / 1000, cost, full: v('full') });
        MM.commit(st => { if (isNew) st.fuel.push(rec); });
        hh.close();
        const fu2 = C.fuel(MM.state);
        const seg = fu2.segs.find(x => x.id === rec.id);
        ui.toast(seg ? `Tanqueo guardado · ${U.dec(U.eff(seg.eff), 1)} ${U.effU()}` : 'Tanqueo guardado.');
      };
      const del = $('[data-x=del]', hh.body);
      if (del) del.onclick = () => { hh.close(); ui.destroy('Se eliminó el tanqueo.', st => { st.fuel = st.fuel.filter(x => x.id !== r.id); }); };
    };
    if (h) { h.setTitle(title); h.setBody(body); mount(h); }
    else ui.sheet({ title, body, onMount: mount });
  }

  // ---------- servicio ----------
  function serviceForm(r, h) {
    const s = MM.state, isNew = !r;
    const plans = s.plans.filter(p => p.active || (r && (r.items || []).includes(p.id)));
    const sel = new Set(r ? r.items || [] : []);
    const pre = MM._preselect; MM._preselect = null;
    if (pre) sel.add(pre);
    const defFund = r ? r.fund : (() => { const p = plans.find(x => sel.has(x.id) && x.fund); return p ? p.fund : (C.findFund(s, 'mant') || {}).id || null; })();
    const fund = C.findFund(s, defFund);
    const title = isNew ? 'Servicio' : 'Editar servicio';
    const body = `<form class="form" novalidate>
      <fieldset class="fld" data-f="items"><legend class="lbl">¿Qué se hizo?</legend>
        <div class="chips wrap">${plans.map(p => `<button type="button" class="chip" data-p="${p.id}" aria-pressed="${sel.has(p.id)}">${U.esc(p.name)}</button>`).join('')}</div>
        ${plans.length ? '' : '<small class="hint">No tienes planes activos. Puedes registrar el servicio igual y anotar el detalle en las notas.</small>'}
        <small class="err" role="alert"></small></fieldset>
      <div class="two">${ui.dateField({ name: 'date', label: 'Fecha', value: r ? r.date : U.today(), req: true })}${ui.intField({ name: 'km', label: 'Kilometraje', value: r ? (r.km != null ? Math.round(U.toDist(r.km)) : null) : (C.currentKm(s) != null ? Math.round(U.toDist(C.currentKm(s))) : null), req: true, suffix: U.distU() })}</div>
      <div class="two">${ui.moneyField({ name: 'parts', label: 'Repuestos', value: r ? r.parts : null })}${ui.moneyField({ name: 'labor', label: 'Mano de obra', value: r ? r.labor : null })}</div>
      ${ui.field({ name: 'shop', label: 'Taller', value: r ? r.shop : '', placeholder: 'Ej.: Concesionario' })}
      ${ui.field({ name: 'notes', label: 'Notas', type: 'textarea', value: r ? r.notes : '' })}
      <div class="fld"><span class="lbl">Foto de la factura <i>(opcional)</i></span>
        <div class="photo-row">${r && r.photo ? `<button type="button" class="thumb" data-x="view"><img src="${r.photo}" alt="Factura"></button>` : ''}<label class="btn ghost sm press">${U.icon('camera')}${r && r.photo ? 'Cambiar' : 'Agregar foto'}<input type="file" accept="image/*" name="photo" class="sr"></label><small class="muted" data-x="pinfo"></small></div></div>
      <label class="fld"><span class="lbl">Descontar del fondo</span><span class="inw"><select name="fund"><option value="">No descontar</option>${s.funds.map(f => `<option value="${f.id}" ${fund && fund.id === f.id ? 'selected' : ''}>${U.esc(f.name)} (${U.money(C.balance(f))})</option>`).join('')}</select></span></label>
      <div class="acts">${!isNew ? `<button type="button" class="btn ghost danger-t" data-x="del">${U.icon('trash')}Eliminar</button>` : '<span></span>'}<button class="btn acc press" type="submit">Guardar</button></div></form>`;
    const mount = hh => {
      const f = $('form', hh.body);
      let photo = r ? r.photo || null : null;
      f.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', on);
        const ef = f.querySelector('[data-f=items]'); ef.classList.remove('bad'); ef.querySelector('.err').textContent = '';
        if (on && isNew) { const p = s.plans.find(x => x.id === b.dataset.p); if (p && p.cost && !U.parseInt(f.parts.value) && !U.parseInt(f.labor.value) && f.querySelectorAll('[data-p][aria-pressed=true]').length === 1) f.parts.value = '$' + U.group(p.cost); }
      });
      f.photo.onchange = async () => {
        const file = f.photo.files[0]; if (!file) return;
        try { photo = await U.compress(file, 1280, 0.6); $('[data-x=pinfo]', hh.body).textContent = `Foto lista (${Math.round(photo.length * 0.75 / 1024)} KB)`; }
        catch (e) { ui.toast('No se pudo leer la foto. Intenta con otra.', { error: true }); }
      };
      const view = $('[data-x=view]', hh.body);
      if (view) view.onclick = () => ui.sheet({ title: 'Factura', body: `<img class="full" src="${photo}" alt="Foto de la factura">` });
      f.onsubmit = e => {
        e.preventDefault();
        const v = n => ui.val(f, n);
        const items = [...f.querySelectorAll('[data-p][aria-pressed=true]')].map(b => b.dataset.p);
        let bad = false;
        if (!items.length && !v('notes')) { const ef = f.querySelector('[data-f=items]'); ef.classList.add('bad'); ef.querySelector('.err').textContent = 'Elige al menos un ítem, o describe el trabajo en las notas.'; bad = true; }
        if (!v('date')) { ui.err(f, 'date', 'Elige la fecha.'); bad = true; }
        if (v('km') == null) { ui.err(f, 'km', 'Escribe el kilometraje del día del servicio.'); bad = true; }
        const km = v('km') != null ? Math.round(U.fromDist(v('km'))) : null;
        if (!bad) { const m = kmCheck(s, km, v('date'), r && r.id); if (m) { ui.err(f, 'km', m); bad = true; } }
        if (bad) { ui.focusFirstErr(f); return; }
        const total = (v('parts') || 0) + (v('labor') || 0);
        const rec = r || { id: U.id() };
        MM.commit(st => {
          Object.assign(rec, { date: v('date'), km, items, parts: v('parts') || 0, labor: v('labor') || 0, shop: v('shop'), notes: v('notes'), photo, fund: f.fund.value || null });
          if (isNew) st.services.push(rec);
          // reinicia los contadores de los ítems incluidos (si es el servicio más reciente de cada uno)
          items.forEach(id => {
            const p = st.plans.find(x => x.id === id); if (!p) return;
            const newer = st.services.some(x => x.id !== rec.id && (x.items || []).includes(id) && x.date > rec.date);
            if (newer) return;
            if (p.once) { p.active = false; p.doneDate = rec.date; }
            else { p.lastKm = km; p.lastDate = rec.date; }
          });
          // descuenta del fondo (o actualiza el movimiento ya hecho)
          st.funds.forEach(ff => { ff.moves = ff.moves.filter(m => !(rec.fundMove && m.id === rec.fundMove && (ff.id !== rec.fund || !total))); });
          const fu = C.findFund(st, rec.fund);
          if (fu && total) {
            let m = fu.moves.find(x => x.id === rec.fundMove);
            if (!m) { m = { id: U.id(), type: 'out' }; fu.moves.push(m); rec.fundMove = m.id; }
            Object.assign(m, { date: rec.date, amount: total, note: C.serviceLabel(st, rec) });
          } else rec.fundMove = null;
        });
        hh.close();
        const fu = C.findFund(MM.state, rec.fund);
        ui.toast(fu && total ? `Servicio guardado. Se descontaron ${U.money(total)} de “${fu.name}”.` : 'Servicio guardado. Los contadores se reiniciaron.');
      };
      const del = $('[data-x=del]', hh.body);
      if (del) del.onclick = () => {
        hh.close();
        ui.destroy('Se eliminó el servicio.', st => {
          st.services = st.services.filter(x => x.id !== r.id);
          st.funds.forEach(ff => { ff.moves = ff.moves.filter(m => m.id !== r.fundMove); });
          (r.items || []).forEach(id => {
            const p = st.plans.find(x => x.id === id); if (!p || p.once) return;
            if (p.lastKm === r.km && p.lastDate === r.date) {
              const prev = st.services.filter(x => (x.items || []).includes(id)).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
              if (prev) { p.lastKm = prev.km; p.lastDate = prev.date; }
            }
          });
        });
      };
    };
    if (h) { h.setTitle(title); h.setBody(body); mount(h); }
    else ui.sheet({ title, body, onMount: mount });
  }

  // ---------- gasto ----------
  function expenseForm(r, h) {
    const isNew = !r;
    const cat = r ? r.cat : 'parqueadero';
    const title = isNew ? 'Gasto' : 'Editar gasto';
    const body = `<form class="form" novalidate>
      <fieldset class="fld"><legend class="lbl">Categoría</legend><div class="chips wrap" role="radiogroup">${MM.EXP_CATS.map(c => `<button type="button" class="chip" role="radio" data-c="${c.key}" aria-checked="${c.key === cat}" aria-pressed="${c.key === cat}">${U.icon(c.icon)}${c.name}</button>`).join('')}</div></fieldset>
      ${ui.moneyField({ name: 'amount', label: 'Valor', value: r ? r.amount : null, req: true })}
      ${ui.dateField({ name: 'date', label: 'Fecha', value: r ? r.date : U.today(), req: true })}
      ${ui.field({ name: 'note', label: 'Nota', value: r ? r.note : '', placeholder: 'Ej.: Guantes nuevos' })}
      <div class="acts">${!isNew ? `<button type="button" class="btn ghost danger-t" data-x="del">${U.icon('trash')}Eliminar</button>` : '<span></span>'}<button class="btn acc press" type="submit">Guardar</button></div></form>`;
    const mount = hh => {
      const f = $('form', hh.body);
      f.querySelectorAll('[data-c]').forEach(b => b.onclick = () => f.querySelectorAll('[data-c]').forEach(x => { x.setAttribute('aria-pressed', x === b); x.setAttribute('aria-checked', x === b); }));
      f.onsubmit = e => {
        e.preventDefault();
        const amount = ui.val(f, 'amount');
        if (!amount) { ui.err(f, 'amount', 'Escribe el valor del gasto.'); return ui.focusFirstErr(f); }
        if (!ui.val(f, 'date')) { ui.err(f, 'date', 'Elige la fecha.'); return; }
        const rec = r || { id: U.id() };
        Object.assign(rec, { cat: f.querySelector('[data-c][aria-pressed=true]').dataset.c, amount, date: ui.val(f, 'date'), note: ui.val(f, 'note') });
        MM.commit(st => { if (isNew) st.expenses.push(rec); });
        hh.close(); ui.toast('Gasto guardado.');
      };
      const del = $('[data-x=del]', hh.body);
      if (del) del.onclick = () => { hh.close(); ui.destroy('Se eliminó el gasto.', st => { st.expenses = st.expenses.filter(x => x.id !== r.id); }); };
    };
    if (h) { h.setTitle(title); h.setBody(body); mount(h); }
    else ui.sheet({ title, body, onMount: mount });
  }

  // ---------- kilometraje ----------
  function kmForm(r, h) {
    const s = MM.state, cur = C.currentKm(s);
    const title = 'Kilometraje';
    const readings = s.odo.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);
    const body = `<form class="form" novalidate>
      ${ui.intField({ name: 'km', label: 'Lo que marca el odómetro', value: null, req: true, suffix: U.distU(), placeholder: cur != null ? `Último: ${U.distN(cur)}` : 'Ej.: 1.250' })}
      ${ui.dateField({ name: 'date', label: 'Fecha', value: U.today(), req: true })}
      <div class="acts"><span></span><button class="btn acc press" type="submit">Guardar</button></div>
      ${readings.length ? `<p class="k" style="margin:4px 2px 0">Últimas lecturas</p><div class="list">${readings.map(x => `<div class="row sm"><span class="t num">${U.dist(x.km)}</span><span class="s">${U.fdate(x.date)}</span><button type="button" class="ib" data-del="${x.id}" aria-label="Eliminar lectura de ${U.dist(x.km)}">${U.icon('trash')}</button></div>`).join('')}</div>` : ''}
    </form>`;
    const mount = hh => {
      const f = $('form', hh.body);
      f.onsubmit = e => {
        e.preventDefault();
        const v = ui.val(f, 'km'), date = ui.val(f, 'date');
        if (v == null) { ui.err(f, 'km', 'Escribe el número del odómetro, sin puntos ni comas.'); return ui.focusFirstErr(f); }
        if (!date) { ui.err(f, 'date', 'Elige la fecha.'); return; }
        const km = Math.round(U.fromDist(v));
        const m = kmCheck(s, km, date);
        if (m) { ui.err(f, 'km', m); return ui.focusFirstErr(f); }
        MM.commit(st => {
          const same = st.odo.find(x => x.date === date);
          if (same) same.km = km; else st.odo.push({ id: U.id(), date, km });
        });
        hh.close(); ui.toast(`Kilometraje actualizado: ${U.dist(km)}.`);
      };
      hh.body.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { hh.close(); ui.destroy('Se eliminó la lectura.', st => { st.odo = st.odo.filter(x => x.id !== b.dataset.del); }); });
    };
    if (h) { h.setTitle(title); h.setBody(body); mount(h); }
    else ui.sheet({ title, body, onMount: mount });
  }

  const FORMS = { fuel: fuelForm, service: serviceForm, expense: expenseForm, km: kmForm };
  MM.forms = FORMS;

  MM.actions.km = () => kmForm(null);
  MM.actions['reg-fuel'] = () => fuelForm(null);
  MM.actions['reg-service'] = () => serviceForm(null);
  MM.actions['reg-expense'] = () => expenseForm(null);
  MM.actions['fuel-edit'] = el => fuelForm(MM.state.fuel.find(x => x.id === el.dataset.id));
  MM.actions['service-edit'] = el => serviceForm(MM.state.services.find(x => x.id === el.dataset.id));
  MM.actions['expense-edit'] = el => expenseForm(MM.state.expenses.find(x => x.id === el.dataset.id));
})();
