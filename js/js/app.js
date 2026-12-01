/* Arranque de la app */
(function () {
  'use strict';
  const C = window.Core, UI = window.UI;
  C.load();
  C.onSave(ok => {
    const el = document.getElementById('saveState');
    const t = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    el.className = 'header-pill' + (ok ? '' : ' warn');
    el.innerHTML = `<i></i>${ok ? 'Guardado · ' + t : 'No se pudo guardar'}`;
  });
  UI.init();
  window.Challenge.init();
  window.Quest.init();

  // Pide almacenamiento persistente para que Android no borre los datos por espacio
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });

  // Rutas: #hoy, #desafio (abre y comienza el quiz), #challenge, #stats, #progress
  const hash = location.hash.replace('#', '');
  const map = { hoy: 'today', today: 'today', desafio: 'challenge', challenge: 'challenge', stats: 'stats', estadisticas: 'stats', progress: 'progress', progreso: 'progress', quest: 'quest', ingles: 'quest' };
  UI.show(map[hash] || 'today');
  if (hash === 'desafio' && !C.challengeDoneToday()) setTimeout(() => window.Challenge.start(), 300);

  // Si la app queda abierta al pasar la medianoche, salta al nuevo día
  let lastDay = C.D.today();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const t = C.D.today();
    if (t !== lastDay) { if (UI.V.day === lastDay) UI.V.day = t; UI.V.statsYm = C.D.ym(t); lastDay = t; UI.render(); }
  });

  // App instalada (APK): programa la alarma, atiende cuando suena y hace el respaldo semanal
  const N = window.Native, native = !!(N && N.isNative);
  if (native) {
    N.sync(C.S.challenge);
    N.onRing(e => window.Challenge.onRing(e && e.test));
    const check = async () => { const r = await N.ringing(); if (r && r.ringing) window.Challenge.onRing(r.test); };
    check();
    setInterval(() => { if (document.visibilityState === 'visible') check(); }, 4000); // por si la alarma empieza con la app abierta
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { check(); window.Challenge.refreshAlarm(); } });
    N.autoBackup(C);
  }

  // Uso sin conexión en el navegador (en la APK los archivos ya van dentro, no hace falta)
  if (!native && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
})();
