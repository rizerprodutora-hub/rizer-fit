/* Página do aluno. O plano vem do link (#...).
   Link com código (?t=): o app busca o plano mais novo na nuvem e manda treino, peso, refeição fora do plano e mensagens para a equipe.
   Sem código (demo ou link antigo), tudo fica só no celular, como antes. */
(async () => {
  const F = window.FIT, $ = (id) => document.getElementById(id), e = Fit.esc, app = $('app');
  Fit.tema(); Fit.dock('aluno');
  const temaAtual = () => localStorage.getItem('rf-tema') || 'claro'; // claro é o padrão; o aluno pode trocar
  const aplicaTema = () => { document.documentElement.classList.toggle('claro', temaAtual() === 'claro'); document.querySelector('meta[name=theme-color]')?.setAttribute('content', temaAtual() === 'claro' ? '#F3F5F9' : '#0B0D0F'); };
  aplicaTema();
  // cor escolhida pelo aluno (por cima da cor da equipe); 'equipe' = a do profissional
  const CORES = [['equipe', 'Da equipe', ''], ['pb', 'Preto e branco', ''], ['azul', 'Azul', '#2340F5'], ['verde', 'Verde', '#16A34A'], ['vermelho', 'Vermelho', '#E11D48'], ['laranja', 'Laranja', '#F97316'], ['roxo', 'Roxo', '#7C3AED'], ['rosa', 'Rosa', '#DB2777'], ['amarelo', 'Amarelo', '#FACC15']];
  const corAtual = () => localStorage.getItem('rf-cor') || 'equipe';
  const aplicaCor = () => {
    let el = document.getElementById('corAluno'); if (!el) { el = document.createElement('style'); el.id = 'corAluno'; document.head.appendChild(el); }
    const k = corAtual(), c = CORES.find((x) => x[0] === k), claro = temaAtual() === 'claro';
    const acc = k === 'pb' ? (claro ? '#0E1116' : '#FFFFFF') : c?.[2], on = k === 'pb' ? (claro ? '#FFFFFF' : '#0E1116') : k === 'amarelo' ? '#1A1500' : '#FFFFFF';
    el.textContent = acc ? `:root{--acc:${acc}!important;--on-acc:${on}!important}` : '';
  };
  aplicaCor();
  const veioDoLogin = /access_token=|error_description=/.test(location.hash); // volta do link de acesso do e-mail
  const token = veioDoLogin ? '' : location.hash.slice(1);
  const tkRaw = new URLSearchParams(location.search).get('t') || '', tk = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tkRaw) ? tkRaw : '';
  const vazio = (t, d) => { app.innerHTML = `<div class="empty"><h1>${t}</h1><p>${d}</p></div>`; };
  const toast = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 2600); };
  let P;
  // ---- aluno com login por e-mail: acha os planos dele e abre pelo código (?t=)
  let au = null;
  const prm = new URLSearchParams(location.search), demoPedida = prm.has('demo');
  const pRaw = prm.get('p') || '', pConta = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(pRaw) ? pRaw : '';
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const erroEmail = (err) => (/rate|limit|seconds/i.test(err.message) ? 'Muitos pedidos em pouco tempo. Tente de novo em alguns minutos.' : 'Não deu para enviar agora. Tente de novo.');
  // formulário "salve seu acesso": manda o link por e-mail; na volta, o plano fica preso a esta conta (aluno_vincular)
  const acessoForm = (txt) => `<form class="acesso" data-acesso><b>Salve seu acesso</b><small>${txt}</small><input type="email" inputmode="email" autocomplete="email" placeholder="seu@email.com" required><button class="btn btn--acc btn--block" type="submit">Receber link no e-mail</button><small class="acesso__msg" aria-live="polite"></small></form>`;
  async function cliente() { if (!window.supabase) await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'; s.onload = ok; s.onerror = erro; document.head.appendChild(s); }); return (au ||= supabase.createClient(NUVEM.url, NUVEM.chave, { auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true } })); } // um cliente só por página: dois renovando o mesmo login ao mesmo tempo fazem o Supabase derrubar a sessão
  document.addEventListener('submit', async (ev) => {
    const f = ev.target.closest('[data-acesso]'); if (!f) return; ev.preventDefault();
    const em = f.querySelector('input').value.trim().toLowerCase(), msg = f.querySelector('.acesso__msg'), bt = f.querySelector('button');
    if (!emailOk(em)) { msg.textContent = 'Confira o e-mail.'; return; }
    bt.disabled = true; msg.textContent = 'Enviando…';
    try {
      const c = await cliente(); if (tk) localStorage.setItem('rf-vincular', tk);
      const { error } = await c.auth.signInWithOtp({ email: em, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
      msg.textContent = error ? erroEmail(error) : `Pronto! Abra o e-mail que mandamos para ${em} e toque no link (olhe o spam também).`;
    } catch { msg.textContent = 'Sem internet agora. Tente de novo.'; }
    bt.disabled = false;
  });
  // ---- treinos compartilhados: o link leva os treinos (A, B, C…) compactados no próprio endereço, sem servidor
  const QS_TREINOS = new URLSearchParams(location.search).get('treinos');
  if (QS_TREINOS) return recebeTreinos(QS_TREINOS);
  if (pConta && window.NUVEM) return inscricao();
  // plano próprio (aluno.html?proprio): a pessoa monta o treino e a dieta dela; fica no celular (rf:proprio)
  const PROPRIO = prm.has('proprio') && !tk && !token;
  if (PROPRIO && !localStorage.getItem('rf-termos')) { location.replace('aluno.html'); return; } // sem aceite: volta para a tela de boas-vindas
  if (!tk && !token && !PROPRIO && window.NUVEM) {
    try {
      if (!window.supabase) await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'; s.onload = ok; s.onerror = erro; document.head.appendChild(s); });
      au ||= supabase.createClient(NUVEM.url, NUVEM.chave, { auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true } });
      const { data: { session } } = await au.auth.getSession();
      const pend = localStorage.getItem('rf-vincular');
      if (session && pend) {
        localStorage.removeItem('rf-vincular');
        const v = await au.rpc('aluno_vincular', { p_token: pend });
        if (!v.error && v.data) { const velho = localStorage.getItem('rf:t:' + pend); if (velho) localStorage.setItem('rf:t:' + v.data, velho); localStorage.setItem('rf-troca:' + pend, v.data); location.replace('aluno.html?t=' + v.data); return; }
      }
      if (!session && !demoPedida) return portas();
      if (session && !demoPedida) {
        const [r, q] = await Promise.all([au.rpc('meus_planos'), au.rpc('meus_pedidos')]), l = r.data || [], pd = q.data || [];
        if (l.length === 1 && !pd.length && !prm.has('conta')) { location.replace('aluno.html?t=' + l[0].token); return; }
        contaPronta(session.user, l, pd, !!(r.error || q.error));
        return;
      }
    } catch { au = null; }
  }
  async function recebeTreinos(cod) {
    let pac; try { pac = await Partilha.abre(cod); } catch { return vazio('Link quebrado', 'Peça para a pessoa mandar o link de novo.'); }
    const lista = (pac.t || []).filter((x) => x?.nome && Array.isArray(x.ex)).slice(0, 12);
    if (!lista.length) return vazio('Link vazio', 'Esse link não tem treinos.');
    const temPlano = Object.keys(localStorage).find((k) => k.startsWith('rf:t:'));
    app.innerHTML = `<section class="partilha"><small>${pac.de ? `${e(pac.de)} compartilhou` : 'Compartilharam'} com você</small><h1>${lista.length} ${lista.length === 1 ? 'treino' : 'treinos'}</h1>
      ${lista.map((x) => `<details class="partilha__t"><summary><b>${e(x.nome)}</b><small>${x.ex.length} ${x.ex.length === 1 ? "exercício" : "exercícios"}</small></summary><ol>${x.ex.map((y) => `<li>${e(y.n)}<small> · ${y.tipo === 'tempo' ? e(y.r || '') : `${y.s || 3}×${e(y.r || '10')}`}</small></li>`).join('')}</ol></details>`).join('')}
      <button class="btn btn--acc btn--block" data-importa>Adicionar aos meus treinos</button>
      <p class="mut" style="font-size:13px">Eles entram junto dos seus treinos, sem mudar o plano da sua equipe. ${temPlano ? '' : 'Ainda não tem plano? Entre com seu e-mail e monte o seu: os treinos já entram nele.'}</p></section>`;
    app.querySelector('[data-importa]').onclick = () => {
      localStorage.setItem('rf-importar', JSON.stringify(lista)); Sons.comi();
      location.href = temPlano ? 'aluno.html?t=' + temPlano.slice(5) : 'aluno.html';
    };
  }
  // conta criada: pedidos de profissional para aceitar ou recusar, planos que já tem e o e-mail para passar a quem vai atender
  function contaPronta(user, planos, pedidos, falhou) {
    const em = user.email || '', O = { combo: 'dieta e treino', dieta: 'dieta', treino: 'treino' };
    const conv = `Oi! Já tenho conta no Rizer Fit. Me cadastre com este e-mail que o seu pedido aparece no meu app: ${em}`;
    document.title = 'Minha conta · Rizer Fit';
    app.innerHTML = `<section class="cta"><small class="cta__top">Sua conta está pronta</small>
      <h1>${pedidos.length ? (pedidos.length === 1 ? 'Um profissional quer te acompanhar' : `${pedidos.length} profissionais querem te acompanhar`) : planos.length ? 'Seus planos' : 'Agora é só esperar seu profissional'}</h1>
      ${falhou ? '<p class="cta__erro">Não deu para buscar tudo agora. Toque em Atualizar.</p>' : ''}
      ${pedidos.map((p) => `<article class="ped" data-ped="${e(p.id)}"><b>${e(p.marca)}</b><p>Quer montar ${O[p.contrato] || 'o plano'} para você.</p>
        <p class="ped__ve">Se aceitar, vê seus treinos, peso, refeições, respostas sobre saúde e mensagens. Você pode encerrar quando quiser. <a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a></p>
        <div><button class="btn btn--acc" type="button" data-aceito="1">Aceitar</button><button class="btn btn--line" type="button" data-aceito="0">Recusar</button></div></article>`).join('')}
      ${planos.map((p) => `<a class="btn ${pedidos.length ? 'btn--line' : 'btn--acc'} btn--block" href="aluno.html?t=${e(p.token)}">Abrir ${p.eu ? 'meu plano' : `plano de ${e(p.marca)}`}</a>`).join('')}
      ${planos.length || pedidos.length ? '' : '<p class="cta__p">Passe o e-mail abaixo para ele. Quando ele cadastrar você, o pedido aparece aqui para aceitar ou recusar.</p>'}
      <div class="cta__mail"><small>Seu e-mail no Rizer Fit</small><b>${e(em)}</b><div><button class="btn btn--line" type="button" id="ctaCopia">Copiar</button><a class="btn btn--line" href="https://wa.me/?text=${encodeURIComponent(conv)}" target="_blank" rel="noopener">Mandar no WhatsApp</a></div></div>
      <button class="btn btn--line btn--block" type="button" id="ctaAtual">Atualizar</button>
      ${planos.length ? '' : '<a class="btn btn--line btn--block" href="aluno.html?proprio">Montar meu próprio plano</a>'}
      <p class="cta__pe"><a href="aluno.html?demo">Ver a demonstração</a><button type="button" id="sairLogin">Sair da conta</button></p></section>`;
    $('ctaCopia').onclick = async () => { try { await navigator.clipboard.writeText(em); toast('E-mail copiado'); } catch { toast(em); } };
    $('ctaAtual').onclick = () => location.reload();
    $('sairLogin').onclick = async () => { await au.auth.signOut({ scope: 'local' }); location.replace('aluno.html'); };
    app.querySelectorAll('[data-ped] button').forEach((b) => { b.onclick = async () => {
      const cx = b.closest('[data-ped]'), sim = b.dataset.aceito === '1', marca = cx.querySelector('b').textContent;
      if (!sim && !confirm(`Recusar o pedido de ${marca}? Ele não vai ver nada seu.`)) return;
      cx.querySelectorAll('button').forEach((x) => { x.disabled = true; });
      const r = await au.rpc('pedido_responder', { p_id: cx.dataset.ped, p_aceita: sim });
      if (r.error) { cx.querySelectorAll('button').forEach((x) => { x.disabled = false; }); return toast(/não encontrado/.test(r.error.message) ? 'Este pedido não vale mais. Toque em Atualizar.' : 'Não deu agora. Tente de novo.'); }
      if (sim) { Sons.meta(); location.replace('aluno.html?t=' + r.data); return; }
      contaPronta(user, planos, pedidos.filter((p) => p.id !== cx.dataset.ped), false); toast('Pedido recusado');
    }; });
    if (!pedidos.length && !planos.length) document.addEventListener('visibilitychange', () => { if (!document.hidden && document.querySelector('.cta')) location.reload(); }, { once: true }); // voltou para o app: procura pedido novo
  }
  function portas() { // aluno sem conta: uma tela só com o que é o app (motion), o aceite dos termos e os dois caminhos
    const raio = '<svg class="bv__raio" viewBox="0 0 24 36" aria-hidden="true"><defs><linearGradient id="bvg" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#FFF3A3"/><stop offset=".45" stop-color="#FFD60A"/><stop offset="1" stop-color="#FF9F0A"/></linearGradient></defs><path d="M17.5 0 2 20.5h8.2L5.5 36 22.5 13.2h-8.6z" fill="url(#bvg)"/></svg>';
    const aceitou = !!localStorage.getItem('rf-termos');
    app.innerHTML = `<section class="bv"><p class="bv__marca">${raio} Rizer <b>Fit</b></p>
      <div class="bv__mot" aria-label="Dieta, treino e resultados, tudo em um só lugar"><span style="--i:0">Dieta.</span><span style="--i:1">Treino.</span><span style="--i:2">Resultados.</span><em>Tudo em um só lugar.</em></div>
      <p class="bv__sub">Crie sua conta e espere seu profissional mandar o plano, ou monte o seu.</p>
      <label class="bv__termos"><input type="checkbox" id="bvTermos"${aceitou ? ' checked' : ''}> <span>Li e concordo com os <a href="privacidade.html#termos" target="_blank" rel="noopener">Termos de uso</a>. Sei que o Rizer Fit é uma ferramenta e não prescreve treino nem dieta.</span></label>
      <button class="btn btn--acc btn--block bv__ok" data-bv="nova">Criar minha conta</button>
      <button class="btn btn--line btn--block" data-bv="email">Já tenho conta</button>
      <form class="acesso" id="portaLogin" hidden><b id="portaTit"></b><small id="portaSub"></small><input type="email" inputmode="email" autocomplete="email" placeholder="seu@email.com" aria-label="Seu e-mail" required><input type="password" id="portaSenha" autocomplete="current-password" placeholder="Senha (vazio = receber link)" aria-label="Senha"><button class="btn btn--acc btn--block" type="submit" id="portaBt">Entrar</button><small class="acesso__msg" aria-live="polite"></small></form>
      <button class="bv__sem" data-bv="montar">Usar sem conta, só neste celular</button></section>`;
    const ck = $('bvTermos'), cx = app.querySelector('.bv__termos');
    ck.onchange = () => { cx.classList.remove('falta'); if (ck.checked) { localStorage.setItem('rf-termos', new Date().toISOString()); Sons.comi(); } else localStorage.removeItem('rf-termos'); };
    // os botões ficam sempre acesos: sem o aceite, a caixa dos termos chama a atenção
    const podeIr = () => { if (ck.checked) return true; cx.classList.remove('falta'); void cx.offsetWidth; cx.classList.add('falta'); cx.scrollIntoView({ block: 'center', behavior: 'smooth' }); ck.focus({ preventScroll: true }); toast('Marque que concorda com os termos para continuar'); return false; };
    let modo = '';
    const abre = (m) => {
      if (!podeIr()) return; const f = $('portaLogin'); f.hidden = false; modo = m; const nova = m === 'nova';
      $('portaTit').textContent = nova ? 'Criar minha conta' : 'Entrar na minha conta';
      $('portaSub').textContent = nova ? 'Mandamos um link para o seu e-mail. É só tocar nele e a conta está criada, sem senha.' : 'Com senha você entra na hora. Sem senha, deixe vazio e mandamos um link.';
      $('portaSenha').hidden = nova; if (nova) $('portaSenha').value = ''; $('portaBt').textContent = nova ? 'Receber o link' : 'Entrar';
      f.querySelector('.acesso__msg').textContent = ''; f.querySelector('input').focus();
    };
    app.querySelector('[data-bv="nova"]').onclick = () => abre('nova');
    app.querySelector('[data-bv="email"]').onclick = () => abre('email');
    if (prm.has('conta') && aceitou) abre('email');
    app.querySelector('[data-bv="montar"]').onclick = () => { if (podeIr()) location.href = 'aluno.html?proprio'; };
    $('portaLogin').onsubmit = async (ev) => {
      ev.preventDefault(); const f = ev.target, em = f.querySelector('input').value.trim().toLowerCase(), msg = f.querySelector('.acesso__msg');
      if (!podeIr()) return;
      if (!emailOk(em)) { msg.textContent = 'Confira o e-mail.'; return; }
      const pw = modo === 'nova' ? '' : $('portaSenha').value;
      if (pw) { msg.textContent = 'Entrando…'; const r = await au.auth.signInWithPassword({ email: em, password: pw });
        if (r.error) { msg.textContent = /invalid/i.test(r.error.message) ? 'E-mail ou senha não conferem. Sem senha ainda? Deixe vazio e receba o link.' : erroEmail(r.error); return; }
        location.replace('aluno.html'); return; }
      msg.textContent = 'Enviando…';
      const { error } = await au.auth.signInWithOtp({ email: em, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
      msg.textContent = error ? erroEmail(error) : `Pronto! Abra o e-mail que mandamos para ${em} e toque no link (olhe o spam também).`;
    };
  }
  async function inscricao() {
    let c0; try { c0 = await cliente(); } catch { return vazio('Sem internet', 'Abra o link de novo quando tiver internet.'); }
    const r = await c0.rpc('conta_publica', { p_conta: pConta }), c = r.data;
    if (!c) return vazio('Link inválido', 'Peça o link de novo para o profissional.');
    if (!c.inscricao) return vazio('Inscrições fechadas', `${e(c.marca)} não está recebendo inscrições pelo link agora.`);
    document.title = `Inscrição · ${c.marca}`;
    app.innerHTML = `<section class="insc"><small>Inscrição</small><h1>Comece com ${e(c.marca)}</h1><p>Preencha e responda umas perguntas rápidas. ${e(c.marca)} vê tudo e fala com você no WhatsApp.</p>
      <form id="inscForm"><label>Seu nome<input id="iNome" autocomplete="name" maxlength="80" required></label><label>WhatsApp com DDD<input id="iFone" inputmode="tel" autocomplete="tel" placeholder="71 99999-9999" required></label>
        <fieldset><legend>O que você quer?</legend>${[['combo', 'Dieta e treino'], ['dieta', 'Só dieta'], ['treino', 'Só treino']].map(([v, n], i) => `<label class="insc__op"><input type="radio" name="iPlano" value="${v}"${i ? '' : ' checked'}> ${n}</label>`).join('')}</fieldset>
        <label class="insc__hp" aria-hidden="true">Site<input id="iSite" tabindex="-1" autocomplete="off"></label>
        <label class="insc__ok"><input type="checkbox" id="iOk" required><span>Concordo em enviar meus dados para ${e(c.marca)}. <a href="privacidade.html" target="_blank" rel="noopener"><u>Privacidade</u></a></span></label>
        <button class="btn btn--acc btn--block btn--big" type="submit">Continuar</button><small class="acesso__msg" id="iMsg" aria-live="polite"></small></form></section>`;
    $('inscForm').onsubmit = async (ev) => {
      ev.preventDefault(); const msg = $('iMsg'), bt = ev.target.querySelector('button'); bt.disabled = true; msg.textContent = 'Enviando…';
      const q = await c0.rpc('inscrever', { p_conta: pConta, p_nome: $('iNome').value, p_fone: $('iFone').value, p_contrato: ev.target.iPlano.value, p_site: $('iSite').value });
      if (q.error || !q.data) { bt.disabled = false; msg.textContent = /fechad|muitos|confira|escolha/.test(q.error?.message || '') ? q.error.message[0].toUpperCase() + q.error.message.slice(1) + '.' : 'Não deu para enviar agora. Tente de novo.'; return; }
      location.replace('aluno.html?t=' + q.data);
    };
  }
  // quem já entrou com e-mail e está com um plano aberto também fica sabendo de pedido novo
  if ((tk || PROPRIO) && window.NUVEM && Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k))) setTimeout(async () => {
    try {
      const c = await cliente(), { data } = await c.auth.getSession(); if (!data.session) return;
      const r = await c.rpc('meus_pedidos'); if (!r.data?.length) return;
      const a = document.createElement('a'); a.className = 'pedbar'; a.href = 'aluno.html?conta'; a.innerHTML = `<span><b>${e(r.data[0].marca)}</b> quer te acompanhar</span><b>Ver</b>`; app.before(a);
    } catch { /* sem internet: aparece na próxima vez */ }
  }, 1500);
  if (token) { try { P = await Fit.decode(token); } catch { P = null; } } else if (!tk && !PROPRIO) P = window.PLANO_EXEMPLO;

  // o que o aluno marca fica no celular; com código, a chave é o código (assim o link novo não perde o histórico)
  const KEY = PROPRIO ? 'rf:proprio' : tk ? 'rf:t:' + tk : 'rf:' + (token.slice(-24) || 'exemplo');
  const velho = 'rf:' + token.slice(-24);
  if (tk && token && !localStorage.getItem(KEY) && localStorage.getItem(velho)) localStorage.setItem(KEY, localStorage.getItem(velho));
  const st = Object.assign({ comi: {}, agua: {}, troca: {}, hist: {}, evol: {}, sess: null, treinos: [], fimVer: null, meus: [] }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  const save = () => { localStorage.setItem(KEY, JSON.stringify(st)); agendaDia(); };
  st.fila ||= []; st.msgs ||= []; st.pesos ||= [];
  if (PROPRIO) { // o plano é o próprio estado: editar P já salva em rf:proprio
    st.plano ||= { v: 1, proprio: 1, nome: '', ate: '', treino: { dias: [] }, dieta: { refeicoes: [] } };
    st.plano.treino ||= { dias: [] }; st.plano.dieta ||= { refeicoes: [] }; st.plano.treino.dias ||= []; st.plano.dieta.refeicoes ||= [];
    P = st.plano; F.demo = false; F.marca = 'Rizer Fit'; F.whatsapp = '';
  }

  var diaTimer = null, diaUlt = '';
  function agendaDia() {
    try { if (!ligado()) return; } catch { return; } // chamado antes da nuvem estar pronta
    clearTimeout(diaTimer);
    diaTimer = setTimeout(async () => {
      let d; try { d = { comi: st.comi[hoje] || [], ref: R.length, agua: st.aguaMl[hoje] || 0, meta: metaMl, propria: !!st.aguaMeta, supl: (st.supl[hoje] || []).length, suplN: suplTomados() }; } catch { return; } // plano ainda em preparação: o app do dia não abriu
      const j = JSON.stringify(d);
      if (j === diaUlt) return;
      salvaHorarios().catch(() => {}); // refeições do plano mudaram? manda os horários novos (só com lembrete ligado)
      try { const r = await sb.rpc('aluno_dia', { p_token: tk, p_dia: hoje, p_dados: d }); if (!r.error) diaUlt = j; } catch { /* tenta de novo no próximo toque */ }
    }, 1500);
  }
  // ---- nuvem: plano mais novo, aceite (LGPD) e envio para a equipe
  const carrega = (src) => new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro; document.head.appendChild(s); });
  let sb = null, nuvem = null;
  if (tk && window.NUVEM) {
    try {
      if (!window.supabase) await carrega('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');
      sb = supabase.createClient(NUVEM.url, NUVEM.chave, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    } catch { sb = null; }
  }
  if (sb) {
    try {
      const r = await Promise.race([sb.rpc('aluno_plano', { p_token: tk }), new Promise((_, nao) => setTimeout(() => nao(new Error('demorou')), 6000))]);
      if (r.error) throw r.error;
      if (!r.data) { // link antigo (ícone salvo antes de salvar o acesso, ou link refeito pela equipe)
        const novo = localStorage.getItem('rf-troca:' + tk); if (novo) { location.replace('aluno.html?t=' + novo); return; }
        vazio('Entre com seu e-mail', 'Este link não vale mais. Seu plano continua guardado na sua conta: entre com o e-mail que você usou. <br><br><a class="btn btn--acc btn--block" href="aluno.html?conta">Entrar na minha conta</a><br>Nunca usou e-mail? Peça um link novo para o profissional.');
        app.querySelector('.empty').insertAdjacentHTML('beforeend', '<a class="btn btn--acc btn--block" href="aluno.html">Entrar com meu e-mail</a>');
        return;
      }
      nuvem = r.data;
      if (nuvem.plano && Object.keys(nuvem.plano).length) { P = { ...nuvem.plano, ate: nuvem.ate }; st.plano = P; save(); }
    } catch { /* sem internet: usa o último plano guardado */ }
  }
  if (tk && !nuvem && st.plano) P = st.plano;
  // link de verdade: nome e WhatsApp do profissional (guardados para abrir sem internet), sem nada da demonstração
  if (tk) {
    if (nuvem) { st.conta = { marca: nuvem.marca, whatsapp: nuvem.whatsapp }; save(); }
    F.demo = false;
    if (st.conta?.marca) F.marca = st.conta.marca;
    if (st.conta?.whatsapp) F.whatsapp = st.conta.whatsapp;
  }
  const preplano = !!(tk && nuvem && (nuvem.situacao || 'ativo') !== 'ativo');
  if (!P && !preplano) return vazio('Link incompleto', 'Peça o link de novo para sua equipe.');

  const ligado = () => !!(sb && nuvem && (nuvem.aceite || st.aceite) && !st.semNuvem);
  function aceite() {
    return new Promise((pronto) => {
      app.innerHTML = `<section class="lgpd"><h1>Antes de começar</h1>
        <p>Para <b>${e(nuvem.marca || 'sua equipe')}</b> acompanhar sua evolução, este app envia para ela ${nuvem.situacao && nuvem.situacao !== 'ativo' ? 'suas respostas sobre saúde e rotina, ' : ''}os treinos que você fizer, seu peso, as refeições fora do plano e as mensagens que você escrever.</p>
        <p>Só a sua equipe vê esses dados. Você pode pedir para apagar quando quiser.</p>
        <p class="lgpd__aviso">O Rizer Fit é só a ferramenta: quem monta seu treino e sua dieta é <b>${e(nuvem.marca || 'sua equipe')}</b>. Antes de começar, confira com um médico se você pode treinar, e pare se sentir dor ou mal-estar.</p>
        <p style="font-size:13px">Ao continuar, você concorda com os <a href="privacidade.html#termos" target="_blank" rel="noopener"><u>Termos de uso e a Privacidade</u></a>.</p>
        <button class="btn btn--acc btn--block btn--big" data-aceito>Concordo e continuar</button>
        <button class="btn btn--line btn--block" data-agoranao>Agora não (fica só no meu celular)</button></section>`;
      app.onclick = async (ev) => {
        const b = ev.target.closest('button'); if (!b) return;
        if (b.dataset.aceito != null) { b.disabled = true; try { await sb.rpc('aluno_aceitar', { p_token: tk }); } catch { /* manda depois */ } st.aceite = Date.now(); st.semNuvem = false; }
        else if (b.dataset.agoranao != null) st.semNuvem = true; else return;
        save(); app.onclick = null; pronto();
      };
    });
  }
  // ---- anamnese: uma pergunta por tela; as perguntas mudam com o plano (dieta, treino ou os dois)
  const PARQ = ['Algum médico já disse que você tem problema no coração e que só deve fazer atividade física com orientação médica?', 'Você sente dor no peito quando faz atividade física?', 'No último mês, sentiu dor no peito sem estar fazendo atividade física?', 'Você perde o equilíbrio por tontura ou já desmaiou?', 'Tem algum problema nos ossos ou nas articulações que pode piorar com exercício?', 'Toma remédio para pressão ou para o coração?', 'Sabe de algum outro motivo para não fazer atividade física?'];
  const PERG = [
    ['objetivo', 'todos', 'Qual é o seu objetivo principal?', 'opc', ['Perder gordura', 'Ganhar massa muscular', 'Melhorar a saúde', 'Ganhar condicionamento', 'Outro']],
    ['sexo', 'todos', 'Sexo', 'opc', ['Feminino', 'Masculino', 'Prefiro não dizer']],
    ['idade', 'todos', 'Quantos anos você tem?', 'num', 'anos', [10, 100]],
    ['altura', 'todos', 'Qual a sua altura?', 'num', 'em cm, ex.: 168', [120, 230]],
    ['peso', 'todos', 'Qual o seu peso hoje?', 'num', 'em kg, ex.: 72,5', [30, 300]],
    ['rotina', 'todos', 'Como é a sua rotina?', 'txt', 'Ex.: trabalho das 8h às 18h, sentado o dia todo'],
    ['sono', 'todos', 'Quantas horas você dorme por noite?', 'opc', ['Menos de 5', '5 a 6', '7 a 8', 'Mais de 8']],
    ['restricoes', 'dieta', 'Tem alergia ou intolerância a algum alimento?', 'txt', 'Ex.: lactose. Se não tiver, escreva "não"'],
    ['naoCome', 'dieta', 'O que você não come de jeito nenhum?', 'txt', 'Ex.: peixe, fígado. Se come de tudo, escreva "nada"'],
    ['gosta', 'dieta', 'Quais alimentos você mais gosta de comer? Pode incluir doces.', 'txt', 'Ex.: pão, açaí, chocolate, pizza, brigadeiro'],
    ['refeicoes', 'dieta', 'Quantas refeições você faz por dia?', 'opc', ['2', '3', '4', '5', '6 ou mais']],
    ['diaTipico', 'dieta', 'Conte um dia normal: o que você come hoje?', 'txt', 'Café, almoço, lanche e jantar'],
    ['agua', 'dieta', 'Quanta água você bebe por dia?', 'opc', ['Menos de 1 litro', '1 a 2 litros', '2 a 3 litros', 'Mais de 3 litros']],
    ['suplementos', 'dieta', 'Usa algum suplemento?', 'txt', 'Ex.: whey, creatina. Se não usa, escreva "não"'],
    ['experiencia', 'treino', 'Há quanto tempo você treina?', 'opc', ['Nunca treinei', 'Menos de 6 meses', '6 meses a 2 anos', 'Mais de 2 anos']],
    ['diasSemana', 'treino', 'Quantos dias por semana você pode treinar?', 'opc', ['2', '3', '4', '5', '6']],
    ['tempoTreino', 'treino', 'Quanto tempo você tem por treino?', 'opc', ['30 min', '45 min', '1 hora', 'Mais de 1 hora']],
    ['local', 'treino', 'Onde você vai treinar?', 'opc', ['Academia', 'Em casa, com alguns pesos', 'Em casa, sem nada', 'Ao ar livre']],
    ['lesoes', 'treino', 'Tem alguma lesão ou dor?', 'txt', 'Ex.: dor no joelho direito. Se não tiver, escreva "não"'],
    ['parq', 'treino', 'Triagem de saúde antes de treinar', 'parq'],
    ['hormonios', 'todos', 'Você usa ou pensa em usar hormônios ou remédios para emagrecer (ex.: Mounjaro, Ozempic)?', 'opc', ['Não uso e não penso em usar', 'Já uso', 'Penso em usar', 'Outro', 'Prefiro não dizer']],
    ['remedios', 'todos', 'Usa algum remédio? Inclua os de uso contínuo e os de tarja preta.', 'txt', 'Ex.: Mounjaro, testosterona, anticoncepcional, antidepressivo. Se não usa nenhum, escreva "nenhum"'],
    ['obs', 'todos', 'Quer contar mais alguma coisa?', 'txt', 'Opcional']
  ];
  function anamnese() {
    return new Promise((pronto) => {
      const tipo = String(nuvem.contrato || 'combo').split(':')[0], L = PERG.filter(([, b]) => b === 'todos' || tipo === 'combo' || b === tipo), KA = 'rf-anam:' + tk;
      const r = (() => { try { return JSON.parse(localStorage.getItem(KA)) || {}; } catch { return {}; } })(); let i = Math.min(r._i || 0, L.length - 1);
      const guarda = () => { r._i = i; localStorage.setItem(KA, JSON.stringify(r)); };
      const BL = { todos: 'Sobre você', dieta: 'Sobre a alimentação', treino: 'Sobre o treino' };
      const tela = () => {
        const [k, b, q, t, o] = L[i], v = r[k];
        const campo = t === 'opc' ? `<div class="anam__ops">${o.map((x) => `<button type="button" class="anam__op" data-op="${e(x)}" aria-pressed="${v === x || (x === 'Outro' && String(v || '').startsWith('Outro'))}">${e(x)}</button>`).join('')}</div>${o.includes('Outro') ? `<input class="anam__in" id="aOutro" placeholder="Escreva aqui" maxlength="200" value="${e(String(v || '').startsWith('Outro: ') ? v.slice(7) : '')}"${String(v || '').startsWith('Outro') ? '' : ' hidden'}>` : ''}`
          : t === 'num' ? `<input class="anam__in" id="aIn" inputmode="decimal" placeholder="${e(o)}" value="${e(v ?? '')}">`
          : t === 'parq' ? `<p class="anam__p">Responda com sinceridade. Se alguma for "sim", sua equipe vai pedir uma liberação médica antes de começar.</p>${PARQ.map((pq, j) => `<div class="parq"><span>${e(pq)}</span><div>${['nao', 'sim'].map((x) => `<button type="button" data-pq="${j}.${x}" aria-pressed="${(v || [])[j] === x}">${x === 'sim' ? 'Sim' : 'Não'}</button>`).join('')}</div></div>`).join('')}`
          : `<textarea class="anam__in" id="aIn" rows="4" maxlength="600" placeholder="${e(o)}">${e(v ?? '')}</textarea>`;
        app.innerHTML = `<section class="anam"><div class="anam__top"><button type="button" class="anam__volta" data-av="-1" aria-label="Pergunta anterior"${i ? '' : ' hidden'}>‹</button><div class="bar"><i style="width:${(i / L.length) * 100}%"></i></div><small class="num">${i + 1} de ${L.length}</small></div>
          <small class="anam__b">${BL[b]}</small><h1>${e(q)}</h1>${campo}<small class="anam__err" id="aErr" aria-live="polite"></small>
          <button type="button" class="btn btn--acc btn--block btn--big" data-av="1">${i === L.length - 1 ? 'Enviar respostas' : 'Próxima'}</button></section>`;
        $('aIn')?.focus();
      };
      const valida = () => {
        const [k, , , t, , lim] = L[i], inp = $('aIn');
        if (t === 'num') { let n = parseFloat((inp.value || '').replace(',', '.')); if (k === 'altura' && n > 0 && n < 3) n = Math.round(n * 100); if (!(n >= lim[0] && n <= lim[1])) return `Digite um número entre ${lim[0]} e ${lim[1]}.`; r[k] = String(n).replace('.', ','); }
        if (t === 'txt') { const x = inp.value.trim(); if (!x && k !== 'obs') return 'Escreva uma resposta curta (pode ser "não").'; r[k] = x; }
        if (t === 'opc' && !r[k]) return 'Escolha uma opção.';
        if (t === 'opc' && String(r[k]).startsWith('Outro')) { const x = ($('aOutro')?.value || '').trim(); if (!x) return 'Escreva qual é.'; r[k] = 'Outro: ' + x; }
        if (t === 'parq' && (r.parq || []).filter(Boolean).length < PARQ.length) return 'Responda as 7 perguntas.';
        return '';
      };
      const envia = async () => {
        const dados = {}; L.forEach(([k]) => { if (r[k] != null && r[k] !== '') dados[k] = r[k]; });
        app.innerHTML = '<div class="empty"><h1>Enviando…</h1></div>';
        let q; try { q = await sb.rpc('aluno_anamnese', { p_token: tk, p_dados: dados }); } catch (err) { q = { error: err }; }
        if (q.error) { app.innerHTML = `<div class="empty"><h1>Não deu para enviar</h1><p>Suas respostas estão salvas neste celular. Confira a internet e tente de novo.</p><button class="btn btn--acc btn--block" type="button" id="aDe">Tentar de novo</button></div>`; $('aDe').onclick = envia; return; }
        localStorage.removeItem(KA); nuvem.anamnese = true; st.aceite ||= Date.now(); save();
        sb.functions.invoke('avisar', { body: { token: tk } }).catch(() => {});
        app.onclick = null; pronto();
      };
      app.onclick = (ev) => {
        const b = ev.target.closest('button'); if (!b) return;
        const [k, , , t] = L[i];
        if (b.dataset.op === 'Outro' && $('aOutro')) { r[k] = 'Outro'; guarda(); app.querySelectorAll('[data-op]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('aOutro').hidden = false; $('aOutro').focus(); return; }
        if (b.dataset.op != null) { r[k] = b.dataset.op; guarda(); if ($('aOutro')) $('aOutro').hidden = true; app.querySelectorAll('[data-op]').forEach((x) => x.setAttribute('aria-pressed', x === b)); setTimeout(() => { if (i < L.length - 1) { i++; guarda(); tela(); } }, 180); return; }
        if (b.dataset.pq) { const [j, x] = b.dataset.pq.split('.'); (r.parq ||= [])[+j] = x; guarda(); b.parentNode.querySelectorAll('button').forEach((y) => y.setAttribute('aria-pressed', y === b)); return; }
        if (b.dataset.av === '-1') { if (t !== 'opc' && t !== 'parq' && $('aIn')) r[k] = $('aIn').value.trim(); i = Math.max(0, i - 1); guarda(); return tela(); }
        if (b.dataset.av === '1') { const err = valida(); if (err) { $('aErr').textContent = err; return; } guarda(); if (i < L.length - 1) { i++; guarda(); scrollTo(0, 0); return tela(); } envia(); }
      };
      tela();
    });
  }
  // ---- antes do plano: convite ou pedido; o aluno responde a anamnese e espera o plano ser liberado
  function espera() {
    const pedido = nuvem.situacao === 'pedido', m = e(nuvem.marca || 'Sua equipe');
    app.innerHTML = `<section class="espera"><div class="espera__anel" aria-hidden="true"></div><small>${pedido ? 'Pedido enviado' : 'Plano em preparação'}</small>
      <h1>${pedido ? `Pronto! ${m} recebeu seu pedido.` : `Pronto! ${m} recebeu suas respostas.`}</h1>
      <p>${pedido ? `Suas respostas já estão com ${m}, que vai falar com você no WhatsApp para combinar o plano.` : `Seu plano está sendo montado e aparece aqui assim que ficar pronto. Pode fechar o app: é só abrir este mesmo link depois.`}</p>
      ${F.whatsapp ? `<a class="btn btn--acc btn--block" href="${Fit.wa(F.whatsapp, `Oi! Sou ${nuvem.nome}, respondi as perguntas no Rizer Fit.`)}" target="_blank" rel="noopener">Falar com ${m} no WhatsApp</a>` : ''}
      ${nuvem.vinculado ? '<p class="mut">Seu acesso está salvo no seu e-mail.</p>' : acessoForm('Coloque seu e-mail para entrar em qualquer celular e não perder seu plano.')}</section>`;
    setInterval(async () => { if (document.hidden) return; try { const q = await sb.rpc('aluno_plano', { p_token: tk }); if (q.data?.situacao === 'ativo') location.reload(); else if (q.data === null) location.reload(); } catch { /* tenta de novo */ } }, 30000);
  }
  if (preplano) {
    if (!nuvem.aceite && !st.aceite) { st.semNuvem = false; await aceite(); if (st.semNuvem) { st.semNuvem = false; save(); return vazio('Tudo bem', 'Para montar seu plano, sua equipe precisa receber suas respostas. Quando quiser, abra este link de novo.'); } }
    if (!nuvem.anamnese) await anamnese();
    return espera();
  }
  if (sb && nuvem && !nuvem.aceite && !st.aceite && !st.semNuvem) await aceite();
  if (sb && nuvem && !nuvem.aceite && st.aceite) sb.rpc('aluno_aceitar', { p_token: tk }).then(() => {}, () => {});

  // treino vai para a nuvem com as séries (para o painel e para recuperar o histórico em outro celular)
  function paraNuvem(t) {
    const d = { ...(t.ativ ? { ativ: 1 } : {}), ...(t.livre ? { livre: 1 } : {}), nome: t.nome, estrelas: t.estrelas, motivos: t.motivos, feitas: t.feitas, total: t.total, ms: t.ms, vol: t.vol, pr: (t.prs || []).join(', '), sens: t.sens || 0, ex: (t.ex || []).map((x) => ({ n: x.n, s: x.s || [], ms: x.ms, nota: String(x.nota || '').slice(0, 140), pr: x.pr || 0, tempo: x.tempo || 0 })) };
    if (JSON.stringify(d).length > 7000) d.ex.forEach((x) => { x.nota = ''; });
    return d;
  }
  // fila: o que o aluno faz entra aqui e sobe quando tiver internet (com a hora em que aconteceu)
  let mandando = false;
  function envia(tipo, dados) { if (!ligado()) return; st.fila.push({ tipo, dados: { ...dados, quando: Date.now() } }); save(); manda(); }
  async function manda() {
    if (!ligado() || mandando || !st.fila.length) return;
    mandando = true; let foi = 0;
    try {
      while (st.fila.length) {
        const x = st.fila[0];
        const r = x.tipo === 'msg' ? await sb.rpc('aluno_mensagem', { p_token: tk, p_txt: x.dados.txt }) : await sb.rpc('aluno_registrar', { p_token: tk, p_tipo: x.tipo, p_dados: x.dados });
        if (r.error && !/inválid|grandes/.test(r.error.message)) throw r.error; // erro de conexão ou limite: tenta depois
        st.fila.shift(); save(); foi++;
      }
    } catch (err) { console.warn('[nuvem]', err.message || err); } finally {
      mandando = false;
      if (foi) sb.functions.invoke('avisar', { body: { token: tk } }).catch(() => {}); // notificação no celular do profissional
    }
  }
  addEventListener('online', manda);
  // mensagens com a equipe (as respostas aparecem aqui)
  async function buscaMsgs() {
    if (!ligado()) return;
    try {
      const r = await sb.rpc('aluno_mensagens', { p_token: tk });
      if (r.error) throw r.error;
      const pend = st.fila.filter((x) => x.tipo === 'msg').map((x) => ({ de: 'aluno', txt: x.dados.txt, criado: new Date(x.dados.quando).toISOString(), pend: 1 }));
      st.msgs = [...r.data.reverse(), ...pend].slice(-30); save();
      const el = $('msgs'); if (el) el.innerHTML = conversa();
    } catch { /* sem internet: mostra as guardadas */ }
  }
  const horaMsg = (iso) => { const d = new Date(iso); return d.toLocaleDateString('sv') === new Date().toLocaleDateString('sv') ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
  const conversa = () => st.msgs.length
    ? st.msgs.slice(-8).map((m) => `<div class="am am--${m.de}"><p>${e(m.txt)}</p><small class="num">${m.de === 'pro' ? e(nuvem?.marca || 'Equipe') + ' · ' : ''}${m.pend ? 'enviando…' : horaMsg(m.criado)}</small></div>`).join('')
    : '<p class="am__vazio">Mande sua dúvida ou conte como foi o dia. A resposta da equipe aparece aqui.</p>';
  addEventListener('visibilitychange', () => { if (!document.hidden) { manda(); buscaMsgs(); } });
  // com o app aberto, olha a cada 20 s se a equipe respondeu
  setInterval(() => { if (!document.hidden && ligado()) { const ult = () => st.msgs.filter((m) => m.de === 'pro').at(-1)?.criado || '', antes = ult(); buscaMsgs().then(() => { if (ult() > antes) toast('Sua equipe respondeu'); }); } }, 20000);
  // demonstração: já chega com 3 semanas de treinos feitos, para os gráficos e as estrelas aparecerem
  function semeia() {
    if (!F.demo || st.semeado || !P.treino?.dias?.length) return;
    const BASE = { Peito: 28, Ombro: 10, Costas: 40, 'Bíceps': 12, 'Tríceps': 18, Pernas: 70 }, dias = P.treino.dias, lista = [];
    const ordem = [0, 1, 2, 3, 0, 1, 2, 0, 1, 3, 2, 0, 1, 2];
    ordem.forEach((di, k) => {
      const D = dias[di % dias.length], data = Date.now() - (23 - Math.round(k * 1.6)) * 864e5 - 3600e3 * 2, rodada = ordem.slice(0, k).filter((x) => x === di).length;
      let vol = 0, feitas = 0, total = 0; const prs = [];
      D.ex.forEach((x) => { total += x.s; const c = doCatalogo(x.n), kg = x.tipo === 'tempo' || !BASE[c?.g] ? 0 : Math.round(BASE[c.g] * (1 + rodada * 0.05) / 2.5) * 2.5, reps = parseInt(x.r) || 10;
        const fez = k === 6 && x === D.ex[D.ex.length - 1] ? x.s - 1 : x.s; feitas += fez; vol += fez * kg * reps;
        if (kg && rodada) prs.push(x.n);
        if (kg) { st.evol[x.n] = [...(st.evol[x.n] || []), { kg, reps }].slice(-8); st.hist[x.n] = { kg, reps }; } });
      const t = { nome: D.nome, data, ms: (38 + (k % 4) * 6) * 60e3 + k * 7e3, feitas, total, vol, prs: prs.slice(0, rodada % 2 ? 1 : 0), ex: D.ex.map((x) => { const c = doCatalogo(x.n), kg = x.tipo === 'tempo' || !BASE[c?.g] ? 0 : Math.round(BASE[c.g] * (1 + rodada * 0.05) / 2.5) * 2.5, reps = x.tipo === 'tempo' ? +x.r : parseInt(x.r) || 10; return { n: x.n, ms: 4 * 60e3, parcial: '', nota: '', s: Array.from({ length: x.s }, (_, si) => [kg, Math.max(1, reps - (si > 1 ? 1 : 0))]), ...(x.tipo === 'tempo' ? { tempo: 1 } : {}) }; }), ...(k % 3 ? { sens: 1 + (k % 4) } : {}), exemplo: true };
      Object.assign(t, avalia(t, lista.find((x) => x.nome === t.nome)));
      lista.unshift(t);
    });
    st.treinos = [...st.treinos, ...lista].sort((a, b) => b.data - a.data).slice(0, 20); st.semeado = 1; save();
  }
  const dKey = (d) => d.toLocaleDateString('sv'), hoje = dKey(new Date());
  const tick = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
  let temDieta = !!P.dieta?.refeicoes?.length, temTreino = !!P.treino?.dias?.length; // no plano próprio mudam quando a pessoa edita
  const dias = Math.ceil((new Date(P.ate + 'T23:59') - new Date()) / 864e5);
  const primeiro = (P.nome || '').split(' ')[0];
  document.title = PROPRIO ? 'Meu plano · Rizer Fit' : `Plano de ${primeiro} · ${F.marca}`;

  // ---- imagens: foto da refeição e ilustração do exercício (pelo nome; o profissional pode fixar com "foto")
  const FOTO = [['caf', 'cafe'], ['almo', 'almoco'], ['lanch', 'lanche'], ['jant', 'jantar'], ['ceia', 'lanche']];
  const acha = (lista, nome) => (lista.find(([k]) => nome.toLowerCase().includes(k)) || [])[1];
  const img = (f, cls, ic) => (f ? `<img class="${cls}" src="img/${f}.webp" alt="" loading="lazy">` : `<span class="${cls} is-ic">${Fit.emo(ic)}</span>`);
  // boneco do exercício: 2 posições (início e fim) alternando, como um GIF. Desenhos Everkinetic, CC BY-SA 4.0
  const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const CAT = (window.EXERCICIOS || []).map((c) => ({ ...c, k: norm(c.n) }));
  const doCatalogo = (n) => { const k = norm(n); return CAT.find((c) => c.k === k) || CAT.filter((c) => k.includes(c.k) || c.k.includes(k)).sort((a, b) => b.k.length - a.k.length)[0]; };
  const chave = (t) => norm(t).replace(/[^a-z0-9]+/g, ' ').trim(); // busca: sem acento, hífen nem parênteses
  const mov = (c) => `<picture><source media="(prefers-reduced-motion: reduce)" srcset="img/mov/p/${c.m}.webp"><img src="img/mov/${c.m}.webp" alt="" loading="lazy"></picture>`; // animação própria (scripts/boneco); parada para quem pede menos movimento
  const boneco = (n, cls) => { const c = doCatalogo(n); return c?.m ? `<span class="${cls} anim mov">${mov(c)}</span>` : c?.f ? `<span class="${cls} anim"><img src="img/ex/${c.f}-1.svg" alt=""><img src="img/ex/${c.f}-2.svg" alt=""></span>` : `<span class="${cls} is-ic">${Fit.emo(c?.ic || 'halter')}</span>`; };
  const quanto = (x) => (x.tipo === 'tempo' ? (+x.r >= 60 ? `${Math.round(x.r / 60)} min` : `${x.r}s`) : `${x.r} reps`);

  // ---- abas (só o que o profissional liberou)
  let tab = new URLSearchParams(location.search).get('aba') || (st.sess ? 'treino' : 'hoje');
  if (!PROPRIO && ((tab === 'dieta' && !temDieta) || ((tab === 'treino' || tab === 'exercicios') && !temTreino))) tab = 'hoje';
  const bar = $('tabbar');
  bar.hidden = false;
  [['hoje', 'casa', 'Hoje'], ['dieta', 'maca', 'Dieta'], ['treino', 'halter', 'Treino'], ['exercicios', 'livro', 'Exercícios']].forEach(([t, ic, n]) => { bar.querySelector(`[data-tab="${t}"]`).innerHTML = Fit.emo(ic) + n; });
  bar.querySelector('[data-tab="dieta"]').hidden = !temDieta && !PROPRIO;
  bar.querySelector('[data-tab="treino"]').hidden = !temTreino && !PROPRIO;
  bar.querySelector('[data-tab="exercicios"]').hidden = !temTreino && !PROPRIO;
  bar.style.gridTemplateColumns = `repeat(${PROPRIO ? 4 : 1 + temDieta + temTreino * 2},1fr)`;
  bar.onclick = (ev) => { const b = ev.target.closest('button'); if (b) { tab = b.dataset.tab; draw(); scrollTo(0, 0); } };

  const R = PROPRIO ? P.dieta.refeicoes : temDieta ? P.dieta.refeicoes : [];
  st.sub ||= {}; st.op ||= {}; st.supl ||= {}; st.meusSupl ||= []; st.fora ||= {}; st.extra ||= {};
  // alimento trocado pelo aluno hoje ("tr" do plano); as contas usam o que ele realmente comeu
  // refeição com opções (A, B, C...): vale a que o aluno escolheu hoje; sem escolha, a principal
  // suplementos, separados das refeições: os do plano (chave = número) e os que o aluno adicionou (chave = 'm' + número)
  const SUP = () => [...(P.dieta?.suplementos || []).map((s, i) => ({ ...s, k: i })), ...st.meusSupl.map((s, i) => ({ ...s, k: 'm' + i, meu: true }))];
  var suplTomados = () => SUP().filter((s) => (st.supl[hoje] || []).includes(s.k)).map((s) => s.n + (s.dose ? ' ' + s.dose : '')).slice(0, 12);
  // foto do alimento (biblioteca): pelo nome ou pelos valores por 100 g guardados no item
  const semAcA = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const fotoAl = (it) => { const L = window.ALIMENTOS || [], r = it.ref, k = semAcA(it.a); const x = L.find((y) => semAcA(y.n) === k) || (r && L.find((y) => y.kcal === r.kcal && y.p === r.p && y.c === r.c && y.g === r.g)); return x?.f ? `<img class="item__img" src="img/alimentos/${x.f}.webp" alt="" loading="lazy">` : ''; };
  const opDe = (i) => (st.op[hoje] || {})[i] ?? -1;
  const baseDe = (r, i) => { const o = opDe(i); return o >= 0 && r.ops?.[o] ? r.ops[o] : r; };
  // foto da refeição: 1) a que a pessoa colocou; 2) a que o profissional fixou; 3) os alimentos que estão no prato; 4) a padrão pelo nome
  const KFT = KEY + ':fotos'; let fotosR = {}; try { fotosR = JSON.parse(localStorage.getItem(KFT) || '{}') || {}; } catch { fotosR = {}; }
  const chFoto = (r, i) => (chave(r.t) || 'refeicao').slice(0, 50) + (opDe(i) >= 0 ? ' ' + (opDe(i) + 1) : '');
  const guardaFotos = () => { try { localStorage.setItem(KFT, JSON.stringify(fotosR)); return true; } catch { return false; } };
  const fotoOk = (u) => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u || '');
  function fotoPrato(r, i, cls) {
    const minha = fotosR[chFoto(r, i)]; if (fotoOk(minha)) return `<img class="${cls}" src="${minha}" alt="">`;
    const fixa = baseDe(r, i).foto || r.foto; if (fixa) return img(fixa, cls, 'prato');
    const l = [...new Set((foraDe(i) ? [] : plano(r, i)).map(fotoAl).filter(Boolean))].slice(0, cls === 'nextmeal__img' ? 1 : 4);
    return l.length ? `<span class="${cls} colagem c${l.length}">${l.join('')}</span>` : img(acha(FOTO, r.t), cls, 'prato');
  }
  const btFoto = (r, i) => { const tem = fotoOk(fotosR[chFoto(r, i)]); return `<div class="ftr"><label class="ftr__b">${Fit.emo('camera')} ${tem ? 'Trocar minha foto' : 'Colocar foto do meu prato'}<input type="file" accept="image/jpeg,image/png,image/webp" data-ftr="${i}"></label>${tem ? `<button type="button" class="ftr__x" data-ftrx="${i}">Tirar</button>` : ''}</div>`; };
  // só imagem de verdade: confere o tipo e o tamanho, abre, recorta e grava de novo (some com localização e dados da câmera)
  async function reduzFoto(f) {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) throw new Error('Use uma foto JPG, PNG ou WebP');
    if (f.size > 12e6) throw new Error('Foto grande demais. O limite é 12 MB');
    let bmp; try { bmp = await createImageBitmap(f); } catch { throw new Error('Este arquivo não abriu como foto. Tente outra'); }
    if (bmp.width < 200 || bmp.height < 200) throw new Error('Foto muito pequena. Use uma maior');
    const W = 720, H = 400, c = document.createElement('canvas'), k = Math.max(W / bmp.width, H / bmp.height); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(bmp, (W - bmp.width * k) / 2, (H - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
    let u, q = 0.84; do { u = c.toDataURL('image/jpeg', q); q -= 0.1; } while (u.length > 118000 && q > 0.2);
    if (u.length > 118000) throw new Error('Não deu para reduzir essa foto. Tente outra'); return u;
  }
  app.addEventListener('change', async (ev) => {
    const el = ev.target; if (el.dataset.ftr == null) return; const f = el.files[0], i = +el.dataset.ftr; if (!f) return;
    const k = chFoto(R[i], i), antes = fotosR[k];
    if (!antes && Object.keys(fotosR).length >= 12) { el.value = ''; return toast('Limite de 12 fotos. Tire uma para colocar outra'); }
    try {
      const u = await reduzFoto(f); fotosR[k] = u;
      if (!guardaFotos()) { if (antes) fotosR[k] = antes; else delete fotosR[k]; guardaFotos(); throw new Error('Sem espaço neste celular para a foto'); }
      draw(); let nuvemOk = true;
      if (ligado()) { try { const r = await sb.rpc('aluno_fotos', { p_token: tk, p_chave: k, p_foto: u }); nuvemOk = !r.error; } catch { nuvemOk = false; } }
      toast(!ligado() ? 'Foto salva só neste celular' : nuvemOk ? 'Foto salva. Só você e seu profissional veem' : 'Foto salva neste celular. Seu profissional ainda não vê');
    } catch (err) { el.value = ''; toast(err.message || 'Não deu para usar essa foto'); }
  });
  app.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-ftrx]'); if (!b) return; const i = +b.dataset.ftrx, k = chFoto(R[i], i), antes = fotosR[k];
    delete fotosR[k]; guardaFotos(); draw();
    if (ligado()) { let r; try { r = await sb.rpc('aluno_fotos', { p_token: tk, p_chave: k }); } catch (x) { r = { error: x }; } if (r.error) { fotosR[k] = antes; guardaFotos(); draw(); return toast('Sem conexão. Tente tirar de novo'); } }
    toast('Foto tirada');
  });
  const plano = (r, i) => baseDe(r, i).itens.map((it, k) => { const o = (st.sub[hoje] || {})[`${i}.${k}`]; return o != null && it.tr?.[o] ? it.tr[o] : it; });
  // o que o aluno comeu de fato: se lançou "fora do plano", vale o que ele lançou
  const foraDe = (i) => (st.fora[hoje] || {})[i];
  const itensDe = (r, i) => { const f = foraDe(i); return f ? [{ a: f.txt, q: 'fora do plano', kcal: f.kcal, p: f.p, c: f.c, g: f.g }] : plano(r, i); };
  const extras = () => (st.extra[hoje] || []).map((f) => ({ a: f.txt, q: 'extra', kcal: f.kcal, p: f.p, c: f.c, g: f.g }));
  const pedidoGpt = (txt) => `Estime as calorias e os macronutrientes desta refeição${txt ? `: ${txt}` : ' da foto'}. Se não tiver o peso, use porções médias. Responda só com: calorias (kcal), proteína (g), carboidrato (g) e gordura (g).`;
  function foraForm(k, f = {}) {
    return `<div class="fora" id="fora-${k}" hidden>
      <label class="fora__l">O que você comeu? <small>Com o peso, se souber</small><textarea rows="2" id="foraTxt-${k}" placeholder="Ex.: 1 prato de lasanha, 1 lata de refrigerante">${e(f.txt || '')}</textarea></label>
      <div class="mp" data-mp="${k}"><input class="pp-busca" data-mpb placeholder="Montar meu prato: busque um alimento" aria-label="Buscar alimento para montar o prato" autocomplete="off"><div class="mp__r"></div><div class="mp__l"></div></div>
      <button class="fora__gpt" type="button" data-gpt="${k}">${Fit.emo('celular')}<span><b>Descobrir calorias com o ChatGPT</b><small>Copiamos o pedido. Lá, mande a foto do prato e cole.</small></span></button>
      <div class="fora__macros num">${[['kcal', 'kcal'], ['p', 'Proteína g'], ['c', 'Carbo g'], ['g', 'Gordura g']].map(([m, n]) => `<label><small>${n}</small><input inputmode="decimal" id="fora-${m}-${k}" value="${f[m] ?? ''}" placeholder="0"></label>`).join('')}</div>
      <button class="btn btn--acc btn--block" type="button" data-salvafora="${k}">Salvar</button></div>`;
  }
  // montar o prato com os alimentos do banco: soma sozinho e preenche o lançamento
  function mpSoma(cx) {
    const k = cx.dataset.mp, m = Fit.macros(cx.itens); $(`foraTxt-${k}`).value = cx.itens.map((x) => `${x.q} de ${x.a}`).join(', ');
    for (const n of ['kcal', 'p', 'c', 'g']) $(`fora-${n}-${k}`).value = cx.itens.length ? String(Math.round(m[n])) : '';
  }
  function mpDesenha(cx) {
    cx.querySelector('.mp__l').innerHTML = cx.itens.map((it, j) => `<div class="pp-it">${fotoAl(it)}<span class="pp-it__n"><b>${e(it.a)}</b><small class="num">${ppMac(it)}</small></span><label class="pp-qt"><input data-mpq="${j}" inputmode="decimal" value="${String(it.qt).replace('.', ',')}" aria-label="Quantidade de ${e(it.a)}"><small>${e(it.un)}</small></label><button type="button" class="pp-x pp-x--s" data-mpx="${j}" aria-label="Tirar ${e(it.a)}">×</button></div>`).join('');
    mpSoma(cx);
  }
  app.addEventListener('input', (ev) => {
    const t = ev.target, cx = t.closest?.('.mp'); if (!cx) return;
    if (t.dataset.mpb != null) { const q = chave(t.value); cx.querySelector('.mp__r').innerHTML = q.length < 2 ? '' : AL.map((a, ai) => [a, ai]).filter(([a]) => chave(a.n).includes(q)).slice(0, 8).map(([a, ai]) => `<button type="button" class="pp-op" data-mpadd="${ai}">${a.f ? `<img class="pp-op__img" src="img/alimentos/${a.f}.webp" alt="">` : `<span class="pp-op__img is-ic">${Fit.emo('maca')}</span>`}<span><b>${e(a.n)}</b><small class="num">${a.kcal} kcal em ${a.por} ${a.un}</small></span><em>+</em></button>`).join('') || '<p class="pp-vz">Não achei. Escreva acima e coloque as calorias.</p>'; }
    if (t.dataset.mpq != null) { const j = +t.dataset.mpq, q = +t.value.replace(',', '.'); if (!(q > 0 && q <= 5000)) return; const o = cx.itens[j]; cx.itens[j] = ppItem(o.ref, q, o.a); t.closest('.pp-it').querySelector('.pp-it__n small').textContent = ppMac(cx.itens[j]); mpSoma(cx); }
  });
  const totalHoje = () => Fit.macros(R.flatMap((r, i) => plano(r, i)));
  const metaEquipe = P.dieta?.agua ? Math.round(P.dieta.agua * 1000) : 0; // meta que o profissional prescreveu (se houver)
  let metaMl = st.aguaMeta || metaEquipe || 2500; // o aluno pode escolher a dele
  const L = (ml) => (ml / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  if (st.agua && !st.aguaMl) { st.aguaMl = {}; for (const k in st.agua) st.aguaMl[k] = st.agua[k] * 250; } // formato antigo (copos)
  st.aguaMl ||= {}; st.goles ||= {}; st.garrafa ||= 500; // tamanho da garrafa: o aluno escolhe
  // ---- treinos que já estão na nuvem e não estão neste celular (trocou de aparelho ou de link)
  // treinos que o próprio aluno montou: a nuvem é a fonte (vale em outro celular)
  const salvaMeus = () => { save(); if (ligado()) sb.rpc('aluno_meus', { p_token: tk, p_meus: st.meus }).then(({ error }) => { if (error) toast('Seu treino ficou salvo neste celular. Vamos tentar mandar de novo.'); }, () => {}); };
  { const imp = localStorage.getItem('rf-importar'); // treinos recebidos por link esperando um plano aberto
    if (imp && !demoPedida) { try { const l = JSON.parse(imp).slice(0, Math.max(0, 12 - st.meus.length)); if (l.length) { st.meus.push(...l); salvaMeus(); setTimeout(() => toast(`${l.length} ${l.length === 1 ? 'treino adicionado' : 'treinos adicionados'} em Treino`), 600); } } catch {} localStorage.removeItem('rf-importar'); } }
  if (ligado()) sb.rpc('aluno_meus', { p_token: tk }).then(({ data, error }) => { if (error || !Array.isArray(data)) return; if (!data.length && st.meus.length) return salvaMeus(); st.meus = data; save(); if (tab === 'treino') draw(); }, () => {});
  if (ligado()) sb.rpc('aluno_fotos', { p_token: tk }).then(({ data, error }) => { if (error || !data || typeof data !== 'object') return; const j = JSON.stringify(data); if (j === JSON.stringify(fotosR)) return; fotosR = data; guardaFotos(); if (tab !== 'treino' && !document.querySelector('.fora:not([hidden])')) draw(); }, () => {});
  if (ligado()) sb.rpc('aluno_treinos', { p_token: tk }).then(({ data, error }) => {
    if (error || !data?.length) return;
    const tem = new Set(st.treinos.map((t) => Math.round(t.data / 1000)));
    const novos = data.filter((d) => d.quando && !tem.has(Math.round(d.quando / 1000))).map((d) => ({ nome: d.nome || 'Treino', data: d.quando, ms: d.ms || 0, feitas: d.feitas || 0, total: d.total || 0, vol: d.vol || 0, prs: d.pr ? String(d.pr).split(', ') : [], estrelas: d.estrelas || 0, motivos: d.motivos || [], ...(d.ativ ? { ativ: 1 } : {}), ...(d.livre ? { livre: 1 } : {}), ...(d.sens ? { sens: d.sens } : {}), ex: (d.ex || []).map((x) => ({ n: x.n, s: x.s || [], ms: x.ms || 0, nota: x.nota || '', parcial: '', ...(x.pr ? { pr: 1 } : {}), ...(x.tempo ? { tempo: 1 } : {}) })) }));
    if (!novos.length) return;
    st.treinos = [...st.treinos, ...novos].sort((a, b) => b.data - a.data).slice(0, 300);
    novos.forEach((t) => (t.ex || []).forEach((x) => { const m = melhorSet(x); if (!x.s?.length) return; const h = st.hist[x.n]; if (!h || bateu({ kg: m[0], reps: m[1] }, h, x.tempo)) st.hist[x.n] = { kg: m[0], reps: m[1] }; }));
    localStorage.setItem(KEY, JSON.stringify(st)); draw();
  }, () => {});
  // ---- o dia na nuvem: refeições marcadas, água e meta (a equipe vê; trocar de celular ou de link não perde)
  if (ligado()) sb.rpc('aluno_dias', { p_token: tk }).then(({ data }) => {
    let mudou = false;
    (data || []).forEach(({ dia, dados }) => {
      if (!st.comi[dia]?.length && dados.comi?.length) { st.comi[dia] = dados.comi; mudou = true; }
      if (!st.aguaMl[dia] && dados.agua) { st.aguaMl[dia] = dados.agua; mudou = true; }
    });
    const ult = (data || []).at(-1)?.dados;
    if (ult?.propria && !st.aguaMeta) { st.aguaMeta = ult.meta; metaMl = ult.meta; mudou = true; }
    if (mudou) { localStorage.setItem(KEY, JSON.stringify(st)); draw(); }
  }, () => {});
  // cada gole vira { ml, h }; o que estava somado sem registro (versão antiga) vira um registro "antes"
  for (const d of new Set([...Object.keys(st.goles), ...Object.keys(st.aguaMl)])) {
    const l = (st.goles[d] || []).map((x) => (typeof x === 'number' ? { ml: x } : x)), soma = l.reduce((t, x) => t + x.ml, 0);
    if ((st.aguaMl[d] || 0) > soma) l.unshift({ ml: st.aguaMl[d] - soma });
    st.goles[d] = l; st.aguaMl[d] = Math.max(soma, st.aguaMl[d] || 0);
  }
  let alogAberto = false;
  const hora = (t) => (t ? new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : 'antes');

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
        <div class="bottle__in" style="clip-path:path('M34 14 H58 V26 C58 34 88 40 88 58 V154 Q88 168 74 168 H18 Q4 168 4 154 V58 C4 40 34 34 34 26 Z')">
        <div class="bottle__fill" id="fill" style="--lvl:${pct}%"><svg class="wave" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0z"/></svg><svg class="wave wave--2" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0z"/></svg></div>
        <span class="bottle__marks" aria-hidden="true">${Array.from({ length: 3 }, () => '<i></i>').join('')}</span>
        </div>
        <svg class="bottle__line" viewBox="0 0 92 170" aria-hidden="true"><rect class="bottle__cap" x="29" y="1" width="34" height="13" rx="4"/><path d="M34 14 H58 V26 C58 34 88 40 88 58 V154 Q88 168 74 168 H18 Q4 168 4 154 V58 C4 40 34 34 34 26 Z"/></svg>
      </div>
      <div class="water__info"><b class="num"><span id="litros">${L(n)}</span> L</b><small class="num" id="aguaFalta">${falta ? `faltam ${L(falta)} L de ${L(metaMl)} L${st.aguaMeta ? ' (sua meta)' : ''}` : 'Meta do dia batida'}</small>
        <button class="btn btn--acc water__add" data-agua="${g}">${Fit.emo('garrafa')} + ${g >= 1000 ? L(g) + ' L' : g + ' ml'}</button>
        <div class="water__row"><button class="water__mini" data-agua="250">+ copo 250 ml</button><button class="water__mini" data-agua="-1"${n ? '' : ' disabled'}>Desfazer</button><button class="water__mini" data-alog aria-expanded="${alogAberto}">Anotar</button><button class="water__mini" data-gcfg aria-expanded="false">Personalizar</button></div></div>
    </div>
    <div class="alog" id="alog"${alogAberto ? '' : ' hidden'}>
      <label class="alog__add"><span>Quanto você bebeu?</span><span class="alog__in"><input inputmode="numeric" id="alogMl" placeholder="ml"><button class="btn btn--acc" data-alogadd>Adicionar</button></span></label>
      <div class="alog__chips">${[100, 200, 300, 500].map((v) => `<button data-agua="${v}">+${v} ml</button>`).join('')}</div>
      ${(st.goles[hoje] || []).length ? `<small class="alog__t">Registros de hoje</small><ul class="alog__lista">${(st.goles[hoje] || []).map((x, i) => `<li><span class="num">${hora(x.h)}</span><b class="num">${x.ml >= 1000 ? L(x.ml) + ' L' : x.ml + ' ml'}</b><button data-agdel="${i}" aria-label="Apagar ${x.ml} ml">×</button></li>`).reverse().join('')}</ul><button class="alog__zera" data-agzera>Zerar a água de hoje</button>` : '<small class="alog__t">Nenhum registro hoje.</small>'}
    </div>
    <div class="gcfg" id="gcfg" hidden><small>Sua meta de água por dia${metaEquipe ? ` (a equipe indicou ${L(metaEquipe)} L)` : ''}</small><div class="gcfg__opts">${[1500, 2000, 2500, 3000, 3500, 4000].map((v) => `<button data-ameta="${v}" aria-pressed="${v === metaMl}">${L(v)} L</button>`).join('')}${metaEquipe && st.aguaMeta ? `<button data-ameta="equipe">Usar a da equipe</button>` : ''}</div>
      <label class="gcfg__own">Outra meta <input inputmode="decimal" id="aOwn" placeholder="litros, ex.: 2,8"><button data-ameta="own">Salvar</button></label>
      <small>Quanto cabe na sua garrafa?</small><div class="gcfg__opts">${[300, 500, 750, 1000, 1500, 2000].map((v) => `<button data-gsize="${v}" aria-pressed="${v === g}">${v >= 1000 ? L(v) + ' L' : v + ' ml'}</button>`).join('')}</div>
      <label class="gcfg__own">Outro tamanho <input inputmode="numeric" id="gOwn" placeholder="ml" value="${[300, 500, 750, 1000, 1500, 2000].includes(g) ? '' : g}"><button data-gsize="own">Salvar</button></label></div>`;
  }

  // ---- HOME: tudo do dia num lugar só (treino, próxima refeição, água) e o resto descendo
  const dataHoje = ((d) => d[0].toUpperCase() + d.slice(1))(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }));
  const FRASES = ['Constância vence intensidade.', 'Um dia de cada vez, uma série de cada vez.', 'Feito é melhor que perfeito.', 'Seu corpo responde ao que você repete.', 'Hoje é dia de cuidar de você.', 'Pequenas escolhas, grandes resultados.', 'Bora fazer o básico bem feito.'];
  const frase = FRASES[Math.floor(Date.now() / 864e5) % FRASES.length];
  const saudacao = () => { const h = new Date().getHours(); return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; };
  function hojeView() {
    const feitas = st.comi[hoje] || [], prox = R.findIndex((_, i) => !feitas.includes(i)), Dd = temTreino ? diaDe(st.sess ? st.sess.dia : proxDia()) : null;
    const treinouHoje = st.treinos.some((t) => dKey(new Date(t.data)) === hoje), comido = temDieta ? Fit.macros([...R.filter((_, i) => feitas.includes(i)).flatMap((r) => itensDe(r, R.indexOf(r))), ...extras()]) : null, meta = temDieta ? totalHoje() : null;
    const atalho = (go, sub, ic, t, d) => `<button class="tile" data-go="${go}"${sub ? ` data-dsub="${sub}"` : ''}>${Fit.emo(ic)}<b>${t}</b><small>${d}</small></button>`;
    return `
      <header class="hello hello--home"><button class="tema" data-tema aria-label="Trocar tema claro/escuro">${Fit.emo(temaAtual() === 'claro' ? 'lua' : 'sol')}</button><button class="cfg" data-cfg aria-label="Configurações">${st.foto ? `<img src="${st.foto}" alt="">` : Fit.emo('engrenagem')}</button><small class="hoje-data">${dataHoje}</small><h1>${saudacao()}${primeiro ? `, ${e(primeiro)}` : ''}</h1><p class="frase">${frase}</p>
        ${dias <= 7 ? `<div class="warn">${dias < 0 ? 'Seu plano venceu.' : `Faltam ${dias} dias para renovar.`} <a href="${Fit.wa(F.whatsapp, `Oi! Quero renovar meu plano (${P.nome}).`)}" target="_blank" rel="noopener"><u>Renovar</u></a></div>` : ''}
      </header>
      ${ligado() && nuvem && !nuvem.anamnese ? '<button class="anam__cta" data-anam><b>Responda sua anamnese</b><small>3 minutos de perguntas para a equipe ajustar seu plano.</small></button>' : ''}
      ${Dd ? `<button class="next ${treinouHoje && !st.sess ? 'is-done' : ''}" data-go="treino">${boneco(Dd.ex[0]?.n || 'Treino livre', 'next__img')}<span><small>${st.sess ? 'Treino em andamento' : treinouHoje ? 'Treino de hoje feito' : 'Treino de hoje'}</small><b>${e(Dd.nome)}</b></span><em>${st.sess ? 'Continuar' : treinouHoje ? 'Ver de novo' : 'Começar'}</em></button>` : ''}
      ${temDieta && prox >= 0 ? `<div class="nextmeal">${fotoPrato(R[prox], prox, 'nextmeal__img')}<span><small class="num">Próxima refeição${R[prox].h ? ` · ${e(R[prox].h)}` : ''}</small><b>${e(R[prox].t)}</b><small class="num">${Math.round(Fit.macros(itensDe(R[prox], prox)).kcal)} kcal · ${itensDe(R[prox], prox).map((it) => it.a).slice(0, 3).map(e).join(', ')}</small></span><button class="check" data-comi="${prox}" aria-label="Marcar ${e(R[prox].t)} como feita">${tick}</button></div>` : temDieta ? '<div class="nextmeal nextmeal--ok"><b>Todas as refeições de hoje feitas</b></div>' : ''}
      ${temDieta ? `<h2 class="h2">Água</h2>${garrafa()}` : ''}
      <h2 class="h2">Seu dia</h2>
      <div class="daygrid num">
        ${temDieta ? `<div class="dg"><small>Calorias</small><b>${Math.round(comido.kcal)}</b><i><em style="width:${Math.min(100, (comido.kcal / (meta.kcal || 1)) * 100)}%;background:var(--warn)"></em></i><small>de ${Math.round(meta.kcal)} kcal</small></div>
        <div class="dg"><small>Refeições</small><b>${feitas.length}/${R.length}</b><i><em style="width:${(feitas.length / R.length) * 100}%;background:var(--ok)"></em></i><small>feitas</small></div>` : ''}
        ${temTreino ? `<div class="dg"><small>Treino</small><b>${treinouHoje ? 'Feito' : st.sess ? 'Em curso' : 'A fazer'}</b><i><em style="width:${treinouHoje ? 100 : st.sess ? 50 : 0}%;background:var(--acc)"></em></i><small>${st.treinos.filter((t) => Date.now() - t.data < 7 * 864e5).length} na semana</small></div>` : ''}
      </div>
      <h2 class="h2">Explore</h2>
      <div class="tiles">
        ${temDieta && P.dieta.receitas?.length ? atalho('dieta', 'receitas', 'tigela', 'Receitas', `${P.dieta.receitas.length} receitas do plano`) : ''}
        ${temTreino ? atalho('exercicios', '', 'livro', 'Exercícios', 'Como fazer cada um') : ''}
      </div>
      ${temDieta ? dobra('compras', 'plano', 'Lista de compras', `${(st.lista || []).length} de ${new Set(R.flatMap((r, i) => itensDe(r, i).map((it) => it.a))).size} no carrinho`, compras()) : ''}
      ${dobra('supl', 'gota', 'Suplementos de hoje', SUP().length ? `${SUP().filter((s) => (st.supl[hoje] || []).includes(s.k)).length} de ${SUP().length} tomados` : 'Adicione os que você toma', suplView())}
      <button class="btn btn--block btn--pdf" data-pdf>Baixar dieta e treino em PDF</button>
      ${P.obs ? `<div class="obs"><b>Recado da equipe:</b> ${e(P.obs)}</div>` : ''}
      ${ligado() ? `<h2 class="h2">Fale com a equipe</h2><div class="achat"><div class="achat__msgs" id="msgs">${conversa()}</div><div class="achat__in"><textarea id="msgTxt" rows="2" maxlength="2000" placeholder="Dúvida, como foi o treino, como está se sentindo…"></textarea><button class="btn btn--acc" data-msg>Enviar</button></div></div>`
        : sb && nuvem && st.semNuvem ? '<button class="btn btn--line btn--block" style="margin-top:20px" data-ligar>Ligar o envio para a minha equipe</button>' : ''}
      ${medidasView()}
      ${st.treinos.length ? `<h2 class="h2">Últimos treinos</h2>${st.treinos.slice(0, 3).map(feedCard).join('')}${st.treinos.length > 3 && temTreino ? '<button class="btn btn--line btn--block" data-go="treino" data-feed>Ver todos os treinos</button>' : ''}` : ''}
      <a class="btn btn--line btn--block" style="margin-top:20px" href="${Fit.wa(F.whatsapp, resumo())}" target="_blank" rel="noopener">Mandar meu resumo de hoje</a>`;
  }

  // cartão que abre e fecha na home (lembra se estava aberto)
  const dobras = new Set();
  const dobra = (k, ic, t, sub, corpo) => `<details class="fold fold--${k}" data-dobra="${k}"${dobras.has(k) ? ' open' : ''}><summary>${Fit.emo(ic)}<span><b>${t}</b><small class="num">${sub}</small></span><i class="fold__seta"></i></summary><div class="fold__body">${corpo}</div></details>`;
  app.addEventListener('toggle', (ev) => { const d = ev.target.closest?.('[data-dobra]'); if (d) d.open ? dobras.add(d.dataset.dobra) : dobras.delete(d.dataset.dobra);
    const f = ev.target.matches?.('[data-tf]') && ev.target; if (f) f.open ? feedAb.add(+f.dataset.tf) : feedAb.delete(+f.dataset.tf); }, true);

  // ---- DIETA: refeições (com troca por alimento), receitas, suplementos e lista de compras
  let dsub = 'refeicoes';
  const abertas = new Set();
  function dietaView() {
    const subs = [['refeicoes', 'Refeições'], ...(P.dieta.receitas?.length ? [['receitas', 'Receitas']] : []), ['suplementos', 'Suplementos'], ['compras', 'Compras']];
    const seg = `<div class="dsub" role="tablist">${subs.map(([k, n]) => `<button role="tab" data-dsub="${k}" aria-selected="${dsub === k}">${n}</button>`).join('')}</div>`;
    if (dsub === 'receitas') return `<header class="hello"><small>Dieta</small><h1>Receitas do plano</h1></header>${seg}${receitasView()}`;
    if (dsub === 'suplementos') return `<header class="hello"><small>Dieta</small><h1>Suplementos</h1></header>${seg}${suplView()}`;
    if (dsub === 'compras') return `<header class="hello"><small>Dieta</small><h1>Lista de compras</h1></header>${seg}${compras()}`;
    const feitas = st.comi[hoje] || [], meta = totalHoje(), comido = Fit.macros([...R.flatMap((r, i) => (feitas.includes(i) ? itensDe(r, i) : [])), ...extras()]);
    const prox = R.findIndex((_, i) => !feitas.includes(i)), falta = R.length - feitas.length;
    if (!abertas.size && prox >= 0) abertas.add(prox);
    const pct = Math.min(100, Math.round((comido.kcal / (meta.kcal || 1)) * 100));
    const barra = (n, a, t, c) => `<div class="mbar"><span>${n}<b class="num">${Math.round(a)} / ${Math.round(t)} g</b></span><i><em style="width:${Math.min(100, (a / (t || 1)) * 100)}%;background:${c}"></em></i></div>`;
    return `<header class="hello"><small class="hoje-data">${dataHoje}</small><h1>${falta ? `${falta} ${falta > 1 ? 'refeições' : 'refeição'} pela frente` : 'Dia completo'}</h1></header>${seg}
      <section class="today">${anel(pct, Math.round(comido.kcal), `de ${Math.round(meta.kcal)} kcal`)}
        <div class="mbars">${barra('Proteína', comido.p, meta.p, 'var(--prot)')}${barra('Carboidrato', comido.c, meta.c, 'var(--carb)')}${barra('Gordura', comido.g, meta.g, 'var(--gord)')}</div></section>
      <p class="week__t">Sua semana na dieta</p>${semana((k) => (st.comi[k] || []).length / R.length, 'Refeições feitas nos últimos 7 dias')}
      ${R.map((r, i) => mealCard(r, i, feitas.includes(i), i === prox)).join('')}
      ${(st.extra[hoje] || []).map((f, x) => `<div class="extra"><span><b>${e(f.txt)}</b><small class="num">Extra · ${Math.round(f.kcal || 0)} kcal · P ${f.p || 0} · C ${f.c || 0} · G ${f.g || 0}</small></span><button class="item__tr" data-tiraextra="${x}" aria-label="Apagar ${e(f.txt)}">Apagar</button></div>`).join('')}
      <button class="fora__btn fora__btn--extra" data-fora="x">+ Comi algo fora do plano</button>${foraForm('x')}
      <p class="mut" style="font-size:12px;margin-top:12px">Trocou algum alimento? Toque em "Trocar" e as contas do dia mudam sozinhas.</p>`;
  }
  // peso e medidas (o aluno pode esconder os números dele; a equipe continua recebendo)
  const MED = [['cintura', 'Cintura'], ['quadril', 'Quadril'], ['peito', 'Peito'], ['braco', 'Braço'], ['coxa', 'Coxa']];
  const vg = (n) => String(n).replace('.', ',');
  function medidasView() {
    const u = st.pesos.at(-1), quando = u ? new Date(u.d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
    const ult = !u ? 'Pese-se em jejum, de manhã. As medidas são opcionais.'
      : st.ocultaPeso ? `Último registro em ${quando}. Seus números ficam escondidos aqui, mas ${ligado() ? 'sua equipe acompanha' : 'continuam salvos'}.`
      : `Último em ${quando}: ${[u.kg ? `<b class="num">${vg(u.kg)} kg</b>` : '', ...MED.filter(([k]) => u.cm?.[k]).map(([k, t]) => `${t} <b class="num">${vg(u.cm[k])}</b>`)].filter(Boolean).join(' · ')}`;
    return `<h2 class="h2">Peso e medidas</h2><div class="amed"><small class="amed__ult">${ult}</small>
      <details class="amed__f"><summary>Registrar agora</summary><div class="amed__g">
        <label>Peso (kg)<input id="pesoKg" inputmode="decimal" placeholder="72,4"></label>
        ${MED.map(([k, t]) => `<label>${t} (cm)<input id="cm_${k}" inputmode="decimal" placeholder="opcional"></label>`).join('')}
      </div><button class="btn btn--acc btn--block" data-peso>Salvar</button></details>
      <label class="amed__ocu"><input type="checkbox" data-ocultapeso${st.ocultaPeso ? ' checked' : ''}> Não quero ver meu peso e medidas aqui</label></div>`;
  }
  // diferença da troca em relação ao alimento do plano (nunca bate 100%: mostra o que sobra ou falta)
  function difTr(o, x) {
    const l = [['kcal', 'kcal', 10], ['p', 'proteína', 1], ['c', 'carbo', 1], ['g', 'gordura', 1]].map(([k, t, min]) => { const d = Math.round(((x[k] || 0) - (o[k] || 0)) * 10) / 10; return Math.abs(d) >= min ? `${d > 0 ? '+' : ''}${String(k === 'kcal' ? Math.round(d) : d).replace('.', ',')}${k === 'kcal' ? '' : ' g'} ${t}` : ''; }).filter(Boolean);
    return l.length ? 'Diferença: ' + l.join(', ') : 'Equivalente ao do plano';
  }
  function mealCard(r, i, feita, proxima) {
    const fo = foraDe(i), its = itensDe(r, i), m = Fit.macros(its), aberta = abertas.has(i), velhas = r.trocas ? r.trocas.split(/\s*·\s*/).filter(Boolean) : [];
    return `<article class="meal ${feita ? 'is-done' : ''} ${proxima ? 'is-next' : ''} ${aberta ? 'open' : ''}">
      <button class="meal__photo" data-open="${i}" aria-label="Ver ${e(r.t)}">${fotoPrato(r, i, 'meal__img')}<span class="meal__time num">${e(r.h)}</span>${proxima ? '<span class="meal__badge">Próxima</span>' : ''}${feita ? `<span class="meal__badge meal__badge--ok">${fo ? 'Fora do plano' : 'Feita'}</span>` : ''}</button>
      <div class="meal__head"><button class="meal__open" data-open="${i}" aria-expanded="${aberta}"><span class="meal__t">${e(r.t)}<small class="num">${Math.round(m.kcal)} kcal · P ${Math.round(m.p)} · C ${Math.round(m.c)} · G ${Math.round(m.g)}</small></span></button>
        <button class="check ${feita ? 'on' : ''}" data-comi="${i}" aria-label="Marcar ${e(r.t)} como feita" aria-pressed="${feita}">${tick}</button></div>
      <div class="meal__body">${btFoto(r, i)}${fo ? `<div class="fora__ok"><b>Fora do plano</b><p>${e(fo.txt)}</p><small class="num">${Math.round(fo.kcal || 0)} kcal · P ${fo.p || 0} · C ${fo.c || 0} · G ${fo.g || 0}</small><div class="fora__acts"><button class="item__tr" data-fora="${i}">Editar</button><button class="item__tr" data-tirafora="${i}">Voltar ao plano</button></div></div>${foraForm(i, fo)}` : ''}${fo || !r.ops?.length ? '' : `<div class="mops" role="group" aria-label="Opções de ${e(r.t)}">${[r, ...r.ops].map((o, oi) => `<button class="mop" data-op="${i}.${oi - 1}" aria-pressed="${opDe(i) === oi - 1}">${e(o.opN || o.n || 'Opção A')}</button>`).join('')}</div>`}${fo ? '' : baseDe(r, i).itens.map((it, k) => { const o = (st.sub[hoje] || {})[`${i}.${k}`], cur = its[k];
        return `<div class="item ${o != null ? 'is-swapped' : ''}"><span class="item__n">${fotoAl(cur)}<span>${e(cur.a)}<small>${e(cur.q)}${o != null ? ` · no lugar de ${e(it.a)}` : ''}</small></span></span><span class="item__r"><span class="num">${Math.round(cur.kcal || 0)} kcal</span>${it.tr?.length ? `<button class="item__tr" data-trocar="${i}.${k}">${Fit.emo('troca')} Trocar</button>` : ''}</span></div>
        ${it.tr?.length ? `<div class="subs" id="tr-${i}-${k}" hidden>${[it, ...it.tr].map((op, oi) => `<button class="subop" data-sub="${i}.${k}.${oi - 1}" aria-pressed="${(o ?? -1) === oi - 1}"><b>${e(op.a)}</b><small class="num">${e(op.q)} · ${Math.round(op.kcal)} kcal · P ${vg(op.p)} C ${vg(op.c)} G ${vg(op.g)}</small>${oi ? `<small class="subop__dif">${difTr(it, op)}</small>` : ''}</button>`).join('')}</div>` : ''}`; }).join('')}
${fo ? '' : `<button class="fora__btn" data-fora="${i}">Comi outra coisa</button>${foraForm(i)}`}
        ${velhas.length ? `<div class="swaps"><small>Trocas liberadas</small>${velhas.map((t) => `<p class="swapbtn">${Fit.emo('troca')}<span>${e(t)}</span></p>`).join('')}</div>` : ''}
      </div></article>`;
  }
  function receitasView() {
    return P.dieta.receitas.map((r, i) => `<article class="rec">
      ${img(r.foto, 'rec__img', 'tigela')}
      <div class="rec__body"><b>${e(r.t)}</b><small class="num">${r.min} min · ${e(r.rend)}${r.kcal ? ` · ${r.kcal} kcal · P ${r.p} C ${r.c} G ${r.g} por porção` : ''}</small>
      <details><summary>Ver receita</summary><p class="rec__h">Ingredientes</p><ul>${r.ing.map((x) => `<li>${e(x)}</li>`).join('')}</ul><p class="rec__h">Modo de preparo</p><ol>${r.modo.map((x) => `<li>${e(x)}</li>`).join('')}</ol></details></div></article>`).join('');
  }
  function suplView() {
    const tomou = st.supl[hoje] || [], l = SUP(), temPlano = l.some((s) => !s.meu);
    return `${l.map((s) => `<article class="supl ${tomou.includes(s.k) ? 'is-done' : ''}">
      <div><b>${e(s.n)}${s.meu ? ' <em class="supl__meu">seu</em>' : ''}</b>${s.dose ? `<span class="supl__dose num">${e(s.dose)}</span>` : ''}${s.quando ? `<small><b>Quando:</b> ${e(s.quando)}</small>` : ''}${s.como ? `<small><b>Como:</b> ${e(s.como)}</small>` : ''}${s.meu ? `<button class="supl__tira" data-suplapaga="${s.k.slice(1)}">Tirar da lista</button>` : ''}</div>
      <button class="check ${tomou.includes(s.k) ? 'on' : ''}" data-supl="${s.k}" aria-label="Marcar ${e(s.n)} como tomado hoje" aria-pressed="${tomou.includes(s.k)}">${tick}</button></article>`).join('')}
      <details class="supl__add"${l.length ? '' : ' open'}><summary>Adicionar suplemento</summary><div class="supl__f"><label>Nome<input id="supN" maxlength="60" placeholder="Creatina"></label><label>Dose<input id="supD" maxlength="40" placeholder="5 g"></label><label>Quando<input id="supQ" maxlength="60" placeholder="Depois do treino"></label><button class="btn btn--acc btn--block" data-supladd>Adicionar</button></div></details>
      ${temPlano ? '<p class="mut" style="font-size:12px;margin-top:12px">As doses do plano foram definidas pelo seu profissional. Não mude por conta própria.</p>' : ''}`;
  }
  function compras() {
    const lista = new Map();
    R.forEach((r, i) => plano(r, i).forEach((it) => { if (!/à vontade/i.test(it.q) || !lista.has(it.a)) lista.set(it.a, it.q); }));
    const txt = `Lista de compras · 7 dias\n` + [...lista].map(([a, q]) => `- ${a}: ${q} por dia (x7)`).join('\n');
    const ok = st.lista || [];
    return `<div class="shop"><ul>${[...lista].map(([a, q]) => `<li class="${ok.includes(a) ? 'is-done' : ''}"><button class="shop__ck" data-lista="${e(a)}" aria-pressed="${ok.includes(a)}">${tick}</button><span><b>${e(a)}</b><small>${e(q)} por dia · 7 dias</small></span></li>`).join('')}</ul>
      <button class="btn btn--acc btn--block" data-copiar="${e(txt)}">Copiar lista</button></div><p class="mut" style="font-size:12px;margin-top:10px">Segue as trocas que você marcou hoje.</p>`;
  }

  // ---- EXERCÍCIOS: biblioteca com o boneco e a dica de execução
  let bibG = 'Todos', bibSel = null;
  function exerciciosView() {
    const grupos = ['Todos', ...new Set(CAT.map((c) => c.g))], lista = CAT.filter((c) => bibG === 'Todos' || c.g === bibG);
    const sel = bibSel != null ? CAT[bibSel] : null;
    return `<header class="hello"><small>Biblioteca</small><h1>Exercícios</h1><p>Veja como fazer cada um. Toque para abrir.</p></header>
      ${sel ? `<article class="bibsel">${sel.f || sel.m ? boneco(sel.n, 'bibsel__img') : `<span class="bibsel__img is-ic">${Fit.emo(sel.ic || 'halter')}</span>`}<div class="bibsel__body"><span class="exrow__g">${e(sel.g)}</span><h2>${e(sel.n)}</h2><p>${e(sel.d || '')}</p><button class="btn btn--line btn--block" data-bib="-1">Fechar</button></div></article>` : ''}
      <div class="days days--wrap">${grupos.map((g) => `<button data-bibg="${e(g)}" aria-pressed="${g === bibG}">${e(g)}</button>`).join('')}</div>
      <div class="bib">${lista.map((c) => `<button class="bibc" data-bib="${CAT.indexOf(c)}">${c.f || c.m ? boneco(c.n, 'bibc__img') : `<span class="bibc__img is-ic">${Fit.emo(c.ic || 'halter')}</span>`}<b>${e(c.n)}</b><small>${e(c.g)}</small></button>`).join('')}</div>
      <p class="credito">Desenhos: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, CC BY-SA 4.0</p>`;
  }

  // ---- treino passo a passo, com cronômetro
  const diaDe = (d) => {
    const s = st.sess && st.sess.dia === d ? st.sess : null;
    if (d === -1) return { nome: s?.nome || 'Treino livre', ex: s?.extra || [] };     // treino livre: o aluno monta na hora
    if (d <= -2) { const M = st.meus[-2 - d] || { nome: 'Meu treino', ex: [] }; return s?.extra?.length ? { ...M, ex: [...M.ex, ...s.extra] } : M; } // treino que o aluno salvou
    const D = P.treino.dias[d], t = s?.troca, ex = t && Object.keys(t).length ? D.ex.map((x, i) => (t[i] ? { ...x, n: t[i] } : x)) : D.ex;
    return s?.extra?.length ? { ...D, ex: [...ex, ...s.extra] } : ex === D.ex ? D : { ...D, ex };
  };
  const ATIV = [['Corrida', 'cardio'], ['Caminhada', 'cardio'], ['Bicicleta', 'cardio'], ['Natação', 'cardio'], ['Futebol', 'cardio'], ['Dança', 'cardio'], ['Luta', 'cardio'], ['Outro', 'cardio']];
  const addExForm = (aberto) => `<div class="addex" id="addEx"${aberto ? '' : ' hidden'}><b>Adicionar exercício</b><small>Vale só para este treino. Seu plano continua o mesmo.</small>
      <input id="axN" list="axLista" placeholder="Nome do exercício (ex.: Rosca direta)" autocomplete="off"><datalist id="axLista">${CAT.map((c) => `<option value="${e(c.n)}">`).join('')}</datalist>
      <div class="addex__n"><label>Séries<input id="axS" inputmode="numeric" value="3"></label><label>Repetições<input id="axR" inputmode="numeric" value="12"></label><label>Descanso (s)<input id="axD" inputmode="numeric" value="60"></label></div>
      <button type="button" class="btn btn--acc btn--block" data-axok>Adicionar</button></div>`;
  function proxDia() { return st.ultimoDia == null ? 0 : (st.ultimoDia + 1) % P.treino.dias.length; }
  let diaSel = null;
  const feitasDe = (xi) => (st.sess?.sets[xi] || []).filter((s) => s?.feito).length;
  function treinoView() {
    if (!st.sess && st.fimVer) return fimView();
    const s = st.sess, d = s ? s.dia : diaSel ?? proxDia(), D = diaDe(d);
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
      <div class="days days--big">${P.treino.dias.map((x, i) => { const [l, r] = x.nome.split('·').map((t) => t.trim()); return `<button data-dia="${i}" aria-pressed="${i === d}"><b>${e(l)}</b><small>${e(r || '')}</small></button>`; }).join('')}${st.meus.map((x, i) => `<button class="day--meu" data-dia="${-2 - i}" aria-pressed="${-2 - i === d}"><b>${e(x.nome.slice(0, 14))}</b><small>seu treino</small></button>`).join('')}</div>
      <button type="button" class="partilha__btn" data-partilha>${Fit.emo('celular')} Compartilhar meus treinos</button>
      ${d <= -2 ? `<p class="meu__info">Treino montado por você. O plano da sua equipe continua igual. <button type="button" data-meuapaga="${-2 - d}">Apagar este treino</button></p>` : ''}
      <button class="btn btn--acc btn--block btn--big btn--ini" id="ini">${Fit.emo('cronometro')} Começar treino ${e(D.nome.split('·')[0].trim())}</button>
      <button class="outro__abre" type="button" data-outro>Hoje vou fazer outra coisa</button>
      <div class="outro" id="outro" hidden>
        <button type="button" class="outro__op" data-livre><b>${Fit.emo('halter')} Treino livre ou treino novo</b><small>Mudou de academia ou vai treinar diferente? Monte com os exercícios que você fizer. No fim, dá para salvar e repetir quando quiser.${PROPRIO ? '' : ' O plano da equipe continua igual.'}</small></button>
        <div class="outro__op outro__ativ"><b>${Fit.emo('cardio')} Outra atividade</b><small>Corrida, bike, futebol… Só o tempo.</small>
          <div class="days days--wrap">${ATIV.map(([n], i) => `<button type="button" data-ativ="${i}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div>
          <div class="addex__n"><label>Minutos<input id="atMin" inputmode="numeric" value="30"></label></div>
          <button type="button" class="btn btn--acc btn--block" data-ativok>Registrar</button></div>
      </div>
      <h2 class="h2">Exercícios</h2>
      ${D.ex.map((x, xi) => { const h = st.hist[x.n], c = doCatalogo(x.n); return `<div class="exrow"><em class="exrow__n num">${xi + 1}</em>${boneco(x.n, 'exrow__img')}<span><b>${e(x.n)}</b><small class="num">${x.s} × ${e(quanto(x))} · ${x.d ? `descanso ${x.d}s` : 'descanso livre'}${h ? ` · melhor ${x.tipo === 'tempo' ? h.reps + 's' : `${h.kg} kg`}` : ''}</small>${c?.g ? `<i class="exrow__g">${e(c.g)}</i>` : ''}</span>${spark(st.evol[x.n])}</div>`; }).join('')}
      <h2 class="h2">Sua semana</h2>
      <div class="tstats num"><span><b>${nesta}</b>nesta semana</span><span><b>${st.treinos.length}</b>treinos feitos</span><span><b>${st.treinos[0] ? Fit.relogio(st.treinos[0].ms) : '—'}</b>último</span></div>
      ${semana((k) => (st.treinos.some((t) => dKey(new Date(t.data)) === k) ? 1 : 0), 'Treinos nos últimos 7 dias')}
      ${constancia()}${volumes(D.nome)}
      ${st.treinos.length ? `<h2 class="h2" id="feed">Todos os treinos <small class="num">${st.treinos.length}</small></h2>${feedView()}` : ''}
     <p class="credito">Desenhos dos exercícios: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, CC BY-SA 4.0</p>`;
    }
    const total = D.ex.reduce((t, x) => t + x.s, 0) || 1, feitas = D.ex.reduce((t, _, xi) => t + feitasDe(xi), 0);
    return `<div class="clock" role="timer" aria-live="off">
        <div><small>Treino</small><b class="num" id="tTotal">${Fit.relogio(Date.now() - s.ini)}</b></div>
        <div><small>Este exercício</small><b class="num" id="tEx">${Fit.relogio(Date.now() - (s.exT[s.atual]?.ini || Date.now()))}</b></div>
        <div><small>Séries</small><b class="num">${feitas}/${total}</b></div>
        <span class="clock__bar"><i style="width:${(feitas / total) * 100}%"></i></span>
      </div>
      <h1 class="ex-title">${e(D.nome)}</h1>
      ${D.ex.map((x, xi) => exCard(x, xi, xi === s.atual)).join('')}
      ${D.ex.length ? '' : '<p class="vz">Treino livre: adicione os exercícios que você fizer.</p>'}
      ${addExForm(!D.ex.length)}<button type="button" class="btn btn--line btn--block" data-addex${D.ex.length ? '' : ' hidden'}>+ Adicionar exercício</button>
      ${s.pedeSens ? `<div class="sens" id="sensBox"><b>Como foi o treino?</b><small>Vai junto no seu histórico${ligado() ? ' e para a sua equipe' : ''}.</small><div class="sens__o">${[1, 2, 3, 4].map((n) => `<button type="button" data-sens="${n}">${SENS[n]}</button>`).join('')}</div><button type="button" class="sens__pula" data-sens="0">Finalizar sem responder</button></div>` : '<button class="btn btn--line btn--block" style="margin-top:20px" id="fim">Finalizar treino</button>'}<p class="credito">Desenhos dos exercícios: <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a>, CC BY-SA 4.0</p>`;
  }
  function exCard(x, xi, aberto) {
    const s = st.sess, h = st.hist[x.n], tempo = x.tipo === 'tempo', sets = s.sets[xi] || [], f = feitasDe(xi), T = s.exT[xi];
    const estado = f >= x.s ? `feito em ${Fit.relogio(T.fim - T.ini)}` : s.pulados?.includes(xi) ? 'pulado' : f ? `${f} de ${x.s} séries` : `${x.s} séries`;
    if (!aberto) return `<button class="ex ex--mini ${f >= x.s ? 'is-done' : ''}" data-ir="${xi}">${boneco(x.n, 'exrow__img')}<b>${e(x.n)}</b><small class="num">${estado}</small></button>`;
    return `<article class="ex is-on">
      <div class="ex__hero">${boneco(x.n, 'ex__img')}<span class="ex__n num">${xi + 1}/${diaDe(s.dia).ex.length}</span>${x.extra ? '<span class="ex__extra">adicionado por você</span>' : ''}</div>
      <p class="ex__name">${e(x.n)}</p><p class="ex__meta num">${x.s} × ${e(quanto(x))} · ${x.d ? `descanso ${x.d}s` : 'descanso livre'}</p>
      ${h ? `<p class="ex__best num">${spark(st.evol[x.n])} Melhor marca: <b>${tempo ? `${h.reps}s` : `${h.kg} kg × ${h.reps}`}</b></p>` : ''}
      ${x.o ? `<p class="ex__obs">${e(x.o)}</p>` : ''}
      ${(() => { const o = P.treino.dias[s.dia]?.ex[xi]; if (!o) return ''; const op = [o.n, ...(o.alt || [])].filter((n) => n !== x.n); return o.alt?.length ? `<div class="ex__troca"><small>Aparelho ocupado? Troque por:</small>${op.map((n) => `<button type="button" data-trocaex="${xi}" data-nome="${e(n)}">${e(n)}</button>`).join('')}</div>` : ''; })()}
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
      ${t.estrelas ? `${estrelas(t.estrelas, 'stars--big')}<ul class="done__why">${t.motivos.map((m) => `<li>${e(m)}</li>`).join('')}</ul>` : ''}
      <div class="tstats num"><span><b>${Fit.relogio(t.ms)}</b>tempo total</span><span><b>${t.feitas}/${t.total}</b>séries</span><span><b>${t.vol ? t.vol.toLocaleString('pt-BR') : '—'}</b>kg levantados</span></div>
      ${t.prs?.length ? `<div class="done__pr">${Fit.emo('trofeu')} Recorde em ${t.prs.map(e).join(', ')}</div>` : ''}
      <div class="done__list">${t.ex.map((x) => `<div><span>${e(x.n)}${x.nota ? `<small>“${e(x.nota)}”</small>` : ''}</span><b class="num">${x.ms ? Fit.relogio(x.ms) : 'não feito'}${x.parcial ? `<small>${x.parcial} séries</small>` : ''}</b></div>`).join('')}</div>
      ${ligado() ? '<p class="done__msg">Este treino já vai direto para a sua equipe.</p>' : PROPRIO ? '<p class="done__msg">Treino salvo no seu histórico, aqui no celular.</p>' : F.demo ? `<p class="done__msg">Parabéns, ${e(primeiro)}! Mais um treino na conta. Seu resumo já fica salvo aqui no app e a equipe acompanha a sua evolução.</p>` : `<a class="btn btn--acc btn--block btn--big" href="${Fit.wa(F.whatsapp, resumoTreino(t))}" target="_blank" rel="noopener">Mandar para a equipe</a>`}
      ${t.def?.length ? `<button class="btn btn--line btn--block" style="margin-top:10px" data-salvameu>${Fit.emo('halter')} Salvar como meu treino</button>` : ''}
      <button class="btn btn--line btn--block" style="margin-top:10px" id="fimOk">Fechar</button></section>`;
  }

  // ---- nota do treino (1 a 5 estrelas), calculada pelo app
  // completo = base; recorde de carga/repetição e volume maior que o último treino igual sobem a nota
  function avalia(t, ant) {
    const motivos = []; let n = 1;
    const pct = t.total ? t.feitas / t.total : 0;
    if (pct >= 0.5) n++;
    if (pct >= 1) { n++; motivos.push('Treino completo'); } else motivos.push(`Faltaram ${t.total - t.feitas} séries`);
    if (t.prs?.length) { n++; motivos.push(`Recorde em ${t.prs.length > 1 ? t.prs.length + ' exercícios' : t.prs[0]}`); }
    if (ant?.vol && t.vol) { const d = Math.round(((t.vol - ant.vol) / ant.vol) * 100);
      if (d > 0) { n++; motivos.push(`Volume ${d}% maior que o último`); } else if (d < -10) motivos.push(`Volume ${Math.abs(d)}% menor que o último`); }
    return { estrelas: Math.min(5, n), motivos };
  }
  const estrelas = (n, cls = '') => `<span class="stars ${cls}" role="img" aria-label="${n} de 5 estrelas">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}" style="--d:${i * 0.08}s"><svg viewBox="0 0 24 24"><path d="m12 2.8 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3L12 17.1l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9Z"/></svg></i>`).join('')}</span>`;

  // ---- gráficos: constância (treinos por semana) e volume dos últimos treinos
  const inicioSemana = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); };
  function constancia() {
    const meta = P.treino.dias.length, agora = inicioSemana(Date.now()), sem = Array.from({ length: 8 }, (_, i) => agora - (7 - i) * 7 * 864e5);
    const qt = sem.map((w) => st.treinos.filter((t) => inicioSemana(t.data) === w).length), mx = Math.max(meta, ...qt);
    let seq = 0; for (let i = qt.length - 1; i >= 0; i--) { if (qt[i] >= Math.min(3, meta) || (i === qt.length - 1 && qt[i] > 0)) seq++; else break; }
    return `<div class="chart"><div class="chart__head"><b>Constância</b><small>${seq ? `${seq} ${seq > 1 ? 'semanas seguidas' : 'semana'} no ritmo` : 'Treinos por semana'}</small></div>
      <div class="bars" style="--meta:${(meta / mx) * 100}%">${qt.map((q, i) => `<span class="${q >= meta ? 'is-meta' : ''} ${i === 7 ? 'is-now' : ''}"><em class="num">${q || ''}</em><i style="--h:${(q / mx) * 100}%;--d:${i * 0.05}s"></i><small>${i === 7 ? 'esta' : new Date(sem[i]).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</small></span>`).join('')}<b class="bars__meta" aria-hidden="true"></b></div>
      <p class="chart__leg"><i></i>meta de ${meta} treinos por semana</p></div>`;
  }
  function volumes(nome) { // evolução do mesmo treino (A com A), senão a comparação engana
    const l = st.treinos.filter((t) => t.vol && t.nome === nome).slice(0, 8).reverse(); if (l.length < 2) return '';
    const mx = Math.max(...l.map((t) => t.vol)), w = 300, h = 90, pts = l.map((t, i) => [(i / (l.length - 1)) * w, h - (t.vol / mx) * (h - 10)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const ult = l[l.length - 1], ant = l[l.length - 2], dif = Math.round(((ult.vol - ant.vol) / ant.vol) * 100);
    return `<div class="chart"><div class="chart__head"><b>Volume no treino ${e(nome.split('·')[0].trim())}</b><small class="num">${ult.vol.toLocaleString('pt-BR')} kg no último · <span class="${dif >= 0 ? 'up' : 'down'}">${dif >= 0 ? '+' : ''}${dif}%</span></small></div>
      <svg class="line" viewBox="-6 -6 ${w + 12} ${h + 12}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
        <path class="line__area" d="${d} L${w} ${h} L0 ${h} Z" fill="url(#gv)"/><path class="line__path" d="${d}"/>${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5"/>`).join('')}</svg>
      <div class="line__x">${l.map((t) => `<small>${new Date(t.data).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</small>`).join('')}</div></div>`;
  }
  // ---- feed de treinos: cada treino com estrelas, abre e mostra as séries (carga × repetições), notas e recordes
  let feedF = 'Todos', feedLim = 8; const feedAb = new Set();
  const SENS = ['', 'Leve', 'No ponto', 'Pesado', 'Muito pesado'];
  const quandoTxt = (d) => { const k = dKey(new Date(d)), ont = dKey(new Date(Date.now() - 864e5)); return k === hoje ? 'Hoje' : k === ont ? 'Ontem' : new Date(d).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', ''); };
  const setsTxt = (x) => (x.s || []).map(([kg, r]) => (x.tempo ? `${r}s` : kg ? `${vg(kg)}×${r}` : `${r} reps`));
  const feedCard = (t) => `<details class="tf"${feedAb.has(t.data) ? ' open' : ''} data-tf="${t.data}"><summary><span class="tf__d num">${quandoTxt(t.data)}</span><span class="tf__m"><b>${e(t.nome)}</b><small class="num">${Fit.relogio(t.ms)} · ${t.total ? `${t.feitas}/${t.total} séries` : 'atividade'}${t.vol ? ` · ${t.vol.toLocaleString('pt-BR')} kg` : ''}</small></span><span class="tf__r">${t.estrelas ? estrelas(t.estrelas, 'stars--sm') : ''}${t.prs?.length ? '<em class="tf__pr">recorde</em>' : ''}</span><i class="fold__seta"></i></summary>
    <div class="tf__body">${t.motivos?.length ? `<div class="tf__why">${t.motivos.map((m) => `<span>${e(m)}</span>`).join('')}</div>` : ''}${t.sens ? `<p class="tf__sens">Como você se sentiu: <b>${SENS[t.sens] || ''}</b></p>` : ''}
      ${(t.ex || []).map((x) => `<button class="tf__ex" type="button" data-exev="${e(x.n)}">${boneco(x.n, 'tf__img')}<span><b>${e(x.n)}${x.pr ? ' <em class="tf__pr">recorde</em>' : ''}</b><small class="num">${x.s?.length ? setsTxt(x).join(' · ') : x.ms ? 'feito' : 'não feito'}${x.ms ? ` · ${Fit.relogio(x.ms)}` : ''}</small>${x.nota ? `<small class="tf__nota">“${e(x.nota)}”</small>` : ''}</span><i class="tf__go" aria-hidden="true">›</i></button>`).join('')}
      <small class="tf__dica">Toque num exercício para ver a evolução dele.</small></div></details>`;
  function feedView() {
    const nomes = [...new Set(st.treinos.map((t) => t.nome))], l = st.treinos.filter((t) => feedF === 'Todos' || t.nome === feedF);
    return `${nomes.length > 1 ? `<div class="days days--wrap tf__f">${['Todos', ...nomes].map((n) => `<button data-feedf="${e(n)}" aria-pressed="${n === feedF}">${e(n === 'Todos' ? n : n.split('·')[0].trim())}</button>`).join('')}</div>` : ''}
      ${l.slice(0, feedLim).map(feedCard).join('')}${l.length > feedLim ? `<button class="btn btn--line btn--block" data-feedmais>Mostrar mais ${l.length - feedLim}</button>` : ''}`;
  }
  // evolução de um exercício em todos os treinos: melhor série de cada dia, gráfico e recorde
  const melhorSet = (x) => (x.s || []).reduce((a, v) => (x.tempo ? (v[1] > a[1] ? v : a) : v[0] > a[0] || (v[0] === a[0] && v[1] > a[1]) ? v : a), [0, 0]);
  function exEvol(n) {
    const l = st.treinos.flatMap((t) => (t.ex || []).filter((x) => x.n === n && x.s?.length).map((x) => ({ d: t.data, x, b: melhorSet(x) })));
    const tempo = l[0]?.x.tempo, val = (b) => (tempo ? b[1] : b[0] || b[1]), rec = l.reduce((a, r) => (val(r.b) > val(a.b) ? r : a), l[0] || null);
    const pts = l.slice(0, 12).reverse(), mx = Math.max(1, ...pts.map((r) => val(r.b))), mn = Math.min(...pts.map((r) => val(r.b)), mx), W = 300, H = 90;
    const xy = pts.map((r, i) => [pts.length > 1 ? (i / (pts.length - 1)) * W : W / 2, H - ((val(r.b) - mn) / (mx - mn || 1)) * (H - 14) - 7]);
    const fmt = (b) => (tempo ? `${b[1]}s` : b[0] ? `${vg(b[0])} kg × ${b[1]}` : `${b[1]} reps`);
    let el = $('sheet'); if (!el) { el = document.createElement('div'); el.id = 'sheet'; el.className = 'sheet'; document.body.appendChild(el); }
    el.innerHTML = `<div class="sheet__in" role="dialog" aria-modal="true" aria-label="Evolução de ${e(n)}"><header class="sheet__h">${boneco(n, 'sheet__img')}<span><small>Evolução</small><b>${e(n)}</b></span><button type="button" class="sheet__x" data-sheetx aria-label="Fechar">×</button></header>
      ${l.length ? `<div class="sheet__nums num"><span><b>${l.length}</b>vezes</span><span><b>${fmt(rec.b)}</b>recorde</span><span><b>${fmt(l[0].b)}</b>última</span></div>
      ${pts.length > 1 ? `<svg class="line sheet__g" viewBox="-8 -8 ${W + 16} ${H + 16}" preserveAspectRatio="none" aria-hidden="true"><path class="line__path" d="${xy.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}"/>${xy.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5"/>`).join('')}</svg><p class="sheet__leg">${tempo ? 'Tempo' : 'Carga'} da melhor série, dos últimos ${pts.length} treinos</p>` : ''}
      <ul class="sheet__l">${l.map((r) => `<li><span class="num">${quandoTxt(r.d)}</span><span class="num">${setsTxt(r.x).join(' · ')}</span>${r === rec ? '<em class="tf__pr">recorde</em>' : ''}</li>`).join('')}</ul>` : '<p class="mut">Ainda sem séries registradas deste exercício. Elas aparecem aqui depois do próximo treino.</p>'}</div>`;
    el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    el.onclick = (ev) => { if (ev.target === el || ev.target.closest('[data-sheetx]')) { el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 200); } };
  }
  // ---- engrenagem do aluno: foto, acesso, peso, tema, baixar dados e excluir
  // lembretes com frase (web push): o celular guarda a inscrição e a função "avisar" manda de manhã e no fim da tarde
  const ehIos = /iphone|ipad|ipod/i.test(navigator.userAgent), pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const lembraAjuda = () => (pushOk() ? 'De manhã e no fim da tarde, e na hora de cada refeição e do treino. O que você já marcou não é lembrado.' : ehIos ? 'No iPhone, o celular ainda não deixa este app mandar lembretes. Funciona no Android.' : 'Este navegador não recebe lembretes. Tente pelo Chrome.');
  const b64u = (s) => { const p = '='.repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };
  async function ligaLembretes() {
    if (!pushOk()) throw new Error(lembraAjuda());
    if ((await Notification.requestPermission()) !== 'granted') throw new Error('O celular bloqueou as notificações. Libere nas configurações do navegador.');
    const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const r = await sb.functions.invoke('avisar', { method: 'GET' });
      if (r.error || !r.data?.publica) throw new Error('Não deu para falar com o servidor. Tente de novo.');
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(r.data.publica) });
    }
    const q = await sb.rpc('aluno_push', { p_token: tk, p_sub: sub.toJSON() }); if (q.error) throw new Error('Não deu para salvar. Tente de novo.');
    localStorage.setItem('rf-lembra:' + tk, '1');
  }
  // horários no servidor: o do treino (Configurações) e os das refeições do plano que o app mostra (vale para o plano próprio)
  async function salvaHorarios(forca) {
    if (!sb || !tk || (!forca && !localStorage.getItem('rf-lembra:' + tk))) return;
    if (localStorage.getItem('rf-treinoh:' + tk) === null) { // celular novo: traz o horário que já estava salvo
      const s = await sb.rpc('aluno_horarios', { p_token: tk, p_h: null }); if (s.error) return;
      localStorage.setItem('rf-treinoh:' + tk, s.data?.treino || '');
    }
    let h; try { h = { treino: localStorage.getItem('rf-treinoh:' + tk) || '', ref: R.map((r) => ({ h: r.h || '', t: r.t || '' })) }; } catch { return; } // plano ainda carregando
    const j = JSON.stringify(h); if (!forca && j === localStorage.getItem('rf-hor:' + tk)) return;
    const r = await sb.rpc('aluno_horarios', { p_token: tk, p_h: h }); if (r.error) throw new Error('Não deu para salvar o horário. Tente de novo.');
    localStorage.setItem('rf-hor:' + tk, j);
  }
  async function desligaLembretes() {
    localStorage.removeItem('rf-lembra:' + tk);
    const reg = pushOk() && await navigator.serviceWorker.getRegistration('sw.js'), sub = reg && await reg.pushManager.getSubscription();
    if (sub) { await sb.rpc('aluno_push_sair', { p_token: tk, p_endpoint: sub.endpoint }); }
  }
  // ---- Meu profissional: quem acompanha, linha do tempo, encerrar/retomar e como adicionar outro (nada é apagado)
  async function meuProfissional(bx) {
    bx.innerHTML = '<p class="mut">Carregando…</p>';
    const { data: p, error } = await sb.rpc('aluno_perfil', { p_token: tk });
    if (error || !p) { bx.innerHTML = '<p class="mut">Sem internet agora. Tente de novo.</p>'; return; }
    const dt = (iso) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const ICO = { inicio: '🤝', plano: '📝', treinos: '🏋️', encerrou: '⏸️' };
    const zap = p.whatsapp ? `https://wa.me/${p.whatsapp}?text=${encodeURIComponent('Oi! Sou ' + primeiro + ', seu aluno no Rizer Fit.')}` : '';
    const convite = `Oi! Uso o Rizer Fit para treino e dieta.${p.email ? ` Pode me cadastrar com o e-mail ${p.email}?` : ''} Assim você monta meu plano direto no app e meu histórico continua comigo.`;
    bx.innerHTML = `<p class="profbox__st">${p.encerrado ? `<b>Acompanhamento encerrado em ${dt(p.encerrado)}.</b> Seu histórico e o último plano continuam aqui. A equipe não altera mais seu plano.` : `Acompanha você desde <b>${dt(p.desde)}</b>.`}</p>
      ${zap ? `<a class="btn btn--line btn--block" href="${zap}" target="_blank" rel="noopener">${Fit.emo('celular')} Falar no WhatsApp</a>` : ''}
      <p class="profbox__t">Linha do tempo</p>
      <ol class="linha">${p.linha.map((x) => `<li><i>${ICO[x.tipo] || '•'}</i><span><b>${e(x.txt)}</b><small>${dt(x.quando)}</small></span></li>`).join('')}</ol>
      ${p.outros.length ? `<p class="profbox__t">Seus outros acompanhamentos</p>${p.outros.map((o) => `<a class="linha__outro" href="aluno.html?t=${e(o.token)}"><b>${e(o.marca)}</b><small>desde ${dt(o.desde)}${o.encerrado ? ' · encerrado' : ''}</small></a>`).join('')}` : ''}
      <details class="profbox__mais"><summary>Adicionar outro profissional</summary><p>Passe seu e-mail para o novo profissional. Quando ele te cadastrar, o pedido aparece em Minha conta para você aceitar ou recusar. Seu histórico continua com você.</p>
        <a class="btn btn--line btn--block" href="aluno.html?conta">Ver pedidos em Minha conta</a>
        <a class="btn btn--line btn--block" href="https://wa.me/?text=${encodeURIComponent(convite)}" target="_blank" rel="noopener">Mandar convite pelo WhatsApp</a></details>
      <button type="button" class="btn btn--line btn--block profbox__enc" id="profEnc">${p.encerrado ? 'Retomar acompanhamento' : 'Encerrar acompanhamento'}</button>`;
    $('profEnc').onclick = async () => {
      const sim = !p.encerrado;
      if (sim && !confirm(`Encerrar o acompanhamento com ${p.marca}?\n\nA equipe para de alterar seu plano. Você continua com o último plano, seus treinos e todo o histórico. Dá para retomar quando quiser.`)) return;
      const r = await sb.rpc('aluno_encerrar', { p_token: tk, p_sim: sim });
      if (r.error) return toast('Não deu agora. Tente de novo.');
      if (!sim) Sons.meta(); toast(sim ? 'Acompanhamento encerrado. Nada foi apagado.' : 'Acompanhamento retomado'); meuProfissional(bx);
    };
  }
  function config() {
    let el = $('sheet'); if (!el) { el = document.createElement('div'); el.id = 'sheet'; el.className = 'sheet'; document.body.appendChild(el); }
    const real = !!(tk && sb);
    el.innerHTML = `<div class="sheet__in cfgs" role="dialog" aria-modal="true" aria-label="Configurações"><header class="sheet__h"><span><small>${e(P.nome)}</small><b>Configurações</b></span><button type="button" class="sheet__x" data-sheetx aria-label="Fechar">×</button></header>
      <label class="cfgs__foto"><span class="cfgs__av">${st.foto ? `<img src="${st.foto}" alt="">` : e(primeiro[0] || '?')}</span><span><b>Sua foto</b><small>${real ? 'Sua equipe vê esta foto no painel.' : 'Fica só neste celular.'}</small></span><input type="file" accept="image/*" id="cfgFoto" hidden></label>
      ${real ? `<button type="button" class="prof" id="cfgProf"><span class="prof__av">${e((nuvem?.marca || 'E')[0])}</span><span><small>Meu profissional</small><b>${e(nuvem?.marca || 'Sua equipe')}</b></span><span class="prof__seta" aria-hidden="true">›</span></button><div class="profbox" id="profBox" hidden></div>` : ''}
      ${real ? (nuvem?.vinculado ? '<p class="cfgs__ok">Seu acesso está salvo no seu e-mail. Em outro celular, abra o Rizer Fit e toque em "Já tenho conta".</p>' : acessoForm('Assim você entra em qualquer celular e ninguém mais abre seu plano pelo link.')) : ''}
      <p class="cfgs__conta" id="cfgConta">Conferindo sua conta…</p>
      <label class="cfgs__t"><input type="checkbox" id="cfgPeso"${st.ocultaPeso ? ' checked' : ''}> Não quero ver meu peso e medidas</label>
      <div class="apar"><small>Aparência</small>
        <div class="apar__fundo"><button type="button" data-fundo="claro" aria-pressed="${temaAtual() === 'claro'}">${Fit.emo('sol')} Claro</button><button type="button" data-fundo="escuro" aria-pressed="${temaAtual() === 'escuro'}">${Fit.emo('lua')} Escuro</button></div>
        <div class="apar__cores">${CORES.map(([k, n, h]) => `<button type="button" data-cor="${k}" aria-pressed="${corAtual() === k}" aria-label="${n}" title="${n}" style="background:${k === 'equipe' ? 'conic-gradient(from 0deg,#2340F5,#16A34A,#FACC15,#E11D48,#2340F5)' : k === 'pb' ? 'linear-gradient(135deg,#fff 50%,#0E1116 50%)' : h}"></button>`).join('')}</div></div>
      <a class="cfgs__modo" href="painel.html"><span>${Fit.emo('celular')}</span><span><b>Modo profissional</b><small>É personal ou nutri? Abra o painel para cuidar dos seus alunos.</small></span><span aria-hidden="true">›</span></a>
      <label class="cfgs__t"><input type="checkbox" id="cfgSons"${Sons.ligado() ? ' checked' : ''}> Sons (água, refeição, série e treino)</label>
      ${real ? `<label class="cfgs__t"><input type="checkbox" id="cfgLembra"${localStorage.getItem('rf-lembra:' + tk) ? ' checked' : ''}> Lembretes de treino e dieta no celular</label><small class="cfgs__aj" id="cfgLembraMsg">${lembraAjuda()}</small>
      <label class="cfgs__t cfgs__hora"${localStorage.getItem('rf-lembra:' + tk) ? '' : ' hidden'} id="cfgHoraL">Horário do treino <input type="time" id="cfgHora" value="${e(localStorage.getItem('rf-treinoh:' + tk) || '')}" style="margin-left:auto;font:inherit;padding:4px 8px;border-radius:8px;border:1px solid currentColor;background:transparent;color:inherit"></label>` : ''}
      <button type="button" class="btn btn--line btn--block" id="cfgBaixa">Baixar meus dados</button>
      <details class="cfgs__del"><summary>Excluir minha conta</summary><p>${real ? `Apaga seu cadastro, seus treinos e suas mensagens. ${e(nuvem?.marca || 'Sua equipe')} recebe um aviso. Não dá para desfazer.` : 'Apaga tudo que este app guardou neste celular. Não dá para desfazer.'}</p><label>Digite EXCLUIR para confirmar<input id="cfgDel" autocomplete="off"></label><button type="button" class="btn btn--block cfgs__delbtn" id="cfgDelOk">Excluir</button><small class="acesso__msg" id="cfgMsg" aria-live="polite"></small></details>
      <a class="cfgs__priv" href="privacidade.html" target="_blank" rel="noopener">Como seus dados são cuidados</a></div>`;
    el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    const fecha = () => { el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 200); };
    el.onclick = (ev) => { if (ev.target === el || ev.target.closest('[data-sheetx]')) fecha(); };
    $('cfgPeso').onchange = (ev) => { st.ocultaPeso = ev.target.checked; save(); draw(); };
    if ($('cfgLembra')) $('cfgLembra').onchange = async (ev) => {
      const msg = $('cfgLembraMsg'), liga = ev.target.checked; ev.target.disabled = true; msg.textContent = liga ? 'Ligando…' : 'Desligando…';
      try { await (liga ? ligaLembretes() : desligaLembretes()); if (liga) await salvaHorarios(true).catch(() => {}); msg.textContent = liga ? 'Pronto: manhã, fim da tarde e na hora das refeições. Escolha abaixo o horário do treino.' : 'Lembretes desligados neste celular.'; }
      catch (err) { ev.target.checked = !liga; msg.textContent = err.message || 'Não deu agora. Tente de novo.'; }
      if ($('cfgHoraL')) $('cfgHoraL').hidden = !ev.target.checked;
      ev.target.disabled = false;
    };
    if ($('cfgHora')) $('cfgHora').onchange = async (ev) => {
      const msg = $('cfgLembraMsg'), v = ev.target.value || '';
      localStorage.setItem('rf-treinoh:' + tk, v);
      try { await salvaHorarios(true); msg.textContent = v ? `Combinado: lembrete do treino às ${v}.` : 'Sem horário de treino: fica só o lembrete da manhã e do fim da tarde.'; }
      catch (err) { msg.textContent = err.message; }
    };
    (async () => { // com qual e-mail a pessoa está conectada
      const box = $('cfgConta'); let em = '';
      try { const c = au || (window.supabase && window.NUVEM ? await cliente() : null); const { data } = c ? await c.auth.getSession() : { data: {} }; em = data?.session?.user?.email || ''; } catch { /* sem sessão */ }
      if (!em && real) { try { const r = await sb.rpc('aluno_perfil', { p_token: tk }); em = r.data?.email || ''; } catch { /* offline */ } }
      if (box && em) { box.innerHTML = `<span>Seu e-mail no app (é este que você passa ao profissional):<br><b>${e(em)}</b></span><button type="button" class="cfgs__copia">Copiar</button>`; box.querySelector('button').onclick = () => { navigator.clipboard?.writeText(em).then(() => toast('E-mail copiado'), () => {}); };
        let cs = null; try { cs = au || await cliente(); const { data } = await cs.auth.getSession(); if (!data.session) cs = null; } catch { cs = null; }
        if (cs) { const d = document.createElement('details'); d.className = 'cfgs__senha'; d.innerHTML = '<summary>Criar ou trocar minha senha</summary><input type="password" autocomplete="new-password" minlength="8" placeholder="Nova senha (mínimo 8)"><button type="button" class="btn btn--acc btn--block">Salvar senha</button><small></small>'; box.after(d);
          d.querySelector('button').onclick = async () => { const pw = d.querySelector('input').value, m = d.querySelector('small'); if (pw.length < 8) { m.textContent = 'Use pelo menos 8 caracteres.'; return; } if (/^(\d)\1+$|^(12345678|123456789|1234567890|87654321|senha123|senha1234|password|qwerty123|abcdef12|11223344)$/i.test(pw)) { m.textContent = 'Essa senha é fácil demais de adivinhar. Misture letras e números.'; return; } const { error } = await cs.auth.updateUser({ password: pw }); m.textContent = error ? 'Não deu para salvar: ' + error.message : 'Senha salva. Da próxima vez, entre com e-mail e senha.'; }; }
        return; }
      if (box) box.innerHTML = em ? '' : real ? 'Você entrou pelo link do seu profissional, ainda sem e-mail.' : 'Seu plano fica salvo só neste celular.';
    })();
    if ($('cfgProf')) $('cfgProf').onclick = () => { const bx = $('profBox'); bx.hidden = !bx.hidden; if (!bx.hidden) meuProfissional(bx); };
    $('cfgSons').onchange = (ev) => { Sons.liga(ev.target.checked); if (ev.target.checked) Sons.comi(); };
    document.querySelectorAll('.apar [data-fundo]').forEach((b) => b.onclick = () => { localStorage.setItem('rf-tema', b.dataset.fundo); aplicaTema(); aplicaCor(); document.querySelectorAll('.apar [data-fundo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    document.querySelectorAll('.apar [data-cor]').forEach((b) => b.onclick = () => { localStorage.setItem('rf-cor', b.dataset.cor); aplicaCor(); Sons.serie(); document.querySelectorAll('.apar [data-cor]').forEach((x) => x.setAttribute('aria-pressed', x === b)); });
    $('cfgFoto').onchange = async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      try {
        const bmp = await createImageBitmap(f), c = document.createElement('canvas'), lado = Math.min(bmp.width, bmp.height); c.width = c.height = 240;
        c.getContext('2d').drawImage(bmp, (bmp.width - lado) / 2, (bmp.height - lado) / 2, lado, lado, 0, 0, 240, 240);
        let url = '', q = 0.82; do { url = c.toDataURL('image/jpeg', q); q -= 0.15; } while (url.length > 78000 && q > 0.2);
        st.foto = url; save();
        if (real) { const r = await sb.rpc('aluno_foto', { p_token: tk, p_foto: url }); if (r.error) throw r.error; }
        toast(real ? 'Foto salva. Sua equipe já vê' : 'Foto salva'); config(); draw();
      } catch { toast('Não deu para usar essa foto. Tente outra.'); }
    };
    $('cfgBaixa').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ plano: P, registros: st }, null, 2)], { type: 'application/json' })); a.download = `rizer-fit-${primeiro.toLowerCase()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
    $('cfgDelOk').onclick = async () => {
      const msg = $('cfgMsg'); if ($('cfgDel').value.trim().toUpperCase() !== 'EXCLUIR') { msg.textContent = 'Digite EXCLUIR para confirmar.'; return; }
      if (real) {
        let cli = sb; if (nuvem?.vinculado) { try { cli = await cliente(); const { data } = await cli.auth.getSession(); if (!data.session) { msg.textContent = 'Seu acesso está no e-mail: entre por ele neste celular e tente de novo.'; return; } } catch { msg.textContent = 'Sem internet agora.'; return; } }
        msg.textContent = 'Excluindo…'; const r = await cli.rpc('aluno_excluir', { p_token: tk });
        if (r.error) { msg.textContent = 'Não deu para excluir agora. Tente de novo.'; return; }
        try { await cli.auth.signOut({ scope: 'local' }); } catch { /* sem login */ }
      }
      localStorage.removeItem(KEY); fecha(); $('tabbar').hidden = true;
      vazio('Conta excluída', real ? 'Seus dados foram apagados. Obrigado por usar o Rizer Fit.' : 'Os dados deste celular foram apagados.');
    };
  }
  const histItem = (t) => `<div class="hist"><span><b>${e(t.nome)}</b><small class="num">${new Date(t.data).toLocaleDateString('pt-BR')} · ${Fit.relogio(t.ms)} · ${t.total ? `${t.feitas}/${t.total} séries` : 'atividade'}${t.vol ? ` · ${t.vol.toLocaleString('pt-BR')} kg` : ''}</small></span>${t.estrelas ? estrelas(t.estrelas, 'stars--sm') : ''}</div>`;

  function resumoTreino(t) {
    return [`Treino de ${P.nome} · ${new Date(t.data).toLocaleDateString('pt-BR')}`, `${t.nome} em ${Fit.relogio(t.ms)} (${t.total ? `${t.feitas}/${t.total} séries` : 'atividade'}${t.vol ? `, ${t.vol} kg` : ''})`,
      ...(t.prs?.length ? [`Recorde: ${t.prs.join(', ')}`] : []), ...t.ex.map((x) => `- ${x.n}: ${x.ms ? Fit.relogio(x.ms) : 'não feito'}${x.parcial ? ` (${x.parcial} séries)` : ''}${x.nota ? ` · "${x.nota}"` : ''}`)].join('\n');
  }
  function resumo() {
    const l = [`Resumo de ${P.nome} · ${new Date().toLocaleDateString('pt-BR')}`];
    if (temDieta) {
      l.push(`Refeições: ${(st.comi[hoje] || []).length}/${R.length}`, `Água: ${L(st.aguaMl[hoje] || 0)} de ${L(metaMl)} L`);
      Object.entries(st.sub[hoje] || {}).forEach(([ik, o]) => { const [i, k] = ik.split('.').map(Number), it = R[i] && baseDe(R[i], i).itens[k]; if (it?.tr?.[o]) l.push(`Troca no ${R[i].t}: ${it.tr[o].a} no lugar de ${it.a}`); });
    }
    Object.entries(st.fora[hoje] || {}).forEach(([i, f]) => l.push(`Fora do plano no ${R[i]?.t}: ${f.txt}${f.kcal ? ` (${f.kcal} kcal)` : ''}`));
    (st.extra[hoje] || []).forEach((f) => l.push(`Extra: ${f.txt}${f.kcal ? ` (${f.kcal} kcal)` : ''}`));
    if (st.treinos[0]) l.push('', resumoTreino(st.treinos[0]));
    return l.join('\n');
  }

  const COR = { hoje: '--c-hoje', dieta: '--c-dieta', treino: '--c-treino', exercicios: '--c-ex' };
  let secAnt = null;
  // ---- exportar o plano (dieta e treino) em PDF: monta uma página limpa e abre "Imprimir > Salvar como PDF"
  function pdfHtml() {
    const mac = (l) => { const m = Fit.macros(l); return `${Math.round(m.kcal)} kcal · P ${Math.round(m.p)} g · C ${Math.round(m.c)} g · G ${Math.round(m.g)} g`; };
    const itens = (l) => `<ul>${l.map((it) => `<li><span>${e(it.a)}</span><span>${e(it.q || '')}</span><span>${Math.round(it.kcal || 0)} kcal</span></li>`).join('')}</ul>`;
    let h = `<header><h1>Plano de ${e(P.nome)}</h1><p>${e(F.marca)} · gerado em ${new Date().toLocaleDateString('pt-BR')}${P.ate ? ` · válido até ${new Date(P.ate + 'T12:00').toLocaleDateString('pt-BR')}` : ''}</p></header>`;
    if (temDieta) {
      h += `<h2>Dieta</h2><p class="imp__m">Total do dia (opção principal de cada refeição): ${mac(R.flatMap((r) => r.itens))}${P.dieta.agua ? ` · água: ${String(P.dieta.agua).replace('.', ',')} L` : ''}</p>`;
      h += R.map((r) => `<section class="imp__r"><h3>${e(r.h || '')} · ${e(r.t)}</h3>${[r, ...(r.ops || [])].map((o, oi) => `${r.ops?.length ? `<h4>${e(oi ? o.n : r.opN || 'Opção A')} <small>${mac(o.itens)}</small></h4>` : `<p class="imp__m">${mac(o.itens)}</p>`}${itens(o.itens)}`).join('')}${r.trocas ? `<p class="imp__m">Trocas liberadas: ${e(r.trocas)}</p>` : ''}</section>`).join('');
    }
    const sup = SUP(); if (sup.length) h += `<h2>Suplementos</h2><ul class="imp__s">${sup.map((s) => `<li><span>${e(s.n)}${s.meu ? ' (meu)' : ''}</span><span>${e(s.dose || '')}</span><span>${e([s.quando, s.como].filter(Boolean).join(' · '))}</span></li>`).join('')}</ul>`;
    if (temTreino) h += `<h2>Treino</h2>` + P.treino.dias.map((d) => `<section class="imp__r"><h3>${e(d.nome)}</h3><table><thead><tr><th>Exercício</th><th>Séries</th><th>${'Reps'}</th><th>Descanso</th></tr></thead><tbody>${d.ex.map((x) => `<tr><td>${e(x.n)}${x.o ? `<small>${e(x.o)}</small>` : ''}</td><td>${x.s}</td><td>${e(String(x.r))}${x.tipo === 'tempo' ? ' s' : ''}</td><td>${x.d ? x.d + ' s' : '–'}</td></tr>`).join('')}</tbody></table></section>`).join('');
    if (P.obs) h += `<h2>Recado da equipe</h2><p>${e(P.obs)}</p>`;
    return h;
  }
  function exportarPdf() {
    let box = document.getElementById('imp'); if (!box) { box = document.createElement('div'); box.id = 'imp'; document.body.appendChild(box); }
    box.innerHTML = pdfHtml(); document.body.classList.add('imprimindo');
    const fim = () => { document.body.classList.remove('imprimindo'); box.innerHTML = ''; removeEventListener('afterprint', fim); };
    addEventListener('afterprint', fim); const t = document.title; document.title = `Plano de ${P.nome}`; setTimeout(() => { print(); document.title = t; }, 50);
  }
  function draw() {
    if (!st.semeado) semeia();
    const vis = [...bar.querySelectorAll('button')].filter((b) => !b.hidden);
    vis.forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab));
    bar.style.setProperty('--n', vis.length); bar.style.setProperty('--i', Math.max(0, vis.findIndex((b) => b.dataset.tab === tab)));
    bar.style.setProperty('--sel', `var(${COR[tab]})`);
    app.dataset.sec = tab;
    app.classList.toggle('feito', tab === 'treino' && !st.sess && (!!st.fimVer || st.treinos.some((t) => dKey(new Date(t.data)) === hoje)));
    if (app.classList.contains('feito')) bar.style.setProperty('--sel', 'var(--ok)');
    if (PROPRIO && ppRota()) return ppDesenha();
    app.innerHTML = tab === 'dieta' ? dietaView() : tab === 'treino' ? treinoView() : tab === 'exercicios' ? exerciciosView() : hojeView();
    if (PROPRIO) ppBarra();
    app.querySelectorAll('.next,.nextmeal,.tile,.bibc,.tday').forEach((el) => el.setAttribute('data-tilt', ''));
    if (secAnt !== tab) { app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); secAnt = tab; }
  }

  // ---- PLANO PRÓPRIO (aluno.html?proprio): a pessoa monta os treinos e a dieta dela, tudo neste celular (rf:proprio)
  // P é o próprio st.plano: editar aqui e chamar save() já guarda. Depois o treino e a dieta rodam igual aos do profissional.
  let ppEd = null, ppPick = -1, ppQ = '', ppG = 'Todos';
  const ppLetra = (i) => String.fromCharCode(65 + i);
  const ppTit = (d) => (d.t != null ? d.t : (d.nome || '').split('·').slice(1).join('·').trim());
  const ppNomes = () => P.treino.dias.forEach((d, i) => { d.t = ppTit(d); d.nome = ppLetra(i) + (d.t ? ' · ' + d.t : ''); });
  const ppConta = () => { if (!PROPRIO) return; temTreino = P.treino.dias.some((d) => d.ex.length); temDieta = P.dieta.refeicoes.length > 0; };
  ppConta();
  const ppAviso = '<p class="pp-aviso">Este plano é montado por você. O Rizer Fit é só a ferramenta: não prescreve treino nem dieta. Antes de começar, confira com um médico se você pode treinar e pare se sentir dor ou mal-estar.</p>';
  const ppMac = (m) => `${Math.round(m.kcal)} kcal · P ${Math.round(m.p)} · C ${Math.round(m.c)} · G ${Math.round(m.g)}`;
  const KAL = 'rf-meusal', meusAlA = () => { try { const l = JSON.parse(localStorage.getItem(KAL) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
  const AL = [...meusAlA(), ...(window.ALIMENTOS || [])]; // os criados pela pessoa (rótulo da marca dela) vêm primeiro
  const REFS = [['Café da manhã', '07:00'], ['Lanche da manhã', '10:00'], ['Almoço', '12:30'], ['Lanche da tarde', '16:00'], ['Pré-treino', '17:30'], ['Pós-treino', '19:00'], ['Jantar', '20:00'], ['Ceia', '22:00']];
  const REFS_PADRAO = ['Café da manhã', 'Almoço', 'Lanche da tarde', 'Jantar'];
  function ppRota() {
    if (ppEd && tab !== ppEd) ppEd = null; // trocou de aba: sai do editor
    if (ppEd) return true;
    if (st.sess) return false;
    if (tab === 'hoje') return !temTreino && !temDieta;
    if (tab === 'treino') return !st.fimVer && (!P.treino.dias.length || P.treino.dias.some((d) => !d.ex.length));
    if (tab === 'dieta') return !R.length;
    return false;
  }
  function ppVazio(qual) { // primeira vez: botões grandes para começar
    const bt = (k, ic, t, d) => `<button class="pp-big" data-pp-ed="${k}">${Fit.emo(ic)}<span><b>${t}</b><small>${d}</small></span></button>`;
    return `<header class="hello"><small>Plano montado por você</small><h1>${qual === 'treino' ? 'Seu treino' : qual === 'dieta' ? 'Sua dieta' : 'Vamos montar seu plano'}</h1>
        <p>${qual === 'tudo' ? 'Monte seus treinos e sua dieta do seu jeito e registre tudo aqui.' : qual === 'treino' ? 'Crie seus dias de treino e escolha os exercícios.' : 'Crie suas refeições com horário e os alimentos.'}</p></header>
      ${qual === 'tudo' ? `<label class="pp-nome">Como quer ser chamado? <small>opcional</small><input data-pp-meunome maxlength="30" autocomplete="given-name" placeholder="Seu nome" value="${e(P.nome || '')}"></label>` : ''}
      ${qual !== 'dieta' ? bt('treino', 'halter', 'Monte seu primeiro treino', 'Dias A, B, C… com os exercícios, séries e descanso') : ''}
      ${qual !== 'treino' ? bt('dieta', 'maca', 'Monte sua dieta', 'Refeições com horário, alimentos e quantidade') : ''}
      ${qual === 'tudo' ? '<a class="pp-depois" href="aluno.html?conta"><b>Agora não, vou esperar meu profissional</b><small>Crie sua conta e o pedido dele aparece aqui no app</small></a>' : ''}
      ${ppAviso}`;
  }
  function ppPickEx(i) { // lista do banco de exercícios
    const grupos = ['Todos', ...new Set(CAT.map((c) => c.g))], q = chave(ppQ);
    return `<div class="pp-pick"><input class="pp-busca" data-pp-busca placeholder="Buscar exercício (ex.: supino)" autocomplete="off" value="${e(ppQ)}">
      <div class="days days--wrap">${grupos.map((g) => `<button data-pp-g="${e(g)}" aria-pressed="${g === ppG}">${e(g)}</button>`).join('')}</div>
      <div class="pp-lista">${CAT.map((c, ci) => `<button class="pp-op" data-pp-addex="${i}.${ci}" data-k="${e(chave(c.n))}" data-g="${e(c.g)}"${(ppG === 'Todos' || c.g === ppG) && (!q || chave(c.n).includes(q)) ? '' : ' hidden'}>${boneco(c.n, 'pp-op__img')}<span><b>${e(c.n)}</b><small>${e(c.g)}</small></span><em>+</em></button>`).join('')}</div>
      <button class="pp-fecha" data-pp-pick="-1">Fechar lista</button></div>`;
  }
  function ppPickAl(i) { // lista do banco de alimentos (TACO)
    const cats = ['Todos', ...new Set(AL.map((a) => a.cat))], q = chave(ppQ);
    return `<div class="pp-pick"><input class="pp-busca" data-pp-busca placeholder="Buscar alimento (ex.: arroz)" autocomplete="off" value="${e(ppQ)}">
      <div class="days days--wrap">${cats.map((g) => `<button data-pp-g="${e(g)}" aria-pressed="${g === ppG}">${e(g)}</button>`).join('')}</div>
      <div class="pp-lista">${AL.map((a, ai) => `<button class="pp-op" data-pp-addal="${i}.${ai}" data-k="${e(chave(a.n))}" data-g="${e(a.cat)}"${(ppG === 'Todos' || a.cat === ppG) && (!q || chave(a.n).includes(q)) ? '' : ' hidden'}>${a.f ? `<img class="pp-op__img" src="img/alimentos/${a.f}.webp" alt="" loading="lazy">` : `<span class="pp-op__img is-ic">${Fit.emo('maca')}</span>`}<span><b>${e(a.n)}</b><small class="num">${a.kcal} kcal em ${a.por} ${a.un}</small></span><em>+</em></button>`).join('')}</div>
      <details class="pp-novoal"><summary>+ Criar alimento do rótulo (ex.: seu whey)</summary>
        <form data-pp-novoal="${i}"><input name="n" placeholder="Nome (ex.: Whey isolado da marca X)" maxlength="50" required>
        <div class="pp-novoal__g"><label>Porção (g)<input name="por" inputmode="decimal" value="30" required></label><label>Kcal<input name="kcal" inputmode="decimal" required></label>
        <label>Proteína<input name="p" inputmode="decimal" required></label><label>Carbo<input name="c" inputmode="decimal" value="0"></label><label>Gordura<input name="g" inputmode="decimal" value="0"></label></div>
        <button class="btn btn--acc btn--block">Salvar e adicionar</button><small>Copie os números da tabela do rótulo, para a porção que você usa.</small></form></details>
      <button class="pp-fecha" data-pp-pick="-1">Fechar lista</button></div>`;
  }
  function ppTreino() {
    const D = P.treino.dias;
    if (!D.length) return `<header class="hello"><small>Plano montado por você</small><h1>Meus treinos</h1><p>Quantos treinos diferentes você vai fazer na semana?</p></header>
      <div class="pp-qtd">${[1, 2, 3, 4, 5, 6].map((n) => `<button data-pp-qtd="${n}"><b>${n}</b><small>${Array.from({ length: n }, (_, i) => ppLetra(i)).join(' ')}</small></button>`).join('')}</div>
      <p class="pp-dica">Ex.: 3 = treinos A, B e C (cada um com exercícios diferentes). Dá para mudar depois.</p>${ppAviso}`;
    return `<header class="hello"><small>Plano montado por você</small><h1>Meus treinos</h1><p>Crie os dias (A, B, C…) e escolha os exercícios. As mudanças ficam salvas na hora.</p></header>
      ${D.map((d, i) => `<section class="pp-card"><div class="pp-card__top"><span class="pp-letra">${ppLetra(i)}</span><input class="pp-tit" data-pp-nome="${i}" maxlength="30" placeholder="Nome (ex.: Peito e tríceps)" value="${e(ppTit(d))}"><button class="pp-x" data-pp-diax="${i}" aria-label="Apagar treino ${ppLetra(i)}">Apagar</button></div>
        ${d.ex.length ? '' : '<p class="pp-vz">Nenhum exercício ainda.</p>'}
        ${d.ex.map((x, j) => `<div class="pp-ex">${boneco(x.n, 'pp-ex__img')}<div class="pp-ex__c"><b>${j + 1}. ${e(x.n)}</b>
          <div class="pp-ex__n"><label>Séries<input data-pp-f="${i}.${j}.s" inputmode="numeric" value="${x.s}"></label><label>${x.tipo === 'tempo' ? 'Segundos' : 'Repetições'}<input data-pp-f="${i}.${j}.r" inputmode="${x.tipo === 'tempo' ? 'numeric' : 'text'}" value="${e(x.r)}"></label><label>Descanso (s)<input data-pp-f="${i}.${j}.d" inputmode="numeric" value="${x.d}"></label></div></div>
          <div class="pp-ex__acts"><button data-pp-mv="${i}.${j}.-1" aria-label="Subir ${e(x.n)}"${j ? '' : ' disabled'}>↑</button><button data-pp-mv="${i}.${j}.1" aria-label="Descer ${e(x.n)}"${j < d.ex.length - 1 ? '' : ' disabled'}>↓</button><button data-pp-exx="${i}.${j}" aria-label="Tirar ${e(x.n)}">×</button></div></div>`).join('')}
        ${ppPick === i ? ppPickEx(i) : `<button class="pp-add" data-pp-pick="${i}">+ Adicionar exercício</button>`}</section>`).join('')}
      ${D.length < 7 ? `<button class="btn btn--block btn--big pp-novo" data-pp-novodia>+ Novo treino ${ppLetra(D.length)}</button>${D.length === 1 ? `<p class="pp-dica">Treina em divisão (A, B, C…)? Adicione o treino ${ppLetra(1)} aqui. Se é um só, toque em Pronto.</p>` : ''}` : ''}
      <button class="btn btn--acc btn--block btn--big" style="margin-top:12px" data-pp-ok="treino">Pronto</button>${ppAviso}`;
  }
  function ppDieta() {
    const tem = new Set(R.map((r) => r.t)), falta = REFS.filter(([t]) => !tem.has(t));
    if (!R.length) return `<header class="hello"><small>Plano montado por você</small><h1>Minha dieta</h1><p>Quais refeições você faz no dia? Marque e ajuste o horário.</p></header>
      <div class="pp-refs">${REFS.map(([t, h], j) => `<label class="pp-ref"><input type="checkbox" data-pp-rsel="${j}"${REFS_PADRAO.includes(t) ? ' checked' : ''}><b>${e(t)}</b><input class="num" type="time" data-pp-rh="${j}" value="${h}" aria-label="Horário de ${e(t)}"></label>`).join('')}</div>
      <button class="btn btn--acc btn--block btn--big" style="margin-top:14px" data-pp-criarrefs>Criar minhas refeições</button>${ppAviso}`;
    return `<header class="hello"><small>Plano montado por você</small><h1>Minha dieta</h1><p>Crie as refeições com horário e escolha os alimentos. As contas saem sozinhas.</p></header>
      ${R.length ? `<div class="pp-tot num"><small>Total do dia</small><b>${ppMac(Fit.macros(R.flatMap((r) => r.itens)))}</b></div>` : ''}
      ${R.map((r, i) => `<section class="pp-card"><div class="pp-card__top"><input class="pp-hora num" type="time" data-pp-h="${i}" value="${e(r.h || '')}" aria-label="Horário"><input class="pp-tit" data-pp-t="${i}" maxlength="30" value="${e(r.t)}" aria-label="Nome da refeição"><button class="pp-x" data-pp-refx="${i}" aria-label="Apagar ${e(r.t)}">Apagar</button></div>
        ${fotoOk(fotosR[chFoto(r, i)]) ? `<img class="pp-foto" src="${fotosR[chFoto(r, i)]}" alt="Foto de ${e(r.t)}">` : ''}${btFoto(r, i)}
        ${r.itens.length ? '' : '<p class="pp-vz">Nenhum alimento ainda.</p>'}
        ${r.itens.map((it, k) => `<div class="pp-it">${fotoAl(it)}<span class="pp-it__n"><b>${e(it.a)}</b><small class="num">${ppMac(it)}</small></span><label class="pp-qt"><input data-pp-q="${i}.${k}" inputmode="decimal" value="${String(it.qt ?? '').replace('.', ',')}" aria-label="Quantidade de ${e(it.a)}"><small>${e(it.un || '')}</small></label><button class="pp-x pp-x--s" data-pp-itx="${i}.${k}" aria-label="Tirar ${e(it.a)}">×</button></div>`).join('')}
        ${r.itens.length ? `<p class="pp-sub num">${ppMac(Fit.macros(r.itens))}</p>` : ''}
        ${ppPick === i ? ppPickAl(i) : `<button class="pp-add" data-pp-pick="${i}">+ Adicionar alimento</button>`}</section>`).join('')}
      <p class="pp-l">Adicionar refeição</p><div class="days days--wrap">${falta.map(([t, h]) => `<button data-pp-novaref="${e(t)}|${h}">+ ${e(t)} <small class="num">${h}</small></button>`).join('')}<button data-pp-novaref="Refeição|12:00">+ Outra</button></div>
      <button class="btn btn--acc btn--block btn--big" style="margin-top:16px" data-pp-ok="dieta">Pronto</button>${ppAviso}`;
  }
  function ppDesenha() {
    const sc = app.querySelector('.pp-lista')?.scrollTop || 0;
    const qual = ppEd || (tab === 'treino' && P.treino.dias.length ? 'treino' : '');
    app.innerHTML = qual === 'treino' ? ppTreino() : qual === 'dieta' ? ppDieta() : ppVazio(tab === 'hoje' ? 'tudo' : tab);
    const l = app.querySelector('.pp-lista'); if (l) l.scrollTop = sc;
    if (secAnt !== tab) { app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); secAnt = tab; }
  }
  function ppBarra() { // fora do editor: lembra que o plano é da pessoa e leva para editar
    if (st.sess || (tab === 'treino' && st.fimVer) || (tab === 'dieta' && dsub !== 'refeicoes') || tab === 'exercicios') return;
    const h = `<div class="pp-barra"><small>Plano montado por você</small><span>${tab !== 'dieta' ? `<button data-pp-ed="treino">${temTreino ? 'Editar treinos' : '+ Montar treino'}</button>` : ''}${tab !== 'treino' ? `<button data-pp-ed="dieta">${temDieta ? 'Editar dieta' : '+ Montar dieta'}</button>` : ''}</span></div>`;
    const hd = app.querySelector('.hello'); hd ? hd.insertAdjacentHTML('afterend', h) : app.insertAdjacentHTML('afterbegin', h);
  }
  const ppSalva = () => { ppConta(); save(); };
  app.addEventListener('submit', (ev) => { // alimento criado pela pessoa a partir do rótulo
    const f = ev.target.closest('[data-pp-novoal]'); if (!f) return; ev.preventDefault();
    const nb = (k) => Number(String(f[k].value).replace(',', '.')), a = { n: f.n.value.trim(), cat: 'Meus alimentos', por: nb('por'), un: 'g', kcal: nb('kcal'), p: nb('p'), c: nb('c') || 0, g: nb('g') || 0 };
    if (!a.n || !(a.por > 0) || !(a.kcal >= 0) || !(a.p >= 0) || [a.kcal, a.p, a.c, a.g].some((x) => !Number.isFinite(x))) return toast('Confira os números do rótulo');
    localStorage.setItem(KAL, JSON.stringify([a, ...meusAlA().filter((x) => x.n !== a.n)].slice(0, 60))); AL.unshift(a);
    R[Number(f.dataset.ppNovoal)].itens.push(ppItem(a, a.por)); ppSalva(); Sons.comi(); draw(); toast(`${a.n} salvo e adicionado`);
  });
  if (PROPRIO) {
    app.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const ds = b.dataset;
      if (ds.ppEd) { ppEd = ds.ppEd; ppPick = -1; ppQ = ''; ppG = 'Todos';
        tab = ppEd; scrollTo(0, 0); return draw(); }
      if (ds.ppPick != null) { ppPick = +ds.ppPick; ppQ = ''; ppG = 'Todos'; draw(); if (ppPick >= 0) app.querySelector('.pp-busca')?.focus({ preventScroll: true }); return; }
      if (ds.ppG) { ppG = ds.ppG; return draw(); }
      if (ds.ppAddex) { const [i, ci] = ds.ppAddex.split('.').map(Number), c = CAT[ci], tempo = c.g === 'Cardio' || /prancha/i.test(c.n);
        P.treino.dias[i].ex.push({ n: c.n, s: c.g === 'Cardio' ? 1 : 3, r: c.g === 'Cardio' ? '600' : tempo ? '30' : '12', d: c.g === 'Cardio' ? 0 : tempo ? 45 : 60, tipo: tempo ? 'tempo' : 'reps' });
        ppSalva(); Sons.comi(); draw(); return toast(`${c.n} adicionado`); }
      if (ds.ppMv) { const [i, j, m] = ds.ppMv.split('.').map(Number), l = P.treino.dias[i].ex, k = j + m; if (k < 0 || k >= l.length) return; [l[j], l[k]] = [l[k], l[j]]; ppSalva(); return draw(); }
      if (ds.ppExx) { const [i, j] = ds.ppExx.split('.').map(Number); P.treino.dias[i].ex.splice(j, 1); ppSalva(); return draw(); }
      if (ds.ppQtd) { const n = +ds.ppQtd; for (let k = 0; k < n; k++) P.treino.dias.push({ t: '', nome: '', ex: [] }); ppNomes(); ppPick = 0; ppQ = ''; ppG = 'Todos'; ppSalva(); Sons.comi(); return draw(); }
      if (ds.ppCriarrefs != null) {
        app.querySelectorAll('[data-pp-rsel]').forEach((c) => { if (c.checked) { const j = +c.dataset.ppRsel; R.push({ t: REFS[j][0], h: app.querySelector(`[data-pp-rh="${j}"]`).value || REFS[j][1], itens: [] }); } });
        if (!R.length) return toast('Marque pelo menos uma refeição'); ppOrdena(); ppPick = 0; ppQ = ''; ppG = 'Todos'; ppSalva(); Sons.comi(); return draw(); }
      if (ds.ppNovodia != null) { ppNomes(); P.treino.dias.push({ t: '', nome: '', ex: [] }); ppNomes(); ppPick = P.treino.dias.length - 1; ppQ = ''; ppG = 'Todos'; ppSalva(); return draw(); }
      if (ds.ppDiax != null) { const i = +ds.ppDiax, d = P.treino.dias[i]; if (d.ex.length && !confirm(`Apagar o treino ${ppLetra(i)}? Os treinos já feitos continuam no histórico.`)) return; ppNomes(); P.treino.dias.splice(i, 1); ppNomes(); ppPick = -1; diaSel = null; st.ultimoDia = null; ppSalva(); return draw(); }
      if (ds.ppAddal) { const [i, ai] = ds.ppAddal.split('.').map(Number), a = AL[ai]; R[i].itens.push(ppItem(a, a.por)); ppSalva(); Sons.comi(); draw(); return toast(`${a.n} adicionado`); }
      if (ds.ppItx) { const [i, k] = ds.ppItx.split('.').map(Number); R[i].itens.splice(k, 1); ppSalva(); return draw(); }
      if (ds.ppNovaref) { const [t, h] = ds.ppNovaref.split('|'); R.push({ t, h, itens: [] }); ppOrdena(); ppPick = R.findIndex((r) => r.t === t && !r.itens.length); ppQ = ''; ppG = 'Todos'; ppSalva(); return draw(); }
      if (ds.ppRefx != null) { const i = +ds.ppRefx; if (R[i].itens.length && !confirm(`Apagar ${R[i].t}?`)) return; R.splice(i, 1); st.comi[hoje] = []; ppPick = -1; ppSalva(); return draw(); }
      if (ds.ppOk) {
        if (ds.ppOk === 'treino') { const v = P.treino.dias.findIndex((d) => !d.ex.length); if (v >= 0) { ppPick = v; draw(); return toast(`O treino ${ppLetra(v)} está vazio: adicione exercícios ou apague`); } ppNomes(); diaSel = null; }
        if (ds.ppOk === 'dieta') { const v = R.findIndex((r) => !r.itens.length); if (v >= 0) { ppPick = v; draw(); return toast(`${R[v].t} está sem alimentos: adicione ou apague`); } dsub = 'refeicoes'; abertas.clear(); }
        ppEd = null; ppPick = -1; ppSalva(); tab = ds.ppOk; if (!temTreino && !temDieta) tab = 'hoje'; Sons.meta(); scrollTo(0, 0); draw(); return toast(ds.ppOk === 'treino' ? 'Treinos salvos' : 'Dieta salva');
      }
    });
    app.addEventListener('change', (ev) => {
      const i = ev.target, ds = i.dataset, v = i.value.trim();
      if (ds.ppMeunome != null) { P.nome = v.slice(0, 30); save(); return; }
      if (ds.ppNome != null) { const d = P.treino.dias[+ds.ppNome]; d.t = v.slice(0, 30); ppNomes(); return ppSalva(); }
      if (ds.ppF) { const [a, j, f] = ds.ppF.split('.'), x = P.treino.dias[+a].ex[+j], n = Math.round(+v.replace(',', '.'));
        if (f === 's') { if (n >= 1 && n <= 12) x.s = n; else { i.value = x.s; return toast('Séries: de 1 a 12'); } }
        if (f === 'd') { if (n >= 0 && n <= 600) x.d = n; else { i.value = x.d; return toast('Descanso: de 0 a 600 segundos'); } }
        if (f === 'r') { if (x.tipo === 'tempo' ? n >= 5 && n <= 7200 : /^\d{1,3}([–-]\d{1,3})?$/.test(v)) x.r = x.tipo === 'tempo' ? String(n) : v.replace('-', '–'); else { i.value = x.r; return toast(x.tipo === 'tempo' ? 'Segundos: de 5 a 7200' : 'Repetições: um número (12) ou faixa (8-10)'); } }
        return ppSalva(); }
      if (ds.ppT != null) { const r = R[+ds.ppT], a = chFoto(r, +ds.ppT); r.t = v.slice(0, 30) || 'Refeição'; const n = chFoto(r, +ds.ppT); if (n !== a && fotosR[a] && !fotosR[n]) { fotosR[n] = fotosR[a]; if (!R.some((x, j) => chFoto(x, j) === a)) delete fotosR[a]; guardaFotos(); } return ppSalva(); }
      if (ds.ppH != null) { if (!/^\d{2}:\d{2}$/.test(v)) return; R[+ds.ppH].h = v; ppOrdena(); ppPick = -1; ppSalva(); return draw(); }
      if (ds.ppQ) { const [a, k] = ds.ppQ.split('.').map(Number), it = R[a].itens[k], q = +v.replace(',', '.');
        if (!(q > 0 && q <= 5000)) { i.value = String(it.qt).replace('.', ','); return toast('Digite a quantidade (ex.: 120)'); }
        R[a].itens[k] = ppItem(it.ref, q, it.a); ppSalva(); return draw(); }
    });
    app.addEventListener('input', (ev) => { // busca: filtra a lista sem redesenhar a tela
      if (ev.target.dataset.ppBusca == null) return; ppQ = ev.target.value; const q = chave(ppQ);
      app.querySelectorAll('.pp-op').forEach((o) => { o.hidden = !((ppG === 'Todos' || o.dataset.g === ppG) && (!q || o.dataset.k.includes(q))); });
    });
  }
  // item da dieta a partir do banco (valores por 100 g/ml); guarda a referência para recalcular quando muda a quantidade
  function ppItem(a, qt, nome) {
    const f = qt / (a.por || 100), r1 = (x) => Math.round(x * f * 10) / 10;
    return { a: nome || a.n, q: `${String(qt).replace('.', ',')} ${a.un}`, qt, un: a.un, kcal: Math.round(a.kcal * f), p: r1(a.p), c: r1(a.c), g: r1(a.g), ref: { kcal: a.kcal, p: a.p, c: a.c, g: a.g, por: a.por || 100, un: a.un, n: a.n } };
  }
  const ppOrdena = () => R.sort((x, y) => String(x.h || '99').localeCompare(String(y.h || '99')));

  const topo = document.createElement('button');
  topo.className = 'topo'; topo.type = 'button'; topo.hidden = true; topo.setAttribute('aria-label', 'Voltar ao início da página');
  topo.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>';
  topo.onclick = () => scrollTo({ top: 0, behavior: calmo ? 'auto' : 'smooth' });
  document.body.appendChild(topo);
  addEventListener('scroll', () => { topo.hidden = scrollY < 500; }, { passive: true });

  // toque: onda no ponto do dedo, inclinação 3D nos cartões e confete nas conquistas
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('pointerdown', (ev) => {
    const b = ev.target.closest('.btn,.tile,.bibc,.subop,.item__tr,.dsub button,.days button,.next,.tabbar button,.water__row button');
    if (b && !calmo) { const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span'); s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${ev.clientX - r.left - d / 2}px;top:${ev.clientY - r.top - d / 2}px`; b.appendChild(s); setTimeout(() => s.remove(), 650); }
    const t = ev.target.closest('[data-tilt]');
    if (t && !calmo) { const r = t.getBoundingClientRect(); t.style.setProperty('--rx', `${((ev.clientY - r.top) / r.height - .5) * -10}deg`); t.style.setProperty('--ry', `${((ev.clientX - r.left) / r.width - .5) * 12}deg`); t.classList.add('is-press'); }
  });
  const solta = () => app.querySelectorAll('.is-press').forEach((t) => { t.classList.remove('is-press'); t.style.removeProperty('--rx'); t.style.removeProperty('--ry'); });
  addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
  function confete(cores = ['#FF8A00', '#EF3B3B', '#1E9BFF', '#16A34A', '#F5B700', '#8B5CF6']) {
    if (calmo) return;
    const c = document.createElement('div'); c.className = 'confete';
    c.innerHTML = Array.from({ length: 44 }, (_, i) => { const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 220;
      return `<i style="--x:50%;--y:42%;--dx:${Math.cos(a) * v}px;--dy:${Math.sin(a) * v + 260}px;--r:${Math.random() * 720}deg;background:${cores[i % cores.length]};animation-delay:${Math.random() * .08}s"></i>`; }).join('');
    document.body.appendChild(c); setTimeout(() => c.remove(), 1400);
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
    const s = st.sess, D = diaDe(s.dia);
    s.exT[xi].fim = Date.now();
    const prox = D.ex.findIndex((x, i) => i !== xi && feitasDe(i) < x.s && !s.pulados?.includes(i));
    if (prox >= 0) { irPara(prox); toast(`Próximo: ${D.ex[prox].n}`); } else toast('Último exercício feito. Finalize o treino.');
  }
  const bateu = (v, h, tempo) => h && (tempo ? +v.reps > +h.reps : +v.kg > +h.kg || (+v.kg === +h.kg && +v.reps > +h.reps));

  app.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.trocaex != null && st.sess) { const xi = +b.dataset.trocaex, n = b.dataset.nome, o = P.treino.dias[st.sess.dia].ex[xi]; st.sess.troca ||= {}; if (n === o.n) delete st.sess.troca[xi]; else st.sess.troca[xi] = n; save(); draw(); return toast(n === o.n ? 'Voltou para o exercício original' : `Trocado por ${n}`); }
    if (b.dataset.msg != null) { const t = $('msgTxt'), txt = t.value.trim(); if (!txt) return toast('Escreva sua mensagem');
      envia('msg', { txt }); st.msgs.push({ de: 'aluno', txt, criado: new Date().toISOString(), pend: 1 }); save(); t.value = ''; $('msgs').innerHTML = conversa(); toast('Mensagem enviada'); setTimeout(buscaMsgs, 1500); return; }
    if (b.dataset.peso != null) {
      const lido = (id) => { const t = ($(id)?.value || '').trim().replace(',', '.'); return t ? Math.round(parseFloat(t) * 10) / 10 : null; };
      const kg = lido('pesoKg'), cm = {}; let ruim = kg != null && !(kg >= 25 && kg <= 350);
      MED.forEach(([k]) => { const v = lido('cm_' + k); if (v == null) return; if (!(v >= 10 && v <= 250)) ruim = true; else cm[k] = v; });
      if (ruim) return toast('Confira os números: peso em kg (ex.: 72,4) e medidas em cm (ex.: 80).');
      if (kg == null && !Object.keys(cm).length) return toast('Preencha o peso ou alguma medida.');
      const d = { ...(kg != null ? { kg } : {}), ...(Object.keys(cm).length ? { cm } : {}) };
      st.pesos.push({ ...d, d: Date.now() }); st.pesos = st.pesos.slice(-60); save(); envia('peso', d); draw(); return toast(ligado() ? 'Salvo e enviado para a equipe' : 'Salvo');
    }
    if (b.dataset.ligar != null) { st.semNuvem = false; save(); aceite().then(() => { draw(); manda(); buscaMsgs(); }); return; }
    if (b.dataset.cfg != null) return config();
    if (b.dataset.anam != null) { anamnese().then(() => { draw(); toast('Respostas enviadas para a equipe'); }); return; }
    if (b.dataset.fundo) { localStorage.setItem('rf-tema', b.dataset.fundo); aplicaTema(); aplicaCor(); app.querySelectorAll('[data-fundo]').forEach((x) => x.setAttribute('aria-pressed', x === b)); return; }
    if (b.dataset.cor) { localStorage.setItem('rf-cor', b.dataset.cor); aplicaCor(); Sons.serie(); app.querySelectorAll('[data-cor]').forEach((x) => x.setAttribute('aria-pressed', x === b)); return; }
    if (b.dataset.tema != null) { localStorage.setItem('rf-tema', temaAtual() === 'claro' ? 'escuro' : 'claro'); aplicaTema(); aplicaCor(); return draw(); }
    if (b.dataset.go) { tab = b.dataset.go; if (b.dataset.dsub) dsub = b.dataset.dsub; scrollTo(0, 0); draw(); if (b.dataset.feed != null) $('feed')?.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' }); return; }
    if (b.dataset.dsub) { dsub = b.dataset.dsub; return draw(); }
    if (b.dataset.trocar) { const [i, k] = b.dataset.trocar.split('.'); const el = $(`tr-${i}-${k}`); el.hidden = !el.hidden; return; }
    if (b.dataset.sub) { const [i, k, o] = b.dataset.sub.split('.').map(Number), t = (st.sub[hoje] ||= {}); o < 0 ? delete t[`${i}.${k}`] : (t[`${i}.${k}`] = o); save(); abertas.add(i); draw(); toast(o < 0 ? 'Voltou para o original' : `Trocado por ${baseDe(R[i], i).itens[k].tr[o].a}`); return; }
    if (b.dataset.op) { const [i, o] = b.dataset.op.split('.').map(Number), t = (st.op[hoje] ||= {}), s = st.sub[hoje] || {}; o < 0 ? delete t[i] : (t[i] = o); Object.keys(s).filter((k) => k.startsWith(i + '.')).forEach((k) => delete s[k]); save(); abertas.add(i); draw(); toast(`${R[i].t}: ${(o < 0 ? R[i].opN : R[i].ops[o].n) || 'Opção A'}`); return; }
    if (b.dataset.fora != null) { const el = $(`fora-${b.dataset.fora}`); el.hidden = !el.hidden; if (!el.hidden) el.querySelector('textarea').focus(); return; }
    if (b.dataset.mpadd != null) { const cx = b.closest('.mp'), a = AL[+b.dataset.mpadd]; (cx.itens ||= []).push(ppItem(a, a.por)); cx.querySelector('[data-mpb]').value = ''; cx.querySelector('.mp__r').innerHTML = ''; mpDesenha(cx); return; }
    if (b.dataset.mpx != null) { const cx = b.closest('.mp'); cx.itens.splice(+b.dataset.mpx, 1); mpDesenha(cx); return; }
    if (b.dataset.gpt != null) { const k = b.dataset.gpt, txt = $(`foraTxt-${k}`).value.trim(), p = pedidoGpt(txt);
      navigator.clipboard?.writeText(p).catch(() => {}); open('https://chatgpt.com/', '_blank', 'noopener'); toast('Pedido copiado. Mande a foto e cole no ChatGPT'); return; }
    if (b.dataset.salvafora != null) { const k = b.dataset.salvafora, n = (m) => { const v = parseFloat(($(`fora-${m}-${k}`).value || '').replace(',', '.')); return Number.isFinite(v) ? Math.round(v * 10) / 10 : 0; };
      const f = { txt: $(`foraTxt-${k}`).value.trim(), kcal: n('kcal'), p: n('p'), c: n('c'), g: n('g') };
      if (!f.txt) return toast('Escreva o que você comeu');
      if (k === 'x') (st.extra[hoje] ||= []).push(f);
      else { (st.fora[hoje] ||= {})[k] = f; const l = (st.comi[hoje] ||= []); if (!l.includes(+k)) l.push(+k); abertas.add(+k); }
      envia('fora', { ...f, ref: k === 'x' ? 'Extra' : R[k]?.t || '' });
      save(); draw(); toast(f.kcal ? 'Lançado nas contas do dia' : 'Salvo. Coloque as calorias quando souber'); return; }
    if (b.dataset.tirafora != null) { delete (st.fora[hoje] || {})[b.dataset.tirafora]; save(); draw(); toast('Voltou para o plano'); return; }
    if (b.dataset.tiraextra != null) { (st.extra[hoje] || []).splice(+b.dataset.tiraextra, 1); save(); return draw(); }
    if (b.dataset.supladd != null) { const n = document.getElementById('supN').value.trim(); if (!n) { toast('Escreva o nome do suplemento'); return; } st.meusSupl.push({ n, dose: document.getElementById('supD').value.trim(), quando: document.getElementById('supQ').value.trim() }); save(); dobras.add('supl'); draw(); toast(`${n} na sua lista`); return; }
    if (b.dataset.suplapaga != null) { const j = +b.dataset.suplapaga, s = st.meusSupl[j]; if (!s || !confirm(`Tirar ${s.n} da sua lista?`)) return; st.meusSupl.splice(j, 1); Object.values(st.supl).forEach((l) => { for (let x = l.length - 1; x >= 0; x--) { const k = l[x]; if (typeof k === 'string') { const n = +k.slice(1); if (n === j) l.splice(x, 1); else if (n > j) l[x] = 'm' + (n - 1); } } }); save(); return draw(); }
    if (b.dataset.supl != null) { const i = /^m/.test(b.dataset.supl) ? b.dataset.supl : +b.dataset.supl, l = (st.supl[hoje] ||= []); l.includes(i) ? l.splice(l.indexOf(i), 1) : l.push(i); save(); return draw(); }
    if (b.dataset.lista) { const a = b.dataset.lista, l = (st.lista ||= []); l.includes(a) ? l.splice(l.indexOf(a), 1) : l.push(a); save(); return draw(); }
    if (b.dataset.bibg) { bibG = b.dataset.bibg; return draw(); }
    if (b.dataset.bib) { bibSel = +b.dataset.bib < 0 ? null : +b.dataset.bib; draw(); scrollTo(0, 0); return; }
    if (b.dataset.alog != null) { alogAberto = !alogAberto; return draw(); }
    if (b.dataset.alogadd != null) { const v = Math.round(+$('alogMl').value); if (!(v > 0 && v <= 5000)) return toast('Digite entre 1 e 5000 ml'); (st.goles[hoje] ||= []).push({ ml: v, h: Date.now() }); st.aguaMl[hoje] = st.goles[hoje].reduce((t, x) => t + x.ml, 0); save(); draw(); return toast(`+${v} ml anotado`); }
    if (b.dataset.agdel != null) { const l = st.goles[hoje] || []; l.splice(+b.dataset.agdel, 1); st.aguaMl[hoje] = l.reduce((t, x) => t + x.ml, 0); save(); return draw(); }
    if (b.dataset.agzera != null) { if (!confirm('Zerar a água de hoje?')) return; st.goles[hoje] = []; st.aguaMl[hoje] = 0; save(); draw(); return toast('Água de hoje zerada'); }
    if (b.dataset.agua) {
      const v = +b.dataset.agua, l = (st.goles[hoje] ||= []);
      if (v < 0) { if (!l.length) return; l.pop(); } else l.push({ ml: v, h: Date.now() });
      st.aguaMl[hoje] = l.reduce((t, x) => t + x.ml, 0);
      if (alogAberto) { save(); return draw(); }
      const n = st.aguaMl[hoje]; save();
      $('fill').style.setProperty('--lvl', Math.min(100, (n / metaMl) * 100) + '%'); $('litros').textContent = L(n);
      $('aguaFalta').textContent = n >= metaMl ? 'Meta do dia batida' : `faltam ${L(metaMl - n)} L de ${L(metaMl)} L`;
      app.querySelector('[data-agua="-1"]').disabled = !n;
      if (v > 0) { (n >= metaMl && n - v < metaMl ? Sons.meta : Sons.agua)(); const d = document.createElement('i'); d.className = 'drop'; app.querySelector('.bottle').appendChild(d); setTimeout(() => d.remove(), 900); if (n >= metaMl && n - v < metaMl) { toast('Meta de água batida!'); confete(['#1E9BFF', '#7CC4FF', '#FFFFFF']); } }
      return;
    }
    if (b.dataset.gcfg != null) { const c = $('gcfg'); c.hidden = !c.hidden; b.setAttribute('aria-expanded', !c.hidden); return; }
    if (b.dataset.ameta) {
      if (b.dataset.ameta === 'equipe') { delete st.aguaMeta; metaMl = metaEquipe || 2500; save(); draw(); return toast('Voltou para a meta da equipe'); }
      const v = b.dataset.ameta === 'own' ? Math.round(parseFloat(($('aOwn').value || '').replace(',', '.')) * 1000) : +b.dataset.ameta;
      if (!(v >= 500 && v <= 8000)) return toast('Digite entre 0,5 e 8 litros');
      st.aguaMeta = v; metaMl = v; save(); draw(); return toast('Meta de água salva');
    }
    if (b.dataset.gsize) { const v = b.dataset.gsize === 'own' ? Math.round(+$('gOwn').value) : +b.dataset.gsize; if (!(v >= 100 && v <= 5000)) return toast('Digite entre 100 e 5000 ml'); st.garrafa = v; save(); draw(); toast('Garrafa salva'); return; }
    if (b.dataset.open != null) { const m = b.closest('.meal'), oi = +b.dataset.open; m.classList.toggle('open'); m.classList.contains('open') ? abertas.add(oi) : abertas.delete(oi); m.querySelector('.meal__open').setAttribute('aria-expanded', m.classList.contains('open')); return; }
    if (b.dataset.comi != null) { const i = +b.dataset.comi, l = (st.comi[hoje] ||= []), on = !l.includes(i); on ? l.push(i) : l.splice(l.indexOf(i), 1); save(); draw(); if (on) { (l.length === R.length ? Sons.meta : Sons.comi)(); toast(l.length === R.length ? 'Dieta do dia completa!' : `${R[i].t} feita`); if (l.length === R.length) confete(['#FF8A00', '#F5B700', '#16A34A']); } return; }
    if (b.dataset.pdf != null) { exportarPdf(); return; }
    if (b.dataset.copiar) { navigator.clipboard?.writeText(b.dataset.copiar).then(() => toast('Lista copiada'), () => toast('Não deu para copiar')); return; }
    if (b.dataset.dia != null) { diaSel = +b.dataset.dia; return draw(); }
    if (b.dataset.partilha != null) { (async () => {
      const t = [...P.treino.dias.map((x) => ({ nome: x.nome, ex: x.ex })), ...st.meus].map((x) => ({ nome: x.nome, ex: x.ex.map(({ n, s, r, d, tipo }) => ({ n, s, r, d, tipo })) }));
      const url = location.origin + location.pathname + '?treinos=' + await Partilha.fecha({ de: primeiro, t }), txt = `Meus treinos no Rizer Fit (${t.map((x) => x.nome.split('·')[0].trim()).join(', ')}). Abra para ver e copiar:`;
      if (navigator.share) { try { await navigator.share({ title: 'Meus treinos', text: txt, url }); return; } catch (er) { if (er?.name === 'AbortError') return; } }
      navigator.clipboard?.writeText(url).catch(() => {}); open('https://wa.me/?text=' + encodeURIComponent(txt + ' ' + url), '_blank', 'noopener'); toast('Link copiado');
    })(); return; }
    if (b.dataset.salvameu != null && st.fimVer?.def) {
      const t = st.fimVer, novo = t.meu == null;
      if (PROPRIO && novo) { const nome = (prompt('Nome do treino (ex.: Superior)', 'Treino livre') || '').trim().slice(0, 40); if (!nome) return; P.treino.dias.push({ nome: `${String.fromCharCode(65 + P.treino.dias.length)} · ${nome}`, ex: t.def }); temTreino = true; delete t.def; save(); draw(); return toast(`“${nome}” entrou nos seus treinos`); }
      if (novo && st.meus.length >= 12) return toast('Você já tem 12 treinos seus. Apague um para salvar outro.');
      const nome = novo ? (prompt('Nome do treino (ex.: Academia nova · Superior)', `Meu treino ${st.meus.length + 1}`) || '').trim().slice(0, 40) : st.meus[t.meu].nome;
      if (!nome) return;
      if (novo) st.meus.push({ nome, ex: t.def }); else st.meus[t.meu] = { nome, ex: t.def };
      delete t.def; salvaMeus(); draw(); return toast(novo ? `“${nome}” salvo. Ele aparece junto dos seus treinos.` : `“${nome}” atualizado`);
    }
    if (b.dataset.meuapaga != null) { const i = +b.dataset.meuapaga, m = st.meus[i]; if (!m || !confirm(`Apagar “${m.nome}”? O histórico dos treinos feitos continua.`)) return; st.meus.splice(i, 1); diaSel = null; salvaMeus(); draw(); return toast('Treino apagado'); }
    if (b.dataset.outro != null) { const o = $('outro'); o.hidden = !o.hidden; return; }
    if (b.dataset.ativ != null) { app.querySelectorAll('[data-ativ]').forEach((x) => x.setAttribute('aria-pressed', x === b)); return; }
    if (b.dataset.ativok != null) {
      const min = Math.round(+$('atMin').value), n = ATIV[+(app.querySelector('[data-ativ][aria-pressed="true"]')?.dataset.ativ || 0)][0];
      if (!(min >= 1 && min <= 600)) return toast('Digite os minutos (1 a 600)');
      const t = { nome: `${n} · ${min} min`, data: Date.now(), ms: min * 60e3, feitas: 0, total: 0, vol: 0, prs: [], ex: [], motivos: [], estrelas: 0, ativ: 1 };
      st.treinos = [t, ...st.treinos].slice(0, 300); envia('treino', paraNuvem(t)); save(); draw(); confete(); return toast(ligado() ? `${n} registrado e enviado para a equipe` : `${n} registrado`);
    }
    if (b.dataset.livre != null) { st.sess = { dia: -1, nome: 'Treino livre', ini: Date.now(), sets: {}, exT: {}, atual: 0, pulados: [], notas: {}, extra: [] }; save(); draw(); setTimeout(() => $('axN')?.focus(), 50); return; }
    if (b.dataset.addex != null) { $('addEx').hidden = false; b.hidden = true; $('axN').focus(); return; }
    if (b.dataset.axok != null && st.sess) {
      const n = $('axN').value.trim().slice(0, 80), sr = Math.round(+$('axS').value), r = Math.round(+$('axR').value), d = Math.round(+$('axD').value);
      if (!n) return toast('Escreva o nome do exercício');
      if (!(sr >= 1 && sr <= 12) || !(r >= 1 && r <= 100) || !(d >= 0 && d <= 600)) return toast('Confira séries (1–12), repetições (1–100) e descanso');
      const c = doCatalogo(n), nome = c && norm(c.n) === norm(n) ? c.n : n;
      (st.sess.extra ||= []).push({ n: nome, s: sr, r, d, tipo: 'reps', extra: 1 });
      irPara(diaDe(st.sess.dia).ex.length - 1); save(); draw(); return toast(`${nome} adicionado a este treino`);
    }
    if (b.id === 'ini') { st.sess = { dia: diaSel ?? proxDia(), ini: Date.now(), sets: {}, exT: {}, atual: 0, pulados: [], notas: {} }; irPara(0); return draw(); }
    if (b.id === 'fimOk') { st.fimVer = null; save(); tab = 'hoje'; scrollTo(0, 0); return draw(); }
    if (b.dataset.ir != null) { irPara(+b.dataset.ir); return draw(); }
    if (b.dataset.pular != null) { const xi = +b.dataset.pular; st.sess.pulados.push(xi); st.sess.exT[xi].fim = Date.now(); fechaExercicio(xi); save(); return draw(); }
    if (b.dataset.done != null) {
      const xi = +b.dataset.x, si = +b.dataset.s, x = diaDe(st.sess.dia).ex[xi], tempo = x.tipo === 'tempo';
      const row = b.closest('tr'), get = (f) => row.querySelector(`[data-f="${f}"]`)?.value.replace(',', '.') ?? '';
      const arr = (st.sess.sets[xi] ||= []), feito = !arr[si]?.feito;
      arr[si] = { kg: get('kg'), reps: get('reps'), tipo: x.tipo, feito }; if (feito) Sons.serie();
      if (feito && bateu(arr[si], st.hist[x.n], tempo)) { arr[si].pr = true; toast(tempo ? 'Recorde de tempo!' : 'Recorde de carga!'); }
      save();
      if (feito && feitasDe(xi) >= x.s) { fechaExercicio(xi); save(); draw(); return; }
      draw();
      if (feito) { app.querySelector(`[data-x="${xi}"][data-s="${si}"][data-done]`)?.classList.add('pop'); if (x.d > 0) descanso(x.d); }
      return;
    }
    if (b.id === 'fim') {
      const s = st.sess, D = diaDe(s.dia), feitas = Object.values(s.sets).flat().filter((v) => v?.feito).length, total = D.ex.reduce((t, x) => t + x.s, 0);
      if (!D.ex.length) { if (confirm('Nenhum exercício adicionado. Cancelar o treino livre?')) { st.sess = null; save(); draw(); } return; }
      if (feitas < total && !confirm(`Faltam ${total - feitas} séries. Finalizar mesmo assim?`)) return;
      s.pedeSens = true; save(); draw(); $('sensBox')?.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' }); return;
    }
    if (b.dataset.feedf) { feedF = b.dataset.feedf; feedLim = 8; return draw(); }
    if (b.dataset.feedmais != null) { feedLim += 10; return draw(); }
    if (b.dataset.exev) { exEvol(b.dataset.exev); return; }
    if (b.dataset.sens != null && st.sess) {
      const sens = +b.dataset.sens, s = st.sess, D = diaDe(s.dia), todas = Object.values(s.sets).flat().filter(Boolean);
      const feitas = todas.filter((v) => v.feito).length, total = D.ex.reduce((t, x) => t + x.s, 0);
      const prs = [];
      D.ex.forEach((x, xi) => { const ok = (s.sets[xi] || []).filter((v) => v?.feito); if (!ok.length) return;
        const m = ok.reduce((a, v) => (+v.kg * +v.reps > +a.kg * +a.reps || +v.reps > +a.reps ? v : a));
        if (ok.some((v) => v.pr)) prs.push(x.n);
        if (!st.hist[x.n] || bateu(m, st.hist[x.n], x.tipo === 'tempo')) st.hist[x.n] = { kg: m.kg, reps: m.reps };
        st.evol[x.n] = [...(st.evol[x.n] || []), { kg: m.kg, reps: m.reps }].slice(-8); });
      const ant = st.treinos.find((x) => x.nome === D.nome);
      const t = { nome: D.nome, data: Date.now(), ms: Date.now() - s.ini, feitas, total, vol: Fit.volume(todas), prs,
        ex: D.ex.map((x, xi) => { const ok = (s.sets[xi] || []).filter((v) => v?.feito); return { n: x.n, ms: feitasDe(xi) ? (s.exT[xi].fim || Date.now()) - s.exT[xi].ini : 0, parcial: feitasDe(xi) && feitasDe(xi) < x.s ? `${feitasDe(xi)}/${x.s}` : '', nota: s.notas?.[xi] || '', s: ok.map((v) => [Math.round((+v.kg || 0) * 10) / 10, Math.round(+v.reps || 0)]), ...(ok.some((v) => v.pr) ? { pr: 1 } : {}), ...(x.tipo === 'tempo' ? { tempo: 1 } : {}) }; }), ...(sens ? { sens } : {}) };
      Object.assign(t, avalia(t, ant)); if (s.dia === -1) t.livre = 1;
      if (s.dia === -1 || (s.dia <= -2 && s.extra?.length)) t.def = D.ex.map(({ n, s: se, r, d, tipo }) => ({ n, s: se, r, d, tipo: tipo || 'reps' })); // para salvar como treino dele
      if (s.dia <= -2) t.meu = -2 - s.dia;
      st.treinos = [t, ...st.treinos].slice(0, 300); st.fimVer = t; Sons.treino();
      envia('treino', paraNuvem(t));
      if (s.dia >= 0) st.ultimoDia = s.dia; st.sess = null; clearInterval(restTimer); $('rest').hidden = true; save();
      draw(); scrollTo(0, 0); confete();
    }
  });
  app.addEventListener('change', (ev) => {
    if (ev.target.dataset.ocultapeso != null) { st.ocultaPeso = ev.target.checked; save(); draw(); return; }
    const i = ev.target; if (!st.sess) return;
    if (i.dataset.nota != null) { (st.sess.notas ||= {})[i.dataset.nota] = i.value.trim(); return save(); }
    if (!i.dataset.f) return;
    const arr = (st.sess.sets[i.dataset.x] ||= []), v = (arr[i.dataset.s] ||= {});
    v[i.dataset.f] = i.value.replace(',', '.'); save();
  });
  // demonstração sem login: quem já tem plano entra com o e-mail
  if (au && !tk && !token) {
    app.insertAdjacentHTML('beforebegin', `<div class="entrar-aluno" id="entrarAluno"><span><b>Já tem um plano?</b><small>Entre com o e-mail que você passou ao seu profissional.</small></span><button type="button" data-entrar-abre>Entrar</button>
      <form id="entrarForm" hidden><input id="entrarEmail" type="email" inputmode="email" autocomplete="email" placeholder="seu@email.com" required><button type="submit">Receber link</button><small id="entrarMsg"></small></form></div>`);
    const caixa = $('entrarAluno');
    caixa.querySelector('[data-entrar-abre]').onclick = (ev) => { ev.currentTarget.hidden = true; $('entrarForm').hidden = false; $('entrarEmail').focus(); };
    if (new URLSearchParams(location.search).has('entrar')) caixa.querySelector('[data-entrar-abre]').click(); // veio da tela de entrada: já abre o e-mail
    $('entrarForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const em = $('entrarEmail').value.trim().toLowerCase(), msg = $('entrarMsg'), bt = ev.target.querySelector('button');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { msg.textContent = 'Confira o e-mail.'; return; }
      bt.disabled = true; msg.textContent = 'Enviando…';
      const { error } = await au.auth.signInWithOtp({ email: em, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
      bt.disabled = false;
      msg.textContent = error ? (/rate|limit|seconds/i.test(error.message) ? 'Muitos pedidos em pouco tempo. Tente de novo em alguns minutos.' : 'Não deu para enviar agora. Tente de novo.') : `Pronto! Abra o e-mail que mandamos para ${em} e toque no link (olhe o spam também).`;
    };
  }
  draw();
  manda(); buscaMsgs();
})();
