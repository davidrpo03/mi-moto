'use strict';
(function () {
  const MM = window.MM, U = MM.U, C = MM.C, ui = MM.ui;
  let tab = 'planes', filter = 'all';

  function planRow(x) {
    const p = x.p;
    const right = !x.configured ? '<span class="r">Configurar<small>Sin intervalo</small></span>'
      : x.kmLeft != null
        ? `<span class="r num st-${x.status}">${x.kmLeft <= 0 ? '+' + U.dist(-x.kmLeft) : U.dist(x.kmLeft)}<small>${x.kmLeft <= 0 ? 'Vencido' : x.days != null ? '≈ ' + (x.days > 60 ? U.plural(Math.round(x.days / 30), 'mes', 'meses') : U.plural(x.days, 'día', 'días')) : 'Sin promedio'}</small></span>`
        : `<span class="r num st-${x.status}">${x.daysByDate < 0 ? 'Vencido' : x.daysByDate > 60 ? U.plural(Math.round(x.daysByDate / 30.4), 'mes', 'meses') : U.plural(x.daysByDate, 'día', 'días')}<small>${U.fdate(x.nextDate)}</small></span>`;
    const every = [p.everyKm ? `Cada ${U.dist(p.everyKm)}` : '', p.everyMonths ? `${p.everyKm ? 'o' : 'Cada'} ${U.plural(p.everyMonths, 'mes', 'meses')}` : '', p.once ? (p.dueKm ? `A los ${U.dist(p.dueKm)}` : '') + (p.dueDate ? `${p.dueKm ? ' o el ' : 'El '}${U.fdate(p.dueDate)}` : '') : '', p.cost ? U.money(p.cost) : ''].filter(Boolean).join(' · ');
    return `<button class="plan" data-act="plan-edit" data-id="${p.id}">
      <span class="dot ${p.cat || 'c-blue'}">${U.icon(p.icon || 'wrench')}</span>
      <span><span class="t">${U.esc(p.name)}</span><br><span class="s">${p.desc ? U.esc(p.desc) + ' · ' : ''}${every || 'Toca para configurar'}</span>${p.verify ? `<br><span class="verify">${U.icon('alert')}Verificar en el manual</span>` : ''}</span>
      ${right}${x.configured ? ui.bar(x.progress, x.status) : ''}</button>`;
  }

  function projection(s) {
    const pr = C.oilProjection(s);
    if (!pr) return '';
    if (!pr.kpd) return `<section class="card proj"><div class="k">Cambios de aceite en los próximos 12 meses</div><p class="lead" style="margin:0">Registra el kilometraje en dos días distintos (o tus tanqueos) y te digo cuántos cambios de aceite vienen y si te alcanza el ahorro.</p></section>`;
    let note = '';
    if (pr.diff != null) {
      if (pr.diff > 0) note = `<div class="note amber">${U.icon('alert')}<span>Con tu ritmo actual, los ${U.money(pr.budgetMonthly)} al mes se quedan cortos por <b class="num">${U.money(pr.diff)} al mes</b>.</span></div>`;
      else if (pr.diff < 0) note = `<div class="note green">${U.icon('check')}<span>Los ${U.money(pr.budgetMonthly)} al mes alcanzan y te sobran <b class="num">${U.money(-pr.diff)} al mes</b>.</span></div>`;
      else note = `<div class="note green">${U.icon('check')}<span>Tu ahorro de ${U.money(pr.budgetMonthly)} al mes alcanza justo.</span></div>`;
    } else if (!pr.plan.cost) note = `<div class="note blue">${U.icon('alert')}<span>Agrega el costo del cambio de aceite para comparar con tu ahorro. <button class="lnk" data-act="plan-edit" data-id="${pr.plan.id}">Agregar costo</button></span></div>`;
    else note = `<div class="note blue">${U.icon('alert')}<span>Agrega cuánto ahorras al mes para el aceite y te digo si alcanza. <button class="lnk" data-act="plan-edit" data-id="${pr.plan.id}">Agregar ahorro</button></span></div>`;
    return `<section class="card proj">
      <div class="k">Cambios de aceite en los próximos 12 meses</div>
      <div class="bigrow"><span class="big num">${U.plural(pr.count, 'cambio', 'cambios')}</span>${pr.cost != null ? `<span class="muted num">${U.money(pr.cost)}</span>` : ''}</div>
      <div class="kv num"><div><span>${U.distU() === 'km' ? 'Km' : 'Millas'} al año</span><b>${U.distN(pr.kmYear)}</b></div><div><span>Presupuesto</span><b>${pr.budgetChanges != null ? U.dec(pr.budgetChanges, pr.budgetChanges % 1 ? 1 : 0) + ' cambios' : '—'}</b></div><div><span>Ahorro al mes</span><b>${pr.needMonthly != null ? U.money(pr.needMonthly) : '—'}</b></div></div>
      ${note}</section>`;
  }

  function history(s) {
    const items = s.services.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.km - a.km));
    const used = [...new Set(items.flatMap(r => r.items || []))].map(id => s.plans.find(p => p.id === id)).filter(Boolean);
    if (filter !== 'all' && !used.some(p => p.id === filter)) filter = 'all';
    const list = filter === 'all' ? items : items.filter(r => (r.items || []).includes(filter));
    let h = '';
    if (used.length) h += `<div class="chips noswipe" role="group" aria-label="Filtrar por ítem"><button class="chip" data-act="hfilter" data-id="all" aria-pressed="${filter === 'all'}">Todos</button>${used.map(p => `<button class="chip" data-act="hfilter" data-id="${p.id}" aria-pressed="${filter === p.id}">${U.esc(p.name)}</button>`).join('')}</div>`;
    if (!items.length) return h + ui.empty('wrench', 'Aún no hay servicios', 'Cuando hagas un mantenimiento, regístralo: se reinician los contadores y se descuenta del fondo.', 'Registrar servicio', 'reg-service');
    const total = list.reduce((a, r) => a + (+r.parts || 0) + (+r.labor || 0), 0);
    h += `<p class="k" style="margin:0 2px 10px">${U.plural(list.length, 'servicio', 'servicios')} · <b class="num" style="color:var(--ink)">${U.money(total)}</b></p><div class="list">`;
    list.forEach(r => {
      h += `<button class="row" data-act="service-edit" data-id="${r.id}"><span class="dot c-cyan">${U.icon('wrench')}</span><span><span class="t">${U.esc(C.serviceLabel(s, r))}</span><br><span class="s">${U.fdate(r.date)}${r.km != null ? ' · ' + U.dist(r.km) : ''}${r.shop ? ' · ' + U.esc(r.shop) : ''}</span></span><span class="r num">${U.money((+r.parts || 0) + (+r.labor || 0))}<small>${r.fund ? 'del fondo' : r.photo ? 'con factura' : ''}</small></span></button>`;
    });
    return h + '</div>';
  }

  MM.screens.mant = {
    title: 'Mantenimiento',
    render(s) {
      const kpd = C.kmPerDay(s);
      let h = ui.title('Mantenimiento', kpd ? `Promedio de <b class="num" style="color:var(--ink)">${U.dec(U.toDist(kpd), kpd < 10 ? 1 : 0)} ${U.distU()}/día</b> según tus lecturas` : 'Registra tu kilometraje seguido para estimar los días');
      h += `<div class="seg" role="group" aria-label="Vista"><button type="button" data-act="mtab" data-v="planes" aria-pressed="${tab === 'planes'}">Planes</button><button type="button" data-act="mtab" data-v="hist" aria-pressed="${tab === 'hist'}">Historial</button></div>`;
      if (tab === 'hist') return h + history(s);
      h += projection(s);
      const plans = C.plans(s);
      h += `<section class="sec">${ui.sh('Planes', 'Agregar', 'plans-pick')}`;
      if (!plans.length) h += ui.empty('wrench', 'No sigues ningún mantenimiento', 'Elige de la lista (aceite, filtros, pastillas, kit de arrastre…) y ajusta cada cuánto.', 'Elegir planes', 'plans-pick');
      else h += `<div class="list">${plans.map(planRow).join('')}</div>`;
      h += '</section>';
      const last = s.services.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0];
      if (last) h += `<section class="sec">${ui.sh('Último servicio', 'Historial', 'mtab', 'data-v="hist"')}<div class="list"><button class="row" data-act="service-edit" data-id="${last.id}"><span class="dot c-cyan">${U.icon('wrench')}</span><span><span class="t">${U.esc(C.serviceLabel(s, last))}</span><br><span class="s">${U.fdate(last.date)}${last.km != null ? ' · ' + U.dist(last.km) : ''}${last.shop ? ' · ' + U.esc(last.shop) : ''}</span></span><span class="r num">${U.money((+last.parts || 0) + (+last.labor || 0))}<small>${last.fund ? 'del fondo' : ''}</small></span></button></div></section>`;
      return h;
    }
  };

  MM.actions.mtab = el => { tab = el.dataset.v; if (MM.view !== 'mant') MM.go('mant'); else { MM._keepScroll = false; MM.render(); } };
  MM.actions.hfilter = el => { filter = el.dataset.id; MM._keepScroll = true; MM.render(); };
  MM.mantTab = v => { tab = v; };

  // ---------- editar un plan ----------
  MM.actions['plan-edit'] = el => MM.planSheet(MM.state.plans.find(p => p.id === el.dataset.id));
  MM.planSheet = function (plan, opts = {}) {
    const s = MM.state;
    const isNew = !plan;
    const p = plan || { id: U.id(), name: '', icon: 'wrench', cat: 'c-blue', everyKm: null, everyMonths: null, cost: null, lastKm: C.currentKm(s), lastDate: U.today(), active: true, custom: true };
    const kmF = v => v == null ? null : Math.round(U.toDist(v));
    const fundOpts = `<option value="">Ninguno</option>` + s.funds.map(f => `<option value="${f.id}" ${p.fund === f.id || p.fund === f.key ? 'selected' : ''}>${U.esc(f.name)}</option>`).join('');
    const body = `<form class="form" novalidate>
      ${ui.field({ name: 'name', label: 'Nombre', value: p.name, req: true, placeholder: 'Ej.: Cambio de aceite' })}
      ${p.once ? `<div class="two">${ui.intField({ name: 'dueKm', label: 'A los', value: kmF(p.dueKm), suffix: U.distU() })}${ui.dateField({ name: 'dueDate', label: 'O en la fecha', value: p.dueDate || '' })}</div>`
        : `<div class="two">${ui.intField({ name: 'everyKm', label: 'Cada', value: kmF(p.everyKm), suffix: U.distU() })}${ui.intField({ name: 'everyMonths', label: 'O cada', value: p.everyMonths, suffix: 'meses' })}</div>`}
      ${p.verify ? `<p class="hint warn">${U.icon('alert')}Es una sugerencia: verifica el intervalo con el manual del fabricante de tu moto.</p>` : ''}
      ${ui.moneyField({ name: 'cost', label: 'Costo estimado', value: p.cost, hint: 'Repuestos y mano de obra.' })}
      ${p.key === 'aceite' ? ui.moneyField({ name: 'budgetMonthly', label: 'Ahorro al mes para este ítem', value: p.budgetMonthly, hint: 'Lo uso para decirte si el ahorro alcanza con tu ritmo real.' }) : ''}
      ${!p.once ? `<div class="two">${ui.intField({ name: 'lastKm', label: 'Último hecho a los', value: kmF(p.lastKm), suffix: U.distU() })}${ui.dateField({ name: 'lastDate', label: 'Fecha del último', value: p.lastDate || '' })}</div>` : ''}
      <label class="fld"><span class="lbl">Descontar del fondo</span><span class="inw"><select name="fund">${fundOpts}</select></span><small class="hint">Al registrar el servicio se sugiere este fondo.</small></label>
      ${p.verify ? ui.toggle('verified', 'Ya verifiqué el intervalo', false, 'Quita la marca “Verificar en el manual”.') : ''}
      ${!isNew ? ui.toggle('active', 'Seguir este mantenimiento', p.active !== false, 'Si lo apagas, deja de aparecer en avisos.') : ''}
      <div class="acts">${!isNew ? `<button type="button" class="btn ghost danger-t" data-x="del">${U.icon('trash')}Eliminar</button>` : '<span></span>'}<button class="btn acc press" type="submit">Guardar</button></div>
    </form>`;
    ui.sheet({
      title: isNew ? 'Nuevo mantenimiento' : p.name, body,
      onMount: h => {
        const f = h.body.querySelector('form');
        f.onsubmit = e => {
          e.preventDefault();
          const v = n => ui.val(f, n);
          const name = v('name');
          let bad = false;
          if (!name) { ui.err(f, 'name', 'Escribe un nombre, por ejemplo “Filtro de aire”.'); bad = true; }
          if (!p.once && !v('everyKm') && !v('everyMonths')) { ui.err(f, 'everyKm', `Indica cada cuántos ${U.distU()} o cada cuántos meses.`); bad = true; }
          const km = C.currentKm(s);
          if (!p.once && v('lastKm') != null && km != null && U.fromDist(v('lastKm')) > km + 1) { ui.err(f, 'lastKm', `No puede ser mayor a tu kilometraje actual (${U.dist(km)}).`); bad = true; }
          if (bad) return ui.focusFirstErr(f);
          MM.commit(() => {
            p.name = name;
            if (p.once) { p.dueKm = v('dueKm') != null ? Math.round(U.fromDist(v('dueKm'))) : null; p.dueDate = v('dueDate') || null; }
            else {
              p.everyKm = v('everyKm') ? Math.round(U.fromDist(v('everyKm'))) : null;
              p.everyMonths = v('everyMonths') || null;
              p.lastKm = v('lastKm') != null ? Math.round(U.fromDist(v('lastKm'))) : p.lastKm;
              p.lastDate = v('lastDate') || p.lastDate || U.today();
            }
            p.cost = v('cost');
            if (p.key === 'aceite') p.budgetMonthly = v('budgetMonthly');
            p.fund = f.fund.value || null;
            if (f.verified && f.verified.checked) p.verify = false;
            if (f.active) p.active = f.active.checked;
            if (isNew) s.plans.push(p);
          });
          h.close();
          ui.toast(isNew ? 'Mantenimiento agregado.' : 'Cambios guardados.');
          opts.after && opts.after();
        };
        const del = h.body.querySelector('[data-x=del]');
        if (del) del.onclick = () => {
          h.close();
          ui.destroy(`Se eliminó “${p.name}”.`, st => { st.plans = st.plans.filter(x => x.id !== p.id); });
        };
      }
    });
  };

  // elegir y activar plantillas
  MM.actions['plans-pick'] = () => {
    const s = MM.state;
    const rows = MM.PLAN_TEMPLATES.map(t => {
      const cur = s.plans.find(p => p.key === t.key);
      const on = cur ? cur.active !== false : false;
      const every = [t.everyKm ? `Cada ${U.dist(t.everyKm)}` : '', t.everyMonths ? `${t.everyKm ? 'o ' : 'Cada '}${t.everyMonths} meses` : '', t.once ? 'Fecha o kilometraje que tú defines' : ''].filter(Boolean).join(' ');
      return `<label class="tgl"><span class="ti"><span class="dot ${t.cat}">${U.icon(t.icon)}</span><span><span class="t">${U.esc(t.name)}</span><br><small class="muted">${t.desc ? U.esc(t.desc) + ' · ' : ''}${every}</small></span></span><input type="checkbox" role="switch" name="${t.key}" ${on ? 'checked' : ''}><i aria-hidden="true"></i></label>`;
    }).join('');
    ui.sheet({
      title: 'Planes de mantenimiento',
      body: `<p class="lead">Activa los que quieres seguir. Los intervalos son sugerencias: ajústalos después con los de tu manual.</p><div class="tlist">${rows}</div>
        <div class="acts"><button class="btn ghost" type="button" data-x="custom">${U.icon('plus')}Otro</button><button class="btn acc press" type="button" data-x="ok">Listo</button></div>`,
      onMount: h => {
        h.body.querySelector('[data-x=ok]').onclick = () => {
          const km = C.currentKm(s);
          MM.commit(st => {
            MM.PLAN_TEMPLATES.forEach(t => {
              const on = h.body.querySelector(`[name="${t.key}"]`).checked;
              const cur = st.plans.find(p => p.key === t.key);
              if (cur) cur.active = on;
              else if (on) st.plans.push(MM.planFromTemplate(Object.assign({}, t, { active: true }), km));
            });
          });
          h.close();
        };
        h.body.querySelector('[data-x=custom]').onclick = () => { h.close(); MM.planSheet(null); };
      }
    });
  };
})();
