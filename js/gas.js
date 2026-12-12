'use strict';
(function () {
  const MM = window.MM, U = MM.U, C = MM.C, ui = MM.ui;

  function chart(fu) {
    const pts = fu.segs.slice(-12);
    if (pts.length < 2) return `<p class="k chart-empty">${pts.length ? 'Con un tanque lleno más verás la gráfica de tu rendimiento.' : 'Llena el tanque dos veces seguidas y registra ambos tanqueos para ver tu rendimiento.'}</p>`;
    const W = 340, H = 150, L = 34, R = 10, T = 14, B = 24;
    const vals = pts.map(p => U.eff(p.eff));
    const avg = U.eff(fu.avg);
    let lo = Math.min(...vals, avg), hi = Math.max(...vals, avg);
    const pad = Math.max(2, (hi - lo) * 0.2); lo = Math.max(0, lo - pad); hi += pad;
    const x = i => L + (i * (W - L - R)) / (pts.length - 1);
    const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const line = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    const area = `${line} L${x(vals.length - 1).toFixed(1)} ${H - B} L${x(0).toFixed(1)} ${H - B} Z`;
    const dots = vals.map((v, i) => {
      const bad = v < avg * 0.85;
      return `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${i === vals.length - 1 ? 4.5 : 3}" class="${bad ? 'bad' : ''}"><title>${U.fdate(pts[i].date)}: ${U.dec(v, 1)} ${U.effU()}</title></circle>`;
    }).join('');
    const desc = pts.map((p, i) => `${U.fdate(p.date)}: ${U.dec(vals[i], 1)}`).join('; ');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Rendimiento por tanqueo en ${U.effU()}. Promedio ${U.dec(avg, 1)}. ${desc}">
      <defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b8cff" stop-opacity=".35"/><stop offset="1" stop-color="#3b8cff" stop-opacity="0"/></linearGradient></defs>
      <text x="${L - 6}" y="${y(hi) + 4}" text-anchor="end">${U.dec(hi, 0)}</text><text x="${L - 6}" y="${y(lo)}" text-anchor="end">${U.dec(lo, 0)}</text>
      <line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" class="ax"/>
      <path d="${area}" fill="url(#ga)"/>
      <line x1="${L}" x2="${W - R}" y1="${y(avg).toFixed(1)}" y2="${y(avg).toFixed(1)}" class="avg"/>
      <text x="${W - R}" y="${(y(avg) - 5).toFixed(1)}" text-anchor="end" class="avgt">Promedio ${U.dec(avg, 1)}</text>
      <path d="${line}" class="ln"/>${dots}
      <text x="${L}" y="${H - 6}">${U.fdateShort(pts[0].date)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${U.fdateShort(pts[pts.length - 1].date)}</text>
    </svg>`;
  }

  MM.screens.gas = {
    title: 'Gasolina',
    render(s) {
      const fu = C.fuel(s);
      let h = ui.title('Gasolina', s.fuel.length ? `${U.plural(s.fuel.length, 'tanqueo', 'tanqueos')} · ${U.money(fu.totalCost)} en total` : '');
      if (!s.fuel.length) return h + ui.empty('fuel', 'Aún no hay tanqueos', 'Cada vez que tanquees, toca <b>Registrar</b> → <b>Tanqueo</b>. Con dos tanques llenos seguidos calculo tu rendimiento.', 'Registrar tanqueo', 'reg-fuel');
      h += `<section class="card fstats">
        <div class="kpi"><span class="k">Rendimiento promedio</span><b class="num">${fu.avg ? U.dec(U.eff(fu.avg), 1) : '—'}</b><small>${U.effU()}</small></div>
        <div class="kv num"><div><span>Último</span><b class="${fu.alert ? 'st-amber' : ''}">${fu.last ? U.dec(U.eff(fu.last.eff), 1) : '—'}</b></div><div><span>Costo por ${U.distU()}</span><b>${fu.cpk ? U.money(U.perDist(fu.cpk)) : '—'}</b></div><div><span>Precio por ${U.volU()}</span><b>${fu.price ? U.money(fu.price / U.toVol(1)) : '—'}</b></div></div>
        ${fu.alert ? `<div class="note amber">${U.icon('alert')}<span>El último tanque rindió <b class="num">${Math.round(fu.drop * 100)} %</b> menos que tu promedio. Revisa la presión de las llantas, la tensión de la cadena y el filtro de aire.</span></div>` : ''}
        ${chart(fu)}
      </section>`;
      h += `<section class="sec">${ui.sh('Tanqueos')}<div class="list">`;
      const segBy = {}; fu.segs.forEach(x => { segBy[x.id] = x; });
      s.fuel.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.km - a.km)).forEach(r => {
        const sg = segBy[r.id];
        h += `<button class="row" data-act="fuel-edit" data-id="${r.id}"><span class="dot c-blue">${U.icon('fuel')}</span><span><span class="t num">${U.vol(r.gal)}${r.full ? '' : ' · <span class="muted">parcial</span>'}</span><br><span class="s">${U.fdate(r.date)} · ${U.dist(r.km)}</span></span><span class="r num">${U.money(r.cost)}<small>${sg ? U.dec(U.eff(sg.eff), 1) + ' ' + U.effU() : r.full ? 'Tanque lleno' : ''}</small></span></button>`;
      });
      h += '</div><p class="k foot">El rendimiento se calcula solo entre dos tanques llenos: distancia recorrida ÷ galones cargados.</p></section>';
      return h;
    }
  };
})();
