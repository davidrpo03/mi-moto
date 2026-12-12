'use strict';
(function () {
  const MM = window.MM, U = MM.U, C = MM.C, ui = MM.ui;
  let mode = 'mes', ym = null, year = null;

  function donut(sum) {
    const R = 52, SW = 18, CIRC = 2 * Math.PI * R;
    let off = 0;
    const segs = C.CATS.filter(c => sum[c.key] > 0).map(c => {
      const frac = sum[c.key] / sum.total;
      const len = Math.max(0, frac * CIRC - (frac < 1 ? 2 : 0));
      const el = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${c.color}" stroke-width="${SW}" stroke-dasharray="${len.toFixed(2)} ${CIRC.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
      off += frac * CIRC; return el;
    }).join('');
    const label = C.CATS.filter(c => sum[c.key] > 0).map(c => `${c.name} ${Math.round(sum[c.key] / sum.total * 100)} %`).join(', ');
    return `<svg class="donut" viewBox="0 0 140 140" role="img" aria-label="Distribución: ${label || 'sin gastos'}">
      <circle r="${R}" cx="70" cy="70" fill="none" stroke="var(--fill2)" stroke-width="${SW}"/>${segs}
      <text x="70" y="66" text-anchor="middle" class="dk">Total</text><text x="70" y="86" text-anchor="middle" class="dv">${U.moneyShort(sum.total)}</text>
    </svg>`;
  }

  MM.screens.costos = {
    title: 'Costos',
    render(s) {
      const today = U.today();
      if (!ym) ym = U.ym(today);
      if (!year) year = today.slice(0, 4);
      const prefix = mode === 'mes' ? ym : year;
      const prevPrefix = mode === 'mes' ? U.ymAdd(ym, -1) : String(+year - 1);
      const sum = C.period(s, prefix), prev = C.period(s, prevPrefix);
      const delta = prev.total ? (sum.total - prev.total) / prev.total : null;
      const km = C.kmIn(s, prefix);
      const cpk = km ? sum.total / km : null;
      const all = C.costPerKm(s);
      const label = mode === 'mes' ? U.fym(ym) : year;
      const canNext = mode === 'mes' ? ym < U.ym(today) : year < today.slice(0, 4);
      let h = ui.title('Costos', 'Lo que realmente te cuesta la moto');
      h += `<div class="seg" role="group" aria-label="Periodo"><button type="button" data-act="cmode" data-v="mes" aria-pressed="${mode === 'mes'}">Mes</button><button type="button" data-act="cmode" data-v="ano" aria-pressed="${mode === 'ano'}">Año</button></div>`;
      h += `<div class="pnav"><button class="ib" data-act="cnav" data-d="-1" aria-label="Periodo anterior">${U.icon('back')}</button><b>${label.charAt(0).toUpperCase() + label.slice(1)}</b><button class="ib" data-act="cnav" data-d="1" aria-label="Periodo siguiente" ${canNext ? '' : 'disabled'}>${U.icon('chev')}</button></div>`;
      h += `<section class="card costc">
        <div class="ctop"><div><div class="k">Total ${mode === 'mes' ? 'del mes' : 'del año'}</div><div class="v num">${U.money(sum.total)}</div>
        ${delta != null ? `<span class="delta ${delta > 0 ? 'up' : 'dn'} num">${delta > 0 ? '+' : '−'}${Math.abs(Math.round(delta * 100))} % vs. ${mode === 'mes' ? U.fymShort(prevPrefix) : prevPrefix} (${U.money(prev.total)})</span>` : prev.total === 0 && sum.total ? '<span class="k">Sin datos del periodo anterior</span>' : ''}</div></div>
        <div class="dwrap">${donut(sum)}<ul class="dleg">${C.CATS.map(c => `<li style="--c:${c.color}"><span>${c.name}</span><b class="num">${U.money(sum[c.key])}</b><small class="num">${sum.total ? Math.round(sum[c.key] / sum.total * 100) : 0} %</small></li>`).join('')}</ul></div>
        <div class="kv num"><div><span>${U.distU() === 'km' ? 'Km' : 'Millas'} recorridos</span><b>${km ? U.distN(km) : '—'}</b></div><div><span>Costo por ${U.distU()}</span><b>${cpk ? U.money(U.perDist(cpk)) : '—'}</b></div><div><span>Histórico por ${U.distU()}</span><b>${all ? U.money(U.perDist(all)) : '—'}</b></div></div>
      </section>`;
      const list = C.entries(s).filter(e => e.date.startsWith(prefix));
      h += `<section class="sec">${ui.sh('Movimientos')}`;
      if (!list.length) h += ui.empty('chart', 'Sin gastos en este periodo', 'Los tanqueos, servicios, pagos de documentos y gastos varios aparecen aquí.', 'Registrar gasto', 'reg-expense');
      else {
        h += '<div class="list">';
        list.forEach(e => {
          const cat = C.CATS.find(c => c.key === e.cat);
          const icon = { combustible: 'fuel', mantenimiento: 'wrench', documentos: 'doc', varios: 'receipt' }[e.cat];
          const act = { fuel: 'fuel-edit', service: 'service-edit', expense: 'expense-edit', docpay: 'docpay-edit' }[e.kind];
          h += `<button class="row" data-act="${act}" data-id="${e.id}" ${e.doc ? `data-doc="${e.doc}"` : ''}><span class="dot" style="background:color-mix(in srgb, ${cat.color} 15%, transparent);color:${cat.color}">${U.icon(icon)}</span><span><span class="t">${U.esc(e.label)}</span><br><span class="s">${U.fdate(e.date)} · ${cat.name}</span></span><span class="r num">${U.money(e.amount)}</span></button>`;
        });
        h += '</div>';
      }
      h += `<div class="acts2"><button class="btn ghost press" data-act="csv">${U.icon('down')}Exportar historial (CSV)</button></div></section>`;
      return h;
    }
  };

  MM.actions.cmode = el => { mode = el.dataset.v; MM.render(); };
  MM.actions.cnav = el => {
    const d = +el.dataset.d;
    if (mode === 'mes') ym = U.ymAdd(ym, d); else year = String(+year + d);
    MM._keepScroll = true; MM.render();
  };
  MM.costosReset = () => { ym = null; year = null; mode = 'mes'; };
})();
