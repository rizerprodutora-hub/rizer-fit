/* Página do aluno. O plano vem do link (#...). O que o aluno marca fica só no celular dele. */
(async () => {
  const F = window.FIT, $ = (id) => document.getElementById(id), e = Fit.esc, app = $('app');
  Fit.tema();
  const token = location.hash.slice(1);
  let P;
  if (token) {
    try { P = await Fit.decode(token); } catch { app.innerHTML = '<div class="empty"><h1>Link incompleto</h1><p>Peça o link de novo para sua equipe.</p></div>'; return; }
  } else { P = window.PLANO_EXEMPLO; $('demoBar').hidden = false; }

  const KEY = 'rf:' + (token.slice(-24) || 'exemplo');
  const st = Object.assign({ comi: {}, agua: {}, hist: {}, sess: null }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  const save = () => localStorage.setItem(KEY, JSON.stringify(st));
  const hoje = new Date().toLocaleDateString('sv'); // AAAA-MM-DD
  const toast = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 1800); };
  const tick = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
  const temDieta = !!P.dieta?.refeicoes?.length, temTreino = !!P.treino?.dias?.length;
  const dias = Math.ceil((new Date(P.ate + 'T23:59') - new Date()) / 864e5);
  document.title = `Plano de ${P.nome.split(' ')[0]} · ${F.marca}`;

  // ---- abas (só mostra o que o profissional liberou)
  let tab = 'hoje';
  const bar = $('tabbar');
  bar.hidden = false;
  bar.querySelector('[data-tab="dieta"]').hidden = !temDieta;
  bar.querySelector('[data-tab="treino"]').hidden = !temTreino;
  bar.style.gridTemplateColumns = `repeat(${1 + temDieta + temTreino},1fr)`;
  bar.onclick = (ev) => { const b = ev.target.closest('button'); if (b) { tab = b.dataset.tab; draw(); scrollTo(0, 0); } };

  const totalDia = temDieta ? Fit.macros(P.dieta.refeicoes.flatMap((r) => r.itens)) : null;
  const copos = temDieta ? Math.round((P.dieta.agua || 2) * 4) : 0; // copos de 250 ml

  function hojeView() {
    const comidas = (st.comi[hoje] || []).length, agua = st.agua[hoje] || 0;
    return `
      <header class="hello"><small>${e(F.marca)}</small><h1>Oi, ${e(P.nome.split(' ')[0])}</h1>
        <p>Plano válido até ${new Date(P.ate + 'T12:00').toLocaleDateString('pt-BR')}</p>
        ${dias <= 7 ? `<div class="warn">${dias < 0 ? 'Seu plano venceu.' : `Faltam ${dias} dias para renovar.`} <a href="${Fit.wa(F.whatsapp, `Oi! Quero renovar meu plano (${P.nome}).`)}" target="_blank" rel="noopener"><u>Renovar</u></a></div>` : ''}
      </header>
      <div class="grid2">
        ${temDieta ? `<div class="stat"><small>Refeições hoje</small><b class="num">${comidas}/${P.dieta.refeicoes.length}</b><div class="bar"><i style="width:${(comidas / P.dieta.refeicoes.length) * 100}%"></i></div></div>
        <div class="stat"><small>Água hoje</small><b class="num">${(agua * 0.25).toFixed(2).replace('.', ',')} L</b><div class="bar"><i style="width:${Math.min(100, (agua / copos) * 100)}%"></i></div></div>` : ''}
        ${temTreino ? `<button class="stat" data-go="treino" style="text-align:left;grid-column:1/-1"><small>${st.sess ? 'Treino em andamento' : 'Próximo treino'}</small><b>${e((st.sess ? P.treino.dias[st.sess.dia] : P.treino.dias[proxDia()]).nome)}</b></button>` : ''}
      </div>
      ${temDieta ? `<h2 class="h2">Água</h2><div class="water" id="water">${Array.from({ length: copos }, (_, i) => `<button class="${i < agua ? 'on' : ''}" data-copo="${i}" aria-label="Copo ${i + 1}"></button>`).join('')}</div>` : ''}
      ${P.obs ? `<div class="obs"><b>Recado da equipe:</b> ${e(P.obs)}</div>` : ''}
      <a class="btn btn--line btn--block" style="margin-top:20px" href="${Fit.wa(F.whatsapp, resumo())}" target="_blank" rel="noopener">Mandar meu resumo de hoje</a>`;
  }

  function dietaView() {
    const feitas = st.comi[hoje] || [];
    return `<header class="hello"><small>Dieta</small><h1 class="num">${Math.round(totalDia.kcal)} kcal</h1>
      <p class="num">Proteína ${Math.round(totalDia.p)} g · Carbo ${Math.round(totalDia.c)} g · Gordura ${Math.round(totalDia.g)} g</p></header>
      ${P.dieta.refeicoes.map((r, i) => { const m = Fit.macros(r.itens); return `
      <article class="meal" data-meal="${i}">
        <div class="meal__head"><button class="meal__head" data-open="${i}" style="padding:0"><span class="meal__h num">${e(r.h)}</span><span class="meal__t">${e(r.t)}<small class="num">${Math.round(m.kcal)} kcal · ${r.itens.length} itens</small></span></button>
          <button class="check ${feitas.includes(i) ? 'on' : ''}" data-comi="${i}" aria-label="Marcar ${e(r.t)} como feita">${tick}</button></div>
        <div class="meal__body">${r.itens.map((it) => `<div class="item"><span>${e(it.a)}<small>${e(it.q)}</small></span><span class="num">${Math.round(it.kcal || 0)} kcal<br>P${it.p || 0} C${it.c || 0} G${it.g || 0}</span></div>`).join('')}
          ${r.trocas ? `<div class="swap"><b>Trocas liberadas:</b> ${e(r.trocas)}</div>` : ''}</div>
      </article>`; }).join('')}
      <p class="mut" style="font-size:12px;margin-top:12px">Valores calculados a partir do que a nutricionista cadastrou.</p>`;
  }

  function proxDia() { return st.ultimoDia == null ? 0 : (st.ultimoDia + 1) % P.treino.dias.length; }
  let diaSel = null;
  function treinoView() {
    const d = st.sess ? st.sess.dia : diaSel ?? proxDia(), D = P.treino.dias[d];
    return `<header class="hello"><small>Treino</small><h1>${e(D.nome)}</h1><p>${D.ex.length} exercícios${st.sess ? ' · em andamento' : ''}</p></header>
      ${st.sess ? '' : `<div class="days">${P.treino.dias.map((x, i) => `<button data-dia="${i}" aria-pressed="${i === d}">${e(x.nome.split('·')[0].trim())}</button>`).join('')}</div>`}
      ${D.ex.map((x, xi) => { const h = st.hist[x.n], tempo = x.tipo === 'tempo'; const sets = st.sess?.sets[xi] || [];
        return `<article class="ex"><div class="ex__top"><div class="slot ex__media">vídeo</div><div><p class="ex__name">${e(x.n)}</p>
          <p class="ex__meta">${x.s} séries · ${e(x.r)} ${tempo ? 's' : 'reps'} · descanso ${x.d}s</p>${x.o ? `<p class="ex__obs">${e(x.o)}</p>` : ''}</div></div>
          ${st.sess ? `<table class="sets"><tr><th>#</th><th>Anterior</th>${tempo ? '' : '<th>kg</th>'}<th>${tempo ? 'seg' : 'reps'}</th><th></th></tr>
          ${Array.from({ length: x.s }, (_, si) => { const s = sets[si] || {}; return `<tr class="${s.feito ? 'done' : ''}"><td class="num">${si + 1}</td>
            <td class="prev num">${h ? (tempo ? `${h.reps}s` : `${h.kg}×${h.reps}`) : '—'}</td>
            ${tempo ? '' : `<td><input inputmode="decimal" data-x="${xi}" data-s="${si}" data-f="kg" value="${s.kg ?? h?.kg ?? ''}" aria-label="Carga série ${si + 1}"></td>`}
            <td><input inputmode="numeric" data-x="${xi}" data-s="${si}" data-f="reps" value="${s.reps ?? h?.reps ?? ''}" aria-label="${tempo ? 'Segundos' : 'Repetições'} série ${si + 1}"></td>
            <td><button class="check ${s.feito ? 'on' : ''}" data-x="${xi}" data-s="${si}" data-done aria-label="Concluir série ${si + 1}">${tick}</button></td></tr>`; }).join('')}</table>` : ''}
        </article>`; }).join('')}
      <button class="btn btn--acc btn--block" style="margin-top:20px" id="${st.sess ? 'fim' : 'ini'}">${st.sess ? 'Finalizar treino' : 'Começar treino'}</button>`;
  }

  function resumo() {
    const l = [`Resumo de ${P.nome} · ${new Date().toLocaleDateString('pt-BR')}`];
    if (temDieta) l.push(`Refeições: ${(st.comi[hoje] || []).length}/${P.dieta.refeicoes.length}`, `Água: ${((st.agua[hoje] || 0) * 0.25).toFixed(2).replace('.', ',')} L`);
    if (st.ultimoTreino) l.push(`Último treino: ${st.ultimoTreino}`);
    return l.join('\n');
  }

  function draw() {
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab));
    app.innerHTML = tab === 'dieta' ? dietaView() : tab === 'treino' ? treinoView() : hojeView();
  }

  // ---- descanso
  let restTimer = 0;
  function descanso(seg) {
    clearInterval(restTimer);
    const fim = Date.now() + seg * 1000, el = $('rest');
    el.hidden = false;
    const up = () => { const r = Math.max(0, Math.round((fim - Date.now()) / 1000)); $('restT').textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
      if (!r) { clearInterval(restTimer); el.hidden = true; navigator.vibrate?.(300); toast('Bora pra próxima série'); } };
    up(); restTimer = setInterval(up, 250);
  }
  $('restX').onclick = () => { clearInterval(restTimer); $('rest').hidden = true; };

  // ---- ações
  app.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.go) { tab = b.dataset.go; return draw(); }
    if (b.dataset.copo != null) { const i = +b.dataset.copo; st.agua[hoje] = (st.agua[hoje] || 0) === i + 1 ? i : i + 1; save(); return draw(); }
    if (b.dataset.open != null) return b.closest('.meal').classList.toggle('open');
    if (b.dataset.comi != null) { const i = +b.dataset.comi, l = st.comi[hoje] ||= []; l.includes(i) ? l.splice(l.indexOf(i), 1) : l.push(i); save(); return draw(); }
    if (b.dataset.dia != null) { diaSel = +b.dataset.dia; return draw(); }
    if (b.id === 'ini') { st.sess = { dia: diaSel ?? proxDia(), ini: Date.now(), sets: {} }; save(); return draw(); }
    if (b.dataset.done != null) {
      const xi = +b.dataset.x, si = +b.dataset.s, x = P.treino.dias[st.sess.dia].ex[xi];
      const row = b.closest('tr'), get = (f) => row.querySelector(`[data-f="${f}"]`)?.value.replace(',', '.') ?? '';
      const s = (st.sess.sets[xi] ||= [])[si] = { kg: get('kg'), reps: get('reps'), tipo: x.tipo, feito: !st.sess.sets[xi]?.[si]?.feito };
      save(); draw();
      if (s.feito) descanso(x.d);
      return;
    }
    if (b.id === 'fim') {
      const D = P.treino.dias[st.sess.dia], todas = Object.values(st.sess.sets).flat().filter(Boolean);
      const feitas = todas.filter((s) => s.feito).length, total = D.ex.reduce((t, x) => t + x.s, 0);
      if (feitas < total && !confirm(`Faltam ${total - feitas} séries. Finalizar mesmo assim?`)) return;
      D.ex.forEach((x, xi) => { const ok = (st.sess.sets[xi] || []).filter((s) => s?.feito); if (ok.length) { const m = ok.reduce((a, s) => (+s.kg * +s.reps > +a.kg * +a.reps || +s.reps > +a.reps ? s : a)); st.hist[x.n] = { kg: m.kg, reps: m.reps }; } });
      const min = Math.round((Date.now() - st.sess.ini) / 6e4), vol = Fit.volume(todas);
      st.ultimoTreino = `${D.nome} · ${min} min · ${feitas}/${total} séries${vol ? ` · ${vol.toLocaleString('pt-BR')} kg de volume` : ''}`;
      st.ultimoDia = st.sess.dia; st.sess = null; clearInterval(restTimer); $('rest').hidden = true; save();
      tab = 'hoje'; draw(); toast('Treino salvo!');
    }
  });
  // digitar carga/reps salva sem redesenhar
  app.addEventListener('change', (ev) => {
    const i = ev.target; if (!i.dataset.f || !st.sess) return;
    const arr = (st.sess.sets[i.dataset.x] ||= []), s = (arr[i.dataset.s] ||= {});
    s[i.dataset.f] = i.value.replace(',', '.'); save();
  });
  draw();
})();
