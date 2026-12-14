'use strict';
// Datos: todo vive en localStorage del dispositivo. Esquema versionado con migraciones
// que solo agregan o transforman campos: nunca borran datos existentes.
(function (g) {
  const MM = g.MM = g.MM || {};
  const U = MM.U;
  const KEY = 'mimoto';
  const SCHEMA = 1;
  MM.SCHEMA = SCHEMA;

  // Plantillas genéricas (sirven para cualquier moto). Los intervalos son sugerencias.
  MM.PLAN_TEMPLATES = [
    { key: 'aceite', name: 'Cambio de aceite', icon: 'drop', cat: 'c-cyan', everyKm: 3000, everyMonths: 6, active: true, verify: true },
    { key: 'filtro-aceite', name: 'Filtro de aceite', icon: 'drop', cat: 'c-cyan', everyKm: 6000, active: true, verify: true },
    { key: 'filtro-aire', name: 'Filtro de aire', icon: 'air', cat: 'c-violet', everyKm: 8000, active: true, verify: true },
    { key: 'pastillas-del', name: 'Pastillas delanteras', icon: 'disc', cat: 'c-pink', everyKm: 12000, active: true, verify: true },
    { key: 'pastillas-tras', name: 'Pastillas traseras', icon: 'disc', cat: 'c-pink', everyKm: 15000, active: true, verify: true },
    { key: 'kit-arrastre', name: 'Kit de arrastre', desc: 'Cadena O-ring, piñón y corona', icon: 'chain', cat: 'c-indigo', everyKm: 20000, active: true, verify: true },
    { key: 'lub-cadena', name: 'Lubricación de cadena', icon: 'chain', cat: 'c-indigo', everyKm: 500, active: false, verify: true },
    { key: 'llantas', name: 'Llantas', icon: 'tire', cat: 'c-blue', everyKm: 15000, active: false, verify: true },
    { key: 'bujia', name: 'Bujía', icon: 'spark', cat: 'c-violet', everyKm: 10000, active: false, verify: true },
    { key: 'liq-frenos', name: 'Líquido de frenos', icon: 'drop', cat: 'c-pink', everyMonths: 24, active: true, verify: true },
    { key: 'garantia', name: 'Revisión de garantía', icon: 'badge', cat: 'c-blue', once: true, dueKm: null, dueDate: null, active: false, verify: true },
    { key: 'general', name: 'Revisión general', icon: 'wrench', cat: 'c-blue', everyMonths: 12, active: false, verify: true }
  ];

  MM.DOC_TEMPLATES = [
    { key: 'soat', name: 'SOAT', icon: 'shield', cat: 'c-blue' },
    { key: 'rtm', name: 'Revisión técnico-mecánica', short: 'Técnico-mecánica', mini: 'Técnico-mecánica', icon: 'check', cat: 'c-violet', hint: 'Referencia 2026 para motos: entre $217.781 y $247.490 según la antigüedad y el CDA.' },
    { key: 'seguro', name: 'Seguro todo riesgo', mini: 'Seguro', icon: 'shield', cat: 'c-cyan' },
    { key: 'impuesto', name: 'Impuesto vehicular', icon: 'doc', cat: 'c-indigo' },
    { key: 'licencia', name: 'Licencia de conducción', icon: 'card', cat: 'c-pink', noCost: true }
  ];

  MM.EXP_CATS = [
    { key: 'parqueadero', name: 'Parqueadero', icon: 'park' },
    { key: 'peajes', name: 'Peajes', icon: 'road' },
    { key: 'lavado', name: 'Lavado', icon: 'wash' },
    { key: 'accesorios', name: 'Accesorios', icon: 'helmet' },
    { key: 'multas', name: 'Multas', icon: 'ticket' },
    { key: 'otro', name: 'Otro', icon: 'dots' }
  ];

  MM.defaults = () => ({
    app: 'mi-moto',
    schema: SCHEMA,
    settings: { dist: 'km', vol: 'gal', currency: 'COP', onboarded: false, backupReminder: true, lastBackup: null, created: U.today() },
    bike: { brand: '', model: '', year: null, cc: null, plate: '', photo: null },
    odo: [],       // {id, date, km}
    fuel: [],      // {id, date, km, gal, cost, full}
    plans: [],     // {id, key, name, desc, icon, cat, everyKm, everyMonths, once, dueKm, dueDate, cost, budgetMonthly, lastKm, lastDate, active, verify, fund}
    services: [],  // {id, date, km, items:[planId], parts, labor, shop, notes, photo, fund}
    docs: [],      // {id, key, name, due, lastPaid, estimate, history:[{id,date,amount,note}], fund}
    funds: [],     // {id, key, name, monthly, from, to, goal, parts:[{name,monthly}], moves:[{id,date,amount,type,note}]}
    expenses: []   // {id, date, cat, amount, note}
  });

  // Migraciones: índice = versión de origen. Cada una recibe datos de la versión n y
  // devuelve la n+1. Solo agregan; nunca eliminan información.
  const MIGRATIONS = {
    0: d => d // versión 0 (sin número) -> 1: se completan campos faltantes más abajo
  };

  // Completa campos faltantes sin tocar los existentes.
  function fill(d) {
    const def = MM.defaults();
    for (const k of Object.keys(def)) if (d[k] == null) d[k] = def[k];
    for (const k of Object.keys(def.settings)) if (d.settings[k] === undefined) d.settings[k] = def.settings[k];
    for (const k of Object.keys(def.bike)) if (d.bike[k] === undefined) d.bike[k] = def.bike[k];
    for (const k of ['odo', 'fuel', 'plans', 'services', 'docs', 'funds', 'expenses']) if (!Array.isArray(d[k])) d[k] = [];
    d.plans.forEach(p => { if (!p.id) p.id = U.id(); if (p.active === undefined) p.active = true; });
    d.docs.forEach(x => { if (!x.id) x.id = U.id(); if (!Array.isArray(x.history)) x.history = []; x.history.forEach(h => { if (!h.id) h.id = U.id(); }); });
    d.funds.forEach(f => { if (!f.id) f.id = U.id(); if (!Array.isArray(f.moves)) f.moves = []; f.moves.forEach(m => { if (!m.id) m.id = U.id(); }); });
    for (const k of ['odo', 'fuel', 'services', 'expenses']) d[k].forEach(r => { if (!r.id) r.id = U.id(); });
    d.app = 'mi-moto';
    return d;
  }

  MM.migrate = function (d) {
    let v = Number(d.schema) || 0;
    if (v > SCHEMA) throw new Error('Estos datos son de una versión más nueva de Mi moto. Actualiza la app (ciérrala y vuelve a abrirla con internet) e inténtalo de nuevo.');
    while (v < SCHEMA) { d = (MIGRATIONS[v] || (x => x))(d); v++; }
    d.schema = SCHEMA;
    return fill(d);
  };

  MM.load = function () {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* almacenamiento bloqueado */ }
    if (!raw) return MM.defaults();
    let d;
    try { d = JSON.parse(raw); } catch (e) {
      // Nunca borrar: guardar una copia del texto dañado y empezar con datos limpios.
      try { localStorage.setItem(KEY + ':danado:' + Date.now(), raw); } catch (e2) { }
      return MM.defaults();
    }
    if ((Number(d.schema) || 0) < SCHEMA) {
      try { localStorage.setItem(KEY + ':antes-v' + SCHEMA, raw); } catch (e) { }
    }
    return MM.migrate(d);
  };

  MM.save = function () {
    try {
      localStorage.setItem(KEY, JSON.stringify(MM.state));
      return true;
    } catch (e) {
      MM.ui && MM.ui.toast('No hay espacio para guardar. Borra fotos de facturas viejas o exporta un respaldo.', { error: true });
      return false;
    }
  };

  MM.commit = function (fn) {
    fn && fn(MM.state);
    MM.autoFit && MM.autoFit(MM.state); // aportes automáticos de los fondos con meta
    MM.save();
    MM.render && MM.render();
  };

  // ---- importar y fusionar sin borrar nada ----
  const empty = v => v === undefined || v === null || v === '';

  function mergeObj(cur, inc) {
    for (const k of Object.keys(inc)) {
      if (Array.isArray(inc[k])) continue;
      if (empty(cur[k]) && !empty(inc[k])) cur[k] = inc[k];
    }
  }
  function unionById(cur, inc) {
    const ids = new Set(cur.map(x => x.id));
    for (const x of inc) if (x && !ids.has(x.id)) { cur.push(x); ids.add(x.id); }
  }
  function unionHist(cur, inc) {
    const sig = h => h.id || `${h.date}|${h.amount}`;
    const have = new Set(cur.map(sig)), haveVal = new Set(cur.map(h => `${h.date || ''}|${h.amount}`));
    for (const h of inc) if (!have.has(sig(h)) && !haveVal.has(`${h.date || ''}|${h.amount}`)) cur.push(h);
  }
  function mergeKeyed(cur, inc, nested) {
    for (const x of inc) {
      const m = cur.find(c => (x.key && c.key === x.key) || c.id === x.id);
      if (!m) { cur.push(x); continue; }
      mergeObj(m, x);
      if (nested && Array.isArray(x[nested])) { m[nested] = m[nested] || []; nested === 'history' ? unionHist(m[nested], x[nested]) : unionById(m[nested], x[nested]); }
    }
  }

  MM.parseImport = function (text) {
    let d;
    try { d = JSON.parse(String(text).trim()); }
    catch (e) { throw new Error('El texto no es un JSON válido. Cópialo completo, desde la primera { hasta la última }.'); }
    if (d && d.data && typeof d.data === 'object') d = Object.assign({ schema: d.schema }, d.data);
    if (!d || typeof d !== 'object' || (d.app && d.app !== 'mi-moto')) throw new Error('Este archivo no es de Mi moto.');
    const known = ['bike', 'odo', 'fuel', 'plans', 'services', 'docs', 'funds', 'expenses', 'settings'];
    if (!known.some(k => d[k])) throw new Error('El archivo no trae datos de Mi moto (moto, planes, documentos, fondos…).');
    if (d.schema == null) d.schema = SCHEMA;
    const inc = MM.migrate(d);
    return inc;
  };

  // Fusiona inc dentro de cur. Lo que ya existe se conserva; solo se completa y se agrega.
  MM.merge = function (cur, inc) {
    const s = cur.settings, si = inc.settings || {};
    if (si.lastBackup && (!s.lastBackup || si.lastBackup > s.lastBackup)) s.lastBackup = si.lastBackup;
    if (cur.odo.length + cur.fuel.length === 0 && si.dist) { s.dist = si.dist; s.vol = si.vol || s.vol; }
    if (si.currency && !cur.fuel.length && !cur.services.length && !cur.expenses.length) s.currency = si.currency;
    mergeObj(cur.bike, inc.bike || {});
    for (const k of ['odo', 'fuel', 'services', 'expenses']) unionById(cur[k], inc[k] || []);
    mergeKeyed(cur.plans, inc.plans || []);
    mergeKeyed(cur.docs, inc.docs || [], 'history');
    mergeKeyed(cur.funds, inc.funds || [], 'moves');
    return cur;
  };

  MM.counts = d => ({
    planes: d.plans.length, documentos: d.docs.length, fondos: d.funds.length,
    tanqueos: d.fuel.length, servicios: d.services.length, gastos: d.expenses.length, lecturas: d.odo.length
  });

  MM.exportData = () => JSON.stringify(Object.assign({}, MM.state, { exported: new Date().toISOString() }));

  MM.reset = function () {
    try { localStorage.removeItem(KEY); } catch (e) { }
    MM.state = MM.defaults();
    MM.save();
  };

  MM.planFromTemplate = (t, km) => Object.assign({ id: U.id(), cost: null, lastKm: km == null ? null : km, lastDate: U.today(), fund: null }, JSON.parse(JSON.stringify(t)));
  MM.docFromTemplate = t => ({ id: U.id(), key: t.key, name: t.name, due: null, lastPaid: null, estimate: null, history: [], fund: null });
})(typeof window !== 'undefined' ? window : globalThis);
