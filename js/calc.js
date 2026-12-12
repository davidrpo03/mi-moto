'use strict';
// Cálculos puros (sin pantalla). Se pueden probar con Node.
(function (g) {
  const MM = g.MM = g.MM || {};
  const U = MM.U;
  const C = MM.C = {};
  const ORDER = { red: 0, amber: 1, green: 2 };
  C.ORDER = ORDER;

  // ---------- kilometraje ----------
  C.points = s => {
    const p = [];
    s.odo.forEach(r => p.push({ date: r.date, km: +r.km }));
    s.fuel.forEach(r => p.push({ date: r.date, km: +r.km }));
    s.services.forEach(r => r.km != null && p.push({ date: r.date, km: +r.km }));
    return p.filter(x => U.isDate(x.date) && isFinite(x.km)).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.km - b.km);
  };
  C.currentKm = s => { const p = C.points(s); return p.length ? Math.max(...p.map(x => x.km)) : null; };
  C.lastReading = s => { const p = C.points(s); return p.length ? p.reduce((a, b) => (b.km >= a.km ? b : a)) : null; };

  // Promedio de km por día: últimos 90 días; si hay menos de 7 días de datos, todo el historial.
  C.kmPerDay = s => {
    const p = C.points(s);
    if (p.length < 2) return null;
    const last = p[p.length - 1];
    const lastKm = Math.max(...p.map(x => x.km));
    const from = U.addDays(last.date, -90);
    let w = p.filter(x => x.date >= from);
    if (w.length < 2 || U.days(w[0].date, last.date) < 7) w = p;
    const first = w[0];
    const days = U.days(first.date, last.date);
    if (days < 1) return null;
    const firstKm = Math.min(...w.filter(x => x.date === first.date).map(x => x.km));
    const r = (lastKm - firstKm) / days;
    return r > 0 ? r : null;
  };

  // ---------- planes de mantenimiento ----------
  C.plan = (s, p, km = C.currentKm(s), kpd = C.kmPerDay(s), today = U.today()) => {
    let nextKm = null, nextDate = null, intervalKm = p.everyKm || null;
    if (p.once) { nextKm = p.dueKm ?? null; nextDate = p.dueDate || null; }
    else {
      if (p.everyKm) nextKm = (Number(p.lastKm) || 0) + Number(p.everyKm);
      if (p.everyMonths && p.lastDate) nextDate = U.addMonths(p.lastDate, Number(p.everyMonths));
    }
    const kmLeft = nextKm != null && km != null ? nextKm - km : null;
    const daysByKm = kmLeft != null && kpd ? Math.max(0, Math.ceil(kmLeft / kpd)) : null;
    const daysByDate = nextDate ? U.days(today, nextDate) : null;
    const cand = [daysByKm, daysByDate].filter(x => x != null);
    const days = cand.length ? Math.min(...cand) : null;
    let progress = 0;
    if (p.everyKm && km != null) progress = Math.max(progress, (km - (Number(p.lastKm) || 0)) / p.everyKm);
    if (p.everyMonths && p.lastDate && nextDate) progress = Math.max(progress, U.days(p.lastDate, today) / Math.max(1, U.days(p.lastDate, nextDate)));
    if (p.once && p.dueKm && km != null) progress = Math.max(progress, km / p.dueKm);
    let status = 'green';
    const overdue = (kmLeft != null && kmLeft <= 0) || (daysByDate != null && daysByDate < 0);
    const soonKm = kmLeft != null && kmLeft <= Math.max(300, 0.15 * (intervalKm || 2000));
    const soonDays = days != null && days <= 14;
    if (overdue) status = 'red'; else if (soonKm || soonDays) status = 'amber';
    const configured = nextKm != null || nextDate != null;
    return {
      p, nextKm, nextDate, kmLeft, days, daysByKm, daysByDate, status: configured ? status : 'none', configured,
      progress: Math.max(0, Math.min(1, progress)),
      estDate: days != null ? U.addDays(today, days) : null
    };
  };

  C.plans = s => {
    const km = C.currentKm(s), kpd = C.kmPerDay(s), today = U.today();
    return s.plans.filter(p => p.active).map(p => C.plan(s, p, km, kpd, today))
      .sort((a, b) => {
        if (!a.configured !== !b.configured) return a.configured ? -1 : 1;
        if (ORDER[a.status] !== ORDER[b.status]) return (ORDER[a.status] ?? 3) - (ORDER[b.status] ?? 3);
        const da = a.days ?? 1e9, db = b.days ?? 1e9;
        if (da !== db) return da - db;
        return (a.kmLeft ?? 1e9) - (b.kmLeft ?? 1e9);
      });
  };

  C.nextPlan = s => C.plans(s).find(x => x.configured) || null;

  // Cambios de aceite que caerán en los próximos 12 meses según el ritmo real.
  C.oilProjection = s => {
    const p = s.plans.find(x => x.key === 'aceite' && x.active);
    const kpd = C.kmPerDay(s);
    if (!p || !p.everyKm) return null;
    const km = C.currentKm(s);
    const st = C.plan(s, p, km, kpd);
    const budgetMonthly = p.budgetMonthly ?? null;
    const budgetChanges = budgetMonthly && p.cost ? Math.round((budgetMonthly * 12) / p.cost * 10) / 10 : null;
    if (!kpd) return { plan: p, kpd: null, budgetMonthly, budgetChanges };
    const kmYear = kpd * 365;
    const r = Math.max(0, st.kmLeft ?? p.everyKm);
    const count = r > kmYear ? 0 : 1 + Math.floor((kmYear - r) / p.everyKm);
    const cost = p.cost ? count * p.cost : null;
    const needMonthly = cost != null ? Math.ceil(cost / 12 / 100) * 100 : null;
    const diff = needMonthly != null && budgetMonthly != null ? needMonthly - budgetMonthly : null;
    return { plan: p, kpd, kmYear, count, cost, needMonthly, budgetMonthly, budgetChanges, diff };
  };

  // ---------- gasolina ----------
  // Rendimiento solo entre tanques llenos: distancia entre dos llenos / galones cargados después del primero.
  C.fuel = s => {
    const f = s.fuel.slice().sort((a, b) => a.km - b.km || (a.date < b.date ? -1 : 1));
    const segs = [];
    let prevFull = null, gal = 0, cost = 0;
    for (const r of f) {
      if (prevFull) { gal += +r.gal || 0; cost += +r.cost || 0; }
      if (r.full) {
        if (prevFull && gal > 0 && r.km > prevFull.km) {
          const dist = r.km - prevFull.km;
          segs.push({ id: r.id, date: r.date, dist, gal, cost, eff: dist / gal, cpk: cost / dist });
        }
        prevFull = r; gal = 0; cost = 0;
      }
    }
    const tDist = segs.reduce((a, x) => a + x.dist, 0), tGal = segs.reduce((a, x) => a + x.gal, 0), tCost = segs.reduce((a, x) => a + x.cost, 0);
    const avg = tGal ? tDist / tGal : null;
    const last = segs.length ? segs[segs.length - 1] : null;
    const prev = segs.slice(0, -1);
    const prevAvg = prev.length ? prev.reduce((a, x) => a + x.dist, 0) / prev.reduce((a, x) => a + x.gal, 0) : null;
    const drop = last && prevAvg ? (prevAvg - last.eff) / prevAvg : null;
    const withGal = s.fuel.filter(r => r.gal > 0 && r.cost > 0).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.km - b.km));
    const price = withGal.length ? withGal[withGal.length - 1].cost / withGal[withGal.length - 1].gal : null;
    return {
      segs, avg, last, prevAvg, drop, alert: drop != null && drop > 0.15,
      cpk: tDist ? tCost / tDist : null, price,
      totalCost: s.fuel.reduce((a, r) => a + (+r.cost || 0), 0),
      totalGal: s.fuel.reduce((a, r) => a + (+r.gal || 0), 0)
    };
  };

  // ---------- fondos ----------
  C.findFund = (s, ref) => ref ? s.funds.find(f => f.id === ref || f.key === ref) || null : null;
  C.balance = f => (f.moves || []).reduce((a, m) => a + (m.type === 'out' ? -m.amount : +m.amount), 0);
  C.fund = (s, f, today = U.today()) => {
    const ym = U.ym(today);
    const ins = (f.moves || []).filter(m => m.type !== 'out');
    const totalIn = ins.reduce((a, m) => a + m.amount, 0);
    const bal = C.balance(f);
    const thisMonth = ins.filter(m => U.ym(m.date) === ym).reduce((a, m) => a + m.amount, 0);
    const from = f.from || ym;
    const to = f.to || null;
    const started = ym >= from;
    const ended = to && ym > to;
    // aportes esperados hasta este mes (incluido)
    let expectedN = 0;
    if (started) { expectedN = U.ymDiff(from, ym) + 1; if (to) expectedN = Math.min(expectedN, U.ymDiff(from, to) + 1); }
    const expected = f.monthly ? expectedN * f.monthly : 0;
    const behind = Math.max(0, expected - totalIn);
    const pendingThisMonth = started && !ended && f.monthly ? Math.max(0, f.monthly - thisMonth) : 0;
    // aportes que faltan hasta la meta
    let monthsLeft = null, suggested = null;
    if (to) {
      const startYm = ym < from ? from : (thisMonth > 0 ? U.ymAdd(ym, 1) : ym);
      monthsLeft = Math.max(0, U.ymDiff(startYm, to) + 1);
    }
    const missing = f.goal ? Math.max(0, f.goal - bal) : null;
    if (missing != null && monthsLeft != null) suggested = monthsLeft > 0 ? Math.ceil(missing / monthsLeft / 50) * 50 : missing;
    let status = 'green';
    if (behind > 0) status = 'amber';
    return { f, bal, totalIn, thisMonth, expected, behind, pendingThisMonth, monthsLeft, missing, suggested, status, started, ended, progress: f.goal ? Math.min(1, bal / f.goal) : null };
  };

  // ---------- documentos ----------
  C.doc = (s, d, today = U.today()) => {
    const fund = C.findFund(s, d.fund);
    const saved = fund ? Math.max(0, C.balance(fund)) : 0;
    const est = d.estimate ?? d.lastPaid ?? null;
    const days = d.due ? U.days(today, d.due) : null;
    const missing = est != null ? Math.max(0, est - saved) : null;
    let monthsLeft = null;
    if (d.due) {
      const ym = U.ym(today), dueYm = U.ym(d.due);
      const fi = fund ? C.fund(s, fund, today) : null;
      let startYm = ym;
      if (fund && fund.from && fund.from > ym) startYm = fund.from;
      else if (fi && fi.thisMonth > 0) startYm = U.ymAdd(ym, 1);
      monthsLeft = Math.max(1, U.ymDiff(startYm, dueYm) + 1);
    }
    const suggested = missing != null && monthsLeft ? Math.ceil(missing / monthsLeft / 50) * 50 : null;
    let status = 'green', level = null;
    if (!d.due) status = 'amber';
    else if (days < 0) status = 'red';
    else if (days <= 3) { status = 'red'; level = 3; }
    else if (days <= 15) { status = 'amber'; level = 15; }
    else if (days <= 30) { status = 'amber'; level = 30; }
    const complete = missing === 0;
    return { d, fund, saved, est, days, missing, monthsLeft, suggested, status, level, complete, needsInfo: !d.due || (est == null && !d.noCost && !(MM.DOC_TEMPLATES.find(t => t.key === d.key) || {}).noCost) };
  };
  C.docName = (d, short) => {
    const t = MM.DOC_TEMPLATES.find(x => x.key === d.key);
    if (short && t && t.mini) return t.mini;
    return (t && d.name === t.name && t.short) || d.name;
  };
  // "SOAT, técnico-mecánica y seguro"
  C.joinNames = names => {
    const low = names.map(n => (n === n.toUpperCase() ? n : n.toLowerCase()));
    const list = low.length > 1 ? low.slice(0, -1).join(', ') + ' y ' + low[low.length - 1] : (low[0] || '');
    return list.charAt(0).toUpperCase() + list.slice(1);
  };
  C.docs = s => s.docs.map(d => C.doc(s, d)).sort((a, b) => (a.days ?? 1e9) - (b.days ?? 1e9));

  // Documentos que vencen en la misma semana (7 días o menos entre el primero y el último).
  C.cluster = (s, today = U.today()) => {
    const ds = C.docs(s).filter(x => x.d.due && x.days >= 0 && x.est != null);
    let best = null;
    for (let i = 0; i < ds.length; i++) {
      const g = [ds[i]];
      for (let j = i + 1; j < ds.length; j++) if (U.days(ds[i].d.due, ds[j].d.due) <= 7) g.push(ds[j]);
      if (g.length >= 2 && (!best || g.length > best.length)) best = g;
      if (best) break;
    }
    if (!best) return null;
    const total = best.reduce((a, x) => a + x.est, 0);
    const saved = best.reduce((a, x) => a + Math.min(x.saved, x.est), 0);
    const first = best[0].d.due, last = best[best.length - 1].d.due;
    const days = U.days(today, first);
    const behind = best.some(x => x.fund && C.fund(s, x.fund, today).behind > 0);
    let status = 'green';
    if (saved >= total) status = 'green';
    else if (days <= 7) status = 'red';
    else if (days <= 60 || behind) status = 'amber';
    return { docs: best, total, saved, missing: Math.max(0, total - saved), first, last, days, status, behind };
  };

  // ---------- costos ----------
  C.entries = s => {
    const e = [];
    s.fuel.forEach(r => e.push({ id: r.id, kind: 'fuel', date: r.date, cat: 'combustible', amount: +r.cost || 0, label: 'Tanqueo' }));
    s.services.forEach(r => e.push({ id: r.id, kind: 'service', date: r.date, cat: 'mantenimiento', amount: (+r.parts || 0) + (+r.labor || 0), label: C.serviceLabel(s, r) }));
    s.docs.forEach(d => (d.history || []).forEach(h => h.date && e.push({ id: h.id, kind: 'docpay', doc: d.id, date: h.date, cat: 'documentos', amount: +h.amount || 0, label: d.name })));
    s.expenses.forEach(r => e.push({ id: r.id, kind: 'expense', date: r.date, cat: 'varios', amount: +r.amount || 0, label: (MM.EXP_CATS.find(c => c.key === r.cat) || { name: 'Gasto' }).name + (r.note ? ' · ' + r.note : '') }));
    return e.filter(x => U.isDate(x.date)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  };
  C.serviceLabel = (s, r) => {
    const names = (r.items || []).map(id => (s.plans.find(p => p.id === id) || {}).name).filter(Boolean);
    return names.length ? names.join(', ') : 'Servicio';
  };
  C.CATS = [
    { key: 'combustible', name: 'Gasolina', color: 'var(--c1)' },
    { key: 'mantenimiento', name: 'Mantenimiento', color: 'var(--c2)' },
    { key: 'documentos', name: 'Documentos', color: 'var(--c3)' },
    { key: 'varios', name: 'Varios', color: 'var(--c4)' }
  ];
  C.sumBy = list => {
    const o = { combustible: 0, mantenimiento: 0, documentos: 0, varios: 0, total: 0 };
    list.forEach(x => { o[x.cat] += x.amount; o.total += x.amount; });
    return o;
  };
  C.period = (s, prefix) => C.sumBy(C.entries(s).filter(x => x.date.startsWith(prefix)));

  // km recorridos dentro de un periodo ("AAAA-MM" o "AAAA"), según las lecturas.
  C.kmIn = (s, prefix) => {
    const p = C.points(s);
    const inside = p.filter(x => x.date.startsWith(prefix));
    if (!inside.length) return null;
    const before = p.filter(x => x.date < inside[0].date);
    const start = before.length ? Math.max(...before.map(x => x.km)) : Math.min(...inside.map(x => x.km));
    const end = Math.max(...inside.map(x => x.km));
    return end - start > 0 ? end - start : null;
  };
  C.totalKm = s => { const p = C.points(s); if (p.length < 2) return null; const d = Math.max(...p.map(x => x.km)) - Math.min(...p.map(x => x.km)); return d > 0 ? d : null; };
  C.costPerKm = (s, prefix) => {
    const km = prefix ? C.kmIn(s, prefix) : C.totalKm(s);
    const t = prefix ? C.period(s, prefix).total : C.sumBy(C.entries(s)).total;
    return km ? t / km : null;
  };

  // ---------- avisos priorizados ----------
  C.alerts = (s, today = U.today()) => {
    const a = [];
    C.plans(s).forEach(x => {
      if (x.status === 'red') a.push({ status: 'red', icon: x.p.icon || 'wrench', title: x.p.name, sub: x.kmLeft != null && x.kmLeft <= 0 ? `Se pasó por ${U.dist(-x.kmLeft)}` : `Venció el ${U.fdate(x.nextDate)}`, tag: 'Vencido', go: 'mant' });
      else if (x.status === 'amber') a.push({ status: 'amber', icon: x.p.icon || 'wrench', title: x.p.name, sub: C.planWhen(x), tag: 'Pronto', go: 'mant' });
    });
    C.docs(s).forEach(x => {
      const nm = C.docName(x.d);
      if (x.needsInfo) { a.push({ status: 'amber', icon: 'doc', title: nm, sub: !x.d.due && x.est == null ? 'Falta la fecha y el valor' : !x.d.due ? 'Falta la fecha de vencimiento' : 'Falta el valor', tag: 'Completar', go: 'docs', id: x.d.id }); return; }
      if (x.status === 'green') return;
      const money = x.est == null ? '' : x.complete ? ' · plata completa' : ` · faltan ${U.money(x.missing)}`;
      a.push({ status: x.status, icon: 'doc', title: nm, sub: (x.days < 0 ? `Venció hace ${U.plural(-x.days, 'día', 'días')}` : x.days === 0 ? 'Vence hoy' : `Vence en ${U.plural(x.days, 'día', 'días')}`) + money, tag: x.days < 0 ? 'Vencido' : 'Pronto', go: 'docs', id: x.d.id });
    });
    const cl = C.cluster(s, today);
    if (cl) {
      const sameMonth = U.ym(cl.first) === U.ym(cl.last);
      const range = sameMonth ? `${U.parse(cl.first).getDate()} al ${U.fdate(cl.last)}` : `${U.fdateShort(cl.first)} al ${U.fdate(cl.last)}`;
      const names = cl.docs.map(x => C.docName(x.d, true));
      const list = C.joinNames(names);
      a.push({ status: cl.status, icon: 'cal', title: `Semana del ${range}`, sub: `${U.esc(list)}: <b class="num">${U.money(cl.total)}</b>` + (cl.saved > 0 ? ` · ahorrado ${U.money(cl.saved)}` : ''), tag: cl.status === 'green' ? 'Al día' : cl.status === 'red' ? 'Urgente' : 'Atento', go: 'docs', html: true });
    }
    const fu = C.fuel(s);
    if (fu.alert) a.push({ status: 'amber', icon: 'fuel', title: 'El rendimiento bajó', sub: `${U.dec(U.eff(fu.last.eff), 1)} ${U.effU()} frente a ${U.dec(U.eff(fu.prevAvg), 1)} de promedio (−${Math.round(fu.drop * 100)} %)`, tag: 'Revisar', go: 'gas' });
    s.funds.forEach(f => {
      const x = C.fund(s, f, today);
      if (x.pendingThisMonth > 0 && U.now().getDate() >= 20) a.push({ status: 'amber', icon: 'piggy', title: `Aporte de ${f.name}`, sub: `Falta aportar ${U.money(x.pendingThisMonth)} este mes`, tag: 'Aportar', go: 'fondos', id: f.id });
    });
    return a.sort((x, y) => ORDER[x.status] - ORDER[y.status]);
  };

  C.planWhen = x => {
    const parts = [];
    if (x.kmLeft != null) parts.push(x.kmLeft <= 0 ? `Se pasó por ${U.dist(-x.kmLeft)}` : `En ${U.dist(x.kmLeft)}`);
    if (x.days != null && !(x.kmLeft != null && x.kmLeft <= 0)) parts.push(x.days === 0 ? 'hoy' : `aprox. ${U.plural(x.days, 'día', 'días')}`);
    if (!parts.length && x.nextDate) parts.push(U.fdate(x.nextDate));
    return parts.join(' · ');
  };

  C.backupDue = (s, today = U.today()) => {
    if (!s.settings.backupReminder) return false;
    const hasData = s.fuel.length + s.services.length + s.expenses.length + s.odo.length > 0;
    if (!hasData) return false;
    const last = s.settings.lastBackup;
    const isSunday = U.parse(today).getDay() === 0;
    if (!last) return isSunday || U.days(s.settings.created || today, today) >= 7;
    const age = U.days(last.slice(0, 10), today);
    return (isSunday && age >= 1) || age >= 7;
  };
})(typeof window !== 'undefined' ? window : globalThis);
