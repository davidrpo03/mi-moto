// Pruebas de los cálculos con datos de ejemplo (no son datos de ningún usuario).
// Ejecutar: node tests/calc.test.js
const assert = require('assert');
globalThis.MM = { fakeToday: '2030-03-15' };
require('../js/util.js'); require('../js/store.js'); require('../js/calc.js');
const { U, C } = MM;
const s = MM.defaults();
MM.state = s;
let ok = 0; const t = (name, fn) => { fn(); ok++; console.log('✓', name); };

s.odo.push({ id: 'a', date: '2030-02-13', km: 10000 }, { id: 'b', date: '2030-03-15', km: 11140 });
t('km por día = (11.140 − 10.000) ÷ 30 días = 38', () => assert.strictEqual(C.kmPerDay(s), 38));
t('kilometraje actual', () => assert.strictEqual(C.currentKm(s), 11140));

const oil = { id: 'o', key: 'aceite', name: 'Cambio de aceite', everyKm: 3000, lastKm: 8560, lastDate: '2029-12-01', cost: 200000, budgetMonthly: 50000, active: true };
s.plans.push(oil);
t('km restantes del aceite = 8.560 + 3.000 − 11.140 = 420', () => {
  const x = C.plan(s, oil);
  assert.strictEqual(x.kmLeft, 420); assert.strictEqual(x.days, 12); assert.strictEqual(x.status, 'amber');
});
t('plan vencido cuando se pasa del kilometraje', () => {
  const x = C.plan(s, Object.assign({}, oil, { lastKm: 8000 }));
  assert.strictEqual(x.kmLeft, -140); assert.strictEqual(x.status, 'red');
});
t('plan por meses: 24 meses desde 2029-01-10', () => {
  const x = C.plan(s, { everyMonths: 24, lastDate: '2029-01-10' });
  assert.strictEqual(x.nextDate, '2031-01-10'); assert.strictEqual(x.status, 'green');
});
t('cambios de aceite proyectados en 12 meses (38 km/día) = 5', () => {
  const p = C.oilProjection(s);
  assert.strictEqual(Math.round(p.kmYear), 13870);
  assert.strictEqual(p.count, 5);           // 420 km + 4 × 3.000 dentro de 13.870 km
  assert.strictEqual(p.cost, 1000000);
  assert.strictEqual(p.needMonthly, 83400); // 1.000.000 ÷ 12 redondeado hacia arriba
  assert.strictEqual(p.diff, 33400);        // falta frente a 50.000 al mes
});

s.fuel.push(
  { id: 'f1', date: '2030-01-01', km: 1000, gal: 3, cost: 45000, full: true },
  { id: 'f2', date: '2030-01-05', km: 1100, gal: 1, cost: 15000, full: false },
  { id: 'f3', date: '2030-01-09', km: 1300, gal: 2, cost: 30000, full: true },
  { id: 'f4', date: '2030-01-15', km: 1500, gal: 3, cost: 48000, full: true }
);
t('km/galón solo entre tanques llenos: 300 km ÷ 3 gal = 100', () => {
  const f = C.fuel(s);
  assert.strictEqual(f.segs.length, 2);
  assert.strictEqual(f.segs[0].eff, 100);
  assert.ok(Math.abs(f.segs[1].eff - 66.667) < 0.01);
  assert.strictEqual(f.segs[0].cpk, 150);     // 45.000 ÷ 300 km
});
t('alerta si el rendimiento baja más del 15 %', () => {
  const f = C.fuel(s); assert.ok(f.alert); assert.strictEqual(Math.round(f.drop * 100), 33);
});
t('precio por galón del último tanqueo', () => assert.strictEqual(C.fuel(s).price, 16000));

s.funds.push({ id: 'fs', key: 'doc1', name: 'Doc 1', monthly: 50000, from: '2030-04', to: '2031-03', goal: 600000, moves: [] });
s.docs.push({ id: 'd1', key: 'doc1', name: 'Doc 1', due: '2031-03-20', estimate: 600000, history: [], fund: 'doc1' });
t('ahorro sugerido = (valor − ahorrado) ÷ meses restantes', () => {
  const d = C.doc(s, s.docs[0]);
  assert.strictEqual(d.monthsLeft, 12); assert.strictEqual(d.suggested, 50000); assert.strictEqual(d.missing, 600000);
});
t('al aportar, el sugerido se recalcula con los meses que quedan', () => {
  s.funds[0].moves.push({ id: 'm1', date: '2030-03-15', amount: 150000, type: 'in' });
  const d = C.doc(s, s.docs[0]);
  assert.strictEqual(d.missing, 450000); assert.strictEqual(d.monthsLeft, 12); assert.strictEqual(d.suggested, 37500);
});
t('meta actualizada recalcula el aporte (ej. seguro más barato)', () => {
  s.docs[0].estimate = 480000;
  assert.strictEqual(C.doc(s, s.docs[0]).suggested, 27500);
});
t('redondeo del aporte sugerido a $50: 1.240.150 ÷ 12 = 103.350', () => {
  const z = MM.defaults(); z.docs.push({ id: 'x', due: '2031-03-01', estimate: 1240150, history: [] });
  MM.fakeToday = '2030-03-15';
  const d = C.doc(z, z.docs[0]); assert.strictEqual(d.monthsLeft, 13);
  z.funds.push({ id: 'g', key: 'g', monthly: 0, from: '2030-04', to: '2031-03', moves: [] }); z.docs[0].fund = 'g';
  assert.strictEqual(C.doc(z, z.docs[0]).suggested, 103350);
});
t('semana con varios vencimientos: total', () => {
  s.docs.push({ id: 'd2', key: 'doc2', name: 'Doc 2', due: '2031-03-24', estimate: 100000, history: [] });
  const cl = C.cluster(s); assert.strictEqual(cl.total, 580000); assert.strictEqual(cl.docs.length, 2);
});
t('costo del mes por categoría', () => {
  s.expenses.push({ id: 'e1', date: '2030-01-20', cat: 'parqueadero', amount: 10000 });
  const p = C.period(s, '2030-01');
  assert.strictEqual(p.combustible, 138000); assert.strictEqual(p.varios, 10000); assert.strictEqual(p.total, 148000);
});
t('fusionar importación no borra datos existentes', () => {
  const cur = MM.defaults(); cur.bike.brand = 'Marca A'; cur.plans.push({ id: 'p1', key: 'aceite', everyKm: 2500, cost: null });
  const inc = MM.parseImport(JSON.stringify({ app: 'mi-moto', schema: 1, bike: { brand: 'Otra', model: 'M' }, plans: [{ id: 'p9', key: 'aceite', everyKm: 3000, cost: 1000 }, { id: 'p2', key: 'bujia' }] }));
  MM.merge(cur, inc);
  assert.strictEqual(cur.bike.brand, 'Marca A'); assert.strictEqual(cur.bike.model, 'M');
  assert.strictEqual(cur.plans.length, 2); assert.strictEqual(cur.plans[0].everyKm, 2500); assert.strictEqual(cur.plans[0].cost, 1000);
});
t('formato de pesos y fechas', () => {
  assert.strictEqual(U.money(1234567), '$1.234.567');
  assert.strictEqual(U.fdate('2030-03-07'), '7 mar 2030');
  assert.strictEqual(U.dist(12345), '12.345 km');
});
console.log(`\n${ok} pruebas correctas`);
