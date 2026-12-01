/* Módulos 2 y 3: desafío matutino (quiz) + podcast con transcripción sincronizada */
(function () {
  'use strict';
  const C = window.Core, D = C.D, UI = window.UI, esc = UI.esc;
  const Q = window.QUESTIONS || [], P = window.PODCASTS || [], T = window.TOPICS || {};
  const $ = id => document.getElementById(id);
  const W = { pod: P[0]?.id, run: null, autoPlay: false, ringing: false, level: 'hard' };
  const LEVELS = { easy: ['Fácil', 'Tiene botón «Salir»: puedes apagar la alarma, pero no se marca el hábito.'], hard: ['Difícil', 'No se apaga hasta responder todas las preguntas, bien o mal. Las falladas quedan en tu registro.'], veryhard: ['Muy difícil', 'No se apaga hasta acertar todas: las que falles vuelven al final de la fila.'] };
  const strict = () => W.ringing && W.level !== 'easy';
  const requeueOnMiss = () => !W.ringing || W.level !== 'hard';

  /* ---------- Selección de preguntas: prioriza las no vistas y las falladas ---------- */
  function pickQuestions(topic, n) {
    const pool = Q.filter(q => topic === 'mixto' || q.topic === topic);
    const st = C.S.challenge.qstats, pr = id => (window.EQ && window.EQ.priority ? window.EQ.priority(id) : 0);
    const score = q => { const s = st[q.id]; let v; if (!s || !s.seen) v = -1 + Math.random() * .5; else v = s.correct / s.seen + Math.random() * .6 + (s.last === D.today() ? 1 : 0); return v - pr(q.id) * 0.5; };
    const sorted = pool.map(q => [score(q), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    let chosen = sorted.slice(0, n);
    if (topic === 'mixto') { // reparte entre temas
      const by = {}; sorted.forEach(q => (by[q.topic] = by[q.topic] || []).push(q));
      const keys = Object.keys(by); chosen = [];
      for (let i = 0; chosen.length < Math.min(n, pool.length); i++) { const k = keys[i % keys.length]; const q = by[k].shift(); if (q) chosen.push(q); }
    }
    return chosen.map(q => { const order = q.options.map((_, i) => i).sort(() => Math.random() - .5); return { ...q, opts: order.map(i => q.options[i]), ans: order.indexOf(q.a) }; }).sort(() => Math.random() - .5);
  }

  function start(opts) {
    opts = opts || {};
    const cfg = C.S.challenge, qs = pickQuestions(cfg.topic, cfg.count);
    if (!qs.length) { UI.toast('No hay preguntas para ese tema'); return; }
    W.ringing = !!opts.alarm; W.level = C.S.challenge.alarmLevel || 'hard';
    W.run = { qs, queue: qs.map((_, i) => i), first: {}, answered: null, startedAt: Date.now(), total: qs.length, misses: 0, test: !!opts.test };
    if (W.ringing && window.Native) window.Native.quiet(true); // baja el volumen mientras respondes
    $('quiz').hidden = false; document.body.style.overflow = 'hidden';
    renderQuiz();
  }
  function renderQuiz() {
    const R = W.run, box = $('quiz'); if (!R) return;
    if (!R.queue.length) return finish();
    const q = R.qs[R.queue[0]], doneCount = R.total - new Set(R.queue).size;
    const letters = ['A', 'B', 'C', 'D', 'E'];
    const a = R.answered;
    box.innerHTML = `<div class="quiz-in">
      <div class="quiz-top"><span>⛏️ DESAFÍO MATUTINO · ${esc(T[q.topic] || '').toUpperCase()}</span>${strict() && !R.test ? '<span class="pill red" style="white-space:nowrap">⏰ Sonando</span>' : '<button class="btn sm ghost" data-q="quit">' + (W.ringing && !R.test ? 'Apagar y salir' : 'Salir') + '</button>'}</div>
      <div class="qprog"><div style="width:${doneCount / R.total * 100}%"></div></div>
      <div class="small muted">${doneCount} de ${R.total} ${requeueOnMiss() ? 'correctas' : 'respondidas'}${R.misses && requeueOnMiss() ? ` · ${R.misses} para repetir` : ''}</div>
      <div class="qcard"><div class="qtag">${q.type === 'concept' ? 'Concepto' : q.type === 'vocab' ? 'Vocabulario' : 'Gramática'} · Podcast ${(P.find(p => p.id === q.podcast) || {}).n || ''}</div><div class="qt">${esc(q.q)}</div></div>
      <div class="opts">${q.opts.map((o, i) => `<button class="opt${a ? (i === q.ans ? ' ok' : i === a.pick ? ' bad' : '') : ''}" data-q="ans" data-i="${i}" ${a ? 'disabled' : ''}><b>${letters[i]}</b><span>${esc(o)}</span></button>`).join('')}</div>
      ${a ? `<div class="feedback ${a.ok ? 'ok' : 'bad'}"><b>${a.ok ? '¡Correcto!' : requeueOnMiss() ? 'Casi. Esta vuelve al final de la fila.' : 'Incorrecta (queda en tu registro). La correcta está en verde.'}</b><br>${esc(q.explain)}</div><button class="btn primary" style="min-height:52px;font-size:15px" data-q="next">${R.queue.length === 1 && (a.ok || !requeueOnMiss()) ? 'Terminar y escuchar el podcast ▶' : 'Siguiente →'}</button>` : ''}
    </div>`;
  }
  function answer(i) {
    const R = W.run, idx = R.queue[0], q = R.qs[idx], ok = i === q.ans;
    if (!(q.id in R.first)) R.first[q.id] = ok;
    R.answered = { pick: i, ok };
    renderQuiz();
  }
  function next() {
    const R = W.run, idx = R.queue.shift();
    if (!R.answered.ok) { R.misses++; if (requeueOnMiss()) R.queue.push(idx); } // modo Difícil: basta responder (bien o mal)
    R.answered = null;
    if (!R.queue.length) return finish();
    renderQuiz();
  }
  function quit() {
    if (W.run && W.run.test) { endRing(); closeQuiz(); UI.render(); return; }
    if (!confirm('¿Salir del desafío? No se marcará el hábito de hoy.')) return;
    const R = W.run; if (R) { C.recordChallenge({ topic: C.S.challenge.topic, count: R.total, correctFirst: Object.values(R.first).filter(Boolean).length, completed: false, answers: R.first, level: W.ringing ? W.level : undefined }); C.save(); }
    endRing(); closeQuiz(); UI.render();
  }
  function endRing() { if (W.ringing && window.Native) window.Native.stop(); W.ringing = false; }
  function closeQuiz() { W.run = null; $('quiz').hidden = true; $('quiz').innerHTML = ''; document.body.style.overflow = ''; }
  function finish() {
    const R = W.run, cfg = C.S.challenge, today = D.today();
    const correct = Object.values(R.first).filter(Boolean).length;
    if (R.test) { endRing(); closeQuiz(); UI.render(); UI.toast('Prueba completada ✓ La alarma funciona. No se registró nada.'); return; }
    const lvl = W.ringing ? W.level : undefined;
    if (window.EQ && window.EQ.noteBatch) window.EQ.noteBatch(R.first);
    endRing();
    C.recordChallenge({ topic: cfg.topic, count: R.total, correctFirst: correct, completed: true, seconds: Math.round((Date.now() - R.startedAt) / 1000), answers: R.first, level: lvl, wrong: Object.entries(R.first).filter(([, ok]) => !ok).map(([id]) => id) });
    closeQuiz();
    const hid = C.habit(cfg.markHabit) && C.isActive(C.habit(cfg.markHabit), today) ? cfg.markHabit : null;
    const pod = podcastFor(cfg.topic);
    W.pod = pod?.id; W.autoPlay = !!cfg.autoplay;
    UI.V.tab = 'challenge';
    UI.show('challenge');
    if (hid && !C.isDone(today, hid)) UI.commit(today, () => C.setDone(today, hid, true), { label: 'Desafío matutino completado', video: false });
    else C.save();
    UI.toast(`Desafío completado · ${correct}/${R.total} a la primera${hid ? ' · hábito marcado' : ''}`);
    if (W.autoPlay) { const au = $('podAudio'); if (au) au.play().catch(() => UI.toast('Toca ▶ para escuchar el podcast')); }
    setTimeout(() => $('playerCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }
  function podcastFor(topic) {
    const st = C.S.podcasts;
    if (C.S.challenge.podPick === 'topic') {
      const direct = P.find(p => p.topic === topic); if (direct) return direct;
      return [...P].sort((a, b) => D.cmp(st[a.id]?.last || '', st[b.id]?.last || ''))[0];
    }
    // Al azar, evitando repetir el último que escuchaste
    const lastId = [...P].sort((a, b) => D.cmp(st[b.id]?.last || '', st[a.id]?.last || ''))[0]?.id;
    const pool = P.length > 1 ? P.filter(p => p.id !== lastId || !st[p.id]?.last) : P;
    return pool[Math.floor(Math.random() * pool.length)] || P[0];
  }

  /* ---------- Transcripción: oraciones con tiempo proporcional al largo ---------- */
  function segments(p) {
    const out = []; let chars = 0;
    p.paragraphs.forEach(([spk, text], pi) => {
      const parts = text.match(/[^.!?]+[.!?]+["”]?\s*|[^.!?]+$/g) || [text];
      parts.forEach(s => { const t = s.trim(); if (!t) return; out.push({ pi, spk, t, c0: chars }); chars += t.length + 2; });
    });
    out.forEach(s => { s.c1 = s.c0 + s.t.length + 2; s.f0 = s.c0 / chars; s.f1 = s.c1 / chars; });
    return out;
  }

  function render() {
    const S = C.S, cfg = S.challenge, done = C.challengeDoneToday(), today = D.today();
    const hist = S.challenge.history, lastDone = hist.filter(h => h.completed);
    let streak = 0; for (let d = done ? today : D.addDays(today, -1); lastDone.some(h => h.date === d); d = D.addDays(d, -1)) streak++;
    const pod = P.find(p => p.id === W.pod) || P[0];
    const segs = pod ? segments(pod) : [];
    const acc = Object.keys(T).filter(k => k !== 'mixto').map(k => { const ids = Q.filter(q => q.topic === k).map(q => q.id); let s = 0, c = 0; ids.forEach(id => { const x = cfg.qstats[id]; if (x) { s += x.seen; c += x.correct; } }); return { k, s, c, n: ids.length }; });
    $('pane-challenge').innerHTML = `<div class="pane-head"><div class="kicker">MÓDULOS 2 Y 3 · INGLÉS TÉCNICO</div><h2>Desafío matutino de metalurgia</h2></div>
    <section class="ch-hero">
      <div class="between"><div><div class="eyebrow" style="color:#8ac5ff">${done ? 'Hoy ya cumpliste' : 'Pendiente hoy'}</div><div class="big">${done ? '✅ Listo' : '⛏️ ' + cfg.count + ' preguntas'}</div><div class="desc">${esc(T[cfg.topic])} · al terminar se marca «${esc(C.habit(cfg.markHabit)?.name || '—')}» y ${cfg.autoplay ? 'suena el podcast' : 'queda listo el podcast'}.</div></div><span class="pill blue">🔥 ${streak} día${streak === 1 ? '' : 's'} seguidos</span></div>
      <div class="actions"><button class="btn primary" style="min-height:52px;font-size:15px" data-c="start">${done ? 'Repetir desafío' : 'Comenzar desafío'}</button></div>
      <div class="desc">Si fallas una pregunta, vuelve al final de la fila: terminas cuando aciertas todas.</div>
    </section>
    <section>
      <h2>Configuración</h2>
      <div style="margin-top:10px" class="field">Cantidad de preguntas</div>
      <div class="chips" style="margin:6px 0 12px">${[3, 5, 10].map(n => `<button class="chip-btn${cfg.count === n ? ' on' : ''}" data-c="count" data-v="${n}">${n}</button>`).join('')}</div>
      <div class="field">Tema</div>
      <div class="chips" style="margin:6px 0 12px">${Object.entries(T).map(([k, v]) => `<button class="chip-btn${cfg.topic === k ? ' on' : ''}" data-c="topic" data-v="${k}">${esc(v)} · ${k === 'mixto' ? Q.length : Q.filter(q => q.topic === k).length}</button>`).join('')}</div>
      <div class="grid2">
        <label class="field">Hábito que se marca<select class="input" data-c="habit">${C.visibleHabits().map(h => `<option value="${h.id}" ${h.id === cfg.markHabit ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}</select></label>
        <label class="field">Hora de la alarma<input class="input" type="time" data-c="time" value="${esc(cfg.alarmTime)}"></label>
      </div>
      <div class="chips" style="margin-top:10px">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => `<button class="chip-btn${cfg.alarmDays.includes(i) ? ' on' : ''}" data-c="aday" data-v="${i}">${d}</button>`).join('')}</div>
      <label class="toggle" style="margin-top:12px"><input type="checkbox" data-c="autoplay" ${cfg.autoplay ? 'checked' : ''}> Reproducir el podcast automáticamente al terminar</label>
      <div class="field" style="margin-top:12px">Podcast que suena al terminar</div>
      <div class="chips" style="margin:6px 0 4px">${[['random', 'Al azar'], ['topic', 'El del tema']].map(([k, l]) => `<button class="chip-btn${(cfg.podPick || 'random') === k ? ' on' : ''}" data-c="podpick" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="field" style="margin-top:14px">Dificultad de la alarma</div>
      <div class="chips" style="margin:6px 0 4px">${Object.entries(LEVELS).map(([k, [l]]) => `<button class="chip-btn${(cfg.alarmLevel || 'hard') === k ? ' on' : ''}" data-c="alevel" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="tiny muted">${esc(LEVELS[cfg.alarmLevel || 'hard'][1])}</div>
      <div id="alarmBox" style="margin-top:12px"></div>
    </section>
    ${pod ? `<section class="player" id="playerCard">
      <div class="pod-list">${P.map(p => `<button class="pod${p.id === pod.id ? ' on' : ''}" data-c="pod" data-v="${p.id}"><div class="pn">PODCAST ${p.n}</div><div class="pt">${esc(p.title)}</div><div class="tiny muted">${esc(p.es)}${S.podcasts[p.id]?.plays ? ` · ✓ ${S.podcasts[p.id].plays}` : ''}</div></button>`).join('')}</div>
      <audio id="podAudio" controls preload="metadata" src="${esc(pod.audio)}"></audio>
      <div id="podMissing" class="warnbox" hidden>No encuentro el audio <b>${esc(pod.audio)}</b>. Descárgalo desde tu página de Notion y cópialo en esa carpeta con ese nombre exacto. La transcripción funciona igual.</div>
      <div class="row" style="margin-bottom:10px">${[0.75, 1, 1.25].map(r => `<button class="chip-btn${r === 1 ? ' on' : ''}" data-c="rate" data-v="${r}">${r}×</button>`).join('')}<span class="tiny muted" style="margin-left:auto">Toca una frase para saltar a ella</span></div>
      <div class="transcript" id="transcript">${pod.paragraphs.map((_, pi) => `<p><span class="spk">${segs.find(s => s.pi === pi)?.spk === 'A' ? 'HOST A' : 'HOST B'}</span>${segs.map((s, i) => s.pi === pi ? `<span class="seg" data-c="seek" data-v="${i}">${esc(s.t)}</span> ` : '').join('')}</p>`).join('')}</div>
      ${pod.note ? `<div class="warnbox" style="margin-top:10px">${esc(pod.note)}</div>` : ''}
      <details style="margin-top:12px"><summary class="small" style="cursor:pointer;color:#e0ccff;font-weight:700">📘 Vocabulario del podcast (${pod.vocab.length})</summary><div class="vocab">${pod.vocab.map(([en, es]) => `<div><b>${esc(en)}</b>${esc(es)}</div>`).join('')}</div></details>
    </section>` : ''}
    ${(() => { const bad = Q.map(q => ({ q, s: cfg.qstats[q.id] })).filter(x => x.s && x.s.seen > x.s.correct).sort((a, b) => (b.s.seen - b.s.correct) - (a.s.seen - a.s.correct)).slice(0, 8);
      return bad.length ? `<section><h2>Registro de falladas</h2><div class="tiny muted" style="margin:4px 0 8px">Las que más fallas; el desafío las prioriza.</div><div class="tx"><table><thead><tr><th>Pregunta</th><th>Fallos</th></tr></thead><tbody>${bad.map(x => `<tr><td>${esc(x.q.q)}</td><td>${x.s.seen - x.s.correct}/${x.s.seen}</td></tr>`).join('')}</tbody></table></div></section>` : ''; })()}
    <section><h2>Tu avance</h2>
      <div class="cards" style="margin-top:10px;margin-bottom:8px">${acc.map(a => `<div class="kpi"><div class="k">${esc(T[a.k])}</div><div class="v">${a.s ? Math.round(a.c / a.s * 100) + '%' : '—'}</div><div class="s">${a.s} respuestas · ${a.n} preguntas</div></div>`).join('')}<div class="kpi"><div class="k">Desafíos completos</div><div class="v">${lastDone.length}</div></div></div>
      <div class="tx"><table><thead><tr><th>Fecha</th><th>Tema</th><th>A la primera</th><th>Estado</th></tr></thead><tbody>${hist.slice(0, 20).map(h => `<tr><td>${D.short(h.date)}</td><td>${esc(T[h.topic] || h.topic)}${h.level ? ' · ⏰' + esc((LEVELS[h.level] || [''])[0]) : ''}</td><td>${h.correctFirst}/${h.count}</td><td>${h.completed ? '✅' : '—'}</td></tr>`).join('') || '<tr><td colspan="4">Aún no hay desafíos.</td></tr>'}</tbody></table></div>
    </section>`;
    bindPlayer(pod, segs);
    renderAlarmBox();
  }

  /* ---------- Alarma nativa (solo en la app instalada) ---------- */
  async function renderAlarmBox() {
    const box = $('alarmBox'); if (!box) return;
    const N = window.Native, cfg = C.S.challenge;
    if (!N || !N.isNative) { box.innerHTML = '<div class="warnbox">⏰ La alarma real funciona solo en la app instalada (APK). En el navegador la hora y los días quedan guardados.<div class="tiny muted" style="margin-top:8px">Diagnóstico: ' + esc(N ? N.diag() : 'native.js no cargó') + '</div></div>'; return; }
    const st = (await N.status()) || {};
    if (!$('alarmBox')) return;
    const ok = v => v ? '<span class="pill green">OK</span>' : '<span class="pill red">Falta</span>';
    const next = st.next > 0 ? new Date(st.next).toLocaleString('es-CL', { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null;
    const xiaomi = /xiaomi|redmi|poco/i.test(st.manufacturer || '');
    box.innerHTML = `<div class="warnbox" style="border-color:#3a6;background:rgba(40,120,70,.12)">
      <label class="toggle"><input type="checkbox" data-c="alarmOn" ${cfg.alarmOn ? 'checked' : ''}> <b>⏰ Alarma con desafío activada</b></label>
      <div class="small" style="margin-top:6px">${cfg.alarmOn ? (next ? 'Próxima: <b>' + esc(next) + '</b>' : 'Elige al menos un día.') : 'Apagada: no sonará.'}</div>
      <div class="small" style="margin-top:10px"><b>Permisos para que suene con la pantalla bloqueada</b></div>
      <div class="between" style="margin-top:6px"><span class="small">Notificaciones ${ok(st.notifications)}</span><button class="btn sm blue" data-c="perm" data-v="notifications">Ajustar</button></div>
      <div class="between" style="margin-top:6px"><span class="small">Pantalla completa sobre el bloqueo ${ok(st.fullScreen)}</span><button class="btn sm blue" data-c="perm" data-v="fullscreen">Ajustar</button></div>
      <div class="between" style="margin-top:6px"><span class="small">Sin restricción de batería ${ok(st.battery)}</span><button class="btn sm blue" data-c="perm" data-v="battery">Ajustar</button></div>
      ${xiaomi ? '<div class="between" style="margin-top:6px"><span class="small">Inicio automático (Xiaomi)</span><button class="btn sm blue" data-c="perm" data-v="autostart">Abrir</button></div>' : ''}
      <div class="actions" style="margin-top:12px"><button class="btn blue" data-c="alarmtest">🔔 Probar alarma en 1 minuto</button></div>
      <div class="tiny muted" style="margin-top:6px">Para la prueba: bloquea el teléfono y espera. Debe sonar, encender la pantalla y pedirte el desafío. La prueba no registra nada.</div>
    </div>`;
  }
  const syncAlarm = () => { if (window.Native && window.Native.isNative) window.Native.sync(C.S.challenge).then(() => renderAlarmBox()); };
  async function onRing(test) {
    if (W.run) { if (!W.ringing) { W.ringing = true; W.level = C.S.challenge.alarmLevel || 'hard'; W.run.test = !!test; renderQuiz(); window.Native && window.Native.quiet(true); } return; } // el quiz ya estaba abierto: ahora no se puede salir
    if (!test && C.challengeDoneToday()) { window.Native.stop(); UI.toast('Ya hiciste el desafío de hoy ✓'); return; }
    UI.V.tab = 'challenge'; UI.show('challenge');
    start({ alarm: true, test: !!test });
  }

  function bindPlayer(pod, segs) {
    const au = $('podAudio'); if (!au) return;
    let cur = -1, bounds = null;
    const els = [...document.querySelectorAll('#transcript .seg')];
    const calc = () => { if (isFinite(au.duration) && au.duration > 0) bounds = segs.map(s => [s.f0 * au.duration, s.f1 * au.duration]); };
    au.addEventListener('loadedmetadata', () => { calc(); const pos = C.S.podcasts[pod.id]?.pos; if (pos && pos < au.duration - 5) au.currentTime = pos; });
    au.addEventListener('error', () => { $('podMissing').hidden = false; UI.toast('No encuentro el audio de este podcast'); });
    au.addEventListener('timeupdate', () => {
      if (!bounds) calc(); if (!bounds) return;
      const t = au.currentTime, i = bounds.findIndex(b => t < b[1]);
      if (i !== cur) {
        cur = i; els.forEach((e, k) => { e.classList.toggle('now', k === i); e.classList.toggle('past', k < i); });
        const el = els[i], box = $('transcript');
        if (el && box) { const top = el.offsetTop - box.offsetTop - box.clientHeight / 3; box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
      }
      if (Math.floor(t) % 5 === 0) { (C.S.podcasts[pod.id] = C.S.podcasts[pod.id] || { plays: 0 }).pos = t; }
    });
    au.addEventListener('play', () => { const r = (C.S.podcasts[pod.id] = C.S.podcasts[pod.id] || { plays: 0 }); r.last = new Date().toISOString(); C.save(); });
    au.addEventListener('ended', () => { const r = (C.S.podcasts[pod.id] = C.S.podcasts[pod.id] || { plays: 0 }); r.plays = (r.plays || 0) + 1; r.pos = 0; C.save(); UI.toast('Podcast terminado ✓'); });
    au.addEventListener('pause', () => C.save());
    W.seek = i => { if (!bounds) calc(); if (bounds) { au.currentTime = bounds[i][0] + .01; au.play().catch(() => { }); } };
  }

  function onClick(e) {
    const el = e.target.closest('[data-c]'); if (!el || el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
    const c = el.dataset.c, cfg = C.S.challenge, v = el.dataset.v;
    if (c === 'start') return start();
    if (c === 'count') { cfg.count = +v; C.save(); render(); }
    if (c === 'topic') { cfg.topic = v; C.save(); render(); }
    if (c === 'aday') { const i = +v; cfg.alarmDays = cfg.alarmDays.includes(i) ? cfg.alarmDays.filter(x => x !== i) : [...cfg.alarmDays, i].sort(); C.save(); render(); syncAlarm(); }
    if (c === 'pod') { W.pod = v; render(); }
    if (c === 'alevel') { cfg.alarmLevel = v; C.save(); render(); syncAlarm(); return; }
    if (c === 'podpick') { cfg.podPick = v; C.save(); render(); }
    if (c === 'perm') { window.Native && window.Native.openSettings(v); return; }
    if (c === 'alarmtest') { window.Native && window.Native.test(60).then(() => UI.toast('Listo: sonará en 1 minuto. Bloquea el teléfono.')); return; }
    if (c === 'rate') { const au = $('podAudio'); if (au) au.playbackRate = +v; document.querySelectorAll('[data-c=rate]').forEach(b => b.classList.toggle('on', b === el)); }
    if (c === 'seek') W.seek?.(+v);
  }
  function onChange(e) {
    const el = e.target, c = el.dataset.c, cfg = C.S.challenge; if (!c) return;
    if (c === 'habit') cfg.markHabit = el.value;
    if (c === 'time') cfg.alarmTime = el.value;
    if (c === 'autoplay') cfg.autoplay = el.checked;
    if (c === 'alarmOn') {
      cfg.alarmOn = el.checked; C.save();
      const N = window.Native;
      if (N && el.checked) N.requestNotifications().then(() => syncAlarm()); else syncAlarm();
      render(); return;
    }
    C.save(); render();
    if (c === 'time') syncAlarm();
  }
  function onQuiz(e) {
    const b = e.target.closest('[data-q]'); if (!b) return;
    if (b.dataset.q === 'ans') answer(+b.dataset.i);
    if (b.dataset.q === 'next') next();
    if (b.dataset.q === 'quit') quit();
  }
  function init() {
    $('pane-challenge').addEventListener('click', onClick);
    $('pane-challenge').addEventListener('change', onChange);
    $('quiz').addEventListener('click', onQuiz);
  }
  window.Challenge = { init, render, start, pickQuestions, segments, onRing, refreshAlarm: renderAlarmBox };
})();
