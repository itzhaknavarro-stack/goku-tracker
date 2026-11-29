/* Puente con Android (Capacitor). En el navegador/PWA no hace nada: isNative = false. */
(function () {
  'use strict';
  const cap = window.Capacitor;
  const platform = cap && typeof cap.getPlatform === 'function' ? cap.getPlatform() : 'web';
  const isNative = !!cap && ((typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) || platform !== 'web');
  // Sin empaquetador el plugin está en Capacitor.Plugins; si no, se registra por nombre
  let P = null;
  if (isNative) {
    try { P = (cap.Plugins && cap.Plugins.GokuAlarm) || (typeof cap.registerPlugin === 'function' ? cap.registerPlugin('GokuAlarm') : null); } catch (e) { P = null; }
  }
  const safe = async (fn, fallback) => { try { return await fn(); } catch (e) { return fallback; } };

  const N = {
    isNative: !!P,
    /** Texto de diagnóstico para saber qué ve la app cuando no detecta Android. */
    diag: () => `Capacitor: ${cap ? 'sí' : 'no'} · plataforma: ${platform} · nativo: ${isNative ? 'sí' : 'no'} · plugins: ${cap && cap.Plugins ? Object.keys(cap.Plugins).join(', ') || '(ninguno)' : '(n/d)'}`,
    /** Envía la configuración de la alarma al teléfono (hora, días, encendida). */
    sync: cfg => !P ? null : safe(() => {
      const [h, m] = String(cfg.alarmTime || '06:30').split(':').map(Number);
      return P.schedule({ enabled: !!cfg.alarmOn, hour: h || 0, minute: m || 0, days: cfg.alarmDays || [], level: cfg.alarmLevel || 'hard' });
    }, null),
    status: () => !P ? null : safe(() => P.status(), null),
    test: seconds => !P ? null : safe(() => P.test({ seconds: seconds || 60 }), null),
    ringing: () => !P ? { ringing: false } : safe(() => P.ringing(), { ringing: false }),
    quiet: on => !P ? null : safe(() => P.quiet({ on: !!on }), null),
    stop: () => !P ? null : safe(() => P.stop(), null),
    requestNotifications: () => !P ? null : safe(() => P.requestNotifications(), null),
    openSettings: kind => !P ? null : safe(() => P.openSettings({ kind }), null),
    onRing: cb => { if (P) safe(() => P.addListener('alarmRinging', e => cb(e || {}))); },
    /** Guarda un respaldo en Descargas/GokuTracker. Devuelve la ruta mostrada. */
    saveBackup: async (filename, data) => { const r = await P.saveBackup({ filename, data }); return r.path; },
    /** Respaldo automático: una vez por semana, al abrir la app. */
    autoBackup: async (Core) => {
      if (!P || !Core.hasData || !Core.hasData()) return;
      const S = Core.S, today = Core.D.today();
      if (S.lastAutoBackup && Core.D.cmp(Core.D.addDays(S.lastAutoBackup, 7), today) > 0) return;
      try {
        await N.saveBackup(`goku-auto-${today}.json`, JSON.stringify(Core.exportPayload(), null, 1));
        S.lastAutoBackup = today; Core.save();
      } catch (e) { /* si falla, se reintenta la próxima vez que abras la app */ }
    }
  };
  window.Native = N;
})();
