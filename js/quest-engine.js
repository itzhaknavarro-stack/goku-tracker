/* English Quest · motor: banco unificado, repaso espaciado, selección, evaluación y pistas.
   No toca el DOM: se puede probar en Node. */
(function (G) {
  'use strict';
  const EQ = G.EQ = G.EQ || {};
  const C = G.Core, D = C && C.D;
  const TOPIC = { 1: 'flotacion', 2: 'wemco', 3: 'conminucion' };
  const RETIRED = ['f03']; // el «aumento de 16 veces» no es una consecuencia universal: se retira de la alarma
  const OLD_K = { f01: ['air bubbles'], f02: ['bubble surface area'], f04: ['lack', 'inertia', 'collide with', 'fine particles'], f05: ['coarse particles', 'get knocked off', 'turbulence'], f06: ['collector dosage', 'the fix'], f07: ['arrange in a series'], f08: ['plug flow', 'arrange in a series'], f09: ['froth flotation'], f10: ['as … as possible', 'water repellent'], f11: ['often', 'the fix'], f12: ['stick well', 'stick'], f13: ['get knocked off', 'turbulence'], w01: ['without', 'external air blower'], w02: ['rotor', 'whirlpool / vortex'], w03: ['low-pressure region'], w04: ['standpipe', 'air inlet'], w05: ['pressure difference', 'draws air into'], w06: ['disperser', 'surrounding'], w07: ['stationary part'], w08: ['draws air into'], w09: ['whirlpool / vortex'], w10: ['as clear as possible'], w11: ['gets drawn into'], w12: ['standpipe', 'disperser'], c01: ['run-of-mine material / ROM material', 'raw rock'], c02: ['stage', 'crushing', 'grinding'], c03: ['crushing'], c04: ['grinding', 'grinding mill'], c05: ['product', 'becomes', 'the next stage'], c06: ['passes through a screen', 'particle size'], c07: ['reduction ratio'], c08: ['reduction ratio'], c10: ['work index', 'resistance to breaking'], c11: ['much smaller', 'work index'], c12: ['leaching', 'flotation', 'downstream'], c14: ['just enough', 'downstream'] };
  const STATUSES = ['Nueva', 'En práctica', 'Reconocida', 'Usada en ejercicio guiado', 'Producción autoevaluada', 'Pendiente de repaso'];
  const INTERVALS = [0, 1, 3, 7, 16];
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”"]/g, '').replace(/[.,;:!?¿¡()]/g, ' ').replace(/\s+/g, ' ').trim();

  /* ---------- Ensamblado: desafíos nuevos + los 39 originales de la alarma ---------- */
  function finalize() {
    if (EQ.all) return EQ.all;
    const all = EQ.bank.map(c => ({ ...c, k: c.k || [], ok: c.ok || [], ad: !!c.ad, daily: !!c.daily }));
    const old = (G.QUESTIONS || []).filter(q => !RETIRED.includes(q.id) && !all.some(c => c.id === q.id));
    old.forEach(q => all.push({ id: q.id, p: +String(q.podcast).replace('p', ''), t: /^Choose the correct/i.test(q.q) ? 'fix' : 'mc', d: q.type === 'grammar' ? 2 : 2, k: OLD_K[q.id] || [], q: q.q, o: q.options, a: q.a, ok: [], tr: '', x: q.explain, c: '', ad: false, daily: false, old: true }));
    EQ.all = all;
    EQ.byId = Object.fromEntries(all.map(c => [c.id, c]));
    EQ.lexByKey = Object.fromEntries((EQ.lex || []).map(e => [e.key + '|' + e.pod, e]));
    EQ.lexKeys = [...new Set((EQ.lex || []).map(e => e.key))];
    EQ.byTarget = {};
    all.forEach(c => c.k.forEach(k => (EQ.byTarget[k] = EQ.byTarget[k] || []).push(c)));
    // La alarma usa los mismos desafíos de alternativas: se agregan a window.QUESTIONS (sin repetir ids)
    const Qs = G.QUESTIONS = G.QUESTIONS || [];
    for (let i = Qs.length - 1; i >= 0; i--) if (RETIRED.includes(Qs[i].id)) Qs.splice(i, 1);
    all.filter(c => !c.old && (c.t === 'mc' || c.t === 'fix')).forEach(c => Qs.push({ id: c.id, topic: TOPIC[c.p], podcast: 'p' + c.p, type: c.t === 'fix' ? 'grammar' : (c.daily ? 'vocab' : 'concept'), q: c.q, options: c.o, a: c.a, explain: c.x }));
    return all;
  }

  /* ---------- Estado ---------- */
  function Q() {
    const S = C.S, b = { xp: 0, dayXp: {}, medals: [], final: false, beaten: {}, ch: {}, taller: {}, settings: { timer: 40, markHabit: true }, sessions: 0 };
    S.quest = S.quest || {};
    for (const k of Object.keys(b)) if (S.quest[k] === undefined) S.quest[k] = b[k];
    S.quest.settings = { ...b.settings, ...S.quest.settings };
    return S.quest;
  }
  function rec(id) { const q = Q(); return q.ch[id] || (q.ch[id] = { n: 0, ok: 0, hint: 0, types: {}, auto: {}, box: 0, due: null, last: null, miss: false }); }

  /* Registra el resultado de un desafío (una sola vez por intento) */
  function note(id, ok, o) {
    o = o || {};
    const r = rec(id), ch = EQ.byId && EQ.byId[id], today = D.today();
    r.n++; if (ok) r.ok++; if (o.hinted) r.hint++; r.last = today;
    if (ch) r.types[ch.t] = (r.types[ch.t] || 0) + 1;
    if (ok) {
      r.box = Math.min(4, r.box + 1); r.due = D.addDays(today, INTERVALS[r.box]); r.miss = false;
      if (!o.hinted && ch) r.auto[ch.t] = (r.auto[ch.t] || 0) + 1;
    } else { r.box = 0; r.due = today; r.miss = true; }
  }
  /* Lo que responde la alarma también alimenta el repaso (answers: id → acertó a la primera) */
  function noteBatch(answers) { for (const [id, ok] of Object.entries(answers || {})) if (EQ.byId && EQ.byId[id]) note(id, !!ok, {}); }

  /* Prioridad de repaso: más alto = antes. Errores sin resolver > vencidos > nuevos > resto */
  function priority(id) {
    const r = Q().ch[id];
    if (!r || !r.n) return 0.5;
    if (r.miss) return 3;
    if (r.due && r.due <= D.today()) return 1.5;
    return 0;
  }
  const missList = () => (EQ.all || []).filter(c => { const r = Q().ch[c.id]; return r && r.miss; });
  const dueList = () => (EQ.all || []).filter(c => { const r = Q().ch[c.id]; return r && r.n && !r.miss && r.due && r.due <= D.today(); });

  /* Estado de aprendizaje por palabra/estructura */
  function targetStats(key) {
    const q = Q(), list = (EQ.byTarget && EQ.byTarget[key]) || [], t = q.taller || {};
    let n = 0, ok = 0, hint = 0, miss = false, last = '', auto = { mc: 0, fix: 0, gap: 0, order: 0 }, taller = false; const types = new Set();
    list.forEach(c => {
      const r = q.ch[c.id]; if (!r) return;
      n += r.n; ok += r.ok; hint += r.hint; if (r.miss) miss = true; if (r.last && r.last > last) last = r.last;
      Object.keys(r.types || {}).forEach(x => types.add(x));
      Object.keys(r.auto || {}).forEach(x => { auto[x] = (auto[x] || 0) + r.auto[x]; });
    });
    (EQ.taller || []).forEach(p => { const a = t[p.id]; if (p.k.includes(key) && a && a.attempts && a.attempts.some(x => x.self === 'ok')) taller = true; });
    let status = 'Nueva';
    if (miss) status = 'Pendiente de repaso';
    else if (taller) status = 'Producción autoevaluada';
    else if (auto.gap + auto.order + auto.fix > 0) status = 'Usada en ejercicio guiado';
    else if (auto.mc > 0) status = 'Reconocida';
    else if (n > 0) status = 'En práctica';
    return { key, n, ok, hint, last, types: [...types], status, challenges: list.length };
  }

  /* ---------- Selección ---------- */
  function pickNext(pool, ctx) {
    ctx = ctx || {};
    const used = ctx.used || new Set();
    let cands = pool.filter(c => !used.has(c.id));
    if (!cands.length) cands = pool.slice();
    // Repaso de un error previo: otra oración o formato, después de varios desafíos
    if (ctx.reviews && ctx.reviews.length) {
      const due = ctx.reviews.find(r => ctx.turn >= r.after);
      if (due) {
        const over = cands.filter(c => c.id !== due.avoid && c.k.some(k => due.k.includes(k)));
        if (over.length) {
          ctx.reviews.splice(ctx.reviews.indexOf(due), 1);
          const diff = over.filter(c => c.t !== due.type);
          return rnd(diff.length ? diff : over);
        }
        if (!cands.length) cands = pool.slice();
      }
    }
    const want = Math.min(1, ctx.want || 0), focus = ctx.focus || [];
    const scored = cands.map(c => ({
      c,
      s: Math.random() + priority(c.id) + (focus.length && c.k.some(k => focus.includes(k)) ? 1.2 : 0) - Math.abs(c.d - (1 + 2 * want)) * 0.35 - (ctx.lastType && c.t === ctx.lastType ? 0.8 : 0)
    })).sort((a, b) => b.s - a.s);
    return scored[0].c;
  }
  function poolFor(zoneOrPod) {
    const all = EQ.all || [];
    if (zoneOrPod === 'mix' || zoneOrPod === 0) return all.filter(c => !c.old || true);
    return all.filter(c => c.p === zoneOrPod);
  }

  /* ---------- Presentación y evaluación ---------- */
  function makeView(c) {
    if (c.t === 'mc' || c.t === 'fix') {
      let opts = shuffle(c.o.map((t, i) => ({ t, c: i === c.a })));
      return { opts, hidden: [] };
    }
    if (c.t === 'order') {
      let chips = shuffle(c.w.map((t, i) => ({ t, i })));
      for (let n = 0; n < 6 && chips.every((x, i) => x.i === i); n++) chips = shuffle(chips);
      return { chips, picked: [] };
    }
    return { text: '' };
  }
  const canonical = c => c.t === 'order' ? c.w.join(' ') + '.' : c.t === 'gap' ? c.q.replace('___', c.ok[0]) : (c.o ? c.o[c.a] : '');
  function evaluate(c, view, input) {
    if (c.t === 'mc' || c.t === 'fix') {
      const i = +input, pick = view.opts[i];
      return { ok: !!(pick && pick.c), given: pick ? pick.t : '' };
    }
    if (c.t === 'gap') {
      const ans = norm(input);
      return { ok: ans.length > 0 && c.ok.some(x => norm(x) === ans), given: String(input || '').trim() };
    }
    if (c.t === 'order') {
      const sent = norm(input.join(' '));
      const valid = [c.w.join(' '), ...c.ok].map(norm);
      return { ok: valid.includes(sent), given: input.join(' ') };
    }
    return { ok: false, given: '' };
  }

  /* Pistas graduales: nivel 1 = tema; nivel 2 = ayuda concreta según el formato */
  function hintFor(c, view, level) {
    const tema = { 1: 'flotación por espuma', 2: 'celda WEMCO', 3: 'chancado y molienda' }[c.p];
    if (level <= 1) return 'Pista 1: piensa en el podcast ' + c.p + ' (' + tema + ').' + (c.t === 'gap' ? ' La respuesta tiene ' + Math.min(...c.ok.map(x => x.length)) + ' letras.' : '');
    if (c.t === 'mc' || c.t === 'fix') {
      const wrong = view.opts.map((o, i) => ({ o, i })).filter(x => !x.o.c && !view.hidden.includes(x.i));
      if (wrong.length > 1) { const x = rnd(wrong); view.hidden.push(x.i); return 'Pista 2: descarté una alternativa incorrecta.'; }
      return 'Ya solo quedan dos alternativas: lee con calma.';
    }
    if (c.t === 'gap') return 'Pista 2: empieza con «' + c.ok[0][0] + '».';
    if (c.t === 'order') return 'Pista 2: la oración empieza con «' + c.w[0] + '».';
    return '';
  }

  /* ---------- XP de inglés ---------- */
  function addXP(n) {
    const q = Q(), t = D.today();
    q.xp += n; q.dayXp[t] = (q.dayXp[t] || 0) + n;
  }

  Object.assign(EQ, { finalize, Q, rec, note, noteBatch, priority, missList, dueList, targetStats, pickNext, poolFor, makeView, evaluate, canonical, hintFor, addXP, norm, shuffle, STATUSES, TOPIC });
  try { finalize(); } catch (e) { console.error('EQ.finalize', e); }
  if (typeof module !== 'undefined') module.exports = EQ;
})(typeof window !== 'undefined' ? window : globalThis);
