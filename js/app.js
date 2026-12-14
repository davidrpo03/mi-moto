'use strict';
// Arranque: cargar datos, empezar siempre en Inicio y registrar el service worker.
(function () {
  const MM = window.MM, ui = MM.ui;
  const $ = ui.$;

  MM.state = MM.load();
  MM.autoFit(MM.state); // cuadra los aportes de los fondos con meta (ej. al cambiar de mes)
  MM.save(); // guarda el esquema migrado (si hubo migración) sin perder nada

  $('#fab').addEventListener('click', () => MM.openRegistrar());
  $('#btnAjustes').addEventListener('click', () => { if (MM.view !== 'ajustes') MM.go('ajustes'); });
  $('#lead').addEventListener('click', () => {
    if ($('#lead').dataset.mode === 'back') MM.back();
    else if (MM.view !== 'inicio') MM.go('inicio');
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
    const t = b.dataset.tab;
    if (t === MM.view) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (t === 'costos' && MM.costosReset) MM.costosReset();
    MM.go(t, { noFocus: true });
  }));

  // Al abrir la app desde cero, siempre en Inicio.
  MM.view = 'inicio';
  MM.render();
  if (!MM.state.settings.onboarded) MM.onboarding.start();

  // Si la app vuelve a primer plano en otro día, recalcular (fechas, días restantes).
  let day = MM.U.today();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && MM.U.today() !== day) { day = MM.U.today(); MM._keepScroll = true; MM.render(); }
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(reg => {
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
      }).catch(() => {});
    });
  }
})();
