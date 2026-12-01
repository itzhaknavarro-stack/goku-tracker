/* Interfaz del tracker: Hoy · Estadísticas · Progreso */
(function () {
  'use strict';
  const C = window.Core, D = C.D, L = C.LEVELS;
  const M = 'media_extraida/';
  const IMGS = { 10: M + 'archivo_21.webp', 11: M + 'archivo_22.webp' };
  for (let i = 0; i <= 9; i++) IMGS[i] = `${M}archivo_${i + 1}.png`;
  const ORB = i => `${M}archivo_${11 + i}.png`;
  const SHEN = M + 'archivo_18.png', GOHAN = M + 'archivo_19.png', SWORD = M + 'archivo_20.png';
  const CLIPS = { 4: M + 'archivo_23.mp4', 6: M + 'archivo_24.mp4', 8: M + 'archivo_25.mp4' };
  const HCOL = ['#b388ff', '#f2c14e', '#ff7043', '#56d364', '#5e9fe8', '#ff4fa3', '#48d9ff', '#e8e8e8', '#7ee081', '#ff9f43', '#64b5f6', '#ffd75f', '#9ccc65'];
  const CATS = { Moto: '🏍️', Bicicleta: '🚲', Ropa: '👕', Gym: '🏋️', Entretenimiento: '🎮', Experiencias: '🌎', Desarrollo: '🧠' };
  const DOWS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  const today = () => D.today();
  const V = { tab: 'today', day: today(), statsYm: D.ym(today()), statsHabit: null, openSub: null, editSub: false, shopForm: false, animate: null, pendingImage: '' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pesos = n => '$' + Math.round(+n || 0).toLocaleString('es-CL');
  const $ = id => document.getElementById(id);
  const imgOf = (n, cls = '') => IMGS[n] ? `<img class="${cls}" src="${IMGS[n]}" alt="${esc(L[n].name)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'e',textContent:'${L[n].e}'}))">` : `<span class="e">${L[n].e}</span>`;
  const colorOf = hid => HCOL[Math.max(0, C.S.habits.findIndex(h => h.id === hid)) % HCOL.length];

  function toast(msg) { const e = $('toast'); e.textContent = msg; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 2300); }
  function fx(delta) { if (!delta) return; const f = document.createElement('div'); f.className = 'fx' + (delta < 0 ? ' down' : ''); f.textContent = (delta > 0 ? '+ ' : '− ') + pesos(Math.abs(delta)); document.body.appendChild(f); setTimeout(() => f.remove(), 1300); }
  function monthNav(ym, act) {
    const r = C.monthRange();
    return `<div class="month-nav"><button data-act="${act}" data-d="-1" ${ym <= r.first ? 'disabled' : ''} aria-label="Mes anterior">‹</button><div class="mn-title">${D.monthName(ym)}</div><button data-act="${act}" data-d="1" ${ym >= r.last ? 'disabled' : ''} aria-label="Mes siguiente">›</button></div>`;
  }

  /* ---------- Guardar + animar + vídeo ---------- */
  function commit(iso, fn, opts = {}) {
    const before = C.level(iso);
    const delta = C.mutate(fn, opts.label);
    const after = C.level(iso);
    fx(delta);
    V.animate = after !== before ? iso : null;
    render();
    setTimeout(() => { V.animate = null; document.querySelector('.form.transforming')?.classList.remove('transforming'); }, 950);
    const key = `${iso}:${after}`;
    if (opts.video !== false && after > before && C.S.cinema.enabled && CLIPS[after] && !C.S.cinema.seen[key]) playClip(after, key);
    return { before, after, delta };
  }

  /* ===================== HOY ===================== */
  function renderToday() {
    const S = C.S, day = V.day, ym = D.ym(day), t = today();
    const xp = C.xp(day), v = C.level(day), lv = L[v], hs = C.activeHabits(day);
    const isToday = day === t;
    const segs = Array.from({ length: 11 }, (_, i) => `<span style="--part:${Math.max(0, Math.min(1, xp - i)) * 100}%;--seg:${L[i + 1].c}"></span>`).join('');
    const ws = D.weekStart(day), wk = C.weekStatus(ws), wh = C.habit(wk.habit);
    const skills = mysticSkills(ym), mDone = skills.filter(s => s.done).length;
    const chDone = C.challengeDoneToday();
    const welcome = !C.hasData() ? `<section style="border-color:#f5c76a66"><h2>👋 Trae tu progreso de noviembre</h2><div class="desc">Importa el archivo <b>progreso-goku-noviembre-2026-subhabitos.json</b> que descargaste del tracker de Notion. Se conservan tus hábitos, subhábitos, el saldo ($62.350 en tu último respaldo), las misiones y la herencia de septiembre y octubre.</div><div class="actions"><button class="btn primary" data-act="import">⬆ Importar respaldo</button></div></section>` : '';
    const days = D.monthDays(ym).map(d => { const lvl = C.level(d), x = C.xp(d); return `<button class="day-btn${d === day ? ' active' : ''}${x > 0 ? ' done' : ''}${d === t ? ' today' : ''}" style="--dc:${L[lvl].c}" data-act="day" data-iso="${d}" ${d > t ? 'disabled' : ''} title="${D.short(d)} · ${C.fmtXP(x)} XP">${+d.slice(8)}</button>`; }).join('');
    const habits = hs.map(h => habitBlock(day, h)).join('');
    $('pane-today').innerHTML = `${welcome}
    <div class="home-top">
      <section class="hero" style="--hc:${lv.c}">
        <div class="hero-top"><span>${isToday ? 'HOY' : 'DÍA SELECCIONADO'} · ${D.short(day).toUpperCase()} ${day.slice(0, 4)}</span>${isToday ? '' : '<button class="btn sm ghost" data-act="goToday">Volver a hoy</button>'}</div>
        <div class="hero-title"><div><div class="eyebrow">Tu poder de este día</div><div class="hero-level">Nivel <strong>${v}</strong></div></div><div class="badge-day">DÍA <b>${+day.slice(8)}</b><span><b style="color:${lv.c}">${C.fmtXP(xp)}</b> / ${Math.min(11, hs.length)} XP</span></div></div>
        <div class="form${V.animate === day ? ' transforming' : ''}">${IMGS[v] ? `<img src="${IMGS[v]}" alt="${esc(lv.name)}">` : `<div class="emoji">${lv.e}</div>`}<div><div class="form-label">Transformación del día</div><div class="form-name">${esc(lv.name)}</div><div class="form-detail">${C.fullCount(day)} hábitos completos${xp > C.fullCount(day) ? ' + parciales' : ''}</div></div></div>
        <div class="segs">${segs}</div>
        <div class="hero-next">${v >= 11 ? '¡Gogeta SSJ4! Forma máxima del día.' : `Próxima forma: ${L[v + 1].name} · faltan ${C.fmtXP(v + 1 - xp)} XP`}</div>
      </section>
      <div class="quests">
        <button class="card quest${wk.count === 7 ? ' ready' : ''}" data-act="openFold" data-fold="foldWeek"><img src="${SHEN}" alt="Shenlong"><div><div class="qe">LAS 7 ESFERAS</div><h3>Shenlong</h3><strong>${wk.count} / 7</strong><div class="mini-orbs">${wk.done.map((x, i) => `<i class="${x ? 'on' : ''}">${i + 1}</i>`).join('')}</div><p>${esc(wh?.name || '')} · semana del ${D.short(ws)}</p></div></button>
        <button class="card quest mystic${mDone === 3 ? ' ready' : ''}" data-act="openFold" data-fold="foldMystic"><img src="${GOHAN}" alt="Gohan Místico"><div><div class="qe">POTENCIAL OCULTO · ${D.monthName(ym, false).toUpperCase()}</div><h3>Gohan Místico</h3><strong>${mDone} / 3</strong><p>${mDone === 3 ? '¡Desbloqueado este mes!' : 'Habilidades prácticas nuevas del mes'}</p></div></button>
      </div>
    </div>
    ${isToday && !chDone ? `<section class="ch-hero" style="padding:14px 16px"><div class="between" style="align-items:center"><div><div class="eyebrow" style="color:#8ac5ff">Desafío matutino</div><div style="font-weight:700">⛏️ ${S.challenge.count} preguntas de ${esc(window.TOPICS[S.challenge.topic])} → podcast</div><div class="desc">Al completarlo se marca «${esc(C.habit(S.challenge.markHabit)?.name || 'Inglés')}».</div></div><button class="btn blue" data-act="goChallenge">Comenzar</button></div></section>` : ''}
    <section id="trackerSection">
      <div class="between"><div><h2>Tus hábitos del día</h2><div class="desc">Elige el día y registra. Los meses anteriores quedan guardados; navega con las flechas.</div></div></div>
      ${monthNav(ym, 'dayMonth')}
      <div class="day-picker">${days}</div>
      <div class="habits">${habits || '<div class="desc">No hay hábitos activos este día.</div>'}</div>
      <div class="actions">
        <button class="btn primary" data-act="allDone">✓ Marcar todos</button>
        <button class="btn danger" data-act="clearDay">Limpiar día</button>
        <label class="toggle" style="margin-left:auto"><input type="checkbox" data-act="cinemaToggle" ${S.cinema.enabled ? 'checked' : ''}> Vídeos al transformarme</label>
      </div>
    </section>
    <details class="fold" id="foldWeek"><summary>🐉 Desafío semanal · Shenlong</summary>${weekSection(ws)}</details>
    <details class="fold" id="foldMystic"><summary>⚔️ Entrenamiento místico del mes</summary>${mysticSection(ym)}</details>`;
  }

  function habitBlock(day, h) {
    const done = C.isDone(day, h.id), sub = C.subOf(day, h.id), open = V.openSub === h.id;
    const defs = C.S.subDefs[h.id] || [];
    const panel = open ? `<div class="sub-panel">
      <div class="between" style="align-items:center"><b class="tiny" style="color:#8ac5ff">Alternativas parciales</b><button class="btn sm ghost" data-act="editSub">${V.editSub ? 'Listo' : '✎ Editar'}</button></div>
      <div class="tiny muted" style="margin-top:4px">Completo = 1 XP + ${pesos(C.rateOf(D.ym(day), h.id))}</div>
      ${V.editSub ? '<div class="sub-cols"><span>Usar</span><span>Nombre</span><span>XP</span><span>Dinero</span><span></span></div>' : ''}
      ${defs.map(x => V.editSub
        ? `<div class="sub-row"><button class="sub-use${sub?.id === x.id ? ' on' : ''}" data-act="useSub" data-h="${h.id}" data-s="${esc(x.id)}">${sub?.id === x.id ? '✓' : 'Usar'}</button><input class="input" data-act="subEdit" data-h="${h.id}" data-s="${esc(x.id)}" data-f="name" value="${esc(x.name)}"><input class="input" type="number" min="0" max="1" step="0.05" data-act="subEdit" data-h="${h.id}" data-s="${esc(x.id)}" data-f="xp" value="${x.xp}"><input class="input" type="number" min="0" step="25" data-act="subEdit" data-h="${h.id}" data-s="${esc(x.id)}" data-f="cash" value="${x.cash}"><button class="sub-del" data-act="subDel" data-h="${h.id}" data-s="${esc(x.id)}" aria-label="Eliminar">×</button></div>`
        : `<div class="sub-row" style="grid-template-columns:62px 1fr auto"><button class="sub-use${sub?.id === x.id ? ' on' : ''}" data-act="useSub" data-h="${h.id}" data-s="${esc(x.id)}">${sub?.id === x.id ? '✓ Usando' : 'Usar'}</button><span class="small">${esc(x.name)}</span><span class="tiny muted">+${C.fmtXP(x.xp)} XP · ${pesos(x.cash)}</span></div>`).join('')}
      ${V.editSub ? `<button class="btn sm" style="width:100%;margin-top:7px" data-act="subAdd" data-h="${h.id}">＋ Agregar alternativa</button>` : ''}
    </div>` : '';
    return `<div class="hb${done ? ' full' : sub ? ' partial' : ''}"><label class="hb-main"><input type="checkbox" data-act="toggle" data-h="${h.id}" ${done ? 'checked' : ''}><span>${esc(h.name)}</span></label>
      <div class="hb-foot"><span class="hb-status">${sub ? `↳ ${esc(sub.name)} · +${C.fmtXP(sub.xp)} XP` : done ? '✓ Completo' : '↳ Sin registrar'}</span><button class="btn sm ghost" data-act="openSub" data-h="${h.id}">${open ? 'Cerrar' : 'Opciones ▾'}</button></div>${panel}</div>`;
  }

  function weekSection(ws) {
    const st = C.weekStatus(ws), h = C.habit(st.habit), t = today(), ready = st.count === 7;
    return `<section>
      <div class="between"><div><h2>Las 7 esferas · semana del ${D.short(ws)}</h2><div class="desc">Elige un hábito. Cada día cumplido activa una esfera; 7/7 invoca a Shenlong y suma ${pesos(C.WEEK_BONUS)} al pozo.</div></div><span class="pill gold">${st.count}/7 esferas</span></div>
      <div class="grid2" style="margin-top:12px">
        <label class="field">Hábito de la semana<select class="input" data-act="weekHabit" data-ws="${ws}">${C.visibleHabits().map(x => `<option value="${x.id}" ${x.id === st.habit ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <label class="field">Premio definido<input class="input" data-act="weekReward" data-ws="${ws}" maxlength="70" placeholder="Ej.: película, comida favorita" value="${esc(st.reward)}"></label>
      </div>
      <div class="orbs">${st.days.map((d, i) => `<button class="orb${st.done[i] ? ' on' : ''}" data-act="orb" data-iso="${d}" ${d > t || !h || !C.isActive(h, d) ? 'disabled' : ''}><img src="${ORB(i)}" alt="Esfera ${i + 1}"><b>${DOWS[i]}</b><small>${D.short(d)} · ${st.done[i] ? '✨' : 'pendiente'}</small></button>`).join('')}</div>
      <div class="shen${ready ? ' on' : ''}"><img src="${SHEN}" alt="Shenlong"><div style="font-weight:800;${ready ? 'color:var(--gold)' : ''}">${ready ? '¡SEMANA PERFECTA · SHENLONG INVOCADO!' : 'Shenlong bloqueado'}</div><div class="desc">${ready ? `🎁 Premio: ${esc(st.reward || 'define tu premio arriba')}` : `Faltan ${7 - st.count} esfera${7 - st.count === 1 ? '' : 's'} con ${esc(h?.name || '')}.`}</div></div>
    </section>`;
  }

  function mysticSkills(ym) { return C.S.mystic[ym] || [{ name: 'Nueva habilidad práctica 1', done: false }, { name: 'Nueva habilidad práctica 2', done: false }, { name: 'Nueva habilidad práctica 3', done: false }]; }
  function mysticSection(ym) {
    const sk = mysticSkills(ym), n = sk.filter(s => s.done).length;
    return `<section><div class="between"><div><h2>Espada Sagrada · ${D.monthName(ym)}</h2><div class="desc">Completa 3 habilidades prácticas nuevas este mes para despertar a Gohan Místico. Cada mes empieza con 3 casillas nuevas.</div></div><span class="pill violet">${n}/3</span></div>
      <div class="skills" style="margin-top:12px">${sk.map((s, i) => `<div class="skill${s.done ? ' done' : ''}"><div class="num">${s.done ? '✓' : i + 1}</div><input data-act="skillName" data-ym="${ym}" data-i="${i}" value="${esc(s.name)}" aria-label="Habilidad ${i + 1}"><button class="btn sm${s.done ? ' blue' : ''}" data-act="skillDone" data-ym="${ym}" data-i="${i}">${s.done ? 'COMPLETADA' : 'MARCAR'}</button></div>`).join('')}</div>
      <div class="track violet"><div style="width:${n / 3 * 100}%"></div></div>
      <div class="gohan${n === 3 ? ' on' : ''}"><img src="${GOHAN}" alt="Gohan Místico"><img src="${SWORD}" alt="Espada Sagrada" style="height:90px;width:40px;${n ? '' : 'filter:grayscale(.8) brightness(.35)'}"><div><b>${n === 3 ? '¡GOHAN MÍSTICO DESBLOQUEADO!' : 'Gohan Místico bloqueado'}</b><div class="desc">${n}/3 cargas de energía</div></div></div>
    </section>`;
  }

  /* ===================== ESTADÍSTICAS ===================== */
  function renderStats() {
    const ym = V.statsYm, sm = C.monthSummary(ym), t = today();
    const bestLv = Math.floor(sm.best + 1e-9), BL = L[bestLv];
    const hs = C.S.habits.filter(h => D.monthDays(ym).some(d => C.isActive(h, d)));
    if (!V.statsHabit || !hs.some(h => h.id === V.statsHabit)) V.statsHabit = hs[0]?.id;
    const nDays = Math.max(1, sm.days.length);
    $('pane-stats').innerHTML = `<div class="pane-head"><div class="kicker">EVOLUCIÓN</div><h2>Tu constancia mes a mes</h2></div>
      ${monthNav(ym, 'statsMonth')}
      <div class="cards">
        <div class="kpi hero-k">${imgOf(bestLv)}<div><div class="k">Mejor forma</div><div class="v" style="font-size:17px;color:${BL.c}">${esc(BL.name)}</div></div></div>
        <div class="kpi"><div class="k">XP del mes</div><div class="v">${C.fmtXP(sm.total)} ⚡</div><div class="s">${sm.full} hábitos completos</div></div>
        <div class="kpi"><div class="k">Días activos</div><div class="v">${sm.active} / ${sm.days.length}</div><div class="s">días transcurridos</div></div>
        <div class="kpi"><div class="k">Promedio diario</div><div class="v">${C.fmtXP(Math.round(sm.total / nDays * 100) / 100)}</div><div class="s">XP por día</div></div>
      </div>
      <section><div class="between"><div><h2>📈 Racha resiliente por hábito</h2><div class="desc">Cumplir suma +1; fallar resta solo −1. Nunca vuelves a cero de golpe.${C.S.baseline && `${ym}-01` <= C.S.baseline.date ? ' En meses anteriores al traspaso, la curva parte en 0.' : ''}</div></div></div>
        <div class="htabs">${hs.map(h => `<button class="htab${h.id === V.statsHabit ? ' on' : ''}" style="--hcol:${colorOf(h.id)}" data-act="statsHabit" data-h="${h.id}">${esc(h.name)}</button>`).join('')}</div>
        ${streakChart(ym)}</section>
      <section><h2>Nivel de poder por día</h2><div class="desc">Cada barra es el XP del día; el color indica tu transformación. Toca una barra para ir a ese día.</div><div class="chart" style="margin-top:10px">${powerChart(ym)}</div></section>
      <section><h2>Calendario de transformaciones</h2><div class="cal" style="margin-top:10px">${DOWS.map(d => `<div class="dow">${d}</div>`).join('')}${Array.from({ length: D.dow(`${ym}-01`) }, () => '<div class="cday blank"></div>').join('')}${D.monthDays(ym).map(d => { const lvl = C.level(d), x = C.xp(d), fut = d > t; return `<div class="cday${d === t ? ' today' : ''}${fut ? ' future' : ''}" ${fut ? '' : `data-act="gotoDay" data-iso="${d}"`} style="box-shadow:inset 0 -3px 0 ${x > 0 ? L[lvl].c : 'transparent'}"><div class="n">${+d.slice(8)}</div>${fut ? '<div class="e">✨</div>' : imgOf(lvl)}<div class="lv">${fut ? '' : esc(L[lvl].name)}</div></div>`; }).join('')}</div></section>
      <section><h2>Ranking de hábitos</h2><div class="desc">Veces completado en ${sm.days.length} días transcurridos.</div><div style="margin-top:10px">${hs.map(h => { const act = sm.days.filter(d => C.isActive(h, d)), full = act.filter(d => C.isDone(d, h.id)).length, part = act.filter(d => C.subOf(d, h.id)).length, max = Math.max(1, act.length); return `<div class="hrow"><div class="hn">${esc(h.name)}</div><div class="tr"><div class="fl" style="width:${full / max * 100}%;background:${full >= max * .65 ? '#f2c14e' : '#5E9FE8'}"></div></div><div class="hv">${full}/${act.length}${part ? ` · ${part} parc.` : ''}</div></div>`; }).join('')}</div></section>`;
  }
  function streakChart(ym) {
    const hid = V.statsHabit; if (!hid) return '';
    const series = C.streakSeries(hid, ym), color = colorOf(hid), n = D.daysInMonth(ym);
    const W = 920, H = 300, p = { l: 44, r: 18, t: 20, b: 36 }, pw = W - p.l - p.r, ph = H - p.t - p.b;
    const max = Math.max(5, ...series.map(s => s.level)) + 1;
    const x = d => p.l + (d - 1) * pw / Math.max(1, n - 1), y = v => p.t + ph - v * ph / max;
    let o = '';
    const step = Math.max(1, Math.ceil(max / 6));
    for (let v = 0; v <= max; v += step) o += `<line x1="${p.l}" x2="${W - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="#ffffff14"/><text x="${p.l - 8}" y="${y(v) + 4}" fill="#ffffff80" font-size="11" text-anchor="end">${v}</text>`;
    for (const d of [1, 5, 10, 15, 20, 25, n]) o += `<text x="${x(d)}" y="${H - 12}" fill="#ffffff80" font-size="11" text-anchor="middle">${d}</text>`;
    series.forEach((s, i) => { const d = +s.iso.slice(8); if (i) { const pr = series[i - 1]; o += `<line x1="${x(d - 1)}" y1="${y(pr.level)}" x2="${x(d)}" y2="${y(s.level)}" stroke="${s.level < pr.level ? '#ff5d5d' : color}" stroke-width="4" stroke-linecap="round"/>`; } });
    series.forEach(s => { const d = +s.iso.slice(8); o += `<circle cx="${x(d)}" cy="${y(s.level)}" r="4.5" fill="${s.inactive ? '#555' : s.done ? color : '#ff5d5d'}" stroke="#0f1520" stroke-width="2"><title>${D.short(s.iso)}: ${s.inactive ? 'no activo' : s.done ? 'cumplido (+1)' : 'fallado (−1)'} · nivel ${s.level}</title></circle>`; });
    const last = series.at(-1);
    return `<div class="cards" style="margin:4px 0 10px"><div class="kpi"><div class="k">Nivel actual</div><div class="v" style="color:${color}">${last?.level ?? 0}</div></div><div class="kpi"><div class="k">Máximo del mes</div><div class="v">${Math.max(0, ...series.map(s => s.level))}</div></div><div class="kpi"><div class="k">Días completados</div><div class="v">${series.filter(s => s.done).length}/${series.filter(s => !s.inactive).length}</div></div><div class="kpi"><div class="k">Racha pura actual</div><div class="v">${last?.raw ?? 0} 🔥</div><div class="s">mejor del mes: ${C.bestRaw(series)}</div></div></div><div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Racha resiliente">${o}</svg></div>`;
  }
  function powerChart(ym) {
    const days = D.monthDays(ym), t = today(), W = 980, H = 290, pl = 32, pb = 26, pt = 14, bw = (W - pl - 8) / days.length, y = v => pt + (H - pb - pt) * (1 - v / 11);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Poder por día">`;
    [0, 2, 4, 6, 8, 10, 11].forEach(v => s += `<line x1="${pl}" x2="${W - 4}" y1="${y(v)}" y2="${y(v)}" stroke="#ffffff1a" stroke-dasharray="3 4"/><text x="${pl - 7}" y="${y(v) + 4}" font-size="11" fill="#ffffff8c" text-anchor="end">${v}</text>`);
    days.forEach((d, i) => {
      const xpv = d > t ? 0 : C.xp(d), lv = Math.floor(xpv + 1e-9), x = pl + i * bw + 2, w = Math.max(6, bw - 6), col = xpv ? L[lv].c : '#ffffff22';
      s += `<rect data-act="gotoDay" data-iso="${d}" x="${x}" y="${xpv ? y(xpv) : H - pb - 3}" width="${w}" height="${xpv ? Math.max(3, H - pb - y(xpv)) : 3}" rx="4" fill="${col}" style="cursor:pointer"><title>${D.short(d)} · ${L[lv].name} · ${C.fmtXP(xpv)} XP</title></rect>`;
      if (xpv) s += `<text x="${x + w / 2}" y="${y(xpv) - 5}" font-size="10" fill="${col}" text-anchor="middle" font-weight="700">${C.fmtXP(xpv)}</text>`;
      if (i % 2 === 0) s += `<text x="${x + w / 2}" y="${H - 8}" font-size="10.5" fill="#ffffff80" text-anchor="middle">${i + 1}</text>`;
    });
    return s + '</svg>';
  }

  /* ===================== PROGRESO ===================== */
  function renderProgress() {
    const S = C.S, W = S.wallet, cym = D.ym(today()), eco = C.monthEconomy(cym), tot = C.walletTotals(), cfg = C.monthCfg(cym);
    const cum = C.cumulativeXP(), cl = C.cumLevel(cum), pct = Math.min(100, (cum - cl.cur) / (cl.next - cl.cur) * 100);
    const B = S.baseline;
    const histMonths = [...new Set(C.dataDates().map(D.ym))].sort().reverse();
    const goal = W.items.find(x => x.id === W.goal && !x.redeemed);
    const bestHist = Math.max(B?.best || 0, ...C.dataDates().map(C.level));
    const hit = new Set([...(B?.levels || []), ...C.dataDates().map(C.level)]);
    const cats = ['Todas', ...Object.keys(CATS)];
    const items = W.items.filter(r => W.filter === 'Todas' || r.cat === W.filter);
    const lastExp = S.lastExportAt ? Math.floor((Date.now() - Date.parse(S.lastExportAt)) / 864e5) : null;
    $('pane-progress').innerHTML = `<div class="pane-head"><div class="kicker">TRAYECTORIA</div><h2>Tu poder acumulado y recompensas</h2></div>
    <section style="border-color:#f5c76a55;background:radial-gradient(circle at 85% 0,#f5c76a18,transparent 45%),var(--surface)">
      <div class="between"><div><h2>🐲 Nivel de Guerrero</h2><div class="desc">Suma todo tu historial${B ? ', incluido el cierre de septiembre y octubre' : ''}. La transformación diaria se gana cada día.</div></div><span class="pill gold">CONTINUIDAD ACTIVA</span></div>
      <div class="cards" style="margin-top:12px;margin-bottom:0">
        <div class="kpi"><div class="k">Nivel acumulado</div><div class="v" style="color:var(--gold)">Nivel ${cl.L}</div><div class="track"><div style="width:${pct}%"></div></div><div class="s">${C.fmtXP(cum)} XP · faltan ${C.fmtXP(cl.next - cum)} para nivel ${cl.L + 1}</div></div>
        <div class="kpi hero-k">${imgOf(bestHist)}<div><div class="k">Mejor forma histórica</div><div class="v" style="font-size:16px;color:${L[bestHist].c}">${esc(L[bestHist].name)}</div></div></div>
        <div class="kpi"><div class="k">Pozo heredado ${W.legacyEstimate ? '· estimado' : '· ajustado'}</div><div class="v" style="color:var(--green);font-size:20px">${pesos(W.legacyAmount)}</div><div class="row" style="margin-top:6px"><input class="input" style="height:32px;width:110px" type="number" min="0" step="50" id="legacyInput" value="${W.legacyAmount}"><button class="btn sm blue" data-act="legacyApply">Ajustar</button></div></div>
        <div class="kpi"><div class="k">Meses</div>${histMonths.map(m => { const s = C.monthSummary(m); return `<div class="s"><b style="text-transform:capitalize">${D.monthName(m, false)}</b>: ${C.fmtXP(s.total)} XP · ${s.full} hábitos</div>`; }).join('')}${(B?.summary || []).filter(s => !histMonths.includes(s.ym)).map(s => `<div class="s"><b>${esc(s.name)}</b>: ${C.fmtXP(s.xp)} XP · ${s.habits} hábitos (cierre)</div>`).join('')}</div>
      </div>
    </section>
    <section style="border-color:#f2c14e5c">
      <div class="between"><div><h2>💰 Economía de disciplina</h2><div class="desc">Un pago por hábito y día · un bonus por semana 7/7 · al llegar al límite del mes sigues ganando Ki.</div></div><span class="pill green">🛡️ Anti-farmeo</span></div>
      <div class="grid2" style="margin-top:12px">
        <div class="pool"><div class="eyebrow" style="color:var(--gold)">💰 Pozo de recompensas</div><div class="money">${pesos(tot.balance)}</div><div class="small" style="margin-top:12px;font-weight:700">${goal ? `Ahorrando para: ${esc(goal.name)} — ${pesos(goal.price)}` : 'Elige una meta en la tienda'}</div>${goal ? `<div class="track"><div style="width:${Math.min(100, tot.balance / goal.price * 100)}%"></div></div><div class="tiny muted">${tot.balance >= goal.price ? '🏆 Ya puedes canjearla' : `Faltan ${pesos(goal.price - tot.balance)}`}</div>` : ''}</div>
        <div class="grid2" style="gap:8px">
          <div class="kpi"><div class="k">Ganado en ${D.monthName(cym, false)}</div><div class="v" style="color:var(--green);font-size:20px">${pesos(eco.earned)}</div><div class="s">de ${pesos(eco.gross)} generado</div></div>
          <div class="kpi"><div class="k">Disponible del límite</div><div class="v" style="color:#ffd75f;font-size:20px">${pesos(eco.left)}</div><div class="track"><div style="width:${eco.cap ? Math.min(100, eco.earned / eco.cap * 100) : 100}%"></div></div></div>
          <div class="kpi"><div class="k">Gastado histórico</div><div class="v" style="color:var(--red);font-size:20px">${pesos(tot.spent)}</div></div>
          <div class="kpi"><div class="k">Ki virtual</div><div class="v" style="color:var(--blue);font-size:20px">${tot.ki} ⚡</div></div>
        </div>
      </div>
      <details class="fold" style="margin:12px 0 0"><summary>⚙️ Límite y valores de ${D.monthName(cym)}</summary><section>
        <label class="field">Límite mensual<input class="input" type="number" min="0" step="1000" data-act="cap" value="${cfg.cap}"></label>
        <div class="desc" style="margin:8px 0">Los cambios aplican solo a ${D.monthName(cym)}; los meses anteriores conservan sus valores.</div>
        ${C.visibleHabits().map(h => `<label class="rate-row"><span>${esc(h.name)}</span><input class="input" type="number" min="0" step="25" data-act="rate" data-h="${h.id}" value="${C.rateOf(cym, h.id)}"></label>`).join('')}
      </section></details>
    </section>
    <section>
      <div class="between"><div><h2>🏪 Tienda de recompensas</h2><div class="desc">Crea metas reales y canjéalas solo cuando tú decidas.</div></div><button class="btn sm blue" data-act="shopForm">＋ Crear</button></div>
      ${V.shopForm ? `<div class="grid2" style="margin-top:12px"><input class="input" id="rwName" placeholder="Nombre"><input class="input" id="rwPrice" type="number" min="100" step="100" placeholder="Precio"><select class="input" id="rwCat">${Object.keys(CATS).map(c => `<option>${c}</option>`).join('')}</select><div class="row"><button class="btn sm" data-act="rwImage">📷 ${V.pendingImage ? 'Imagen lista' : 'Imagen'}</button><button class="btn sm primary" data-act="rwSave">Guardar</button></div></div>` : ''}
      <div class="filters">${cats.map(c => `<button class="chip-btn${W.filter === c ? ' on' : ''}" data-act="filter" data-c="${c}">${c === 'Todas' ? '✨' : CATS[c]} ${c}</button>`).join('')}</div>
      <div class="rewards">${items.map(r => { const ok = tot.balance >= r.price && !r.redeemed; return `<article class="reward${ok ? ' ok' : ''}${r.redeemed ? ' redeemed' : ''}"><div class="ri">${r.image ? `<img src="${r.image}" alt="">` : CATS[r.cat] || '🎁'}</div><div class="between"><span class="rn">${esc(r.name)}</span><span class="rp">${pesos(r.price)}</span></div><div class="rs">${r.redeemed ? '🏆 CANJEADA' : ok ? 'DISPONIBLE PARA CANJEAR' : `FALTAN ${pesos(r.price - tot.balance)}`}</div><div class="ra"><button class="btn sm${W.goal === r.id ? ' primary' : ''}" data-act="goal" data-id="${r.id}" ${r.redeemed ? 'disabled' : ''}>${W.goal === r.id ? 'META' : 'Meta'}</button><button class="btn sm" data-act="redeem" data-id="${r.id}" ${ok ? '' : 'disabled'}>Canjear</button><button class="btn sm ghost" style="flex:0 0 34px" data-act="rwDel" data-id="${r.id}" aria-label="Eliminar">×</button></div></article>`; }).join('') || '<div class="desc">Sin recompensas en esta categoría.</div>'}</div>
    </section>
    <details class="fold"><summary>📜 Historial económico</summary><section><div class="tx"><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Detalle</th><th>Monto</th><th>Saldo</th></tr></thead><tbody>${W.log.slice(0, 150).map(t => `<tr><td>${new Date(t.date).toLocaleDateString('es-CL')}</td><td>${esc(t.type)}</td><td>${esc(t.detail)}</td><td class="${t.amount >= 0 ? 'plus' : 'minus'}">${t.amount >= 0 ? '+' : ''}${pesos(t.amount)}</td><td>${pesos(t.balance)}</td></tr>`).join('') || '<tr><td colspan="5">Sin movimientos.</td></tr>'}</tbody></table></div></section></details>
    <details class="fold"><summary>🔥 Escala de transformaciones</summary><section><div class="ladder">${L.map(l => `<div class="lrow${hit.has(l.n) ? ' hit' : ''}"><span class="chip" style="background:${l.c}"></span>${imgOf(l.n)}<span class="ln">${esc(l.name)}</span><span class="lc">Nivel ${l.n}${hit.has(l.n) ? ' · ✔' : ''}</span></div>`).join('')}</div></section></details>
    <details class="fold"><summary>🧩 Hábitos (agregar, renombrar, retirar)</summary><section>
      <div class="desc" style="margin-bottom:8px">Un hábito retirado deja de contar desde hoy, pero su historial se conserva. Uno nuevo cuenta desde hoy.</div>
      ${S.habits.map(h => `<div class="habit-admin"><input class="input" data-act="habitName" data-h="${h.id}" value="${esc(h.name)}" ${h.archivedAt ? 'disabled' : ''}><span class="tiny muted">${h.archivedAt ? 'retirado ' + D.short(h.archivedAt) : h.createdAt ? 'desde ' + D.short(h.createdAt) : ''}</span>${h.archivedAt ? `<button class="btn sm" data-act="habitRestore" data-h="${h.id}">Restaurar</button>` : `<button class="btn sm danger" data-act="habitArchive" data-h="${h.id}">Retirar</button>`}</div>`).join('')}
      <div class="row" style="margin-top:10px"><input class="input" id="newHabit" placeholder="Nuevo hábito con emoji, ej.: Leer 📚" style="flex:1"><button class="btn sm primary" data-act="habitAdd">Agregar</button></div>
    </section></details>
    <details class="fold"><summary>🎬 Vídeos de transformación</summary><section>
      <div class="row"><label class="toggle"><input type="checkbox" data-act="cinemaToggle" ${S.cinema.enabled ? 'checked' : ''}> Activar vídeos</label><label class="toggle"><input type="checkbox" data-act="cinemaSound" ${S.cinema.sound ? 'checked' : ''}> Con audio</label></div>
      <div class="desc">Clips incluidos: Super Saiyan (nivel 4), Super Saiyan 3 (nivel 6) y Super Saiyan 4 (nivel 8). Se reproducen una vez por día y forma.</div>
      <div class="row" style="margin-top:8px">${Object.keys(CLIPS).map(k => `<button class="btn sm blue" data-act="clipTest" data-l="${k}">▶ ${L[k].name}</button>`).join('')}</div>
    </section></details>
    <section id="backupSection" style="border-color:#79b7ff44">
      <h2>🛟 Respaldo</h2><div class="desc">Todo se guarda en este teléfono. Descarga una copia cada semana y guárdala en Drive o en el PC.${lastExp === null ? ' <b style="color:#ffb347">Aún no has descargado ningún respaldo.</b>' : ` Último respaldo: hace ${lastExp} día${lastExp === 1 ? '' : 's'}.`}</div>
      <div class="actions"><button class="btn primary" data-act="export">⬇ Descargar respaldo</button><button class="btn" data-act="import">⬆ Importar / recuperar</button>${C.safetyCopy() ? '<button class="btn ghost" data-act="undoImport">↺ Deshacer última importación</button>' : ''}</div>
    </section>`;
  }

  /* ===================== Cine ===================== */
  function playClip(level, key) {
    const box = $('cine'), v = $('cineVideo'), play = $('cinePlay');
    $('cineTitle').textContent = '¡Transformación: ' + L[level].name + '!';
    box.hidden = false; play.hidden = true;
    const close = () => { v.pause(); v.removeAttribute('src'); v.load(); box.hidden = true; if (key) { C.S.cinema.seen[key] = true; C.save(); } };
    v.src = CLIPS[level]; v.muted = !C.S.cinema.sound; v.currentTime = 0;
    v.onended = close; v.onerror = () => { toast('No encontré el clip en media_extraida/; tu progreso quedó guardado'); close(); };
    v.ontimeupdate = () => { if (level !== 6 && v.currentTime >= C.S.cinema.seconds) close(); };
    $('cineSkip').onclick = close;
    const attempt = () => v.play().then(() => play.hidden = true).catch(() => play.hidden = false);
    play.onclick = attempt; attempt();
  }

  /* ===================== Respaldo: importar ===================== */
  function openImport() {
    const box = $('modalBox');
    box.innerHTML = `<div class="between"><h2>Importar o recuperar progreso</h2><button class="btn sm ghost" data-m="close">✕</button></div>
      <div class="desc">Acepta el respaldo del tracker de noviembre (versión 3) o uno descargado desde esta app. Revisas el contenido antes de aplicar; se guarda una copia de lo actual para poder deshacer.</div>
      <div class="actions"><button class="btn primary" data-m="pick">Seleccionar archivo JSON</button></div>
      <details style="margin-top:12px"><summary class="small muted">¿No se abre el selector? Pega el JSON</summary><textarea id="pasteJson" class="input" style="height:120px;padding:10px;margin-top:8px;font-family:monospace;font-size:11px"></textarea><button class="btn sm" data-m="paste" style="margin-top:6px">Revisar JSON pegado</button></details>
      <div id="impOut"></div>`;
    $('modal').hidden = false;
  }
  let pending = null;
  function stageImport(text, source) {
    const out = $('impOut'); pending = null;
    try {
      const r = C.parseBackup(text);
      let next = r.state;
      if (r.kind === 'v3' && C.hasData()) next = C.mergeV3(r.state, r.month);
      const info = C.describe(next);
      const prevS = C.S; C._setState(C.normalize(next)); const tot = C.walletTotals(); C._setState(prevS);
      const exp = r.kind === 'v3' ? next.migratedFrom?.expectedBalance : null;
      pending = next;
      out.innerHTML = `<div class="preview"><b>${esc(source)}</b><br>${r.kind === 'v3' ? `Tracker de ${D.monthName(r.month)} (formato anterior) → se convierte al formato por fechas.` : 'Respaldo de esta app.'}<br>${info.days} días con registro · ${info.full} hábitos completos · ${info.from ? `${D.short(info.from)} ${info.from.slice(0, 4)} → ${D.short(info.to)} ${info.to.slice(0, 4)}` : 'sin días'}<br>Saldo calculado: <b>${pesos(tot.balance)}</b>${exp != null ? ` · saldo del archivo: ${pesos(exp)} ${Math.abs(exp - tot.balance) < 1 ? '✅ coincide' : '⚠️ difiere (se usa el recalculado)'}` : ''}${r.kind === 'v3' && C.hasData() ? '<br>Se reemplaza ese mes y se conservan los demás meses y tus desafíos.' : ''}</div><div class="actions" style="justify-content:flex-end"><button class="btn" data-m="close">Cancelar</button><button class="btn primary" data-m="apply">Restaurar progreso</button></div>`;
    } catch (e) { out.innerHTML = `<div class="err">${esc(e instanceof SyntaxError ? 'No pude leer el JSON. Usa el archivo original, sin editarlo.' : e.message)}</div>`; }
  }
  function applyImport() {
    if (!pending) return;
    if (!C.applyState(pending)) { $('impOut').innerHTML = '<div class="err">No se pudo guardar (almacenamiento lleno o bloqueado). Tus datos anteriores siguen intactos.</div>'; return; }
    pending = null; $('modal').hidden = true; V.day = today(); V.statsYm = D.ym(today());
    render(); toast('Progreso restaurado · saldo ' + pesos(C.walletTotals().balance));
  }
  function exportBackup() {
    C.S.lastExportAt = new Date().toISOString(); C.save();
    if (window.Native && window.Native.isNative) {
      window.Native.saveBackup(`respaldo-goku-${today()}.json`, JSON.stringify(C.exportPayload(), null, 1))
        .then(p => { toast('Respaldo guardado en ' + p); render(); }).catch(() => toast('No se pudo guardar el respaldo'));
      return;
    }
    const b = new Blob([JSON.stringify(C.exportPayload(), null, 1)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = `respaldo-goku-${today()}.json`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500); toast('Respaldo descargado'); render();
  }

  /* ===================== Eventos ===================== */
  function shiftMonth(ym, d) { const r = C.monthRange(), n = D.addMonths(ym, d); return n < r.first ? r.first : n > r.last ? r.last : n; }
  function onClick(e) {
    const el = e.target.closest('[data-act]'); if (!el || el.tagName === 'INPUT' || el.tagName === 'SELECT') return;
    const a = el.dataset.act, S = C.S, day = V.day;
    switch (a) {
      case 'day': V.day = el.dataset.iso; V.openSub = null; renderToday(); break;
      case 'goToday': V.day = today(); renderToday(); break;
      case 'dayMonth': { const ym = shiftMonth(D.ym(V.day), +el.dataset.d), last = D.monthDays(ym).filter(d => d <= today()).at(-1); V.day = last || `${ym}-01`; renderToday(); break; }
      case 'statsMonth': V.statsYm = shiftMonth(V.statsYm, +el.dataset.d); renderStats(); break;
      case 'statsHabit': V.statsHabit = el.dataset.h; renderStats(); break;
      case 'gotoDay': V.day = el.dataset.iso; UI.show('today'); setTimeout(() => $('trackerSection')?.scrollIntoView({ behavior: 'smooth' }), 50); break;
      case 'openSub': V.openSub = V.openSub === el.dataset.h ? null : el.dataset.h; renderToday(); break;
      case 'editSub': V.editSub = !V.editSub; renderToday(); break;
      case 'useSub': commit(day, () => C.toggleSub(day, el.dataset.h, el.dataset.s)); break;
      case 'subAdd': S.subDefs[el.dataset.h].push({ id: 'sub_' + Date.now(), name: 'Nueva alternativa', xp: .5, cash: 0 }); C.save(); renderToday(); break;
      case 'subDel': if (confirm('¿Eliminar esta alternativa? Los días que la usaban quedarán sin registrar.')) commit(day, () => { const h = el.dataset.h, s = el.dataset.s; S.subDefs[h] = S.subDefs[h].filter(x => x.id !== s); for (const r of Object.values(S.days)) if (r.sub[h] === s) delete r.sub[h]; }, { video: false }); break;
      case 'allDone': commit(day, () => C.activeHabits(day).forEach(h => C.setDone(day, h.id, true))); break;
      case 'clearDay': if (confirm(`¿Limpiar los hábitos del ${D.short(day)}?`)) commit(day, () => C.activeHabits(day).forEach(h => C.setDone(day, h.id, false)), { video: false }); break;
      case 'openFold': { const f = $(el.dataset.fold); if (f) { f.open = true; f.scrollIntoView({ behavior: 'smooth', block: 'start' }); } break; }
      case 'orb': { const iso = el.dataset.iso, h = C.weekStatus(D.weekStart(iso)).habit; C.setWeek(D.weekStart(iso), {}); commit(iso, () => C.setDone(iso, h, !C.isDone(iso, h))); keepFold('foldWeek'); break; }
      case 'skillDone': { const ym = el.dataset.ym, sk = mysticSkills(ym).map(s => ({ ...s })); sk[+el.dataset.i].done = !sk[+el.dataset.i].done; S.mystic[ym] = sk; C.save(); renderToday(); keepFold('foldMystic'); if (sk.every(s => s.done)) toast('¡Potencial desbloqueado: Gohan Místico!'); break; }
      case 'goChallenge': UI.show('challenge'); break;
      case 'legacyApply': { const v = Math.max(0, Math.round(+$('legacyInput').value || 0)); fx(C.mutate(() => { S.wallet.legacyAmount = v; S.wallet.legacyEstimate = false; }, 'Ajuste manual del saldo heredado')); renderProgress(); break; }
      case 'shopForm': V.shopForm = !V.shopForm; renderProgress(); break;
      case 'rwImage': $('fileImage').click(); break;
      case 'rwSave': { const name = $('rwName').value.trim(), price = Math.max(0, +$('rwPrice').value || 0); if (!name || price < 100) { toast('Escribe un nombre y un precio de al menos $100'); return; } S.wallet.items.push({ id: 'r' + Date.now(), name, price, cat: $('rwCat').value, image: V.pendingImage, redeemed: false }); V.pendingImage = ''; V.shopForm = false; C.save(); renderProgress(); toast('Recompensa agregada'); break; }
      case 'filter': S.wallet.filter = el.dataset.c; C.save(); renderProgress(); break;
      case 'goal': S.wallet.goal = el.dataset.id; C.save(); renderProgress(); break;
      case 'redeem': { const r = S.wallet.items.find(x => x.id === el.dataset.id); if (r && confirm(`¿Canjear «${r.name}» por ${pesos(r.price)}?`) && C.redeem(r.id)) { fx(-r.price); toast('¡Recompensa desbloqueada!'); renderProgress(); } break; }
      case 'rwDel': { const r = S.wallet.items.find(x => x.id === el.dataset.id); if (r && confirm(`¿Eliminar «${r.name}»?`)) { S.wallet.items = S.wallet.items.filter(x => x.id !== r.id); if (S.wallet.goal === r.id) S.wallet.goal = ''; C.save(); renderProgress(); } break; }
      case 'habitArchive': { const h = C.habit(el.dataset.h); if (confirm(`¿Retirar «${h.name}» desde hoy? Su historial se conserva.`)) { C.mutate(() => { h.archivedAt = today(); C.setDone(today(), h.id, false); }); renderProgress(); } break; }
      case 'habitRestore': { const h = C.habit(el.dataset.h); C.mutate(() => { delete h.archivedAt; }); renderProgress(); break; }
      case 'habitAdd': { const name = $('newHabit').value.trim(); if (!name) return; const id = 'h_' + name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) + '_' + Date.now().toString(36).slice(-4); S.habits.push({ id, name, createdAt: today() }); S.subDefs[id] = C.defaultSubDefs(id); C.save(); renderProgress(); toast('Hábito agregado desde hoy'); break; }
      case 'clipTest': playClip(+el.dataset.l, null); break;
      case 'export': exportBackup(); break;
      case 'import': openImport(); break;
      case 'undoImport': { const prev = C.safetyCopy(); if (prev && confirm('¿Volver a los datos que tenías antes de la última importación?')) { C.applyState(prev); render(); toast('Importación deshecha'); } break; }
    }
  }
  function keepFold(id) { const f = $(id); if (f) f.open = true; }
  function onChange(e) {
    const el = e.target, a = el.dataset.act; if (!a) return;
    const S = C.S, cym = D.ym(today());
    switch (a) {
      case 'toggle': commit(V.day, () => C.setDone(V.day, el.dataset.h, el.checked)); break;
      case 'subEdit': { const x = S.subDefs[el.dataset.h].find(s => s.id === el.dataset.s); if (!x) return; const f = el.dataset.f; commit(V.day, () => { x[f] = f === 'name' ? (el.value.trim() || x.name) : Math.max(0, f === 'xp' ? Math.min(1, +el.value || 0) : +el.value || 0); }, { video: false }); break; }
      case 'weekHabit': commit(V.day, () => C.setWeek(el.dataset.ws, { habit: el.value }), { video: false, label: 'Misión semanal actualizada' }); keepFold('foldWeek'); break;
      case 'weekReward': C.setWeek(el.dataset.ws, { reward: el.value }); C.save(); break;
      case 'skillName': { const ym = el.dataset.ym, sk = mysticSkills(ym).map(s => ({ ...s })); sk[+el.dataset.i].name = el.value; S.mystic[ym] = sk; C.save(); break; }
      case 'cinemaToggle': S.cinema.enabled = el.checked; C.save(); toast(el.checked ? 'Vídeos activados' : 'Solo animaciones'); break;
      case 'cinemaSound': S.cinema.sound = el.checked; C.save(); break;
      case 'cap': fx(C.mutate(() => { C.monthCfg(cym, true).cap = Math.max(0, +el.value || 0); }, 'Límite mensual actualizado')); renderProgress(); break;
      case 'rate': fx(C.mutate(() => { C.monthCfg(cym, true).rates[el.dataset.h] = Math.max(0, +el.value || 0); }, 'Valor por hábito actualizado')); renderProgress(); break;
      case 'habitName': { const h = C.habit(el.dataset.h); if (h && el.value.trim()) { h.name = el.value.trim(); C.save(); toast('Hábito renombrado'); } break; }
    }
  }
  function onModal(e) {
    const b = e.target.closest('[data-m]'); if (!b) { if (e.target.id === 'modal') $('modal').hidden = true; return; }
    const m = b.dataset.m;
    if (m === 'close') $('modal').hidden = true;
    if (m === 'pick') $('fileImport').click();
    if (m === 'paste') stageImport($('pasteJson').value, 'JSON pegado');
    if (m === 'apply') applyImport();
  }

  /* ===================== Render y navegación ===================== */
  function render() {
    if (V.tab === 'today') renderToday();
    else if (V.tab === 'stats') renderStats();
    else if (V.tab === 'progress') renderProgress();
    else if (V.tab === 'challenge' && window.Challenge) window.Challenge.render();
    else if (V.tab === 'quest' && window.Quest) window.Quest.render();
    const dot = $('chDot'); if (dot) dot.hidden = C.challengeDoneToday();
  }
  function show(tab) {
    V.tab = tab;
    document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    document.querySelectorAll('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== tab);
    render(); window.scrollTo({ top: 0 });
    if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab);
  }
  function init() {
    ['pane-today', 'pane-stats', 'pane-progress'].forEach(id => { $(id).addEventListener('click', onClick); $(id).addEventListener('change', onChange); });
    $('modal').addEventListener('click', onModal);
    $('fileImport').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if ($('modal').hidden) openImport(); stageImport(await f.text(), 'Archivo: ' + f.name); });
    $('fileImage').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 650000) { toast('Usa una imagen menor a 650 KB'); return; } const r = new FileReader(); r.onload = () => { V.pendingImage = r.result; renderProgress(); }; r.readAsDataURL(f); });
    document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
  }

  window.UI = { init, render, show, commit, toast, fx, V, esc, pesos, playClip, exportBackup, openImport };
})();
