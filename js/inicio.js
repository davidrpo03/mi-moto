'use strict';
(function () {
  const MM = window.MM, U = MM.U, C = MM.C, ui = MM.ui;

  function digits(km) {
    if (km == null) return '<span class="dg">–</span><span class="dg">–</span><span class="dg">–</span>';
    const v = Math.round(U.toDist(km));
    const str = String(v).padStart(5, '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return [...str].map(c => c === '.' ? '<span class="dg sep">.</span>' : `<span class="dg">${c}</span>`).join('');
  }

  function track(s, km) {
    const plans = C.plans(s).filter(x => x.nextKm != null && x.p.everyKm || (x.p.once && x.p.dueKm));
    const span = U.distU() === 'mi' ? 6000 / 0.621371 : 6000;
    const step = U.distU() === 'mi' ? 1000 / 0.621371 : 1000;
    const start = Math.floor(km / step) * step;
    const end = start + span;
    const pts = [];
    plans.forEach(x => {
      let n = x.nextKm, k = 0;
      while (n <= end && k < 3) {
        pts.push({ km: Math.max(n, start), name: x.p.name, status: k === 0 ? x.status : 'green', first: k === 0 });
        if (!x.p.everyKm) break;
        n += x.p.everyKm; k++;
      }
    });
    pts.sort((a, b) => a.km - b.km);
    // agrupar puntos muy cercanos
    const groups = [];
    pts.forEach(p => {
      const pos = (p.km - start) / span;
      const g = groups[groups.length - 1];
      if (g && pos - g.pos < 0.07) { g.items.push(p); if (C.ORDER[p.status] < C.ORDER[g.status]) g.status = p.status; }
      else groups.push({ pos, status: p.status, items: [p] });
    });
    const shown = groups.slice(0, 6);
    const nowPos = (km - start) / span;
    const short = n => n.replace('Cambio de aceite', 'Aceite').replace('Pastillas delanteras', 'Pastillas del.').replace('Pastillas traseras', 'Pastillas tras.');
    const ms = shown.map((g, i) => {
      const lbl = short(g.items[0].name) + (g.items.length > 1 ? ` +${g.items.length - 1}` : '');
      const shift = g.pos < 0.12 ? 'translateX(-20%)' : g.pos > 0.88 ? 'translateX(-80%)' : 'translateX(-50%)';
      const title = g.items.map(p => `${p.name}: ${U.dist(p.km)}`).join(', ');
      return `<div class="ms ${g.status} ${i % 2 ? 'lo' : ''}" style="left:${(g.pos * 100).toFixed(2)}%" title="${U.esc(title)}"><i></i><span style="transform:${shift}">${U.esc(lbl)}</span></div>`;
    }).join('');
    const desc = shown.map(g => g.items.map(p => `${p.name} a los ${U.dist(p.km)}`).join(', ')).join('; ');
    return `<div class="track" role="img" aria-label="Línea de kilometraje. Hoy: ${U.dist(km)}. ${U.esc(desc || 'Sin mantenimientos en este tramo')}.">
      <div class="rail"></div><div class="done" style="width:${(nowPos * 100).toFixed(2)}%"></div>
      <div class="now" style="left:${(nowPos * 100).toFixed(2)}%"></div>${ms}</div>
      <div class="odo-meta num ends" aria-hidden="true"><span>${U.distN(start)}</span><span>${U.distN(start + span / 2)}</span><span>${U.dist(end)}</span></div>`;
  }

  function ago(date) {
    const d = U.days(date, U.today());
    return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`;
  }

  MM.screens.inicio = {
    title: 'Inicio',
    render(s) {
      const km = C.currentKm(s), kpd = C.kmPerDay(s), last = C.lastReading(s);
      const b = s.bike;
      const name = [b.brand, b.model].filter(Boolean).join(' ') || 'Mi moto';
      const meta = [b.year ? `Modelo ${b.year}` : '', b.cc ? `${b.cc} cc` : '', b.plate ? U.esc(b.plate) : ''].filter(Boolean).join(' · ');
      let h = ui.title('Inicio', U.fday(U.today()));

      if (C.backupDue(s)) h += `<div class="note blue sec0">${U.icon('share')}<span>Es domingo: haz tu respaldo semanal para no perder tus datos si cambias de celular. <button class="lnk" data-act="backup">Hacer respaldo</button></span></div>`;

      h += `<section class="card odo">
        <div class="odo-name"><b>${U.esc(name)}</b>${meta ? `<span>${meta}</span>` : ''}</div>
        <div class="odo-top"><span class="k" id="kmLbl">Kilometraje</span><button class="pen" data-act="km">${U.icon('pen')}Actualizar</button></div>
        <button class="odo-btn press" data-act="km" aria-labelledby="kmLbl kmVal" aria-describedby="kmHint"><span class="digits" id="kmVal" aria-label="${km != null ? U.dist(km) : 'Sin registrar'}">${digits(km)}<span class="u">${U.distU()}</span></span></button>
        <div class="odo-meta" id="kmHint">${km == null ? 'Toca para registrar tu kilometraje' :
          `${kpd ? `<span>Promedio <b class="num">${U.dec(U.toDist(kpd), kpd < 10 ? 1 : 0)} ${U.distU()}/día</b></span>` : '<span>Registra otra lectura otro día para calcular tu promedio</span>'}<span>Actualizado <b>${ago(last.date)}</b></span>`}</div>
        ${km != null ? track(s, km) : ''}
      </section>`;

      const nx = C.nextPlan(s);
      if (nx) {
        const p = nx.p;
        const head = nx.kmLeft != null
          ? (nx.kmLeft <= 0 ? `${U.esc(p.name)}: se pasó por <span class="num">${U.dist(-nx.kmLeft)}</span>` : `${U.esc(p.name)} en <span class="num">${U.dist(nx.kmLeft)}</span>`)
          : (nx.daysByDate < 0 ? `${U.esc(p.name)}: venció` : `${U.esc(p.name)} en <span class="num">${U.plural(nx.daysByDate, 'día', 'días')}</span>`);
        const sub = nx.kmLeft != null && nx.kmLeft > 0 && nx.days != null ? `Aprox. ${U.plural(nx.days, 'día', 'días')} · cerca del ${U.fdate(nx.estDate)}` : nx.nextDate ? `Fecha límite: ${U.fdate(nx.nextDate)}` : (kpd ? '' : 'Con dos lecturas de kilometraje te digo en cuántos días');
        const from = p.everyKm ? U.dist(p.lastKm || 0) : U.fdate(p.lastDate), to = p.everyKm ? U.dist(nx.nextKm) : U.fdate(nx.nextDate);
        h += `<section class="sec card next press" data-act="go" data-to="mant" role="button" tabindex="0">
          <div class="icb ${p.cat || 'c-blue'}">${U.icon(p.icon || 'wrench')}</div>
          <div><div class="k">Próximo mantenimiento</div><div class="t">${head}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>
          ${ui.bar(nx.progress, nx.status)}
          <div class="pl num"><span>${from}</span><span>${Math.round(nx.progress * 100)} %</span><span>${to}</span></div>
        </section>`;
      } else if (!s.plans.some(p => p.active)) {
        h += `<section class="sec">${ui.empty('wrench', 'Sin planes de mantenimiento', 'Elige qué mantenimientos quieres seguir y cada cuánto.', 'Elegir planes', 'plans-pick')}</section>`;
      }

      const al = C.alerts(s);
      h += `<section class="sec">${ui.sh('Avisos')}<div class="list">`;
      if (!al.length) h += `<div class="row"><span class="dot green">${U.icon('ok')}</span><span><span class="t">Todo al día</span><br><span class="s">No hay mantenimientos ni vencimientos cercanos.</span></span><span></span></div>`;
      al.slice(0, 6).forEach(a => {
        h += `<button class="row" data-act="go" data-to="${a.go}" ${a.id ? `data-id="${a.id}"` : ''}><span class="dot ${a.status}">${U.icon(a.icon)}</span><span><span class="t">${U.esc(a.title)}</span><br><span class="s">${a.html ? a.sub : U.esc(a.sub)}</span></span>${ui.pill(a.status, a.tag)}</button>`;
      });
      h += '</div></section>';

      const docs = C.docs(s).filter(x => x.d.due).slice(0, 3);
      h += `<section class="sec">${ui.sh('Documentos', 'Ver todos', 'go', 'data-to="docs"')}`;
      if (!s.docs.length) h += ui.empty('doc', 'Sin documentos', 'Agrega el SOAT, la técnico-mecánica y tu seguro para saber cuándo vencen y cuánto ahorrar.', 'Agregar documentos', 'go-docs');
      else {
        h += '<div class="list">';
        (docs.length ? docs : C.docs(s).slice(0, 3)).forEach(x => {
          const t = MM.DOC_TEMPLATES.find(z => z.key === x.d.key) || {};
          const right = x.days == null ? '<span class="r">Sin fecha<small>Completar</small></span>' :
            `<span class="r num ${x.status === 'red' ? 'st-red' : x.status === 'amber' ? 'st-amber' : ''}">${x.days < 0 ? 'Vencido' : U.plural(x.days, 'día', 'días')}<small>${x.est == null ? (t.noCost ? '' : 'Falta el valor') : `${U.money(x.saved)} de ${U.money(x.est)}`}</small></span>`;
          h += `<button class="row" data-act="go" data-to="docs" data-id="${x.d.id}"><span class="dot ${t.cat || 'c-blue'}">${U.icon(t.icon || 'doc')}</span><span><span class="t">${U.esc(C.docName(x.d))}</span><br><span class="s">${x.d.due ? `Vence el ${U.fdate(x.d.due)}` : 'Agrega la fecha de vencimiento'}</span></span>${right}</button>`;
        });
        h += '</div>';
      }
      h += '</section>';

      // costo del mes
      const ym = U.thisYm(), prevYm = U.ymAdd(ym, -1);
      const cur = C.period(s, ym), prev = C.period(s, prevYm);
      const delta = prev.total ? (cur.total - prev.total) / prev.total : null;
      const cpk = C.costPerKm(s, ym) ?? C.costPerKm(s);
      h += `<section class="sec">${ui.sh('Este mes', 'Costos', 'go', 'data-to="costos"')}<div class="card cost">
        <div><div class="k">Costo de la moto · ${U.MESL[Number(ym.slice(5)) - 1]}</div><div class="v num">${U.money(cur.total)}</div></div>
        ${delta != null ? `<span class="delta ${delta > 0 ? 'up' : 'dn'} num">${delta > 0 ? '+' : '−'}${Math.abs(Math.round(delta * 100))} % vs. ${U.MES[Number(prevYm.slice(5)) - 1]}</span>` : '<span></span>'}
        ${cur.total ? `<div class="stack" aria-hidden="true">${C.CATS.filter(c => cur[c.key]).map(c => `<i style="flex:${cur[c.key]};background:${c.color}"></i>`).join('')}</div>
        <div class="leg">${C.CATS.filter(c => cur[c.key]).map(c => `<span style="--c:${c.color}">${c.name} <b class="num">${U.money(cur[c.key])}</b></span>`).join('')}</div>` : '<p class="k" style="grid-column:1/-1;margin:4px 0 0">Aún no hay gastos este mes. Usa <b>Registrar</b> para anotar tanqueos, servicios y gastos.</p>'}
        <div class="pk"><span>Costo por ${U.distU() === 'km' ? 'kilómetro' : 'milla'}</span><b class="num">${cpk != null ? U.money(U.perDist(cpk)) + '/' + U.distU() : '—'}</b></div>
      </div></section>`;

      // fondos
      h += `<section class="sec">${ui.sh('Fondos de ahorro', s.funds.length ? 'Ver fondos' : '', 'go', 'data-to="fondos"')}`;
      if (!s.funds.length) h += ui.empty('piggy', 'Sin fondos de ahorro', 'Crea un fondo para el mantenimiento o para tus documentos y anota tus aportes cada mes.', 'Crear fondo', 'fund-new');
      else {
        h += '<div class="list">';
        s.funds.forEach(f => {
          const x = C.fund(s, f);
          const sub = !x.started ? `${U.money(f.monthly)}/mes · empieza en ${U.fymShort(f.from)}` : x.ended ? 'Terminó el periodo de ahorro' : x.behind > 0 ? `Atrasado ${U.money(x.behind)}` : f.parts && f.parts.length ? f.parts.map(p => `${p.name} ${U.money(p.monthly)}`).join(' · ') : `${U.money(f.monthly)}/mes`;
          const right = x.started && !x.ended && x.behind === 0 ? 'Al día' : x.monthsLeft != null && f.to ? U.plural(x.monthsLeft, 'aporte', 'aportes') : '';
          h += `<button class="fund" data-act="go" data-to="fondos" data-id="${f.id}"><span class="t"><i class="fd" style="--c:${f.color || 'var(--blue2)'}"></i>${U.esc(f.name)}</span><span class="r num">${U.money(x.bal)} <small>${f.goal ? 'de ' + U.money(f.goal) : '· ' + U.money(f.monthly) + '/mes'}</small></span>
            ${ui.bar(f.goal ? x.progress : (x.expected ? Math.min(1, x.totalIn / x.expected) : 0), '', f.color || 'var(--blue2)')}
            <span class="s num"><span>${sub}</span><span class="${x.behind > 0 ? 'st-amber' : ''}">${right}</span></span></button>`;
        });
        h += '</div>';
        const ym2 = U.thisYm();
        const sumAt = m => s.funds.filter(f => f.monthly && (!f.from || f.from <= m) && (!f.to || f.to >= m)).reduce((a, f) => a + f.monthly, 0);
        const now = sumAt(ym2);
        let nextYm = null;
        for (let i = 1; i <= 12; i++) { const m = U.ymAdd(ym2, i); if (sumAt(m) !== now) { nextYm = m; break; } }
        h += now
          ? `<p class="k foot">Ahorro para la moto: <b class="num">${U.money(now)} al mes</b>${nextYm ? ` · desde ${U.fym(nextYm)}: <b class="num">${U.money(sumAt(nextYm))} al mes</b>` : ''}.</p>`
          : nextYm ? `<p class="k foot">Desde ${U.fym(nextYm)} ahorrarás <b class="num">${U.money(sumAt(nextYm))} al mes</b> para la moto.</p>` : '';
      }
      h += '</section>';
      return h;
    }
  };

  MM.actions.go = el => {
    const to = el.dataset.to;
    MM.go(to, { id: el.dataset.id || null });
    if (el.dataset.id && (to === 'docs' || to === 'fondos')) setTimeout(() => { const t = document.getElementById('x-' + el.dataset.id); if (t) t.scrollIntoView({ block: 'center' }); }, 50);
  };
  MM.actions['go-docs'] = () => MM.go('docs');
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); }
  });
})();
