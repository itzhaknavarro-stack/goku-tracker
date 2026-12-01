/* English Quest · pantalla, combate, práctica, repaso, diccionario, apunte y taller */
(function () {
  'use strict';
  const C = window.Core, D = C.D, UI = window.UI, EQ = window.EQ, esc = UI.esc;
  const $ = id => document.getElementById(id);
  const V = { view: 'home', dict: { q: '', pod: 0, cat: '', st: '' }, open: null, tid: null, practicePod: 0 };
  const POD = { 1: 'Flotación', 2: 'WEMCO', 3: 'Chancado y molienda', 0: 'Mezcla' };
  const ROLE = { trainer: 'Entrenador', boss: 'Jefe de zona', final: 'Jefe final' };
  const LET = ['A', 'B', 'C', 'D', 'E'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let F = null; // combate / práctica en curso

  const Qs = () => EQ.Q();
  const zoneOf = id => EQ.zones.find(z => z.id === id);
  const unlocked = z => Qs().medals.length >= z.need;
  const rivalOpen = r => {
    const z = zoneOf(r.zone); if (!unlocked(z)) return false;
    if (r.role === 'boss') return EQ.rivals.filter(x => x.zone === r.zone && x.role === 'trainer').every(x => Qs().beaten[x.id]);
    return true;
  };
  const dueCount = () => EQ.missList().length + EQ.dueList().length;

  /* ================= Pantalla principal ================= */
  function render() {
    const root = $('pane-quest'); if (!root) return;
    ({ home, zone: home, practice: viewPractice, dict: viewDict, taller: viewTaller, opts: viewOpts }[V.view] || home)(root);
  }
  const back = t => `<button class="btn sm ghost" data-qa="go" data-v="home">← English Quest</button>${t ? `<h2 style="margin:10px 0 4px">${t}</h2>` : ''}`;

  function home(root) {
    const q = Qs(), today = D.today(), tx = q.dayXp[today] || 0, bonus = Math.min(0.5, tx / 200);
    const due = dueCount();
    root.innerHTML = `<div class="pane-head"><div class="kicker">MÓDULO 4 · INGLÉS TÉCNICO</div><h2>English Quest</h2></div>
    <section class="qhero">
      <div class="between"><div><div class="eyebrow" style="color:#7ee0c0">Tu avance</div><div class="big">${Math.round(q.xp)} XP de inglés</div>
      <div class="small muted">Hoy ${tx} XP · aporta +${bonus.toFixed(2)} al nivel de Guerrero (tope 0,5 por día)</div></div>
      <div class="qmedals">${EQ.zones.slice(0, 3).map(z => `<span class="qm${q.medals.includes(z.id) ? ' on' : ''}" title="${esc(z.name)}">${q.medals.includes(z.id) ? '🏅' : '○'}</span>`).join('')}<span class="qm${q.final ? ' on' : ''}" title="Jefe final">${q.final ? '👑' : '○'}</span></div></div>
    </section>
    <div class="qgrid">
      <button class="btn blue" data-qa="go" data-v="practice">🎯 Práctica</button>
      <button class="btn blue" data-qa="review" ${due ? '' : 'disabled'}>🔁 Repaso${due ? ` (${due})` : ''}</button>
      <button class="btn" data-qa="go" data-v="dict">📖 Diccionario</button>
      <button class="btn" data-qa="apunte" data-p="0">📝 Apunte</button>
      <button class="btn" data-qa="go" data-v="taller">✍️ Taller</button>
      <button class="btn" data-qa="go" data-v="opts">⚙️ Opciones</button>
    </div>
    ${EQ.zones.map(zoneCard).join('')}
    <p class="tiny muted" style="text-align:center">Las preguntas son las mismas de la alarma. Lo que fallas aquí vuelve a salir en repaso y en tu desafío matutino.</p>`;
  }
  function zoneCard(z) {
    const q = Qs(), open = unlocked(z), rs = EQ.rivals.filter(r => r.zone === z.id);
    return `<section class="qzone${open ? '' : ' lock'}" style="--c1:${z.c1};--c2:${z.c2}">
      <div class="between"><div><div class="qz-t">${z.icon} ${esc(z.name)}</div><div class="small muted">${esc(z.desc)}</div></div>
      ${open ? (q.medals.includes(z.id) ? '<span class="pill gold">🏅 Medalla</span>' : '') : `<span class="pill">🔒 ${z.need} medalla${z.need > 1 ? 's' : ''}</span>`}</div>
      <div class="qrivals">${rs.map(r => {
        const b = q.beaten[r.id], ok = rivalOpen(r);
        return `<div class="qr${ok ? '' : ' off'}"><span class="qr-i">${r.icon}</span><div class="qr-b"><b>${esc(r.name)}</b> <span class="tiny muted">${ROLE[r.role]} · resistencia ${r.hp}${b ? ` · vencido ×${b}` : ''}</span><div class="tiny muted">${esc(r.spec)}</div></div>
        <button class="btn sm ${ok ? 'primary' : ''}" data-qa="fight" data-r="${r.id}" ${ok ? '' : 'disabled'}>${b ? 'Revancha' : 'Luchar'}</button></div>`;
      }).join('')}</div></section>`;
  }

  /* ================= Práctica / opciones ================= */
  function viewPractice(root) {
    root.innerHTML = `${back('Práctica libre')}<section><p class="small muted">10 desafíos sin rival ni vidas. Dan XP y alimentan el repaso.</p>
      <div class="chips" style="margin:10px 0">${[1, 2, 3, 0].map(p => `<button class="chip-btn${V.practicePod === p ? ' on' : ''}" data-qa="ppod" data-p="${p}">${p ? 'Podcast ' + p + ' · ' : ''}${POD[p]}</button>`).join('')}</div>
      <button class="btn primary" style="width:100%;min-height:50px" data-qa="practice">Empezar práctica</button></section>`;
  }
  function viewOpts(root) {
    const s = Qs().settings;
    root.innerHTML = `${back('Opciones')}<section>
      <div class="small" style="font-weight:700;margin-bottom:6px">Tiempo por pregunta</div>
      <div class="chips">${[[40, '40 s'], [60, '60 s'], [0, 'Sin tiempo']].map(([v, l]) => `<button class="chip-btn${s.timer === v ? ' on' : ''}" data-qa="timer" data-v="${v}">${l}</button>`).join('')}</div>
      <p class="tiny muted">Si el tiempo se acaba, cuenta como respuesta fallada. Con «Sin tiempo» no hay cronómetro.</p>
      <label class="toggle" style="margin-top:12px"><input type="checkbox" data-qa="mark" ${s.markHabit ? 'checked' : ''}> Marcar el hábito «Inglés» al terminar un combate o práctica (mín. 2 respuestas)</label>
      <div style="margin-top:18px"><button class="btn danger sm" data-qa="reset">Reiniciar progreso de English Quest</button></div></section>`;
  }

  /* ================= Diccionario ================= */
  function viewDict(root) {
    root.innerHTML = `${back('Diccionario técnico')}<section>
      <input class="input" id="dq" placeholder="Buscar en inglés o español" value="${esc(V.dict.q)}">
      <div class="chips" style="margin-top:10px">${[0, 1, 2, 3].map(p => `<button class="chip-btn${V.dict.pod === p ? ' on' : ''}" data-qa="dpod" data-p="${p}">${p ? 'P' + p : 'Todos'}</button>`).join('')}</div>
      <div class="qfilters"><select class="input" id="dcat"><option value="">Todas las categorías</option>${[...new Set(EQ.lex.map(e => e.cat))].map(c => `<option ${V.dict.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <select class="input" id="dst"><option value="">Todos los estados</option>${EQ.STATUSES.map(c => `<option ${V.dict.st === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div id="dlist"></div></section>`;
    dictList();
  }
  function dictList() {
    const f = V.dict, ql = EQ.norm(f.q), box = $('dlist'); if (!box) return;
    const rows = EQ.lex.map(e => ({ e, s: EQ.targetStats(e.key) })).filter(({ e, s }) =>
      (!f.pod || e.pod === f.pod) && (!f.cat || e.cat === f.cat) && (!f.st || s.status === f.st) &&
      (!ql || EQ.norm(e.key + ' ' + e.es).includes(ql)));
    box.innerHTML = `<div class="tiny muted" style="margin:10px 0 4px">${rows.length} entradas</div>` + rows.map(({ e, s }) => {
      const k = e.key + '|' + e.pod, o = V.open === k;
      return `<div class="dentry${o ? ' open' : ''}"><button class="dhead" data-qa="dopen" data-k="${esc(k)}"><div><b>${esc(e.key)}</b> <span class="tiny muted">${esc(e.cat)} · P${e.pod}</span><div class="small muted">${esc(e.es)}</div></div><span class="st st${EQ.STATUSES.indexOf(s.status)}">${s.status}</span></button>
      ${o ? `<div class="dbody"><div>${esc(e.ex)}</div><div class="small muted">${esc(e.exEs)}</div>${e.conf ? `<div class="small" style="margin-top:6px;color:#f5c76a">⚠ ${esc(e.conf)}</div>` : ''}${e.dl ? `<div class="small" style="margin-top:6px"><b>Vida diaria:</b> ${esc(e.dl)}<br><span class="muted">${esc(e.dlEs || '')}</span></div><div class="tiny muted">Ejemplo adaptado: no es una frase del audio.</div>` : ''}<div class="tiny muted" style="margin-top:6px">Desafíos: ${s.challenges} · intentos: ${s.n} · aciertos: ${s.ok}</div></div>` : ''}</div>`;
    }).join('');
  }

  /* ================= Taller de escritura (autoevaluado) ================= */
  function viewTaller(root) {
    const t = Qs().taller;
    if (!V.tid) {
      root.innerHTML = `${back('Taller de escritura')}<section><p class="small muted">Escribes tú, comparas con modelos y te autoevalúas. <b>Revisión guiada; no evaluada automáticamente.</b> Aquí nunca pierdes vidas.</p>
      ${EQ.taller.map(p => { const a = t[p.id]; const good = a && a.attempts.some(x => x.self === 'ok'); return `<button class="dhead tl" data-qa="topen" data-id="${p.id}"><div><b>${esc(p.es)}</b><div class="tiny muted">Podcast ${p.p} · ${p.k.map(esc).join(', ')}</div></div><span class="st st${good ? 4 : a ? 1 : 0}">${good ? 'Hecho' : a ? 'Intentado' : 'Nuevo'}</span></button>`; }).join('')}</section>`;
      return;
    }
    const p = EQ.taller.find(x => x.id === V.tid), a = t[p.id], shown = V.tshow;
    root.innerHTML = `<button class="btn sm ghost" data-qa="tclose">← Taller</button><section style="margin-top:10px"><div class="tiny muted">Podcast ${p.p} · usa: ${p.k.map(esc).join(', ')}</div>
      <div class="qt" style="font-size:17px;font-weight:700;margin:8px 0 12px">${esc(p.es)}</div>
      <textarea class="input" id="ttext" rows="4" style="height:auto;padding:10px" placeholder="Escribe tu respuesta en inglés" ${shown ? 'readonly' : ''}>${esc(V.ttext || '')}</textarea>
      ${shown ? `<div style="margin-top:12px"><b class="small">Modelos posibles</b>${p.models.map(m => `<div class="tmodel">${esc(m)}</div>`).join('')}
        <b class="small">Revisa tu texto</b>${p.crit.map(c => `<div class="small" style="margin:4px 0">☐ ${esc(c)}</div>`).join('')}
        <div class="tiny muted" style="margin:6px 0">Tu respuesta puede ser distinta y también correcta. Sé honesto al decidir.</div>
        <div class="grid2"><button class="btn primary" data-qa="tself" data-s="ok">Me salió bien</button><button class="btn" data-qa="tself" data-s="later">Debo repetirlo</button></div></div>`
        : `<button class="btn primary" style="width:100%;margin-top:10px" data-qa="tshow">Ver modelos y criterios</button>`}
      ${a ? `<div class="tiny muted" style="margin-top:10px">Intentos anteriores: ${a.attempts.length}</div>` : ''}</section>`;
  }

  /* ================= Apunte ================= */
  function apunteHTML(p) {
    const ps = p ? [p] : [1, 2, 3];
    return ps.map(i => { const a = EQ.apunte[i]; return `<div class="ap-h">Podcast ${i} · ${POD[i]}</div>
      <div class="ap-b">${a.blocks.map(([e, s]) => `<div><b>${esc(e)}</b><span class="muted"> — ${esc(s)}</span></div>`).join('')}</div>
      <div class="ap-t">Errores frecuentes</div>${a.conf.map(([w, r, why]) => `<div class="small" style="margin:4px 0"><s style="color:#ff8585">${esc(w)}</s> → <b style="color:#86ef9b">${esc(r)}</b><div class="tiny muted">${esc(why)}</div></div>`).join('')}
      ${a.meta && a.meta.length ? `<div class="ap-t">Notas técnicas</div>${a.meta.map(m => `<div class="tiny muted" style="margin:3px 0">• ${esc(m)}</div>`).join('')}` : ''}`; }).join('<hr style="border:0;border-top:1px solid #ffffff12;margin:14px 0">');
  }

  /* ================= Combate / práctica / repaso ================= */
  function begin(mode, o) {
    o = o || {};
    const rival = o.rival || null, s = Qs().settings;
    let pool, want = 0.5, focus = [];
    if (mode === 'rival') {
      const z = zoneOf(rival.zone); pool = EQ.poolFor(z.id <= 3 ? z.id : 0); focus = rival.focus || [];
      want = rival.role === 'final' ? 1 : rival.role === 'boss' ? 0.6 : 0.25;
    } else if (mode === 'review') {
      const seen = new Set(); pool = [...EQ.missList(), ...EQ.dueList()].filter(c => !seen.has(c.id) && seen.add(c.id)).slice(0, 12);
    } else pool = EQ.poolFor(o.pod || 0);
    if (!pool.length) { UI.toast('No hay desafíos disponibles'); return; }
    F = { mode, rival, pool, want, focus, hp: rival ? rival.hp : 0, hpMax: rival ? rival.hp : 0, lives: 3, used: new Set(), turn: 0, reviews: [], lastType: null,
      limit: s.timer, left: s.timer, answered: 0, okFirst: 0, xp: 0, wrong: [], state: 'q', sheet: null, goal: mode === 'practice' ? 10 : mode === 'review' ? pool.length : 0, line: rival ? rival.intro : '' };
    document.body.style.overflow = 'hidden'; $('qfight').hidden = false;
    nextQ();
  }
  function nextQ() {
    const c = F.mode === 'review' ? F.pool.find(x => !F.used.has(x.id)) : EQ.pickNext(F.pool, F);
    F.c = c; F.lastType = c.t; F.used.add(c.id); F.view = EQ.makeView(c); F.state = 'q'; F.hints = 0; F.hintTxt = ''; F.res = null; F.left = F.limit; F.turn++; F.sheet = null;
    drawFight();
  }
  function submit(input, timeout) {
    if (!F || F.state !== 'q') return;
    const c = F.c;
    if (!timeout) {
      if (c.t === 'gap' && !String(input || '').trim()) { UI.toast('Escribe una respuesta'); return; }
      if (c.t === 'order' && F.view.picked.length < c.w.length) { UI.toast('Coloca todas las palabras'); return; }
    }
    const r = timeout ? { ok: false, given: '(sin respuesta)', timeout: true } : EQ.evaluate(c, F.view, c.t === 'order' ? F.view.picked.map(i => F.view.chips.find(x => x.i === i).t) : input);
    F.res = r; F.state = 'fb'; F.answered++;
    EQ.note(c.id, r.ok, { hinted: F.hints > 0 });
    if (r.ok) {
      const xp = Math.round(([0, 8, 10, 14][c.d] || 10) * (F.hints ? 0.5 : 1)); F.xp += xp; EQ.addXP(xp); F.gain = xp; if (!F.hints) F.okFirst++;
      if (F.rival) { F.hp = Math.max(0, F.hp - 1); F.line = pick(F.rival.hit); }
    } else {
      F.gain = 0; F.wrong.push(c.id);
      if (F.rival) { F.lives--; F.line = pick(F.rival.miss); }
      if (c.k.length) F.reviews.push({ k: c.k, after: F.turn + 3, avoid: c.id, type: c.t });
    }
    F.end = F.rival ? (F.hp <= 0 ? 'win' : F.lives <= 0 ? 'lose' : '') : (F.answered >= F.goal ? 'done' : '');
    C.save(); drawFight();
  }
  function hint() {
    if (!F || F.state !== 'q' || F.hints >= 2) return;
    F.hints++; F.hintTxt += (F.hintTxt ? '\n' : '') + EQ.hintFor(F.c, F.view, F.hints);
    if (F.c.t === 'mc' || F.c.t === 'fix') drawFight();
    else { const h = $('qhint'); if (h) h.textContent = F.hintTxt; const b = $('qhbtn'); if (b && F.hints >= 2) b.disabled = true; }
  }

  function drawFight() {
    const box = $('qfight'); if (!F) return;
    const c = F.c, r = F.rival, fb = F.state === 'fb', res = F.res, q = Qs();
    const hearts = r ? '❤️'.repeat(Math.max(0, F.lives)) + '🖤'.repeat(Math.max(0, 3 - F.lives)) : '';
    const hpBar = r ? `<div class="qhp"><span style="width:${F.hp / F.hpMax * 100}%"></span></div>` : '';
    const prog = !r ? `<div class="qprog"><div style="width:${Math.min(100, F.answered / F.goal * 100)}%"></div></div><div class="small muted">${F.answered} de ${F.goal}</div>` : '';
    let body = '';
    if (c.t === 'mc' || c.t === 'fix') {
      body = `<div class="opts">${F.view.opts.map((o, i) => {
        if (F.view.hidden.includes(i) && !fb) return '';
        const cls = fb ? (o.c ? ' ok' : (o.t === res.given ? ' bad' : '')) : '';
        return `<button class="opt${cls}" data-qa="opt" data-i="${i}" ${fb ? 'disabled' : ''}><b>${LET[i]}</b><span>${esc(o.t)}</span></button>`;
      }).join('')}</div>`;
    } else if (c.t === 'gap') {
      body = `<input class="input" id="qgap" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Escribe la palabra" style="height:50px;font-size:17px" ${fb ? 'disabled' : ''} value="${fb ? esc(res.given) : ''}">${fb ? '' : '<button class="btn primary" style="width:100%;margin-top:10px" data-qa="gap">Comprobar</button>'}`;
    } else {
      const v = F.view;
      body = `<div class="qans">${v.picked.length ? v.picked.map(i => `<button class="chipw" data-qa="unpick" data-i="${i}" ${fb ? 'disabled' : ''}>${esc(v.chips.find(x => x.i === i).t)}</button>`).join('') : '<span class="muted small">Toca las palabras en orden</span>'}</div>
        ${fb ? '' : `<div class="qpool">${v.chips.filter(x => !v.picked.includes(x.i)).map(x => `<button class="chipw" data-qa="pick" data-i="${x.i}">${esc(x.t)}</button>`).join('')}</div><button class="btn primary" style="width:100%;margin-top:10px" data-qa="ord">Comprobar</button>`}`;
    }
    const canonical = EQ.canonical(c);
    const fbHTML = fb ? `<div class="feedback ${res.ok ? 'ok' : 'bad'}"><b>${res.ok ? (F.hints ? '¡Correcto! (con pista: ½ XP)' : '¡Correcto! +' + F.gain + ' XP') : (res.timeout ? 'Se acabó el tiempo.' : 'Casi.')}</b>
      ${!res.ok && c.t !== 'mc' && c.t !== 'fix' ? `<div style="margin-top:4px">Respuesta: <b>${esc(canonical)}</b></div>` : ''}
      <div style="margin-top:6px">${esc(c.x)}</div>
      ${c.tr ? `<div class="small muted" style="margin-top:6px">${esc(c.tr)}</div>` : ''}
      ${!res.ok && c.c ? `<div class="small" style="margin-top:6px;color:#f5c76a">Error común: ${esc(c.c)}</div>` : ''}
      ${c.ad ? '<div class="tiny muted" style="margin-top:6px">Ejemplo adaptado: no es una frase del audio.</div>' : ''}</div>` : '';
    const endLabel = F.end ? 'Ver resultado' : 'SIGUIENTE';
    box.innerHTML = `<div class="quiz-in">
      <div class="quiz-top"><span>${r ? esc(r.icon + ' ' + r.name.toUpperCase()) : F.mode === 'review' ? '🔁 REPASO' : '🎯 PRÁCTICA'}</span><span>${hearts}</span><button class="btn sm ghost" data-qa="pause" ${fb ? 'disabled' : ''}>☰</button></div>
      ${hpBar}${prog}
      ${r ? `<div class="qline"><span>${esc(r.icon)}</span><div>${esc(F.line)}</div></div><div class="tiny muted">Resistencia ${F.hp}/${F.hpMax}</div>` : ''}
      ${F.limit && !fb ? `<div class="qtime"><div id="qtbar" style="width:${F.left / F.limit * 100}%"></div></div><div class="tiny muted" style="text-align:right"><span id="qtnum">${F.left}</span> s</div>` : ''}
      <div class="qcard"><div class="qtag">${{ mc: 'Elige', fix: 'Corrige', gap: 'Completa', order: 'Ordena' }[c.t]} · Podcast ${c.p}${c.ad ? ' · Ejemplo adaptado' : ''}</div><div class="qt">${esc(c.q)}</div></div>
      ${body}
      ${!fb ? `<div class="qhint" id="qhint">${esc(F.hintTxt)}</div><div class="grid2"><button class="btn sm" id="qhbtn" data-qa="hint" ${F.hints >= 2 ? 'disabled' : ''}>💡 Pista (${2 - F.hints})</button><button class="btn sm" disabled title="Disponible después de responder">📝 Apunte</button></div>` : ''}
      ${fbHTML}
      ${fb ? `<div class="grid2"><button class="btn" data-qa="apunte" data-p="${c.p}">📝 Apunte</button><button class="btn primary" data-qa="next">${endLabel}</button></div>` : ''}
      ${F.sheet === 'pause' ? `<div class="qsheet"><div class="qsheet-in"><h3 style="margin:0 0 8px">Pausa</h3><p class="small muted">El cronómetro está detenido.</p><button class="btn primary" style="width:100%" data-qa="resume">Continuar</button><button class="btn danger" style="width:100%;margin-top:8px" data-qa="abandon">Abandonar</button></div></div>` : ''}
      ${F.sheet === 'apunte' ? `<div class="qsheet"><div class="qsheet-in" style="max-height:80vh;overflow:auto">${apunteHTML(F.c.p)}<button class="btn primary" style="width:100%;margin-top:12px" data-qa="sheetclose">Cerrar</button></div></div>` : ''}
    </div>`;
    if (!fb && c.t === 'gap') { const g = $('qgap'); if (g) { g.focus(); g.addEventListener('keydown', e => { if (e.key === 'Enter') submit(g.value); }); } }
  }

  function endFight() {
    const f = F, today = D.today(), q = Qs(); let bonus = 0, medal = false, outcome = '';
    q.sessions++;
    if (f.rival) {
      const r = f.rival;
      if (f.end === 'win') {
        q.beaten[r.id] = (q.beaten[r.id] || 0) + 1; bonus = r.role === 'final' ? 60 : r.role === 'boss' ? 40 : 20; EQ.addXP(bonus); f.xp += bonus;
        if (r.role === 'boss' && !q.medals.includes(r.zone)) { q.medals.push(r.zone); medal = true; }
        if (r.role === 'final') q.final = true;
        outcome = 'win';
      } else outcome = 'lose';
    }
    let marked = false;
    if (q.settings.markHabit && f.answered >= 2) {
      const hid = C.S.challenge.markHabit || 'ingles', h = C.habit(hid);
      if (h && C.isActive(h, today) && !C.isDone(today, hid)) { marked = true; F = null; closeFight(); UI.commit(today, () => C.setDone(today, hid, true), { label: 'English Quest', video: false }); }
    }
    C.save();
    if (!marked) { F = null; closeFight(); }
    showResult(f, outcome, bonus, medal, marked);
  }
  function showResult(f, outcome, bonus, medal, marked) {
    const r = f.rival, wrongs = [...new Set(f.wrong)].map(id => EQ.byId[id]).filter(Boolean);
    const title = r ? (outcome === 'win' ? '¡Victoria!' : 'Derrota') : 'Sesión terminada';
    const line = r ? (outcome === 'win' ? r.lose : r.win) : '';
    V.result = `<h3 style="margin:0">${title}</h3>${r ? `<div class="qline" style="margin:10px 0"><span>${esc(r.icon)}</span><div>${esc(line)}</div></div>` : ''}
      <div class="small">Respondidas: <b>${f.answered}</b> · a la primera sin pista: <b>${f.okFirst}</b> · XP: <b>+${f.xp}</b>${bonus ? ` (incluye +${bonus} por vencer)` : ''}</div>
      ${medal ? '<div class="pill gold" style="margin-top:8px">🏅 ¡Medalla de zona obtenida!</div>' : ''}${marked ? '<div class="pill green" style="margin-top:8px">✓ Hábito Inglés marcado</div>' : ''}
      ${wrongs.length ? `<div class="ap-t">Para repasar</div>${wrongs.map(c => `<div class="small" style="margin:5px 0"><b>${esc(c.q.replace('___', '…'))}</b><div class="muted">${esc(EQ.canonical(c))}</div></div>`).join('')}` : '<div class="small" style="margin-top:8px;color:#86ef9b">Sin errores en esta sesión.</div>'}
      <button class="btn primary" style="width:100%;margin-top:14px" data-qa="resclose">Cerrar</button>`;
    const box = $('qfight'); box.hidden = false; document.body.style.overflow = 'hidden';
    box.innerHTML = `<div class="quiz-in"><div class="qcard" style="margin-top:12px">${V.result}</div></div>`;
  }
  function closeFight() { const b = $('qfight'); b.hidden = true; b.innerHTML = ''; document.body.style.overflow = ''; }

  /* ================= Eventos ================= */
  function tick() {
    if (!F || F.state !== 'q' || F.sheet || !F.limit) return;
    F.left--; const b = $('qtbar'); if (b) { b.style.width = Math.max(0, F.left / F.limit * 100) + '%'; $('qtnum').textContent = Math.max(0, F.left); }
    if (F.left <= 0) submit(null, true);
  }
  function onClick(e) {
    const el = e.target.closest('[data-qa]'); if (!el || el.disabled) return;
    const a = el.dataset.qa, q = Qs();
    switch (a) {
      case 'go': V.view = el.dataset.v; V.tid = null; render(); window.scrollTo(0, 0); break;
      case 'fight': begin('rival', { rival: EQ.rivals.find(r => r.id === el.dataset.r) }); break;
      case 'ppod': V.practicePod = +el.dataset.p; render(); break;
      case 'practice': begin('practice', { pod: V.practicePod }); break;
      case 'review': begin('review'); break;
      case 'apunte': if (F) { F.sheet = 'apunte'; drawFight(); } else { $('qfight').hidden = false; $('qfight').innerHTML = `<div class="quiz-in"><div class="qcard">${apunteHTML(+el.dataset.p || 0)}<button class="btn primary" style="width:100%;margin-top:12px" data-qa="resclose">Cerrar</button></div></div>`; document.body.style.overflow = 'hidden'; } break;
      case 'sheetclose': if (F) { F.sheet = null; drawFight(); } break;
      case 'timer': q.settings.timer = +el.dataset.v; C.save(); render(); break;
      case 'reset': if (confirm('¿Borrar medallas, XP de inglés y registro de repaso de English Quest? No afecta tus hábitos.')) { C.S.quest = null; EQ.Q(); C.save(); render(); UI.toast('English Quest reiniciado'); } break;
      case 'dpod': V.dict.pod = +el.dataset.p; render(); break;
      case 'dopen': V.open = V.open === el.dataset.k ? null : el.dataset.k; dictList(); break;
      case 'topen': V.tid = el.dataset.id; V.tshow = false; V.ttext = ''; render(); break;
      case 'tclose': V.tid = null; render(); break;
      case 'tshow': V.ttext = ($('ttext') || {}).value || ''; if (!V.ttext.trim()) { UI.toast('Escribe primero tu respuesta'); break; } V.tshow = true; render(); break;
      case 'tself': { const t = q.taller; (t[V.tid] = t[V.tid] || { attempts: [] }).attempts.push({ date: D.today(), self: el.dataset.s, len: V.ttext.length }); if (el.dataset.s === 'ok') EQ.addXP(12); C.save(); UI.toast(el.dataset.s === 'ok' ? '+12 XP · anotado' : 'Anotado. Repítelo otro día.'); V.tid = null; render(); break; }
      // combate
      case 'opt': if (F && F.state === 'q') submit(+el.dataset.i); break;
      case 'gap': { const g = $('qgap'); if (g) submit(g.value); break; }
      case 'pick': F.view.picked.push(+el.dataset.i); drawFight(); break;
      case 'unpick': F.view.picked = F.view.picked.filter(i => i !== +el.dataset.i); drawFight(); break;
      case 'ord': submit(F.view.picked); break;
      case 'hint': hint(); break;
      case 'pause': F.sheet = 'pause'; drawFight(); break;
      case 'resume': F.sheet = null; drawFight(); break;
      case 'abandon': if (confirm('¿Abandonar? Lo respondido queda guardado, pero el combate no cuenta.')) { F = null; closeFight(); render(); } break;
      case 'next': if (F.end) endFight(); else nextQ(); break;
      case 'resclose': closeFight(); F = null; render(); break;
    }
  }
  function onChange(e) {
    const el = e.target;
    if (el.id === 'dcat') { V.dict.cat = el.value; dictList(); }
    else if (el.id === 'dst') { V.dict.st = el.value; dictList(); }
    else if (el.dataset.qa === 'mark') { Qs().settings.markHabit = el.checked; C.save(); }
  }
  function onInput(e) { if (e.target.id === 'dq') { V.dict.q = e.target.value; dictList(); } }

  function init() {
    EQ.finalize();
    ['pane-quest', 'qfight'].forEach(id => { const n = $(id); if (!n) return; n.addEventListener('click', onClick); n.addEventListener('change', onChange); n.addEventListener('input', onInput); });
    setInterval(tick, 1000);
  }
  window.Quest = { init, render };
})();
