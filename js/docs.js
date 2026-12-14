'use strict';
(function () {
  const MM = window.MM, U = MM.U, C = MM.C, ui = MM.ui;
  const tpl = d => MM.DOC_TEMPLATES.find(t => t.key === d.key) || {};
  const FUND_COLORS = ['var(--blue2)', 'var(--violet)', 'var(--pink)', 'var(--cyan)', 'var(--indigo)', 'var(--amber2)'];

  // ================= Documentos =================
  function docCard(s, x) {
    const d = x.d, t = tpl(d);
    const noCost = t.noCost;
    const cd = x.days == null ? '<span class="cd"><b>—</b><small>sin fecha</small></span>'
      : `<span class="cd st-${x.status === 'green' ? 'n' : x.status}"><b class="num">${x.days < 0 ? U.group(-x.days) : U.group(x.days)}</b><small>${x.days < 0 ? 'días vencido' : x.days === 1 ? 'día' : 'días'}</small></span>`;
    let msg = '';
    if (x.days != null && x.days < 0) msg = `<div class="note red">${U.icon('alert')}<span>Venció el ${U.fdate(d.due)}. Si ya lo pagaste, registra el pago para actualizar la fecha.</span></div>`;
    else if (x.level) msg = `<div class="note ${x.status}">${U.icon('alert')}<span>Vence en ${U.plural(x.days, 'día', 'días')}. ${x.est == null || noCost ? '' : x.complete ? '<b>La plata está completa.</b>' : `Te faltan <b class="num">${U.money(x.missing)}</b>.`}</span></div>`;
    else if (x.needsInfo) msg = `<div class="note blue">${U.icon('pen')}<span>${!d.due ? 'Agrega la fecha de vencimiento' : 'Agrega el valor'} para calcular cuánto ahorrar. <button class="lnk" data-act="doc-edit" data-id="${d.id}">Completar</button></span></div>`;
    const sug = !noCost && x.est != null && x.missing > 0 && x.suggested
      ? `<p class="sug">Ahorro sugerido: <b class="num">${U.money(x.suggested)} al mes</b> durante ${U.plural(x.monthsLeft, 'mes', 'meses')}${x.fund && x.fund.monthly && Math.abs(x.fund.monthly - x.suggested) >= 100 ? ` · hoy aportas ${U.money(x.fund.monthly)}` : ''}</p>` : (!noCost && x.complete ? '<p class="sug st-green">Plata completa para el pago.</p>' : '');
    const hist = (d.history || []).map((x, i) => [x, i]).sort((a, b) => ((a[0].date || '') < (b[0].date || '') ? 1 : (a[0].date || '') > (b[0].date || '') ? -1 : b[1] - a[1])).map(x => x[0]);
    return `<section class="card doc" id="x-${d.id}">
      <div class="dhead"><span class="dot ${t.cat || 'c-blue'}">${U.icon(t.icon || 'doc')}</span><span><span class="t">${U.esc(d.name)}</span><br><span class="s">${d.due ? 'Vence el ' + U.fdate(d.due) : 'Sin fecha de vencimiento'}</span></span>${cd}</div>
      ${noCost ? '' : `<div class="kv num"><div><span>Valor estimado</span><b>${x.est != null ? U.money(x.est) : '—'}</b></div><div><span>Ahorrado</span><b>${U.money(x.saved)}</b></div><div><span>Falta</span><b>${x.missing != null ? U.money(x.missing) : '—'}</b></div></div>
      ${x.est ? ui.bar(x.saved / x.est, x.complete ? 'green' : '', x.complete ? '' : 'var(--blue2)') : ''}`}
      ${sug}${msg}
      ${hist.length ? `<p class="k hist">Pagos: ${hist.slice(0, 3).map(hh => `${hh.date ? U.fymShort(U.ym(hh.date)) : U.esc(hh.note || 'Antes')} <b class="num">${U.money(hh.amount)}</b>`).join(' · ')}</p>` : ''}
      <div class="dacts">
        ${noCost ? '' : x.fund ? `<button class="btn sm ghost press" data-act="fund-in" data-id="${x.fund.id}">${U.icon('plus')}Aportar</button>` : `<button class="btn sm ghost press" data-act="doc-fund" data-id="${d.id}">${U.icon('piggy')}Crear fondo</button>`}
        <button class="btn sm ghost press" data-act="doc-pay" data-id="${d.id}">${U.icon('ok')}Registrar pago</button>
        <button class="btn sm ghost press icon" data-act="doc-edit" data-id="${d.id}" aria-label="Editar ${U.esc(d.name)}">${U.icon('pen')}</button>
      </div>
    </section>`;
  }

  MM.screens.docs = {
    title: 'Documentos',
    render(s) {
      let h = ui.title('Documentos', 'Vencimientos y la plata para pagarlos');
      const cl = C.cluster(s);
      if (cl) {
        const names = C.joinNames(cl.docs.map(x => C.docName(x.d, true)));
        h += `<div class="note ${cl.status} sec0">${U.icon('cal')}<span><b>${U.esc(names)}</b> vencen entre el ${U.fdateShort(cl.first)} y el ${U.fdate(cl.last)}. En esa semana necesitas <b class="num">${U.money(cl.total)}</b>${cl.saved ? `; llevas <b class="num">${U.money(cl.saved)}</b>` : ''}. ${cl.days > 60 ? `Faltan ${U.plural(cl.days, 'día', 'días')}: ahorra cada mes para que no te coja de sorpresa.` : cl.missing ? `Faltan ${U.plural(cl.days, 'día', 'días')} y te faltan <b class="num">${U.money(cl.missing)}</b>.` : 'La plata está completa.'}</span></div>`;
      }
      if (!s.docs.length) h += ui.empty('doc', 'Sin documentos', 'Agrega el SOAT, la técnico-mecánica, el seguro, el impuesto y tu licencia.', 'Agregar documento', 'doc-add');
      C.docs(s).forEach((x, i) => { h += (i ? '<div class="gap"></div>' : '') + docCard(s, x); });
      if (s.docs.length) h += `<div class="acts2"><button class="btn ghost press" data-act="doc-add">${U.icon('plus')}Agregar documento</button><button class="btn ghost press" data-act="go" data-to="fondos">${U.icon('piggy')}Ver fondos</button></div>`;
      return h;
    }
  };

  MM.actions['doc-add'] = () => {
    const s = MM.state;
    const missing = MM.DOC_TEMPLATES.filter(t => !s.docs.some(d => d.key === t.key));
    ui.sheet({
      title: 'Agregar documento',
      body: `<div class="list">${missing.map(t => `<button class="row" data-x="${t.key}"><span class="dot ${t.cat}">${U.icon(t.icon)}</span><span class="t">${t.name}</span>${U.icon('chev', 'i chev')}</button>`).join('')}
        <button class="row" data-x="otro"><span class="dot n">${U.icon('plus')}</span><span class="t">Otro documento</span>${U.icon('chev', 'i chev')}</button></div>`,
      onMount: h => h.body.querySelectorAll('[data-x]').forEach(b => b.onclick = () => {
        h.close();
        const t = MM.DOC_TEMPLATES.find(z => z.key === b.dataset.x);
        MM.docSheet(t ? MM.docFromTemplate(t) : { id: U.id(), key: 'doc-' + U.id(), name: '', due: null, estimate: null, lastPaid: null, history: [], fund: null }, true);
      })
    });
  };
  MM.actions['doc-edit'] = el => MM.docSheet(MM.state.docs.find(d => d.id === el.dataset.id));

  MM.docSheet = function (d, isNew = false) {
    const s = MM.state, t = tpl(d);
    const fund = C.findFund(s, d.fund);
    const body = `<form class="form" novalidate>
      ${t.key ? '' : ui.field({ name: 'name', label: 'Nombre', value: d.name, req: true, placeholder: 'Ej.: Revisión de gases' })}
      ${ui.dateField({ name: 'due', label: 'Fecha de vencimiento', value: d.due || '', req: true })}
      ${t.noCost ? '' : ui.moneyField({ name: 'estimate', label: 'Valor estimado del próximo pago', value: d.estimate, hint: t.hint || 'Si no lo sabes, usa lo que pagaste la última vez (o el valor más alto, como colchón).' })}
      ${t.noCost ? '' : ui.moneyField({ name: 'lastPaid', label: 'Valor del último pago', value: d.lastPaid })}
      ${t.noCost ? '' : fund ? ui.toggle('recalc', 'Recalcular el aporte mensual', true, `Ajusta el fondo “${U.esc(fund.name)}” a la nueva meta y los meses que quedan.`) : ui.toggle('mkfund', 'Crear un fondo de ahorro para este documento', isNew, 'Para ir guardando la plata mes a mes.')}
      <div class="acts">${!isNew ? `<button type="button" class="btn ghost danger-t" data-x="del">${U.icon('trash')}Eliminar</button>` : '<span></span>'}<button class="btn acc press" type="submit">Guardar</button></div>
    </form>`;
    ui.sheet({
      title: isNew ? (d.name || 'Nuevo documento') : d.name, body,
      onMount: h => {
        const f = h.body.querySelector('form');
        f.onsubmit = e => {
          e.preventDefault();
          const v = n => ui.val(f, n);
          let bad = false;
          if (!t.key && !v('name')) { ui.err(f, 'name', 'Escribe el nombre del documento.'); bad = true; }
          if (!v('due')) { ui.err(f, 'due', 'Elige la fecha en la que vence. Está en el documento o en el certificado.'); bad = true; }
          if (bad) return ui.focusFirstErr(f);
          MM.commit(st => {
            if (!t.key) d.name = v('name');
            d.due = v('due');
            if (!t.noCost) { d.estimate = v('estimate'); d.lastPaid = v('lastPaid'); if (d.estimate == null && d.lastPaid != null) d.estimate = d.lastPaid; }
            if (isNew) st.docs.push(d);
            const fu = C.findFund(st, d.fund);
            if (fu && f.recalc && f.recalc.checked && d.estimate) {
              fu.goal = d.estimate;
              fu.to = U.ym(d.due);
              const x = C.doc(st, d);
              if (x.suggested != null) fu.monthly = x.suggested;
            }
            if (!fu && f.mkfund && f.mkfund.checked && d.estimate) newFundForDoc(st, d);
          });
          h.close(); ui.toast('Documento guardado.');
        };
        const del = h.body.querySelector('[data-x=del]');
        if (del) del.onclick = () => { h.close(); ui.destroy(`Se eliminó “${d.name}”.`, st => { st.docs = st.docs.filter(x => x.id !== d.id); }); };
      }
    });
  };

  function newFundForDoc(st, d) {
    const nextYm = U.ymAdd(U.thisYm(), 1);
    const f = { id: U.id(), key: d.key, name: C.docName(d), monthly: 0, from: nextYm <= U.ym(d.due) ? nextYm : U.thisYm(), to: U.ym(d.due), goal: d.estimate, moves: [], color: FUND_COLORS[st.funds.length % FUND_COLORS.length] };
    if (st.funds.some(x => x.key === f.key)) f.key = f.key + '-' + U.id().slice(-4);
    st.funds.push(f); d.fund = f.key;
    const x = C.doc(st, d); f.monthly = x.suggested || 0;
    return f;
  }
  MM.actions['doc-fund'] = el => {
    const d = MM.state.docs.find(x => x.id === el.dataset.id);
    if (!d.estimate || !d.due) { ui.toast('Primero agrega la fecha y el valor estimado del documento.'); return MM.docSheet(d); }
    MM.commit(st => newFundForDoc(st, d));
    ui.toast('Fondo creado con el aporte sugerido.');
  };

  MM.actions['doc-pay'] = el => {
    const s = MM.state, d = s.docs.find(x => x.id === el.dataset.id), t = tpl(d);
    const fund = C.findFund(s, d.fund);
    const nextDue = d.due ? U.addMonths(d.due, 12) : U.addMonths(U.today(), 12);
    ui.sheet({
      title: `Pago de ${C.docName(d)}`,
      body: `<form class="form" novalidate>
        ${t.noCost ? '' : ui.moneyField({ name: 'amount', label: 'Valor pagado', value: d.estimate, req: true })}
        ${ui.dateField({ name: 'date', label: 'Fecha del pago', value: U.today(), req: true })}
        ${ui.dateField({ name: 'due', label: 'Nuevo vencimiento', value: nextDue, req: true, hint: 'Normalmente un año después.' })}
        ${fund && !t.noCost ? ui.toggle('fromFund', `Descontar del fondo “${U.esc(fund.name)}”`, true, `Disponible: ${U.money(C.balance(fund))}`) : ''}
        <div class="acts"><span></span><button class="btn acc press" type="submit">Registrar pago</button></div></form>`,
      onMount: h => {
        const f = h.body.querySelector('form');
        f.onsubmit = e => {
          e.preventDefault();
          const v = n => ui.val(f, n);
          let bad = false;
          if (!t.noCost && !v('amount')) { ui.err(f, 'amount', 'Escribe cuánto pagaste.'); bad = true; }
          if (!v('date')) { ui.err(f, 'date', 'Elige la fecha del pago.'); bad = true; }
          if (!v('due')) { ui.err(f, 'due', 'Elige la nueva fecha de vencimiento.'); bad = true; }
          if (bad) return ui.focusFirstErr(f);
          const amount = t.noCost ? 0 : v('amount');
          MM.commit(st => {
            if (amount) d.history.push({ id: U.id(), date: v('date'), amount });
            if (amount) { d.lastPaid = amount; d.estimate = amount; }
            d.due = v('due');
            const fu = C.findFund(st, d.fund);
            if (fu && f.fromFund && f.fromFund.checked) {
              const out = Math.min(amount, Math.max(0, C.balance(fu)));
              if (out > 0) fu.moves.push({ id: U.id(), date: v('date'), amount: out, type: 'out', note: `Pago ${C.docName(d)}` });
              if (fu.to) { fu.from = U.ymAdd(U.ym(v('date')), 1); fu.to = U.ym(d.due); fu.goal = d.estimate; const x = C.doc(st, d); if (x.suggested) fu.monthly = x.suggested; }
            }
          });
          h.close(); ui.toast('Pago registrado. El nuevo vencimiento quedó guardado.');
        };
      }
    });
  };

  MM.actions['docpay-edit'] = el => {
    const s = MM.state, d = s.docs.find(x => x.id === el.dataset.doc);
    const p = d && d.history.find(x => x.id === el.dataset.id);
    if (!p) return;
    ui.sheet({
      title: `Pago de ${C.docName(d)}`,
      body: `<form class="form" novalidate>${ui.moneyField({ name: 'amount', label: 'Valor pagado', value: p.amount, req: true })}${ui.dateField({ name: 'date', label: 'Fecha', value: p.date || '', req: true })}
        <div class="acts"><button type="button" class="btn ghost danger-t" data-x="del">${U.icon('trash')}Eliminar</button><button class="btn acc press" type="submit">Guardar</button></div></form>`,
      onMount: h => {
        const f = h.body.querySelector('form');
        f.onsubmit = e => { e.preventDefault(); if (!ui.val(f, 'amount')) return ui.err(f, 'amount', 'Escribe el valor.'); MM.commit(() => { p.amount = ui.val(f, 'amount'); p.date = ui.val(f, 'date') || p.date; }); h.close(); };
        h.body.querySelector('[data-x=del]').onclick = () => { h.close(); ui.destroy('Se eliminó el pago.', st => { const dd = st.docs.find(x => x.id === d.id); dd.history = dd.history.filter(x => x.id !== p.id); }); };
      }
    });
  };

  // ================= Fondos =================
  MM.screens.fondos = {
    title: 'Fondos',
    render(s) {
      const tot = s.funds.reduce((a, f) => a + C.balance(f), 0);
      let h = ui.title('Fondos de ahorro', s.funds.length ? `Tienes <b class="num" style="color:var(--ink)">${U.money(tot)}</b> ahorrados para la moto` : '');
      if (!s.funds.length) return h + ui.empty('piggy', 'Sin fondos', 'Un fondo es plata que apartas cada mes para algo: el mantenimiento, el SOAT, el seguro…', 'Crear fondo', 'fund-new');
      h += planCard(s);
      s.funds.forEach((f, i) => {
        const x = C.fund(s, f);
        const color = f.color || FUND_COLORS[i % FUND_COLORS.length];
        const period = f.to ? `${U.fymShort(f.from)} a ${U.fymShort(f.to)}` : f.from ? `Desde ${U.fymShort(f.from)}` : '';
        let status = '';
        if (!x.started) status = `<p class="sug">Empieza en ${U.fym(f.from)}: ${U.money(f.monthly)} al mes.</p>`;
        else if (x.ended) status = '<p class="sug">Terminó el periodo de ahorro.</p>';
        else if (x.behind > 0) status = `<div class="note amber">${U.icon('alert')}<span>Vas atrasado <b class="num">${U.money(x.behind)}</b> frente a lo planeado.</span></div>`;
        else if (x.pendingThisMonth > 0) status = `<p class="sug">Aporte de este mes pendiente: <b class="num">${U.money(x.pendingThisMonth)}</b></p>`;
        else status = '<p class="sug st-green">Al día con los aportes.</p>';
        const sugg = f.goal && x.suggested != null && Math.abs(x.suggested - (f.monthly || 0)) >= 100 && x.missing > 0
          ? `<p class="sug">Para llegar a la meta: <b class="num">${U.money(x.suggested)} al mes</b> (${U.plural(x.monthsLeft, 'mes', 'meses')}). <button class="lnk" data-act="fund-usesug" data-id="${f.id}">Usar este aporte</button></p>` : '';
        const moves = (f.moves || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
        h += `${i ? '<div class="gap"></div>' : ''}<section class="card fcard" id="x-${f.id}">
          <div class="dhead"><span class="dot" style="background:color-mix(in srgb, ${color} 16%, transparent);color:${color}">${U.icon('piggy')}</span><span><span class="t">${U.esc(f.name)}</span><br><span class="s">${U.money(f.monthly)} al mes${period ? ' · ' + period : ''}</span></span><span class="cd"><b class="num">${U.money(x.bal)}</b><small>${f.goal ? 'de ' + U.money(f.goal) : 'disponible'}</small></span></div>
          ${f.goal ? ui.bar(x.progress, '', color) : ''}
          ${f.parts && f.parts.length ? `<p class="k">${f.parts.map(p => `${U.esc(p.name)} <b class="num">${U.money(p.monthly)}</b>`).join(' · ')}</p>` : ''}
          ${status}${sugg}
          ${moves.length ? `<div class="moves">${moves.slice(0, 5).map(m => `<button class="mv" data-act="move-edit" data-f="${f.id}" data-id="${m.id}"><span>${U.fdate(m.date)}${m.note ? ' · ' + U.esc(m.note) : ''}</span><b class="num ${m.type === 'out' ? '' : 'st-green'}">${m.type === 'out' ? '−' : '+'}${U.money(m.amount)}</b></button>`).join('')}${moves.length > 5 ? `<p class="k">y ${moves.length - 5} movimientos más</p>` : ''}</div>` : ''}
          <div class="dacts"><button class="btn sm acc press" data-act="fund-in" data-id="${f.id}">${U.icon('plus')}Aportar</button><button class="btn sm ghost press" data-act="fund-out" data-id="${f.id}">Usar</button><button class="btn sm ghost press icon" data-act="fund-edit" data-id="${f.id}" aria-label="Editar ${U.esc(f.name)}">${U.icon('pen')}</button></div>
        </section>`;
      });
      h += `<div class="acts2"><button class="btn ghost press" data-act="fund-new">${U.icon('plus')}Nuevo fondo</button></div>`;
      return h;
    }
  };

  function moveSheet(f, type, m) {
    const x = C.fund(MM.state, f);
    const def = m ? m.amount : type === 'in' ? (x.pendingThisMonth || f.monthly || null) : null;
    ui.sheet({
      title: m ? 'Editar movimiento' : type === 'in' ? `Aporte a ${f.name}` : `Usar de ${f.name}`,
      body: `<form class="form" novalidate>
        ${ui.moneyField({ name: 'amount', label: type === 'in' ? 'Valor del aporte' : 'Valor usado', value: def, req: true, hint: type === 'out' ? `Disponible: ${U.money(x.bal)}` : '' })}
        ${ui.dateField({ name: 'date', label: 'Fecha', value: m ? m.date : U.today(), req: true })}
        ${ui.field({ name: 'note', label: 'Nota', value: m ? m.note : '', placeholder: type === 'out' ? 'Ej.: Cambio de aceite' : '' })}
        <div class="acts">${m ? `<button type="button" class="btn ghost danger-t" data-x="del">${U.icon('trash')}Eliminar</button>` : '<span></span>'}<button class="btn acc press" type="submit">Guardar</button></div></form>`,
      onMount: h => {
        const fm = h.body.querySelector('form');
        fm.onsubmit = e => {
          e.preventDefault();
          const amount = ui.val(fm, 'amount');
          if (!amount) { ui.err(fm, 'amount', 'Escribe un valor mayor a cero.'); return ui.focusFirstErr(fm); }
          if (!ui.val(fm, 'date')) { ui.err(fm, 'date', 'Elige la fecha.'); return; }
          MM.commit(() => {
            if (m) { m.amount = amount; m.date = ui.val(fm, 'date'); m.note = ui.val(fm, 'note'); fitOne(MM.state, f); }
            else f.moves.push({ id: U.id(), date: ui.val(fm, 'date'), amount, type, note: ui.val(fm, 'note') || '' });
          });
          h.close(); ui.toast(type === 'in' ? `Aporte de ${U.money(amount)} guardado.` : `Se descontaron ${U.money(amount)}.`);
        };
        const del = h.body.querySelector('[data-x=del]');
        if (del) del.onclick = () => { h.close(); ui.destroy('Se eliminó el movimiento.', st => { const ff = st.funds.find(z => z.id === f.id); ff.moves = ff.moves.filter(z => z.id !== m.id); fitOne(st, ff); }); };
      }
    });
  }
  const fundById = id => MM.state.funds.find(f => f.id === id);
  MM.actions['fund-in'] = el => moveSheet(fundById(el.dataset.id), 'in');
  MM.actions['fund-out'] = el => moveSheet(fundById(el.dataset.id), 'out');
  MM.actions['move-edit'] = el => { const f = fundById(el.dataset.f); const m = f.moves.find(z => z.id === el.dataset.id); moveSheet(f, m.type === 'out' ? 'out' : 'in', m); };
  MM.actions['fund-usesug'] = el => { const f = fundById(el.dataset.id); const x = C.fund(MM.state, f); MM.commit(() => { f.monthly = x.suggested; }); ui.toast(`Aporte ajustado a ${U.money(x.suggested)} al mes.`); };
  MM.actions['fund-new'] = () => fundSheet(null);
  MM.actions['fund-edit'] = el => fundSheet(fundById(el.dataset.id));

  // ---------- repartir un ahorro y cuadrar los aportes mensuales ----------
  const withGoal = s => s.funds.filter(f => f.goal && f.to && U.ym(U.today()) <= f.to);

  function planCard(s) {
    const fs = withGoal(s);
    if (!fs.length) return '';
    const xs = fs.map(f => C.fund(s, f));
    const cur = fs.reduce((a, f) => a + (f.monthly || 0), 0);
    const sug = xs.reduce((a, x) => a + (x.missing > 0 ? x.suggested || 0 : 0), 0);
    const missing = xs.reduce((a, x) => a + (x.missing || 0), 0);
    const off = xs.some((x, i) => x.missing > 0 && x.suggested != null && Math.abs(x.suggested - (fs[i].monthly || 0)) >= 100);
    const last = fs.map(f => f.to).sort().pop();
    return `<section class="card plancard">
      <div class="k">Para completar las metas a ${U.fym(last)}</div>
      <div class="bigrow"><span class="big num">${U.money(missing)}</span><span class="muted">por ahorrar</span></div>
      <div class="kv num"><div><span>Aportas al mes</span><b>${U.money(cur)}</b></div><div><span>Necesitas al mes</span><b class="${sug > cur ? 'st-amber' : ''}">${U.money(sug)}</b></div><div><span>Fondos</span><b>${fs.length}</b></div></div>
      ${off ? `<div class="note blue">${U.icon('alert')}<span>Tus aportes mensuales no coinciden con lo que falta. Puedes ajustarlos todos de una vez.</span></div>` : ''}
      <div class="dacts two-b"><button class="btn sm acc press" data-act="fund-split">${U.icon('plus')}Repartir ahorro</button><button class="btn sm ghost press" data-act="fund-fitall" ${off ? '' : 'disabled'}>Ajustar aportes</button></div>
    </section><div class="gap"></div>`;
  }

  // reparte un total según lo que le falta a cada fondo (redondeado a $1.000)
  function share(total, fs, s) {
    const miss = fs.map(f => Math.max(0, C.fund(s, f).missing || 0));
    const sum = miss.reduce((a, b) => a + b, 0);
    if (!sum || !total) return fs.map(() => 0);
    const t = Math.min(total, sum);
    const out = miss.map(m => Math.min(m, Math.floor((t * m / sum) / 1000) * 1000));
    let rest = t - out.reduce((a, b) => a + b, 0);
    const order = miss.map((m, i) => i).sort((a, b) => miss[b] - out[b] - (miss[a] - out[a]));
    for (const i of order) { if (rest <= 0) break; const add = Math.min(rest, miss[i] - out[i]); out[i] += add; rest -= add; }
    return out;
  }

  MM.actions['fund-split'] = () => {
    const s = MM.state, fs = withGoal(s);
    if (!fs.length) return ui.toast('Primero ponle meta y mes final a tus fondos (Editar fondo).');
    ui.sheet({
      title: 'Repartir ahorro',
      body: `<form class="form" novalidate>
        <p class="lead">Escribe lo que te sobró para la moto. Lo reparto según lo que le falta a cada fondo; puedes cambiar cada valor.</p>
        ${ui.moneyField({ name: 'total', label: 'Total para repartir', req: true })}
        <div class="split">${fs.map(f => { const x = C.fund(s, f); return `<div class="srow"><span><span class="t">${U.esc(f.name)}</span><br><small class="muted num">Falta ${U.money(x.missing)}</small></span>${ui.moneyField({ name: 'a-' + f.id, label: 'Aporte a ' + f.name })}</div>`; }).join('')}</div>
        <p class="k num" data-x="sum"></p>
        ${ui.dateField({ name: 'date', label: 'Fecha', value: U.today(), req: true })}
        <div class="acts"><span></span><button class="btn acc press" type="submit">Guardar</button></div></form>`,
      onMount: h => {
        const f = h.body.querySelector('form');
        const touched = new Set();
        const sumEl = h.body.querySelector('[data-x=sum]');
        const upd = () => {
          const t = ui.val(f, 'total') || 0;
          const parts = fs.map(z => ui.val(f, 'a-' + z.id) || 0);
          const sum = parts.reduce((a, b) => a + b, 0);
          sumEl.innerHTML = t ? `Repartido <b style="color:var(--ink)">${U.money(sum)}</b> de ${U.money(t)}${sum !== t ? ` · ${sum > t ? 'te pasas por' : 'quedan'} <b class="${sum > t ? 'st-red' : 'st-amber'}">${U.money(Math.abs(t - sum))}</b>` : ' ✓'}` : '';
        };
        f.total.addEventListener('input', () => {
          const t = ui.val(f, 'total') || 0;
          const free = fs.filter(z => !touched.has(z.id));
          const fixed = fs.filter(z => touched.has(z.id)).reduce((a, z) => a + (ui.val(f, 'a-' + z.id) || 0), 0);
          share(Math.max(0, t - fixed), free, s).forEach((v, i) => { f['a-' + free[i].id].value = v ? '$' + U.group(v) : ''; });
          upd();
        });
        fs.forEach(z => f['a-' + z.id].addEventListener('input', () => { touched.add(z.id); upd(); }));
        f.onsubmit = e => {
          e.preventDefault();
          const t = ui.val(f, 'total');
          const parts = fs.map(z => ui.val(f, 'a-' + z.id) || 0);
          const sum = parts.reduce((a, b) => a + b, 0);
          if (!t && !sum) { ui.err(f, 'total', 'Escribe cuánto te sobró para la moto.'); return ui.focusFirstErr(f); }
          if (t && sum > t) { ui.err(f, 'total', `Repartiste ${U.money(sum)}, más que el total. Baja algún aporte o sube el total.`); return ui.focusFirstErr(f); }
          if (!ui.val(f, 'date')) { ui.err(f, 'date', 'Elige la fecha.'); return; }
          const snap = JSON.stringify(MM.state);
          MM.commit(st => {
            fs.forEach((z, i) => { if (parts[i] > 0) z.moves.push({ id: U.id(), date: ui.val(f, 'date'), amount: parts[i], type: 'in', note: 'Ahorro repartido' }); });
          });
          h.close();
          const tot = withGoal(MM.state).reduce((a, z) => a + (z.monthly || 0), 0);
          ui.toast(`Se repartieron ${U.money(sum)}. Aporte mensual: ${U.money(tot)}.`, { undo: () => { MM.state = JSON.parse(snap); MM.save(); MM.render(); } });
        };
      }
    });
  };

  // Recalcula el aporte mensual de un fondo para llegar a su meta en el mes final.
  function fitOne(st, z) {
    if (!z.goal || !z.to || U.ym(U.today()) > z.to) return;
    const x = C.fund(st, z);
    if (x.suggested == null) return;
    const old = z.monthly || 0, nv = x.missing > 0 ? x.suggested : 0;
    z.monthly = nv;
    // reparte el nuevo aporte entre las partes (ej. aceite y otros) en la misma proporción
    if (z.parts && z.parts.length && old > 0) {
      let used = 0;
      z.parts.forEach((p, i) => { p.monthly = i === z.parts.length - 1 ? nv - used : Math.round(p.monthly * nv / old / 50) * 50; used += p.monthly; });
    }
  }
  MM.fitFund = fitOne;
  function fitAll(st) { withGoal(st).forEach(z => fitOne(st, z)); }
  // Automático: todo fondo con meta y mes final, salvo que se haya fijado el aporte a mano.
  MM.autoFit = st => { withGoal(st).filter(z => z.auto !== false).forEach(z => fitOne(st, z)); };
  MM.actions['fund-fitall'] = () => {
    const snap = JSON.stringify(MM.state);
    MM.commit(st => fitAll(st));
    const tot = withGoal(MM.state).reduce((a, z) => a + (z.monthly || 0), 0);
    ui.toast(`Aportes ajustados: ${U.money(tot)} al mes en total.`, { undo: () => { MM.state = JSON.parse(snap); MM.save(); MM.render(); } });
  };

  // Deja el fondo con el saldo indicado: si baja, quita los aportes más recientes;
  // si sube, agrega un aporte "Ajuste de saldo". Nunca borra el fondo.
  function setBalance(f, target) {
    let diff = C.balance(f) - target;
    if (diff === 0) return;
    if (diff < 0) { f.moves.push({ id: U.id(), date: U.today(), amount: -diff, type: 'in', note: 'Ajuste de saldo' }); return; }
    const ins = f.moves.filter(m => m.type !== 'out').sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    for (const m of ins) {
      if (diff <= 0) break;
      const cut = Math.min(m.amount, diff);
      m.amount -= cut; diff -= cut;
    }
    f.moves = f.moves.filter(m => m.type === 'out' || m.amount > 0);
  }
  MM.setFundBalance = setBalance;

  function fundSheet(f) {
    const s = MM.state, isNew = !f;
    f = f || { id: U.id(), key: 'f-' + U.id(), name: '', monthly: null, from: U.thisYm(), to: null, goal: null, moves: [], color: FUND_COLORS[s.funds.length % FUND_COLORS.length] };
    ui.sheet({
      title: isNew ? 'Nuevo fondo' : f.name,
      body: `<form class="form" novalidate>
        ${ui.field({ name: 'name', label: 'Nombre', value: f.name, req: true, placeholder: 'Ej.: Mantenimiento' })}
        ${ui.toggle('auto', 'Aporte automático', f.auto !== false, 'Con meta y mes final, se calcula solo para llegar a la meta. Apágalo para fijar tu propio aporte.')}
        ${ui.moneyField({ name: 'monthly', label: 'Aporte mensual', value: f.monthly, req: true })}
        <div class="two">${ui.field({ name: 'from', label: 'Desde', type: 'month', value: f.from || '', req: true })}${ui.field({ name: 'to', label: 'Hasta', type: 'month', value: f.to || '' })}</div>
        ${ui.moneyField({ name: 'goal', label: 'Meta', value: f.goal, hint: 'Si tiene meta y fecha final, te sugiero el aporte para llegar.' })}
        ${!isNew ? ui.moneyField({ name: 'bal', label: 'Ahorrado hoy', value: Math.max(0, C.balance(f)), req: true, hint: 'Cámbialo para corregir lo que hay en el fondo (por ejemplo $0 para reiniciarlo). El fondo no se borra.' }) : ''}
        <div class="acts">${!isNew ? `<button type="button" class="btn ghost danger-t" data-x="del">${U.icon('trash')}Eliminar</button>` : '<span></span>'}<button class="btn acc press" type="submit">Guardar</button></div></form>`,
      onMount: h => {
        const fm = h.body.querySelector('form');
        const syncAuto = () => {
          const on = fm.auto.checked && !!(ui.val(fm, 'goal') && ui.val(fm, 'to'));
          fm.monthly.readOnly = on;
          fm.monthly.closest('.fld').classList.toggle('ro', on);
          const hint = fm.monthly.closest('.fld').querySelector('.hint') || fm.monthly.closest('.fld').insertBefore(document.createElement('small'), fm.monthly.closest('.fld').querySelector('.err'));
          hint.className = 'hint'; hint.textContent = on ? 'Se calcula solo al guardar.' : fm.auto.checked ? 'Pon meta y mes final para que se calcule solo.' : '';
        };
        fm.auto.onchange = syncAuto; fm.goal.addEventListener('input', syncAuto); fm.to.addEventListener('change', syncAuto); syncAuto();
        fm.onsubmit = e => {
          e.preventDefault();
          const v = n => ui.val(fm, n);
          let bad = false;
          if (!v('name')) { ui.err(fm, 'name', 'Escribe un nombre para el fondo.'); bad = true; }
          if (v('monthly') == null && !fm.auto.checked) { ui.err(fm, 'monthly', 'Escribe cuánto vas a aportar al mes (puede ser $0).'); bad = true; }
          if (!v('from')) { ui.err(fm, 'from', 'Elige el mes en que empiezas a ahorrar.'); bad = true; }
          if (v('to') && v('from') && v('to') < v('from')) { ui.err(fm, 'to', 'El mes final debe ser después del inicial.'); bad = true; }
          if (bad) return ui.focusFirstErr(fm);
          if (!isNew && v('bal') == null) { ui.err(fm, 'bal', 'Escribe cuánto hay ahorrado (puede ser $0).'); return ui.focusFirstErr(fm); }
          const snap = JSON.stringify(MM.state);
          const before = C.balance(f);
          const oldMonthly = f.monthly;
          const touchedMonthly = v('monthly') !== (f.monthly ?? null);
          const planChanged = v('goal') !== (f.goal ?? null) || (v('to') || null) !== (f.to || null) || (!isNew && v('bal') !== Math.max(0, before));
          MM.commit(st => {
            f.name = v('name'); f.monthly = v('monthly') || 0; f.from = v('from'); f.to = v('to') || null; f.goal = v('goal');
            f.auto = fm.auto.checked;
            if (isNew) st.funds.push(f);
            else setBalance(f, v('bal'));
            // si cambió lo ahorrado, la meta o el mes final (y no escribiste otro aporte), se recalcula el aporte
            if (planChanged && !touchedMonthly) fitOne(st, f);
          });
          h.close();
          const after = C.balance(f);
          const mo = f.monthly !== oldMonthly;
          ui.toast(`Fondo guardado.${after !== before ? ` Ahorrado: ${U.money(after)}.` : ''}${!isNew && mo ? ` Aporte: ${U.money(f.monthly)} al mes.` : ''}`, !isNew ? { undo: () => { MM.state = JSON.parse(snap); MM.save(); MM.render(); } } : {});
        };
        const del = h.body.querySelector('[data-x=del]');
        if (del) del.onclick = async () => {
          const ok = await ui.confirm({ title: `¿Eliminar el fondo “${f.name}”?`, text: 'Se borra el fondo completo, con su meta y todos sus movimientos. Si solo quieres poner en cero lo ahorrado, cancela y cambia <b>Ahorrado hoy</b> a $0.', ok: 'Eliminar fondo', danger: true });
          if (!ok) return;
          h.close(); ui.destroy(`Se eliminó el fondo “${f.name}”.`, st => { st.funds = st.funds.filter(z => z.id !== f.id); st.docs.forEach(d => { if (d.fund === f.id || d.fund === f.key) d.fund = null; }); }); };
      }
    });
  }
})();
