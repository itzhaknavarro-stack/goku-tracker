/* Núcleo de datos · Tracker Goku v4
   Sin dependencias. Funciona en navegador (window.Core) y en Node (tests). */
(function (G) {
  'use strict';
  const TZ = 'America/Santiago';
  const KEY = 'goku-tracker-v4';
  const SAFETY_KEY = 'goku-tracker-v4-antes-de-importar';

  /* ---------- Fechas (siempre YYYY-MM-DD, sin horas) ---------- */
  const pad = n => String(n).padStart(2, '0');
  const D = {
    today() {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(new Date()).map(x => [x.type, x.value]));
      return `${p.year}-${p.month}-${p.day}`;
    },
    ym: iso => iso.slice(0, 7),
    iso: (y, m, d) => `${y}-${pad(m)}-${pad(d)}`,
    daysInMonth(ym) { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); },
    toUTC: iso => new Date(iso + 'T12:00:00Z'),
    fromUTC: d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    addDays(iso, n) { const d = D.toUTC(iso); d.setUTCDate(d.getUTCDate() + n); return D.fromUTC(d); },
    addMonths(ym, n) { const [y, m] = ym.split('-').map(Number); const t = y * 12 + (m - 1) + n; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; },
    dow: iso => (D.toUTC(iso).getUTCDay() + 6) % 7, // 0 = lunes
    weekStart: iso => D.addDays(iso, -D.dow(iso)),
    monthDays(ym) { const n = D.daysInMonth(ym); return Array.from({ length: n }, (_, i) => `${ym}-${pad(i + 1)}`); },
    monthName(ym, withYear = true) {
      const [y, m] = ym.split('-').map(Number);
      const s = new Intl.DateTimeFormat('es-CL', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 15)));
      return withYear ? `${s} ${y}` : s;
    },
    short(iso) { const [, m, d] = iso.split('-').map(Number); return `${d} ${['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][m - 1]}`; },
    cmp: (a, b) => (a < b ? -1 : a > b ? 1 : 0)
  };

  /* ---------- Catálogo fijo ---------- */
  const LEVELS = [
    { n: 0, name: 'Goku Bebé', e: '👶', c: '#6b7280' }, { n: 1, name: 'Goku Niño', e: '🐒', c: '#9a8f7d' },
    { n: 2, name: 'Goku Adulto', e: '🥋', c: '#e8862e' }, { n: 3, name: 'Kaioken', e: '❤️‍🔥', c: '#e5493d' },
    { n: 4, name: 'Super Saiyan', e: '⚡', c: '#f2c14e' }, { n: 5, name: 'Super Saiyan 2', e: '⚡', c: '#f7d36b' },
    { n: 6, name: 'Super Saiyan 3', e: '🔥', c: '#ffe08a' }, { n: 7, name: 'SSJ Dios', e: '🔴', c: '#e0447c' },
    { n: 8, name: 'Super Saiyan 4', e: '🦍', c: '#c0392b' }, { n: 9, name: 'SSJ Blue', e: '🔵', c: '#3f8fe0' },
    { n: 10, name: 'Goku Ultra Instinto', e: '⚪', c: '#e8ecf4' }, { n: 11, name: 'Gogeta SSJ4', e: '🔥', c: '#e7503f' }
  ];
  const MAX_LEVEL = 11;
  const DEFAULT_HABITS = [
    ['meditar', 'Meditar 🧘'], ['diario', 'Diario ✍️'], ['ejercicio', 'Ejercicio 🏋️'], ['limpieza', 'Limpieza 🧹'],
    ['wim_hof', 'Wim hof 🌬️'], ['no_fap', 'No fap 🚫'], ['ducha_fria', 'Ducha fría 🚿'], ['no_fumar', 'No fumar 🚭'],
    ['dormir_7h', 'Dormir 7h 😴'], ['no_corn', 'No Corn 🌽'], ['ingles', 'Inglés 🇬🇧']
  ].map(([id, name]) => ({ id, name }));
  const DEFAULT_ITEMS = [['Café o snack especial', 4000, 'Entretenimiento'], ['Comida especial', 10000, 'Experiencias'],
    ['Accesorio para bicicleta', 15000, 'Bicicleta'], ['Polera nueva', 20000, 'Ropa'], ['Guantes para moto', 25000, 'Moto'],
    ['Herramienta de calidad', 45000, 'Desarrollo']].map((x, i) => ({ id: 'r' + i, name: x[0], price: x[1], cat: x[2], image: '', redeemed: false }));
  const DEFAULT_RATE = 150, DEFAULT_CAP = 25000, WEEK_BONUS = 5000;

  function defaultSubDefs(id) {
    if (id === 'ejercicio') return [{ id: 'rutina_corta', name: 'Rutina corta', xp: .65, cash: 75 }, { id: 'paseo_caminando', name: 'Paseo caminando', xp: .35, cash: 0 }, { id: 'movilidad', name: 'Movilidad / estiramiento', xp: .25, cash: 0 }];
    if (id === 'no_fumar') return [{ id: 'carrete_2', name: 'Carrete: 2 cigarros o menos', xp: .45, cash: 0 }, { id: 'carrete_4', name: 'Carrete: 3–4 cigarros', xp: .25, cash: 0 }];
    return [{ id: 'min_' + id, name: 'Versión mínima', xp: .4, cash: 0 }];
  }

  function blankQuest() {
    return { xp: 0, dayXp: {}, medals: [], final: false, beaten: {}, ch: {}, taller: {}, settings: { timer: 40, markHabit: true }, sessions: 0 };
  }
  function blankState() {
    return {
      schema: 4, createdAt: new Date().toISOString(),
      habits: DEFAULT_HABITS.map(h => ({ ...h })),
      days: {},                       // 'YYYY-MM-DD' → { done:{hid:true}, sub:{hid:subId} }
      subDefs: Object.fromEntries(DEFAULT_HABITS.map(h => [h.id, defaultSubDefs(h.id)])),
      baseline: null,                 // cierre de meses ya contabilizados (xp, rachas)
      weekly: {},                     // lunes 'YYYY-MM-DD' → { habit, reward }
      mystic: {},                     // 'YYYY-MM' → [3 habilidades]
      wallet: { legacyAmount: 0, legacyKi: 0, legacyEstimate: false, months: {}, redemptions: [], items: DEFAULT_ITEMS.map(x => ({ ...x })), goal: 'r4', filter: 'Todas', log: [] },
      cinema: { enabled: false, sound: true, seconds: 12, seen: {} },
      challenge: { alarmTime: '06:30', alarmDays: [0, 1, 2, 3, 4], count: 5, topic: 'mixto', markHabit: 'ingles', autoplay: true, history: [], qstats: {} },
      podcasts: {},                   // id → { plays, last, pos }
      quest: blankQuest()             // English Quest: XP, medallas, repaso por desafío, taller
    };
  }

  /* ---------- Estado ---------- */
  let S = null;
  const listeners = [];
  const storage = {
    get(k) { try { return G.localStorage ? G.localStorage.getItem(k) : null; } catch (e) { return null; } },
    set(k, v) { try { G.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };
  function load() {
    const raw = storage.get(KEY);
    if (raw) { try { const x = JSON.parse(raw); if (x && x.schema === 4) { S = normalize(x); return S; } } catch (e) { } }
    S = blankState();
    return S;
  }
  function normalize(x) {
    const b = blankState();
    const s = { ...b, ...x, wallet: { ...b.wallet, ...(x.wallet || {}) }, cinema: { ...b.cinema, ...(x.cinema || {}) }, challenge: { ...b.challenge, ...(x.challenge || {}) }, quest: { ...b.quest, ...(x.quest || {}), settings: { ...b.quest.settings, ...((x.quest || {}).settings || {}) } } };
    s.habits.forEach(h => { if (!s.subDefs[h.id]) s.subDefs[h.id] = defaultSubDefs(h.id); });
    return s;
  }
  function save() {
    S.updatedAt = new Date().toISOString();
    const ok = storage.set(KEY, JSON.stringify(S));
    listeners.forEach(f => f(ok));
    return ok;
  }
  const hasData = () => Object.keys(S.days).length > 0;

  /* ---------- Hábitos y días ---------- */
  const habit = id => S.habits.find(h => h.id === id);
  const isActive = (h, iso) => (!h.createdAt || h.createdAt <= iso) && (!h.archivedAt || iso < h.archivedAt);
  const activeHabits = iso => S.habits.filter(h => isActive(h, iso));
  const visibleHabits = () => S.habits.filter(h => !h.archivedAt);
  const rec = iso => S.days[iso] || { done: {}, sub: {} };
  const isDone = (iso, hid) => !!(S.days[iso] && S.days[iso].done[hid]);
  function subOf(iso, hid) {
    const r = S.days[iso]; if (!r || !r.sub || !r.sub[hid]) return null;
    return (S.subDefs[hid] || []).find(x => x.id === r.sub[hid]) || null;
  }
  function touch(iso) { if (!S.days[iso]) S.days[iso] = { done: {}, sub: {} }; return S.days[iso]; }
  function tidy(iso) { const r = S.days[iso]; if (r && !Object.keys(r.done).length && !Object.keys(r.sub).length) delete S.days[iso]; }
  function setDone(iso, hid, val) { const r = touch(iso); if (val) r.done[hid] = true; else delete r.done[hid]; delete r.sub[hid]; tidy(iso); }
  function toggleSub(iso, hid, sid) {
    const r = touch(iso); delete r.done[hid];
    if (r.sub[hid] === sid) delete r.sub[hid]; else r.sub[hid] = sid;
    tidy(iso);
  }
  function xp(iso) {
    let n = 0;
    for (const h of activeHabits(iso)) { if (isDone(iso, h.id)) n += 1; else { const s = subOf(iso, h.id); if (s) n += Math.max(0, Math.min(1, +s.xp || 0)); } }
    return Math.min(MAX_LEVEL, n);
  }
  const level = iso => Math.max(0, Math.min(MAX_LEVEL, Math.floor(xp(iso) + 1e-9)));
  const fullCount = iso => activeHabits(iso).filter(h => isDone(iso, h.id)).length;
  const fmtXP = v => { const n = Math.round(v * 100) / 100; return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, '').replace(/\.$/, ''); };

  /* Días con datos ordenados, y rango navegable de meses */
  const dataDates = () => Object.keys(S.days).sort();
  function monthRange() {
    const t = D.ym(D.today()), d = dataDates();
    const first = d.length ? D.ym(d[0]) : t;
    return { first: first < t ? first : t, last: t };
  }

  /* ---------- Progreso acumulado ---------- */
  function cumulativeXP() {
    const from = S.baseline ? S.baseline.date : '0000-00-00';
    let total = S.baseline ? S.baseline.xp : 0;
    for (const iso of dataDates()) if (iso > from) total += xp(iso);
    total += questBonus();
    return Math.round(total * 100) / 100;
  }
  /* XP de inglés → nivel de Guerrero: 1 punto cada 200 XP de inglés, con tope de 0,5 por día (no infla la transformación diaria) */
  function questBonus() {
    const d = (S.quest && S.quest.dayXp) || {};
    return Object.values(d).reduce((a, x) => a + Math.min(0.5, x / 200), 0);
  }
  function cumLevel(total) { let L = 0; while (10 * (L + 1) * (L + 2) / 2 <= total + 1e-9) L++; return { L, cur: 10 * L * (L + 1) / 2, next: 10 * (L + 1) * (L + 2) / 2 }; }
  function monthSummary(ym) {
    const today = D.today(), days = D.monthDays(ym).filter(d => d <= today);
    const xs = days.map(xp), total = xs.reduce((a, b) => a + b, 0);
    return { days, xs, total: Math.round(total * 100) / 100, active: xs.filter(v => v > 0).length, best: xs.length ? Math.max(...xs) : 0, full: days.reduce((n, d) => n + fullCount(d), 0) };
  }

  /* Racha resiliente: +1 si cumple, −1 si falla (mínimo 0). Parte del cierre heredado. */
  function streakSeries(hid, ym) {
    const today = D.today(), h = habit(hid); if (!h) return [];
    const start = `${ym}-01`;
    let level = 0, raw = 0, cursor = start;
    if (S.baseline && start > S.baseline.date) {
      level = S.baseline.resilient?.[hid] || 0; raw = S.baseline.raw?.[hid] || 0;
      cursor = D.addDays(S.baseline.date, 1);
      while (cursor < start) { if (isActive(h, cursor)) { const ok = isDone(cursor, hid); level = ok ? level + 1 : Math.max(0, level - 1); raw = ok ? raw + 1 : 0; } cursor = D.addDays(cursor, 1); }
    }
    const out = [];
    for (const iso of D.monthDays(ym)) {
      if (iso > today) break;
      if (!isActive(h, iso)) { out.push({ iso, level, raw, done: false, inactive: true }); continue; }
      const ok = isDone(iso, hid); level = ok ? level + 1 : Math.max(0, level - 1); raw = ok ? raw + 1 : 0;
      out.push({ iso, level, raw, done: ok });
    }
    return out;
  }
  function bestRaw(series) { let b = 0, n = 0; for (const p of series) { if (p.inactive) continue; n = p.done ? n + 1 : 0; b = Math.max(b, n); } return b; }

  /* ---------- Misión semanal (Shenlong) ---------- */
  function weekMission(ws) {
    const m = S.weekly[ws];
    return { habit: m && habit(m.habit) ? m.habit : (lastMissionHabit(ws) || 'meditar'), reward: m ? m.reward || '' : '', set: !!m };
  }
  function lastMissionHabit(ws) { const ks = Object.keys(S.weekly).filter(k => k < ws).sort(); return ks.length ? S.weekly[ks.at(-1)].habit : null; }
  function setWeek(ws, patch) { const cur = weekMission(ws); S.weekly[ws] = { habit: cur.habit, reward: cur.reward, ...patch }; }
  function weekStatus(ws) {
    const m = weekMission(ws), days = Array.from({ length: 7 }, (_, i) => D.addDays(ws, i));
    const done = days.map(d => isDone(d, m.habit));
    return { ...m, days, done, count: done.filter(Boolean).length };
  }

  /* ---------- Economía (determinista, por mes) ---------- */
  function monthCfg(ym, create) {
    const W = S.wallet;
    if (W.months[ym]) return W.months[ym];
    const prev = Object.keys(W.months).filter(k => k < ym).sort().at(-1) || Object.keys(W.months).sort()[0];
    const base = prev ? W.months[prev] : { rates: {}, cap: DEFAULT_CAP };
    const cfg = { rates: { ...base.rates }, cap: base.cap };
    if (create) W.months[ym] = cfg;
    return cfg;
  }
  const rateOf = (ym, hid) => { const r = monthCfg(ym).rates[hid]; return Number.isFinite(+r) ? Math.max(0, +r) : DEFAULT_RATE; };
  /* Los meses hasta el cierre heredado ya están contenidos en legacyAmount */
  const paidMonth = ym => !S.baseline || `${ym}-${pad(D.daysInMonth(ym))}` > S.baseline.date;
  function monthSources(ym) {
    const out = [];
    for (const iso of D.monthDays(ym)) {
      if (S.baseline && iso <= S.baseline.date) continue;
      if (!S.days[iso]) continue;
      for (const h of activeHabits(iso)) {
        if (isDone(iso, h.id)) out.push({ key: `habit:${iso}:${h.id}`, iso, value: rateOf(ym, h.id), detail: `${h.name} · ${D.short(iso)}`, type: 'Hábito completo' });
        else { const s = subOf(iso, h.id); if (s && +s.cash > 0) out.push({ key: `sub:${iso}:${h.id}`, iso, value: +s.cash, detail: `${h.name} → ${s.name} · ${D.short(iso)}`, type: 'Subhábito' }); }
      }
    }
    // Bonus semanal: se acredita en el mes del domingo de esa semana
    for (const ws of Object.keys(S.weekly)) {
      const sun = D.addDays(ws, 6); if (D.ym(sun) !== ym) continue;
      if (S.baseline && sun <= S.baseline.date) continue;
      const st = weekStatus(ws);
      if (st.count === 7) out.push({ key: `week:${ws}`, iso: sun, value: WEEK_BONUS, detail: `${habit(st.habit)?.name || st.habit} · semana del ${D.short(ws)}`, type: 'Bonus Shenlong 7/7' });
    }
    return out.sort((a, b) => D.cmp(a.iso, b.iso));
  }
  function monthEconomy(ym) {
    const cap = Math.max(0, +monthCfg(ym).cap || 0);
    let earned = 0, gross = 0, ki = 0;
    for (const s of paidMonth(ym) ? monthSources(ym) : []) {
      const paid = Math.min(s.value, Math.max(0, cap - earned));
      earned += paid; gross += s.value; ki += Math.ceil(Math.max(0, s.value - paid) / 100);
    }
    return { ym, cap, earned, gross, ki, left: Math.max(0, cap - earned) };
  }
  function walletTotals() {
    const W = S.wallet, months = new Set(dataDates().map(D.ym));
    Object.keys(S.weekly).forEach(ws => months.add(D.ym(D.addDays(ws, 6))));
    let earned = 0, ki = 0;
    for (const ym of months) { const e = monthEconomy(ym); earned += e.earned; ki += e.ki; }
    const spent = W.redemptions.reduce((a, r) => a + (+r.price || 0), 0);
    return { earned, ki: (W.legacyKi || 0) + ki, spent, totalEarned: (W.legacyAmount || 0) + earned, balance: (W.legacyAmount || 0) + earned - spent };
  }
  function logMove(type, detail, amount) {
    if (!amount) return;
    const bal = walletTotals().balance;
    S.wallet.log.unshift({ id: Date.now() + Math.random(), date: new Date().toISOString(), type, detail, amount, balance: bal });
    S.wallet.log = S.wallet.log.slice(0, 400);
  }
  /* Ejecuta un cambio y registra la diferencia de saldo que produjo */
  function mutate(fn, label) {
    const before = walletTotals().balance;
    fn();
    const delta = walletTotals().balance - before;
    if (delta) logMove(delta > 0 ? 'Progreso' : 'Corrección', label || (delta > 0 ? 'Hábitos recalculados' : 'Cumplimiento revertido'), delta);
    save();
    return delta;
  }
  function redeem(itemId) {
    const it = S.wallet.items.find(x => x.id === itemId);
    if (!it || it.redeemed || walletTotals().balance < it.price) return false;
    it.redeemed = true;
    S.wallet.redemptions.push({ id: 'x' + Date.now(), itemId, name: it.name, price: it.price, date: new Date().toISOString() });
    if (S.wallet.goal === itemId) S.wallet.goal = '';
    logMove('Canje', it.name, -it.price); save(); return true;
  }

  /* ---------- Desafío ---------- */
  function recordChallenge(result) {
    const C = S.challenge;
    C.history.unshift({ ...result, date: D.today(), ts: new Date().toISOString() });
    C.history = C.history.slice(0, 200);
    for (const [qid, ok] of Object.entries(result.answers || {})) {
      const q = C.qstats[qid] || (C.qstats[qid] = { seen: 0, correct: 0, last: null });
      q.seen++; if (ok) q.correct++; q.last = D.today();
    }
  }
  const challengeDoneToday = () => S.challenge.history.some(h => h.date === D.today() && h.completed);

  /* ---------- Migración desde el tracker de noviembre (v3) ---------- */
  function migrateV3(p) {
    if (!p || !Array.isArray(p.days) || !/^\d{4}-\d{2}$/.test(p.month || '')) throw Error('El archivo no parece un respaldo del tracker anterior.');
    const ym = p.month, n = D.daysInMonth(ym);
    if (p.days.length !== n) throw Error(`El respaldo de ${ym} debería tener ${n} días y trae ${p.days.length}.`);
    const T = blankState();
    const names = p.subHabits?.names || {};
    T.habits = (p.habits || DEFAULT_HABITS).map(h => ({ id: h.id, name: names[h.id] || h.name }));
    const ids = new Set(T.habits.map(h => h.id));
    const L = p.legacy;
    const legacyKeys = new Set();
    if (L && Array.isArray(L.days)) L.days.forEach(d => Object.keys(d || {}).forEach(k => legacyKeys.add(k)));
    // Hábitos nuevos este mes (no existían antes) y hábitos retirados (solo existían antes)
    if (legacyKeys.size) T.habits.forEach(h => { if (!legacyKeys.has(h.id)) h.createdAt = `${ym}-01`; });
    for (const k of legacyKeys) if (!ids.has(k)) T.habits.push({ id: k, name: k === 'ayuno_12' ? 'Ayuno 12h ⏳' : k, archivedAt: `${ym}-01` });
    // Días del mes
    p.days.forEach((d, i) => {
      const iso = `${ym}-${pad(i + 1)}`, done = {}, sub = {};
      for (const [k, v] of Object.entries(d || {})) if (v && ids.has(k)) done[k] = true;
      const sel = p.subHabits?.selected?.[String(i + 1)] || {};
      for (const [k, sid] of Object.entries(sel)) if (ids.has(k) && !done[k]) sub[k] = sid;
      if (Object.keys(done).length || Object.keys(sub).length) T.days[iso] = { done, sub };
    });
    // Mes anterior con detalle diario + cierre heredado
    if (L) {
      const months = Array.isArray(L.months) && L.months.length ? L.months : [D.addMonths(ym, -1)];
      const lastM = months.at(-1);
      if (Array.isArray(L.days) && L.days.length === D.daysInMonth(lastM)) {
        L.days.forEach((d, i) => {
          const iso = `${lastM}-${pad(i + 1)}`, done = {};
          for (const [k, v] of Object.entries(d || {})) if (v) done[k] = true;
          if (Object.keys(done).length) T.days[iso] = { done, sub: {} };
        });
      }
      T.baseline = {
        date: `${lastM}-${pad(D.daysInMonth(lastM))}`, xp: +L.xp || 0, best: +L.best || 0,
        levels: Array.isArray(L.levels) ? L.levels : [], resilient: L.resilient || {}, raw: L.raw || {},
        summary: (L.summary || []).map((s, i) => ({ ym: months[i] || null, name: s.name, xp: s.xp, habits: s.habits })),
        note: 'Cierre traspasado desde el tracker de noviembre de 2026'
      };
    }
    if (p.subHabits?.defs) for (const [k, v] of Object.entries(p.subHabits.defs)) if (Array.isArray(v)) T.subDefs[k] = v.map(x => ({ id: String(x.id), name: String(x.name), xp: Math.max(0, Math.min(1, +x.xp || 0)), cash: Math.max(0, +x.cash || 0) }));
    T.habits.forEach(h => { if (!T.subDefs[h.id]) T.subDefs[h.id] = defaultSubDefs(h.id); });
    // Misiones semanales: índice 0 = semana que contiene el día 1
    const ws0 = D.weekStart(`${ym}-01`);
    for (const [i, hid] of Object.entries(p.weekly?.missions || {})) if (ids.has(hid)) T.weekly[D.addDays(ws0, 7 * +i)] = { habit: hid, reward: '' };
    if (p.weekly && Number.isInteger(+p.weekly.week)) { const ws = D.addDays(ws0, 7 * +p.weekly.week); T.weekly[ws] = { habit: ids.has(p.weekly.habit) ? p.weekly.habit : (T.weekly[ws]?.habit || 'meditar'), reward: String(p.weekly.reward || '') }; }
    if (Array.isArray(p.mystic?.skills)) T.mystic[ym] = p.mystic.skills.slice(0, 3).map(s => ({ name: String(s.name || ''), done: !!s.done }));
    // Economía
    const w = p.wallet || {};
    const W = T.wallet;
    W.legacyAmount = Number.isFinite(+w.legacyAmount) ? +w.legacyAmount : (+L?.pool || 0);
    W.legacyKi = Number.isFinite(+w.legacyKi) ? +w.legacyKi : (+L?.ki || 0);
    W.legacyEstimate = w.legacyEstimate !== false;
    W.months[ym] = { rates: { ...(w.rates || {}) }, cap: Number.isFinite(+w.cap) ? +w.cap : DEFAULT_CAP };
    if (Array.isArray(w.items)) W.items = w.items.map(x => ({ id: String(x.id), name: String(x.name), price: +x.price || 0, cat: x.cat || 'Experiencias', image: x.image || '', redeemed: !!x.redeemed }));
    W.goal = w.goal || W.goal; W.filter = 'Todas';
    W.items.filter(x => x.redeemed).forEach(x => W.redemptions.push({ id: 'm' + x.id, itemId: x.id, name: x.name, price: x.price, date: p.exportedAt || new Date().toISOString() }));
    const spentKnown = W.redemptions.reduce((a, r) => a + r.price, 0);
    if ((+w.totalSpent || 0) > spentKnown) W.redemptions.push({ id: 'm-prev', itemId: null, name: 'Canjes anteriores', price: +w.totalSpent - spentKnown, date: p.exportedAt || new Date().toISOString() });
    if (Array.isArray(w.tx)) W.log = w.tx.map(t => ({ id: t.id, date: t.date, type: t.type, detail: t.detail, amount: +t.amount || 0, balance: +t.balance || 0 }));
    // Cine
    if (p.cinema) {
      T.cinema = { enabled: !!p.cinema.enabled, sound: p.cinema.sound !== false, seconds: Math.max(10, Math.min(15, +p.cinema.seconds || 12)), seen: {} };
      for (const k of Object.keys(p.cinema.seen || {})) { const m = k.match(/^(\d{4}-\d{2}):(\d+):(\d+)$/); if (m) T.cinema.seen[`${m[1]}-${pad(m[2])}:${m[3]}`] = true; }
    }
    T.migratedFrom = { version: p.version || 3, month: ym, exportedAt: p.exportedAt || null, expectedBalance: w.balance ?? null };
    return T;
  }

  /* ---------- Respaldo ---------- */
  function exportPayload() { return { app: 'goku-tracker', schema: 4, exportedAt: new Date().toISOString(), state: S }; }
  function parseBackup(text) {
    const p = JSON.parse(String(text).replace(/^﻿/, '').trim(), (k, v) => { if (k === '__proto__' || k === 'constructor' || k === 'prototype') throw Error('El archivo contiene un campo no permitido.'); return v; });
    if (p && p.app === 'goku-tracker' && p.schema === 4 && p.state) return { kind: 'v4', state: normalize(p.state) };
    if (p && p.schema === 4 && p.days && !Array.isArray(p.days)) return { kind: 'v4', state: normalize(p) };
    if (p && Array.isArray(p.days) && p.month) return { kind: 'v3', state: migrateV3(p), month: p.month };
    throw Error('No reconozco este archivo. Usa un respaldo del tracker (noviembre 2026) o uno exportado por esta app.');
  }
  /* v3 sobre datos existentes: reemplaza ese mes y conserva los otros meses y el historial de desafíos */
  function mergeV3(T, month) {
    const keep = Object.fromEntries(Object.entries(S.days).filter(([iso]) => !iso.startsWith(month) && !(T.baseline && iso <= T.baseline.date)));
    const out = { ...T, days: { ...T.days, ...keep }, challenge: S.challenge, podcasts: S.podcasts, quest: S.quest };
    out.habits = [...T.habits, ...S.habits.filter(h => !T.habits.some(x => x.id === h.id))];
    return out;
  }
  function applyState(next) {
    const prev = storage.get(KEY);
    if (prev) storage.set(SAFETY_KEY, prev);
    S = normalize(next);
    return save();
  }
  const safetyCopy = () => { const r = storage.get(SAFETY_KEY); try { return r ? JSON.parse(r) : null; } catch (e) { return null; } };
  function describe(st) {
    const dates = Object.keys(st.days).sort();
    let full = 0; for (const d of dates) full += Object.keys(st.days[d].done || {}).length;
    return { from: dates[0] || null, to: dates.at(-1) || null, days: dates.length, full, months: [...new Set(dates.map(D.ym))] };
  }

  const Core = {
    D, LEVELS, MAX_LEVEL, DEFAULT_RATE, WEEK_BONUS, KEY,
    get S() { return S; }, load, save, onSave: f => listeners.push(f), hasData, blankState, normalize,
    habit, activeHabits, visibleHabits, isActive, rec, isDone, subOf, setDone, toggleSub, xp, level, fullCount, fmtXP, defaultSubDefs,
    dataDates, monthRange, cumulativeXP, cumLevel, monthSummary, streakSeries, bestRaw,
    weekMission, setWeek, weekStatus,
    monthCfg, rateOf, monthSources, monthEconomy, walletTotals, mutate, redeem, logMove,
    recordChallenge, challengeDoneToday,
    questBonus, migrateV3, parseBackup, mergeV3, applyState, safetyCopy, exportPayload, describe,
    _setState: x => { S = x; }
  };
  G.Core = Core;
  if (typeof module !== 'undefined') module.exports = Core;
})(typeof window !== 'undefined' ? window : globalThis);
