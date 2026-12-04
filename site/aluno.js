/* Página do aluno. O plano vem do link (#...). O que o aluno marca fica só no celular dele. */
(async () => {
  const F = window.FIT, $ = (id) => document.getElementById(id), e = Fit.esc, app = $('app');
  Fit.tema(); Fit.dock('aluno');
  const token = location.hash.slice(1);
  let P;
  if (token) {
    try { P = await Fit.decode(token); } catch { app.innerHTML = '<div class="empty"><h1>Link incompleto</h1><p>Peça o link de novo para sua equipe.</p></div>'; return; }
  } else P = window.PLANO_EXEMPLO;

  const KEY = 'rf:' + (token.slice(-24) || 'exemplo');
  const st = Object.assign({ comi: {}, agua: {}, hist: {}, sess: null, treinos: [] }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  const save = () => localStorage.setItem(KEY, JSON.stringify(st));
  const hoje = new Date().toLocaleDateString('sv');
  const toast = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 1900); };
  const tick = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
  const temDieta = !!P.dieta?.refeicoes?.length, temTreino = !!P.treino?.dias?.length;
  const dias = Math.ceil((new Date(P.ate + 'T23:59') - new Date()) / 864e5);
  const primeiro = P.nome.split(' ')[0];
  document.title = `Plano de ${primeiro} · ${F.marca}`;

  // ---- abas (só o que o profissional liberou)
  let tab = new URLSearchParams(location.search).get('aba') || (st.sess ? 'treino' : 'hoje');
  if ((tab === 'dieta' && !temDieta) || (tab === 'treino' && !temTreino)) tab = 'hoje';
  const bar = $('tabbar');
  bar.hidden = false;
  bar.querySelector('[data-tab="dieta"]').hidden = !temDieta;
  bar.querySelector('[data-tab="treino"]').hidden = !temTreino;
  bar.style.gridTemplateColumns = `repeat(${1 + temDieta + temTreino},1fr)`;
  bar.onclick = (ev) => { const b = ev.target.closest('button'); if (b) { tab = b.dataset.tab; draw(); scrollTo(0, 0); } };

  const totalDia = temDieta ? Fit.macros(P.dieta.refeicoes.flatMap((r) => r.itens)) : null;
  const copos = temDieta ? Math.round((P.dieta.agua || 2) * 4) : 0; // copos de 250 ml
  const litros = (n) => (n * 0.25).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // ---- garrafa de água: enche com onda
  function garrafa() {
    const n = st.agua[hoje] || 0, pct = Math.min(100, (n / copos) * 100);
    return `<div class="water">
      <div class="bottle" role="img" aria-label="${litros(n)} de ${litros(copos)} litros">
        <div class="bottle__fill" id="fill" style="--lvl:${pct}%"><svg class="wave" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0z"/></svg><svg class="wave wave--2" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0z"/></svg></div>
        <span class="bottle__marks" aria-hidden="true">${Array.from({ length: 3 }, () => '<i></i>').join('')}</span>
      </div>
      <div class="water__info"><b class="num"><span id="litros">${litros(n)}</span> L</b><small class="num">de ${litros(copos)} L hoje</small>
        <button class="btn btn--acc water__add" data-agua="1">${Fit.emo('1f4a7')} Bebi um copo</button>
        <button class="water__undo" data-agua="-1"${n ? '' : ' disabled'}>Desfazer</button></div>
    </div>`;
  }

  function hojeView() {
    const comidas = (st.comi[hoje] || []).length;
    return `
      <header class="hello"><small>${e(F.marca)}</small><h1>Oi, ${e(primeiro)}</h1>
        <p>Plano válido até ${new Date(P.ate + 'T12:00').toLocaleDateString('pt-BR')}</p>
        ${dias <= 7 ? `<div class="warn">${dias < 0 ? 'Seu plano venceu.' : `Faltam ${dias} dias para renovar.`} <a href="${Fit.wa(F.whatsapp, `Oi! Quero renovar meu plano (${P.nome}).`)}" target="_blank" rel="noopener"><u>Renovar</u></a></div>` : ''}
      </header>
      ${temTreino ? `<button class="next" data-go="treino">${Fit.emo('1f3cb')}<span><small>${st.sess ? 'Treino em andamento' : 'Treino de hoje'}</small><b>${e(P.treino.dias[st.sess ? st.sess.dia : proxDia()].nome)}</b></span><em>${st.sess ? 'Continuar' : 'Começar'}</em></button>` : ''}
      ${temDieta ? `<button class="next next--light" data-go="dieta">${Fit.emo('1f957')}<span><small>Refeições de hoje</small><b class="num">${comidas} de ${P.dieta.refeicoes.length} feitas</b></span><em>Ver dieta</em></button>
      <h2 class="h2">Água</h2>${garrafa()}` : ''}
      ${P.obs ? `<div class="obs"><b>Recado da equipe:</b> ${e(P.obs)}</div>` : ''}
      ${st.treinos.length ? `<h2 class="h2">Últimos treinos</h2>${st.treinos.slice(0, 3).map((t) => `<div class="hist"><b>${e(t.nome)}</b><small class="num">${new Date(t.data).toLocaleDateString('pt-BR')} · ${Fit.relogio(t.ms)} · ${t.feitas}/${t.total} séries${t.vol ? ` · ${t.vol.toLocaleString('pt-BR')} kg` : ''}</small></div>`).join('')}` : ''}
      <a class="btn btn--line btn--block" style="margin-top:20px" href="${Fit.wa(F.whatsapp, resumo())}" target="_blank" rel="noopener">Mandar meu resumo de hoje</a>`;
  }

  function dietaView() {
    const feitas = st.comi[hoje] || [];
    return `<header class="hello"><small>Dieta de hoje</small><h1 class="num">${Math.round(totalDia.kcal)} kcal</h1>
      <div class="macros num"><span><b>${Math.round(totalDia.p)} g</b>proteína</span><span><b>${Math.round(totalDia.c)} g</b>carboidrato</span><span><b>${Math.round(totalDia.g)} g</b>gordura</span></div></header>
      ${P.dieta.refeicoes.map((r, i) => { const m = Fit.macros(r.itens); return `
      <article class="meal ${feitas.includes(i) ? 'is-done' : ''}">
        <div class="meal__head"><button class="meal__open" data-open="${i}" aria-expanded="false"><span class="meal__h num">${e(r.h)}</span><span class="meal__t">${e(r.t)}<small class="num">${Math.round(m.kcal)} kcal · ${r.itens.length} itens</small></span></button>
          <button class="check ${feitas.includes(i) ? 'on' : ''}" data-comi="${i}" aria-label="Marcar ${e(r.t)} como feita" aria-pressed="${feitas.includes(i)}">${tick}</button></div>
        <div class="meal__body">${r.itens.map((it) => `<div class="item"><span>${e(it.a)}<small>${e(it.q)}</small></span><span class="num">${Math.round(it.kcal || 0)} kcal<br>P ${it.p || 0} · C ${it.c || 0} · G ${it.g || 0}</span></div>`).join('')}
          ${r.trocas ? `<div class="swap">${Fit.emo('1f501')} <b>Trocas liberadas:</b> ${e(r.trocas)}</div>` : ''}</div>
      </article>`; }).join('')}
      <p class="mut" style="font-size:12px;margin-top:12px">Valores calculados a partir do que a nutricionista cadastrou.</p>`;
  }

  // ---- treino passo a passo, com cronômetro
  function proxDia() { return st.ultimoDia == null ? 0 : (st.ultimoDia + 1) % P.treino.dias.length; }
  let diaSel = null;
  const feitasDe = (xi) => (st.sess?.sets[xi] || []).filter((s) => s?.feito).length;
  function treinoView() {
    const s = st.sess, d = s ? s.dia : diaSel ?? proxDia(), D = P.treino.dias[d];
    if (!s) return `<header class="hello"><small>Treino</small><h1>${e(D.nome)}</h1><p>${D.ex.length} exercícios · cerca de ${Math.round(D.ex.reduce((t, x) => t + x.s * (x.d + 40), 0) / 60)} min</p></header>
      <div class="days">${P.treino.dias.map((x, i) => `<button data-dia="${i}" aria-pressed="${i === d}">${e(x.nome.split('·')[0].trim())}</button>`).join('')}</div>
      ${D.ex.map((x) => `<div class="ex ex--mini"><b>${e(x.n)}</b><small>${x.s} × ${e(x.r)}${x.tipo === 'tempo' ? ' s' : ''} · descanso ${x.d}s</small></div>`).join('')}
      <button class="btn btn--acc btn--block btn--big" id="ini">${Fit.emo('23f1')} Começar treino</button>`;
    const total = D.ex.reduce((t, x) => t + x.s, 0), feitas = D.ex.reduce((t, _, xi) => t + feitasDe(xi), 0);
    return `<div class="clock" role="timer" aria-live="off">
        <div><small>Treino</small><b class="num" id="tTotal">${Fit.relogio(Date.now() - s.ini)}</b></div>
        <div><small>Este exercício</small><b class="num" id="tEx">${Fit.relogio(Date.now() - (s.exT[s.atual]?.ini || Date.now()))}</b></div>
        <div><small>Séries</small><b class="num">${feitas}/${total}</b></div>
        <span class="clock__bar"><i style="width:${(feitas / total) * 100}%"></i></span>
      </div>
      <h1 class="ex-title">${e(D.nome)}</h1>
      ${D.ex.map((x, xi) => exCard(x, xi, xi === s.atual)).join('')}
      <button class="btn btn--line btn--block" style="margin-top:20px" id="fim">Finalizar treino</button>`;
  }
  function exCard(x, xi, aberto) {
    const s = st.sess, h = st.hist[x.n], tempo = x.tipo === 'tempo', sets = s.sets[xi] || [], f = feitasDe(xi), T = s.exT[xi];
    const estado = f >= x.s ? `feito em ${Fit.relogio(T.fim - T.ini)}` : f ? `${f} de ${x.s} séries` : `${x.s} séries`;
    if (!aberto) return `<button class="ex ex--mini ${f >= x.s ? 'is-done' : ''}" data-ir="${xi}"><b>${e(x.n)}</b><small class="num">${estado}</small></button>`;
    return `<article class="ex is-on"><div class="ex__top"><div class="slot ex__media">vídeo do exercício</div>
        <div><p class="ex__name">${e(x.n)}</p><p class="ex__meta">${x.s} × ${e(x.r)} ${tempo ? 'segundos' : 'reps'} · descanso ${x.d}s</p>${x.o ? `<p class="ex__obs">${e(x.o)}</p>` : ''}</div></div>
      <table class="sets"><tr><th>Série</th><th>Última vez</th>${tempo ? '' : '<th>kg</th>'}<th>${tempo ? 'seg' : 'reps'}</th><th><span class="sr">Feito</span></th></tr>
      ${Array.from({ length: x.s }, (_, si) => { const v = sets[si] || {}; return `<tr class="${v.feito ? 'done' : ''}"><td class="num">${si + 1}</td>
        <td class="prev num">${h ? (tempo ? `${h.reps}s` : `${h.kg} × ${h.reps}`) : '—'}</td>
        ${tempo ? '' : `<td><input inputmode="decimal" data-x="${xi}" data-s="${si}" data-f="kg" value="${v.kg ?? h?.kg ?? ''}" aria-label="Carga da série ${si + 1}"></td>`}
        <td><input inputmode="numeric" data-x="${xi}" data-s="${si}" data-f="reps" value="${v.reps ?? h?.reps ?? (tempo ? x.r : '')}" aria-label="${tempo ? 'Segundos' : 'Repetições'} da série ${si + 1}"></td>
        <td><button class="check ${v.feito ? 'on' : ''}" data-x="${xi}" data-s="${si}" data-done aria-label="Concluir série ${si + 1}" aria-pressed="${!!v.feito}">${tick}</button></td></tr>`; }).join('')}</table>
      <button class="ex__skip" data-pular="${xi}">Pular este exercício</button>
    </article>`;
  }

  function resumo() {
    const l = [`Resumo de ${P.nome} · ${new Date().toLocaleDateString('pt-BR')}`];
    if (temDieta) l.push(`Refeições: ${(st.comi[hoje] || []).length}/${P.dieta.refeicoes.length}`, `Água: ${litros(st.agua[hoje] || 0)} L`);
    const t = st.treinos[0];
    if (t) l.push(`Último treino: ${t.nome} em ${Fit.relogio(t.ms)} (${t.feitas}/${t.total} séries)`, ...t.ex.map((x) => `- ${x.n}: ${x.ms ? Fit.relogio(x.ms) : 'não feito'}`));
    return l.join('\n');
  }

  function draw() {
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab));
    app.innerHTML = tab === 'dieta' ? dietaView() : tab === 'treino' ? treinoView() : hojeView();
  }

  // relógio: atualiza só os números, sem redesenhar a tela
  setInterval(() => {
    if (!st.sess || tab !== 'treino') return;
    const a = $('tTotal'), b = $('tEx');
    if (a) a.textContent = Fit.relogio(Date.now() - st.sess.ini);
    if (b) b.textContent = Fit.relogio(Date.now() - (st.sess.exT[st.sess.atual]?.ini || Date.now()));
  }, 500);

  // descanso com anel
  let restTimer = 0;
  function descanso(seg) {
    clearInterval(restTimer);
    const fim = Date.now() + seg * 1000, el = $('rest');
    el.hidden = false; el.style.setProperty('--tot', seg + 's'); el.classList.remove('run'); void el.offsetWidth; el.classList.add('run');
    const up = () => { const r = Math.max(0, Math.round((fim - Date.now()) / 1000)); $('restT').textContent = Fit.relogio(r * 1000);
      if (!r) { clearInterval(restTimer); el.hidden = true; navigator.vibrate?.([200, 80, 200]); toast('Bora para a próxima série'); } };
    up(); restTimer = setInterval(up, 250);
  }
  $('restX').onclick = () => { clearInterval(restTimer); $('rest').hidden = true; };

  function irPara(xi) { // muda o exercício atual e marca o início dele
    const s = st.sess; s.atual = xi; (s.exT[xi] ||= {}).ini ??= Date.now(); save();
  }
  function fechaExercicio(xi) {
    const s = st.sess, D = P.treino.dias[s.dia];
    s.exT[xi].fim = Date.now();
    const prox = D.ex.findIndex((x, i) => i !== xi && feitasDe(i) < x.s && !s.pulados?.includes(i));
    if (prox >= 0) { irPara(prox); toast(`Próximo: ${D.ex[prox].n}`); } else toast('Último exercício feito. Finalize o treino.');
  }

  app.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.go) { tab = b.dataset.go; scrollTo(0, 0); return draw(); }
    if (b.dataset.agua) {
      const n = Math.max(0, (st.agua[hoje] || 0) + +b.dataset.agua); st.agua[hoje] = n; save();
      $('fill').style.setProperty('--lvl', Math.min(100, (n / copos) * 100) + '%'); $('litros').textContent = litros(n);
      app.querySelector('.water__undo').disabled = !n;
      if (+b.dataset.agua > 0) { const d = document.createElement('i'); d.className = 'drop'; app.querySelector('.bottle').appendChild(d); setTimeout(() => d.remove(), 900); if (n === copos) toast('Meta de água batida!'); }
      return;
    }
    if (b.dataset.open != null) { const m = b.closest('.meal'); m.classList.toggle('open'); b.setAttribute('aria-expanded', m.classList.contains('open')); return; }
    if (b.dataset.comi != null) { const i = +b.dataset.comi, l = (st.comi[hoje] ||= []); l.includes(i) ? l.splice(l.indexOf(i), 1) : l.push(i); save(); return draw(); }
    if (b.dataset.dia != null) { diaSel = +b.dataset.dia; return draw(); }
    if (b.id === 'ini') { st.sess = { dia: diaSel ?? proxDia(), ini: Date.now(), sets: {}, exT: {}, atual: 0, pulados: [] }; irPara(0); return draw(); }
    if (b.dataset.ir != null) { irPara(+b.dataset.ir); return draw(); }
    if (b.dataset.pular != null) { const xi = +b.dataset.pular; st.sess.pulados.push(xi); st.sess.exT[xi].fim = Date.now(); fechaExercicio(xi); save(); return draw(); }
    if (b.dataset.done != null) {
      const xi = +b.dataset.x, si = +b.dataset.s, x = P.treino.dias[st.sess.dia].ex[xi];
      const row = b.closest('tr'), get = (f) => row.querySelector(`[data-f="${f}"]`)?.value.replace(',', '.') ?? '';
      const arr = (st.sess.sets[xi] ||= []), feito = !arr[si]?.feito;
      arr[si] = { kg: get('kg'), reps: get('reps'), tipo: x.tipo, feito };
      save();
      if (feito && feitasDe(xi) >= x.s) { fechaExercicio(xi); save(); draw(); return; }
      draw();
      if (feito) { app.querySelector(`[data-x="${xi}"][data-s="${si}"][data-done]`)?.classList.add('pop'); descanso(x.d); }
      return;
    }
    if (b.id === 'fim') {
      const s = st.sess, D = P.treino.dias[s.dia], todas = Object.values(s.sets).flat().filter(Boolean);
      const feitas = todas.filter((v) => v.feito).length, total = D.ex.reduce((t, x) => t + x.s, 0);
      if (feitas < total && !confirm(`Faltam ${total - feitas} séries. Finalizar mesmo assim?`)) return;
      D.ex.forEach((x, xi) => { const ok = (s.sets[xi] || []).filter((v) => v?.feito); if (ok.length) { const m = ok.reduce((a, v) => (+v.kg * +v.reps > +a.kg * +a.reps || +v.reps > +a.reps ? v : a)); st.hist[x.n] = { kg: m.kg, reps: m.reps }; } });
      st.treinos.unshift({ nome: D.nome, data: Date.now(), ms: Date.now() - s.ini, feitas, total, vol: Fit.volume(todas),
        ex: D.ex.map((x, xi) => ({ n: x.n, ms: s.exT[xi]?.fim && feitasDe(xi) ? s.exT[xi].fim - s.exT[xi].ini : 0 })) });
      st.treinos = st.treinos.slice(0, 20);
      st.ultimoDia = s.dia; st.sess = null; clearInterval(restTimer); $('rest').hidden = true; save();
      tab = 'hoje'; draw(); scrollTo(0, 0); toast(`Treino salvo: ${Fit.relogio(st.treinos[0].ms)}`);
    }
  });
  app.addEventListener('change', (ev) => {
    const i = ev.target; if (!i.dataset.f || !st.sess) return;
    const arr = (st.sess.sets[i.dataset.x] ||= []), v = (arr[i.dataset.s] ||= {});
    v[i.dataset.f] = i.value.replace(',', '.'); save();
  });
  draw();
})();
