/* Página do aluno. O plano vem do link (#...). O que o aluno marca fica só no celular dele. */
(async () => {
  const F = window.FIT, $ = (id) => document.getElementById(id), e = Fit.esc, app = $('app');
  Fit.tema(); Fit.dock('aluno');
  const temaAtual = () => localStorage.getItem('rf-tema') || 'claro'; // claro é o padrão; o aluno pode trocar
  const aplicaTema = () => { document.documentElement.classList.toggle('claro', temaAtual() === 'claro'); document.querySelector('meta[name=theme-color]')?.setAttribute('content', temaAtual() === 'claro' ? '#F3F5F9' : '#0B0D0F'); };
  aplicaTema();
  const token = location.hash.slice(1);
  let P;
  if (token) {
    try { P = await Fit.decode(token); } catch { app.innerHTML = '<div class="empty"><h1>Link incompleto</h1><p>Peça o link de novo para sua equipe.</p></div>'; return; }
  } else P = window.PLANO_EXEMPLO;

  const KEY = 'rf:' + (token.slice(-24) || 'exemplo');
  const st = Object.assign({ comi: {}, agua: {}, troca: {}, hist: {}, evol: {}, sess: null, treinos: [], fimVer: null }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  const save = () => localStorage.setItem(KEY, JSON.stringify(st));
  const dKey = (d) => d.toLocaleDateString('sv'), hoje = dKey(new Date());
  const toast = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 1900); };
  const tick = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
  const temDieta = !!P.dieta?.refeicoes?.length, temTreino = !!P.treino?.dias?.length;
  const dias = Math.ceil((new Date(P.ate + 'T23:59') - new Date()) / 864e5);
  const primeiro = P.nome.split(' ')[0];
  document.title = `Plano de ${primeiro} · ${F.marca}`;

  // ---- imagens: foto da refeição e ilustração do exercício (pelo nome; o profissional pode fixar com "foto")
  const FOTO = [['caf', 'cafe'], ['almo', 'almoco'], ['lanch', 'lanche'], ['jant', 'jantar'], ['ceia', 'lanche']];
  const acha = (lista, nome) => (lista.find(([k]) => nome.toLowerCase().includes(k)) || [])[1];
  const img = (f, cls, ic) => (f ? `<img class="${cls}" src="img/${f}.webp" alt="" loading="lazy">` : `<span class="${cls} is-ic">${Fit.emo(ic)}</span>`);
  // boneco do exercício: 2 posições (início e fim) alternando, como um GIF. Desenhos Everkinetic, CC BY-SA 4.0
  const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const CAT = (window.EXERCICIOS || []).map((c) => ({ ...c, k: norm(c.n) }));
  const doCatalogo = (n) => { const k = norm(n); return CAT.find((c) => c.k === k) || CAT.filter((c) => k.includes(c.k) || c.k.includes(k)).sort((a, b) => b.k.length - a.k.length)[0]; };
  const boneco = (n, cls) => { const c = doCatalogo(n); return c?.f ? `<span class="${cls} anim"><img src="img/ex/${c.f}-1.svg" alt=""><img src="img/ex/${c.f}-2.svg" alt=""></span>` : `<span class="${cls} is-ic">${Fit.emo(c?.ic || 'halter')}</span>`; };
  const quanto = (x) => (x.tipo === 'tempo' ? (+x.r >= 60 ? `${Math.round(x.r / 60)} min` : `${x.r}s`) : `${x.r} reps`);

  // ---- abas (só o que o profissional liberou)
  let tab = new URLSearchParams(location.search).get('aba') || (st.sess ? 'treino' : 'hoje');
  if ((tab === 'dieta' && !temDieta) || (tab === 'treino' && !temTreino)) tab = 'hoje';
  const bar = $('tabbar');
  bar.hidden = false;
  [['hoje', 'ok', 'Hoje'], ['dieta', 'prato', 'Dieta'], ['treino', 'halter', 'Treino']].forEach(([t, ic, n]) => { bar.querySelector(`[data-tab="${t}"]`).innerHTML = Fit.emo(ic) + n; });
  bar.querySelector('[data-tab="dieta"]').hidden = !temDieta;
  bar.querySelector('[data-tab="treino"]').hidden = !temTreino;
  bar.style.gridTemplateColumns = `repeat(${1 + temDieta + temTreino},1fr)`;
  bar.onclick = (ev) => { const b = ev.target.closest('button'); if (b) { tab = b.dataset.tab; draw(); scrollTo(0, 0); } };

  const R = temDieta ? P.dieta.refeicoes : [];
  const totalDia = temDieta ? Fit.macros(R.flatMap((r) => r.itens)) : null;
  const metaMl = Math.round((P.dieta?.agua || 2.5) * 1000); // meta vem do profissional
  const L = (ml) => (ml / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  if (st.agua && !st.aguaMl) { st.aguaMl = {}; for (const k in st.agua) st.aguaMl[k] = st.agua[k] * 250; } // formato antigo (copos)
  st.aguaMl ||= {}; st.goles ||= {}; st.garrafa ||= 500; // tamanho da garrafa: o aluno escolhe
  const litros = (n) => (n * 0.25).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // ---- peças visuais
  const anel = (pct, valor, sub) => `<div class="ring${pct >= 100 ? ' is-full' : ''}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="ring__bg"/><circle cx="60" cy="60" r="52" class="ring__fg" pathLength="100" style="stroke-dasharray:${pct} 100"/></svg><div><b class="num">${valor}</b><small>${sub}</small></div></div>`;
  function semana(nota, rotulo) { // últimos 7 dias; nota(dia) devolve 0 a 1
    return `<div class="week" aria-label="${rotulo}">${Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const v = Math.min(1, nota(dKey(d)));
      return `<span class="${i === 6 ? 'is-today' : ''}"><small>${d.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3)}</small><i style="--v:${v}"></i></span>`; }).join('')}</div>`;
  }
  function spark(arr) { // evolução da carga (ou do tempo, na prancha)
    if (!arr || arr.length < 2) return '';
    const v = arr.map((a) => +a.kg || +a.reps || 0), mx = Math.max(...v), mn = Math.min(...v), w = 64, h = 20;
    const pts = v.map((y, i) => `${((i / (v.length - 1)) * w).toFixed(1)},${(h - ((y - mn) / (mx - mn || 1)) * h).toFixed(1)}`).join(' ');
    return `<svg class="spark" viewBox="-2 -2 ${w + 4} ${h + 4}" aria-hidden="true"><polyline points="${pts}"/></svg>`;
  }

  // ---- garrafa de água: enche com onda
  function garrafa() {
    const n = st.aguaMl[hoje] || 0, pct = Math.min(100, (n / metaMl) * 100), g = st.garrafa, falta = Math.max(0, metaMl - n);
    return `<div class="water">
      <div class="bottle" role="img" aria-label="${L(n)} de ${L(metaMl)} litros">
        <div class="bottle__fill" id="fill" style="--lvl:${pct}%"><svg class="wave" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0z"/></svg><svg class="wave wave--2" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0z"/></svg></div>
        <span class="bottle__marks" aria-hidden="true">${Array.from({ length: 3 }, () => '<i></i>').join('')}</span>
      </div>
      <div class="water__info"><b class="num"><span id="litros">${L(n)}</span> L</b><small class="num" id="aguaFalta">${falta ? `faltam ${L(falta)} L de ${L(metaMl)} L` : 'Meta do dia batida'}</small>
        <button class="btn btn--acc water__add" data-agua="${g}">${Fit.emo('gota')} + ${g >= 1000 ? L(g) + ' L' : g + ' ml'}</button>
        <div class="water__row"><button class="water__mini" data-agua="250">+ copo 250 ml</button><button class="water__mini" data-agua="-1"${(st.goles[hoje] || []).length ? '' : ' disabled'}>Desfazer</button><button class="water__mini" data-gcfg aria-expanded="false">Minha garrafa</button></div></div>
    </div>
    <div class="gcfg" id="gcfg" hidden><small>Quanto cabe na sua garrafa?</small><div class="gcfg__opts">${[300, 500, 750, 1000, 1500, 2000].map((v) => `<button data-gsize="${v}" aria-pressed="${v === g}">${v >= 1000 ? L(v) + ' L' : v + ' ml'}</button>`).join('')}</div>
      <label class="gcfg__own">Outro tamanho <input inputmode="numeric" id="gOwn" placeholder="ml" value="${[300, 500, 750, 1000, 1500, 2000].includes(g) ? '' : g}"><button data-gsize="own">Salvar</button></label></div>`;
  }

  function hojeView() {
    const comidas = (st.comi[hoje] || []).length;
    return `
      <header class="hello"><button class="tema" data-tema aria-label="Trocar tema claro/escuro">${Fit.emo(temaAtual() === 'claro' ? 'lua' : 'sol')}</button><small>${e(F.marca)}</small><h1>Oi, ${e(primeiro)}</h1>
        <p>Plano válido até ${new Date(P.ate + 'T12:00').toLocaleDateString('pt-BR')}</p>
        ${dias <= 7 ? `<div class="warn">${dias < 0 ? 'Seu plano venceu.' : `Faltam ${dias} dias para renovar.`} <a href="${Fit.wa(F.whatsapp, `Oi! Quero renovar meu plano (${P.nome}).`)}" target="_blank" rel="noopener"><u>Renovar</u></a></div>` : ''}
      </header>
      ${temTreino ? `<button class="next" data-go="treino">${boneco(P.treino.dias[st.sess ? st.sess.dia : proxDia()].ex[0].n, 'next__img')}<span><small>${st.sess ? 'Treino em andamento' : 'Treino de hoje'}</small><b>${e(P.treino.dias[st.sess ? st.sess.dia : proxDia()].nome)}</b></span><em>${st.sess ? 'Continuar' : 'Começar'}</em></button>` : ''}
      ${temDieta ? `<button class="next next--light" data-go="dieta">${Fit.emo('tigela')}<span><small>Refeições de hoje</small><b class="num">${comidas} de ${R.length} feitas</b></span><em>Ver dieta</em></button>
      <h2 class="h2">Água</h2>${garrafa()}` : ''}
      ${P.obs ? `<div class="obs"><b>Recado da equipe:</b> ${e(P.obs)}</div>` : ''}
      ${st.treinos.length ? `<h2 class="h2">Últimos treinos</h2>${st.treinos.slice(0, 3).map((t) => `<div class="hist"><b>${e(t.nome)}</b><small class="num">${new Date(t.data).toLocaleDateString('pt-BR')} · ${Fit.relogio(t.ms)} · ${t.feitas}/${t.total} séries${t.vol ? ` · ${t.vol.toLocaleString('pt-BR')} kg` : ''}</small></div>`).join('')}` : ''}
      <a class="btn btn--line btn--block" style="margin-top:20px" href="${Fit.wa(F.whatsapp, resumo())}" target="_blank" rel="noopener">Mandar meu resumo de hoje</a>`;
  }

  // ---- dieta: o que já comeu hoje, refeição por refeição, trocas e lista de compras
  function dietaView() {
    const feitas = st.comi[hoje] || [], comido = Fit.macros(R.filter((_, i) => feitas.includes(i)).flatMap((r) => r.itens));
    const prox = R.findIndex((_, i) => !feitas.includes(i)), falta = R.length - feitas.length;
    const pct = Math.min(100, Math.round((comido.kcal / (totalDia.kcal || 1)) * 100));
    const barra = (n, a, t, c) => `<div class="mbar"><span>${n}<b class="num">${Math.round(a)} / ${Math.round(t)} g</b></span><i><em style="width:${Math.min(100, (a / (t || 1)) * 100)}%;background:${c}"></em></i></div>`;
    return `<header class="hello"><small>Dieta de hoje</small><h1>${falta ? `${falta} ${falta > 1 ? 'refeições' : 'refeição'} pela frente` : 'Dia completo'}</h1></header>
      <section class="today">${anel(pct, Math.round(comido.kcal), `de ${Math.round(totalDia.kcal)} kcal`)}
        <div class="mbars">${barra('Proteína', comido.p, totalDia.p, 'var(--prot)')}${barra('Carboidrato', comido.c, totalDia.c, 'var(--carb)')}${barra('Gordura', comido.g, totalDia.g, 'var(--gord)')}</div></section>
      <p class="week__t">Sua semana na dieta</p>${semana((k) => (st.comi[k] || []).length / R.length, 'Refeições feitas nos últimos 7 dias')}
      ${R.map((r, i) => mealCard(r, i, feitas.includes(i), i === prox)).join('')}
      <button class="btn btn--line btn--block" data-compras style="margin-top:18px">${Fit.emo('plano')} Lista de compras da semana</button>
      <div id="compras"></div>
      <p class="mut" style="font-size:12px;margin-top:12px">Valores calculados a partir do que a nutricionista cadastrou.</p>`;
  }
  function mealCard(r, i, feita, proxima) {
    const m = Fit.macros(r.itens), trocas = r.trocas ? r.trocas.split(/\s*·\s*/).filter(Boolean) : [], esc = (st.troca[hoje] || {})[i];
    return `<article class="meal ${feita ? 'is-done' : ''} ${proxima ? 'is-next open' : ''}">
      <button class="meal__photo" data-open="${i}" aria-label="Ver ${e(r.t)}">${img(r.foto || acha(FOTO, r.t), 'meal__img', 'prato')}<span class="meal__time num">${e(r.h)}</span>${proxima ? '<span class="meal__badge">Próxima</span>' : ''}${feita ? '<span class="meal__badge meal__badge--ok">Feita</span>' : ''}</button>
      <div class="meal__head"><button class="meal__open" data-open="${i}" aria-expanded="${proxima}"><span class="meal__t">${e(r.t)}<small class="num">${Math.round(m.kcal)} kcal · P ${Math.round(m.p)} · C ${Math.round(m.c)} · G ${Math.round(m.g)}</small></span></button>
        <button class="check ${feita ? 'on' : ''}" data-comi="${i}" aria-label="Marcar ${e(r.t)} como feita" aria-pressed="${feita}">${tick}</button></div>
      <div class="meal__body">${r.itens.map((it) => `<div class="item"><span>${e(it.a)}<small>${e(it.q)}</small></span><span class="num">${Math.round(it.kcal || 0)} kcal</span></div>`).join('')}
        ${trocas.length ? `<div class="swaps"><small>Trocas liberadas · toque na que você fez</small>${trocas.map((t, ti) => `<button class="swapbtn" data-troca="${i}:${ti}" aria-pressed="${esc === ti}">${Fit.emo('troca')}<span>${e(t)}</span></button>`).join('')}</div>` : ''}
      </div></article>`;
  }
  function compras() {
    const lista = new Map();
    R.forEach((r) => r.itens.forEach((it) => { if (!/à vontade/i.test(it.q) || !lista.has(it.a)) lista.set(it.a, it.q); }));
    const txt = `Lista de compras · 7 dias\n` + [...lista].map(([a, q]) => `- ${a}: ${q} por dia (x7)`).join('\n');
    return `<div class="shop"><ul>${[...lista].map(([a, q]) => `<li><b>${e(a)}</b><small>${e(q)} por dia · 7 dias</small></li>`).join('')}</ul>
      <button class="btn btn--acc btn--block" data-copiar="${e(txt)}">Copiar lista</button></div>`;
  }

  // ---- treino passo a passo, com cronômetro
  function proxDia() { return st.ultimoDia == null ? 0 : (st.ultimoDia + 1) % P.treino.dias.length; }
  let diaSel = null;
  const feitasDe = (xi) => (st.sess?.sets[xi] || []).filter((s) => s?.feito).length;
  function treinoView() {
    if (!st.sess && st.fimVer) return fimView();
    const s = st.sess, d = s ? s.dia : diaSel ?? proxDia(), D = P.treino.dias[d];
    if (!s) {
      const nesta = st.treinos.filter((t) => Date.now() - t.data < 7 * 864e5).length;
      const grupos = [...new Set(D.ex.map((x) => doCatalogo(x.n)?.g).filter(Boolean))];
      const series = D.ex.reduce((t, x) => t + x.s, 0), min = Math.round(D.ex.reduce((t, x) => t + x.s * (x.d + (x.tipo === 'tempo' ? +x.r : 40)), 0) / 60);
      return `<section class="tday">
        <div class="tday__img">${boneco(D.ex[0].n, 'tday__anim')}<span class="tday__tag">Treino de hoje</span></div>
        <div class="tday__body"><h1>${e(D.nome)}</h1>
          <div class="tags">${grupos.map((g) => `<span>${e(g)}</span>`).join('')}</div>
          <div class="tday__nums num"><span><b>${D.ex.length}</b>exercícios</span><span><b>${series}</b>séries</span><span><b>~${min}</b>min</span></div></div>
      </section>
      <div class="days days--big">${P.treino.dias.map((x, i) => { const [l, r] = x.nome.split('·').map((t) => t.trim()); return `<button data-dia="${i}" aria-pressed="${i === d}"><b>${e(l)}</b><small>${e(r || '')}</small></button>`; }).join('')}</div>
      <h2 class="h2">Exercícios</h2>
      ${D.ex.map((x, xi) => { const h = st.hist[x.n], c = doCatalogo(x.n); return `<div class="exrow"><em class="exrow__n num">${xi + 1}</em>${boneco(x.n, 'exrow__img')}<span><b>${e(x.n)}</b><small class="num">${x.s} × ${e(quanto(x))} · descanso ${x.d}s${h ? ` · melhor ${x.tipo === 'tempo' ? h.reps + 's' : `${h.kg} kg`}` : ''}</small>${c?.g ? `<i class="exrow__g">${e(c.g)}</i>` : ''}</span>${spark(st.evol[x.n])}</div>`; }).join('')}
      <h2 class="h2">Sua semana</h2>
      <div class="tstats num"><span><b>${nesta}</b>nesta semana</span><span><b>${st.treinos.length}</b>treinos feitos</span><span><b>${st.treinos[0] ? Fit.relogio(st.treinos[0].ms) : '—'}</b>último</span></div>
      ${semana((k) => (st.treinos.some((t) => dKey(new Date(t.data)) === k) ? 1 : 0), 'Treinos nos últimos 7 dias')}
      <button class="btn btn--acc btn--block btn--big btn--stick" id="ini">${Fit.emo('cronometro')} Começar treino ${e(D.nome.split('·')[0].trim())}</button><p class="credito">Desenhos dos exercícios: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, CC BY-SA 4.0</p>`;
    }
    const total = D.ex.reduce((t, x) => t + x.s, 0), feitas = D.ex.reduce((t, _, xi) => t + feitasDe(xi), 0);
    return `<div class="clock" role="timer" aria-live="off">
        <div><small>Treino</small><b class="num" id="tTotal">${Fit.relogio(Date.now() - s.ini)}</b></div>
        <div><small>Este exercício</small><b class="num" id="tEx">${Fit.relogio(Date.now() - (s.exT[s.atual]?.ini || Date.now()))}</b></div>
        <div><small>Séries</small><b class="num">${feitas}/${total}</b></div>
        <span class="clock__bar"><i style="width:${(feitas / total) * 100}%"></i></span>
      </div>
      <h1 class="ex-title">${e(D.nome)}</h1>
      ${D.ex.map((x, xi) => exCard(x, xi, xi === s.atual)).join('')}
      <button class="btn btn--line btn--block" style="margin-top:20px" id="fim">Finalizar treino</button><p class="credito">Desenhos dos exercícios: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, CC BY-SA 4.0</p>`;
  }
  function exCard(x, xi, aberto) {
    const s = st.sess, h = st.hist[x.n], tempo = x.tipo === 'tempo', sets = s.sets[xi] || [], f = feitasDe(xi), T = s.exT[xi];
    const estado = f >= x.s ? `feito em ${Fit.relogio(T.fim - T.ini)}` : s.pulados?.includes(xi) ? 'pulado' : f ? `${f} de ${x.s} séries` : `${x.s} séries`;
    if (!aberto) return `<button class="ex ex--mini ${f >= x.s ? 'is-done' : ''}" data-ir="${xi}">${boneco(x.n, 'exrow__img')}<b>${e(x.n)}</b><small class="num">${estado}</small></button>`;
    return `<article class="ex is-on">
      <div class="ex__hero">${boneco(x.n, 'ex__img')}<span class="ex__n num">${xi + 1}/${P.treino.dias[s.dia].ex.length}</span></div>
      <p class="ex__name">${e(x.n)}</p><p class="ex__meta num">${x.s} × ${e(quanto(x))} · descanso ${x.d}s</p>
      ${h ? `<p class="ex__best num">${spark(st.evol[x.n])} Melhor marca: <b>${tempo ? `${h.reps}s` : `${h.kg} kg × ${h.reps}`}</b></p>` : ''}
      ${x.o ? `<p class="ex__obs">${e(x.o)}</p>` : ''}
      <table class="sets"><tr><th>Série</th><th>Última</th>${tempo ? '' : '<th>kg</th>'}<th>${tempo ? 'seg' : 'reps'}</th><th><span class="sr">Feito</span></th></tr>
      ${Array.from({ length: x.s }, (_, si) => { const v = sets[si] || {}; return `<tr class="${v.feito ? 'done' : ''}"><td class="num">${si + 1}${v.pr ? '<span class="pr">recorde</span>' : ''}</td>
        <td class="prev num">${h ? (tempo ? `${h.reps}s` : `${h.kg}×${h.reps}`) : '—'}</td>
        ${tempo ? '' : `<td><input inputmode="decimal" data-x="${xi}" data-s="${si}" data-f="kg" value="${v.kg ?? h?.kg ?? ''}" aria-label="Carga da série ${si + 1}"></td>`}
        <td><input inputmode="numeric" data-x="${xi}" data-s="${si}" data-f="reps" value="${v.reps ?? h?.reps ?? (tempo ? x.r : '')}" aria-label="${tempo ? 'Segundos' : 'Repetições'} da série ${si + 1}"></td>
        <td><button class="check ${v.feito ? 'on' : ''}" data-x="${xi}" data-s="${si}" data-done aria-label="Concluir série ${si + 1}" aria-pressed="${!!v.feito}">${tick}</button></td></tr>`; }).join('')}</table>
      <textarea class="ex__nota" data-nota="${xi}" rows="2" placeholder="Como foi? Sentiu alguma dor? Vai no seu resumo.">${e(s.notas?.[xi] || '')}</textarea>
      <button class="ex__skip" data-pular="${xi}">Pular este exercício</button>
    </article>`;
  }
  function fimView() { // resumo logo depois de finalizar
    const t = st.fimVer;
    return `<section class="done">
      <div class="done__badge">${Fit.emo('trofeu')}</div>
      <small>Treino concluído</small><h1>${e(t.nome)}</h1>
      <div class="tstats num"><span><b>${Fit.relogio(t.ms)}</b>tempo total</span><span><b>${t.feitas}/${t.total}</b>séries</span><span><b>${t.vol ? t.vol.toLocaleString('pt-BR') : '—'}</b>kg levantados</span></div>
      ${t.prs?.length ? `<div class="done__pr">${Fit.emo('trofeu')} Recorde em ${t.prs.map(e).join(', ')}</div>` : ''}
      <div class="done__list">${t.ex.map((x) => `<div><span>${e(x.n)}${x.nota ? `<small>“${e(x.nota)}”</small>` : ''}</span><b class="num">${x.ms ? Fit.relogio(x.ms) : 'não feito'}${x.parcial ? `<small>${x.parcial} séries</small>` : ''}</b></div>`).join('')}</div>
      <a class="btn btn--acc btn--block btn--big" href="${Fit.wa(F.whatsapp, resumoTreino(t))}" target="_blank" rel="noopener">Mandar para a equipe</a>
      <button class="btn btn--line btn--block" style="margin-top:10px" id="fimOk">Fechar</button></section>`;
  }

  function resumoTreino(t) {
    return [`Treino de ${P.nome} · ${new Date(t.data).toLocaleDateString('pt-BR')}`, `${t.nome} em ${Fit.relogio(t.ms)} (${t.feitas}/${t.total} séries${t.vol ? `, ${t.vol} kg` : ''})`,
      ...(t.prs?.length ? [`Recorde: ${t.prs.join(', ')}`] : []), ...t.ex.map((x) => `- ${x.n}: ${x.ms ? Fit.relogio(x.ms) : 'não feito'}${x.parcial ? ` (${x.parcial} séries)` : ''}${x.nota ? ` · "${x.nota}"` : ''}`)].join('\n');
  }
  function resumo() {
    const l = [`Resumo de ${P.nome} · ${new Date().toLocaleDateString('pt-BR')}`];
    if (temDieta) {
      l.push(`Refeições: ${(st.comi[hoje] || []).length}/${R.length}`, `Água: ${L(st.aguaMl[hoje] || 0)} de ${L(metaMl)} L`);
      Object.entries(st.troca[hoje] || {}).forEach(([i, ti]) => { const t = R[i]?.trocas?.split(/\s*·\s*/)[ti]; if (t) l.push(`Troca no ${R[i].t}: ${t}`); });
    }
    if (st.treinos[0]) l.push('', resumoTreino(st.treinos[0]));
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

  // descanso: barra que esvazia, ±15 s
  let restTimer = 0, restFim = 0;
  function descanso(seg) {
    clearInterval(restTimer);
    restFim = Date.now() + seg * 1000; const el = $('rest');
    el.hidden = false; el.style.setProperty('--tot', seg + 's'); el.classList.remove('run'); void el.offsetWidth; el.classList.add('run');
    const up = () => { const r = Math.max(0, Math.round((restFim - Date.now()) / 1000)); $('restT').textContent = Fit.relogio(r * 1000);
      if (!r) { clearInterval(restTimer); el.hidden = true; navigator.vibrate?.([200, 80, 200]); toast('Bora para a próxima série'); } };
    up(); restTimer = setInterval(up, 250);
  }
  $('rest').onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.id === 'restX') { clearInterval(restTimer); $('rest').hidden = true; return; }
    const seg = Math.max(5, Math.round((restFim - Date.now()) / 1000) + +b.dataset.rest); descanso(seg);
  };

  function irPara(xi) { // muda o exercício atual e marca o início dele
    const s = st.sess; s.atual = xi; (s.exT[xi] ||= {}).ini ??= Date.now(); save();
  }
  function fechaExercicio(xi) {
    const s = st.sess, D = P.treino.dias[s.dia];
    s.exT[xi].fim = Date.now();
    const prox = D.ex.findIndex((x, i) => i !== xi && feitasDe(i) < x.s && !s.pulados?.includes(i));
    if (prox >= 0) { irPara(prox); toast(`Próximo: ${D.ex[prox].n}`); } else toast('Último exercício feito. Finalize o treino.');
  }
  const bateu = (v, h, tempo) => h && (tempo ? +v.reps > +h.reps : +v.kg > +h.kg || (+v.kg === +h.kg && +v.reps > +h.reps));

  app.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.tema != null) { localStorage.setItem('rf-tema', temaAtual() === 'claro' ? 'escuro' : 'claro'); aplicaTema(); return draw(); }
    if (b.dataset.go) { tab = b.dataset.go; scrollTo(0, 0); return draw(); }
    if (b.dataset.agua) {
      const v = +b.dataset.agua, l = (st.goles[hoje] ||= []);
      if (v < 0) { if (!l.length) return; st.aguaMl[hoje] = Math.max(0, (st.aguaMl[hoje] || 0) - l.pop()); } else { l.push(v); st.aguaMl[hoje] = (st.aguaMl[hoje] || 0) + v; }
      const n = st.aguaMl[hoje]; save();
      $('fill').style.setProperty('--lvl', Math.min(100, (n / metaMl) * 100) + '%'); $('litros').textContent = L(n);
      $('aguaFalta').textContent = n >= metaMl ? 'Meta do dia batida' : `faltam ${L(metaMl - n)} L de ${L(metaMl)} L`;
      app.querySelector('[data-agua="-1"]').disabled = !l.length;
      if (v > 0) { const d = document.createElement('i'); d.className = 'drop'; app.querySelector('.bottle').appendChild(d); setTimeout(() => d.remove(), 900); if (n >= metaMl && n - v < metaMl) toast('Meta de água batida!'); }
      return;
    }
    if (b.dataset.gcfg != null) { const c = $('gcfg'); c.hidden = !c.hidden; b.setAttribute('aria-expanded', !c.hidden); return; }
    if (b.dataset.gsize) { const v = b.dataset.gsize === 'own' ? Math.round(+$('gOwn').value) : +b.dataset.gsize; if (!(v >= 100 && v <= 5000)) return toast('Digite entre 100 e 5000 ml'); st.garrafa = v; save(); draw(); toast('Garrafa salva'); return; }
    if (b.dataset.open != null) { const m = b.closest('.meal'); m.classList.toggle('open'); m.querySelector('.meal__open').setAttribute('aria-expanded', m.classList.contains('open')); return; }
    if (b.dataset.comi != null) { const i = +b.dataset.comi, l = (st.comi[hoje] ||= []), on = !l.includes(i); on ? l.push(i) : l.splice(l.indexOf(i), 1); save(); draw(); if (on) toast(l.length === R.length ? 'Dieta do dia completa!' : `${R[i].t} feita`); return; }
    if (b.dataset.troca) { const [i, ti] = b.dataset.troca.split(':').map(Number), t = (st.troca[hoje] ||= {}); t[i] === ti ? delete t[i] : (t[i] = ti); save();
      b.closest('.swaps').querySelectorAll('.swapbtn').forEach((x) => x.setAttribute('aria-pressed', x === b && t[i] === ti)); return; }
    if (b.dataset.compras != null) { const c = $('compras'); c.innerHTML = c.innerHTML ? '' : compras(); return; }
    if (b.dataset.copiar) { navigator.clipboard?.writeText(b.dataset.copiar).then(() => toast('Lista copiada'), () => toast('Não deu para copiar')); return; }
    if (b.dataset.dia != null) { diaSel = +b.dataset.dia; return draw(); }
    if (b.id === 'ini') { st.sess = { dia: diaSel ?? proxDia(), ini: Date.now(), sets: {}, exT: {}, atual: 0, pulados: [], notas: {} }; irPara(0); return draw(); }
    if (b.id === 'fimOk') { st.fimVer = null; save(); tab = 'hoje'; scrollTo(0, 0); return draw(); }
    if (b.dataset.ir != null) { irPara(+b.dataset.ir); return draw(); }
    if (b.dataset.pular != null) { const xi = +b.dataset.pular; st.sess.pulados.push(xi); st.sess.exT[xi].fim = Date.now(); fechaExercicio(xi); save(); return draw(); }
    if (b.dataset.done != null) {
      const xi = +b.dataset.x, si = +b.dataset.s, x = P.treino.dias[st.sess.dia].ex[xi], tempo = x.tipo === 'tempo';
      const row = b.closest('tr'), get = (f) => row.querySelector(`[data-f="${f}"]`)?.value.replace(',', '.') ?? '';
      const arr = (st.sess.sets[xi] ||= []), feito = !arr[si]?.feito;
      arr[si] = { kg: get('kg'), reps: get('reps'), tipo: x.tipo, feito };
      if (feito && bateu(arr[si], st.hist[x.n], tempo)) { arr[si].pr = true; toast(tempo ? 'Recorde de tempo!' : 'Recorde de carga!'); }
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
      const prs = [];
      D.ex.forEach((x, xi) => { const ok = (s.sets[xi] || []).filter((v) => v?.feito); if (!ok.length) return;
        const m = ok.reduce((a, v) => (+v.kg * +v.reps > +a.kg * +a.reps || +v.reps > +a.reps ? v : a));
        if (ok.some((v) => v.pr)) prs.push(x.n);
        if (!st.hist[x.n] || bateu(m, st.hist[x.n], x.tipo === 'tempo')) st.hist[x.n] = { kg: m.kg, reps: m.reps };
        st.evol[x.n] = [...(st.evol[x.n] || []), { kg: m.kg, reps: m.reps }].slice(-8); });
      const t = { nome: D.nome, data: Date.now(), ms: Date.now() - s.ini, feitas, total, vol: Fit.volume(todas), prs,
        ex: D.ex.map((x, xi) => ({ n: x.n, ms: feitasDe(xi) ? (s.exT[xi].fim || Date.now()) - s.exT[xi].ini : 0, parcial: feitasDe(xi) && feitasDe(xi) < x.s ? `${feitasDe(xi)}/${x.s}` : '', nota: s.notas?.[xi] || '' })) };
      st.treinos = [t, ...st.treinos].slice(0, 20); st.fimVer = t;
      st.ultimoDia = s.dia; st.sess = null; clearInterval(restTimer); $('rest').hidden = true; save();
      draw(); scrollTo(0, 0);
    }
  });
  app.addEventListener('change', (ev) => {
    const i = ev.target; if (!st.sess) return;
    if (i.dataset.nota != null) { (st.sess.notas ||= {})[i.dataset.nota] = i.value.trim(); return save(); }
    if (!i.dataset.f) return;
    const arr = (st.sess.sets[i.dataset.x] ||= []), v = (arr[i.dataset.s] ||= {});
    v[i.dataset.f] = i.value.replace(',', '.'); save();
  });
  draw();
})();
