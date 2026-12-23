/* Painel do profissional (versão grátis): alunos salvos neste navegador; o plano vira um link.
   Tela inicial (resumo + alunos) e assistente em 3 passos: 1 Aluno · 2 Plano · 3 Enviar. */
(() => {
  const F = window.FIT, $ = (id) => document.getElementById(id), e = Fit.esc;
  Fit.tema(); Fit.dock('painel');
  $('titulo').textContent = `Painel · ${F.marca}`;

  const KEY = 'rf-painel';
  const base = new URL('aluno.html', location.href).href;
  const hoje = () => new Date().toLocaleDateString('sv');
  const dataBR = (d) => new Date(d + 'T12:00').toLocaleDateString('pt-BR');
  const diasPara = (d) => Math.ceil((new Date(d + 'T23:59') - new Date()) / 864e5);
  const num = (v) => { const x = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(x) ? x : 0; };
  const toast = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 1900); };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // ---------- dados ----------
  let alunos = [];
  try { alunos = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { alunos = []; }
  let chaveLocal = KEY, sincroniza = () => {}; // com login, chaveLocal vira o cache da nuvem e sincroniza() sobe as mudanças
  const save = () => { localStorage.setItem(chaveLocal, JSON.stringify(alunos)); sincroniza(); };
  const novoId = () => crypto.randomUUID();
  // com login, o link leva o código do aluno (?t=) para o app buscar o plano mais novo; o plano continua depois do # para abrir sem internet
  const linkDe = (token, hash) => conta && token ? `${base}?t=${token}` : `${base}#${hash}`; // com conta o plano vem da nuvem: link curto

  // versão antiga guardava o plano contratado em "plano" (texto) e a dieta/treino em texto: recupera do link
  async function migrar() {
    let mudou = false;
    for (const a of alunos) {
      if (typeof a.plano === 'string' || !a.contrato) {
        a.contrato = typeof a.plano === 'string' ? a.plano : 'combo:mensal';
        let p = null;
        try { if (a.link?.includes('#')) p = await Fit.decode(a.link.split('#')[1]); } catch { p = null; }
        a.plano = p || { v: 1, nome: a.nome, ate: a.ate, obs: a.obs || '' };
        delete a.dieta; delete a.treino; delete a.agua; delete a.obs;
        mudou = true;
      }
      a.id ||= Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }
    if (mudou) save();
  }

  const tipoDe = (contrato) => (contrato || '').split(':')[0];
  const temDieta = (c) => tipoDe(c) !== 'treino';
  const temTreino = (c) => tipoDe(c) !== 'dieta';
  const precoMes = (c) => { const [k, pk, v] = String(c || '').split(':'); return v != null && v !== '' && Number.isFinite(+v) ? +v : F.planos[k]?.[pk] || 0; };
  const baseContrato = (c) => String(c || 'combo:mensal').split(':').slice(0, 2).join(':'), valorProprio = (c) => String(c || '').split(':')[2];
  const semCobranca = (c) => valorProprio(c) === '0';
  const nomeContrato = (c) => { const [k, pk] = String(c || '').split(':'); return semCobranca(c) ? `${F.planos[k]?.nome || ''} · sem cobrança` : `${F.planos[k]?.nome || ''} · ${F.periodos[pk]?.nome || ''}`; };

  function status(a) {
    if (semCobranca(a.contrato)) return ['ok', 'Sem cobrança'];
    if (a.status === 'pix') return ['pix', 'Aguardando Pix'];
    const d = diasPara(a.ate);
    return d < 0 ? ['venc', 'Vencido'] : d <= 7 ? ['quase', d === 0 ? 'Vence hoje' : `Vence em ${d}d`] : ['ok', 'Ativo'];
  }

  // ---------- painel: Início · Alunos · Avisos · Financeiro + ficha do aluno ----------
  const VISTO = 'rf-painel-visto', ABAS = ['inicio', 'alunos', 'avisos', 'financeiro'];
  const TIT = { inicio: '', alunos: 'Alunos', avisos: 'Avisos', financeiro: 'Financeiro' };
  const temaAtual = () => localStorage.getItem('rf-tema') || 'claro';
  const aplicaTema = () => {
    const c = temaAtual() === 'claro';
    document.documentElement.classList.toggle('claro', c);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', c ? '#F3F5F9' : '#0B0D0F');
    $('tema').innerHTML = Fit.emo(c ? 'lua' : 'sol');
  };
  aplicaTema();
  $('hojeTxt').textContent = (() => { const t = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); })();

  let saidas = [];
  let aba = 'inicio', filtro = 'todos', busca = '', fichaId = null, fsub = 'resumo';
  const porId = (id) => alunos.find((a) => a.id === id);
  const primeiro = (a) => a.nome.trim().split(/\s+/)[0];
  const iniciais = (n) => n.trim().split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const CORES = ['#2340F5', '#EF3B3B', '#FF8A00', '#10B981', '#8B5CF6', '#0EA5E9', '#E11D48'];
  const corDe = (t) => CORES[[...t].reduce((n, c) => n + c.charCodeAt(0), 0) % CORES.length];
  const avatar = (a, cls = '') => (a.fotoAluno || a.foto ? `<span class="av ${cls}"><img src="${a.fotoAluno || a.foto}" alt=""></span>` : `<span class="av ${cls}" style="--av:${corDe(a.nome)}">${e(iniciais(a.nome))}</span>`);
  const meses = (c) => F.periodos[(c || '').split(':')[1]]?.meses || 1;
  const valorPlano = (c) => precoMes(c) * meses(c);
  const treinos = (a) => (a.ev || []).filter((x) => x.t === 'treino');
  const ultimoTreino = (a) => treinos(a).reduce((m, x) => Math.max(m, x.d), 0);
  const diaKey = (t) => new Date(t).toLocaleDateString('sv');
  const quando = (t) => { const d = Math.round((new Date(hoje() + 'T12:00') - new Date(diaKey(t) + 'T12:00')) / 864e5); return d <= 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`; };
  const horaDe = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const quandoCurto = (t) => (quando(t) === 'hoje' ? horaDe(t) : quando(t));
  const ativo = (a) => ['ok', 'quase'].includes(status(a)[0]);
  const mesKey = (d) => d.slice(0, 7);
  const nomeMes = (k, f = 'long') => new Date(k + '-15T12:00').toLocaleDateString('pt-BR', { month: f }).replace('.', '');
  const estrelas = (n) => `<span class="stars" role="img" aria-label="${n} de 5 estrelas">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;
  const pendFb = (a) => { const l = a.fb || []; return l.length && l[l.length - 1].de === 'aluno'; };
  const foneWa = (f) => (f.length === 10 || f.length === 11 ? '55' + f : f);
  const zap = (a, msg) => { if (!a.fone) return toast('Coloque o WhatsApp do aluno em Editar dados'); Fit.abreWa(Fit.wa(foneWa(a.fone), msg)); };
  const virgula = (n, c = 1) => Number(n).toFixed(c).replace('.', ',');

  // tudo o que os alunos fizeram (treino, refeição fora do plano, peso) + feedbacks, do mais novo ao mais velho
  function eventos(so) {
    const l = [];
    (so ? [so] : alunos).forEach((a) => {
      (a.ev || []).forEach((x) => l.push({ ...x, a }));
      (a.fb || []).filter((m) => m.de === 'aluno').forEach((m) => l.push({ t: 'feedback', d: m.d, txt: m.txt, a }));
    });
    return l.sort((x, y) => y.d - x.d);
  }
  const novos = () => { const v = +localStorage.getItem(VISTO) || 0; return eventos().filter((x) => x.d > v).length; };
  const EVT = {
    treino: (x) => [`${x.ativ ? 'fez' : x.livre ? 'fez treino livre:' : 'treinou'} <b>${e(x.nome)}</b>`, `${estrelas(x.estrelas || 0)} <span class="num">${x.total ? `${x.feitas}/${x.total} séries · ` : ''}${Math.round(x.ms / 6e4)} min${x.pr ? ` · recorde em ${e(x.pr)}` : ''}</span>`, 'progresso'],
    feedback: (x) => ['mandou um feedback', `“${e(x.txt)}”`, 'feedback'],
    fora: (x) => ['comeu fora do plano', `${e(x.txt)}${x.kcal ? ` · <span class="num">${x.kcal} kcal</span>` : ''}`, 'resumo'],
    peso: (x) => [x.kg ? 'registrou o peso' : 'registrou medidas', `<span class="num">${medTxt(x)}</span>`, 'progresso'],
    anamnese: () => ['respondeu a anamnese', 'Veja as respostas na ficha e monte o plano', 'ficha'],
    pedido: () => ['pediu para começar pelo seu link', 'Aceite ou recuse na ficha', 'resumo'],
    acesso: () => ['salvou o acesso com e-mail', 'O link antigo dele parou de abrir o plano', 'resumo'],
    dieta100: (x) => ['fechou <b>100% da dieta</b>', `Todas as refeições${x.ref ? ` (<span class="num">${x.ref}</span>)` : ''} e a água do dia`, 'resumo']
  };
  const evItem = (x, novo) => { if (!EVT[x.t]) return ''; const [t, sub, alvo] = EVT[x.t](x); return `<button class="ev ev--${x.t}${novo ? ' is-new' : ''}" type="button" data-ficha="${x.a.id}" data-sub="${alvo}">${avatar(x.a, 'av--sm')}<span class="ev__t"><span><b>${e(primeiro(x.a))}</b> ${t}</span><small>${sub}</small></span><time>${quandoCurto(x.d)}</time></button>`; };

  // o que precisa de ação: pagamento, vencimento, feedback sem resposta, aluno sumido
  function pendencias() {
    const l = [];
    alunos.forEach((a) => {
      if (a.plano?.eu) return; // o plano da própria pessoa não tem cobrança
      if (a.sit === 'pedido') { l.push({ a, k: 'pedido', txt: 'Pedido novo pelo seu link' }); return; } // ainda não aceito: sem cobrança nem "sumiu"
      const [k, txt] = status(a);
      if (k === 'pix') l.push({ a, k, txt: `Aguardando Pix · ${Fit.brl(valorPlano(a.contrato))}` });
      else if (k === 'venc') l.push({ a, k, txt: `Plano venceu em ${dataBR(a.ate)}` });
      else if (k === 'quase') l.push({ a, k, txt: `${txt} · renovação de ${Fit.brl(valorPlano(a.contrato))}` });
      if (pendFb(a)) l.push({ a, k: 'fb', txt: 'Feedback esperando sua resposta' });
      if (a.sit === 'convite' && a.anam?.respondida) l.push({ a, k: 'anam', txt: 'Respondeu a anamnese · montar e liberar o plano' });
      const u = ultimoTreino(a);
      if (k !== 'venc' && temTreino(a.contrato) && u && Date.now() - u > 6 * 864e5) l.push({ a, k: 'sumiu', txt: `Sem treinar ${quando(u)}` });
    });
    const ordem = { pedido: -2, anam: -1, fb: 0, pix: 1, quase: 2, venc: 3, sumiu: 4 };
    return l.sort((x, y) => ordem[x.k] - ordem[y.k]);
  }
  const pendItem = (p) => {
    const b = ['pix', 'venc', 'quase'].includes(p.k) ? `<button class="pd__b" type="button" data-pago="${p.a.id}">${p.k === 'pix' ? 'Recebi' : 'Renovar'}</button>`
      : p.k === 'fb' ? `<button class="pd__b" type="button" data-ficha="${p.a.id}" data-sub="feedback">Responder</button>`
      : p.k === 'pedido' || p.k === 'anam' ? `<button class="pd__b" type="button" data-ficha="${p.a.id}" data-sub="${p.k === 'anam' ? 'ficha' : 'resumo'}">Ver</button>`
      : `<button class="pd__b" type="button" data-chamar="${p.a.id}">Chamar</button>`;
    return `<div class="pd pd--${p.k}">${avatar(p.a, 'av--sm')}<button class="pd__t" type="button" data-ficha="${p.a.id}" data-sub="${p.k === 'fb' ? 'feedback' : 'resumo'}"><b>${e(p.a.nome)}</b><small>${p.txt}</small></button>${b}</div>`;
  };
  const pagsDe = () => alunos.flatMap((a) => (a.pags || []).map((p) => ({ ...p, a }))).sort((x, y) => y.d.localeCompare(x.d));
  const cobra = (a) => !a.plano?.eu && a.sit !== 'pedido' && !semCobranca(a.contrato); // próprio plano e pedido ainda não aceito ficam fora das contas

  // ---- evolução: tudo calculado dos dados salvos (pagamentos, status e registros do aluno), nada estimado
  const ultimosMeses = (n) => Array.from({ length: n }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (n - 1) + i); return d.toLocaleDateString('sv').slice(0, 7); });
  const idxMes = (k) => +k.slice(0, 4) * 12 + +k.slice(5, 7);
  const entrouNoMes = (k) => pagsDe().filter((p) => mesKey(p.d) === k).reduce((t, p) => t + p.v, 0);
  // ativo no mês: no mês de hoje, plano em dia; nos meses antes, um pagamento cobria aquele mês (pago no mês ou dentro do período do plano)
  const ativoNoMes = (a, k) => {
    if (!cobra(a)) return false;
    if (k === mesKey(hoje())) return ativo(a);
    const m = meses(a.contrato), alvo = idxMes(k);
    return (a.pags || []).some((p) => { const ini = idxMes(mesKey(p.d)); return alvo >= ini && alvo < ini + m; });
  };
  const ativosNoMes = (k) => alunos.filter((a) => ativoNoMes(a, k)).length;
  // seta + percentual em relação ao mês anterior (sem mês anterior não tem comparação)
  const variacao = (agora, antes, mesAntes, dinheiro) => {
    if (!antes && !agora) return '';
    if (!antes) return `<span class="vr vr--novo">novo · sem ${dinheiro ? 'entrada' : 'alunos'} em ${mesAntes}</span>`;
    const dif = agora - antes, pct = Math.round((dif / antes) * 100);
    if (!dif) return `<span class="vr vr--igual">= igual a ${mesAntes}</span>`;
    const quanto = dinheiro ? Fit.brl(Math.abs(dif)) : `${Math.abs(dif)} ${Math.abs(dif) === 1 ? 'aluno' : 'alunos'}`;
    return `<span class="vr vr--${dif > 0 ? 'sobe' : 'desce'}" aria-label="${dif > 0 ? 'mais' : 'menos'} que em ${mesAntes}"><i aria-hidden="true">${dif > 0 ? '▲' : '▼'}</i> ${dif > 0 ? '+' : '−'}${Math.abs(pct)}% <small>${dif > 0 ? '+' : '−'}${quanto} vs ${mesAntes}</small></span>`;
  };
  const curto = (v) => (v >= 1000 ? virgula(v / 1000).replace(',0', '') + ' mil' : String(Math.round(v)));
  // gráfico de barras dos últimos meses (o mês de hoje em destaque)
  const barras = (ms, vals, fmt, cls) => { const mx = Math.max(1, ...vals), mk = mesKey(hoje());
    return `<div class="mbars ${cls || ''}" role="img" aria-label="${ms.map((k, i) => `${nomeMes(k)}: ${fmt(vals[i])}`).join(', ')}">${ms.map((k, i) => `<span class="${k === mk ? 'is-now' : ''}"><em class="num">${vals[i] ? fmt(vals[i]) : ''}</em><i style="--h:${(vals[i] / mx) * 100}%;--d:${i * 0.06}s"></i><small>${nomeMes(k, 'short')}</small></span>`).join('')}</div>`; };

  // ---- Início
  // passo a passo do primeiro uso (some quando a conta já tem aluno)
  function guia() {
    if (!conta || alunos.length) return '';
    const ok1 = !!perfil?.whatsapp, ok2 = podeAvisar() && Notification.permission === 'granted';
    const p = (ok, n, t, d, bt) => `<li class="${ok ? 'is-ok' : ''}"><i>${ok ? '✓' : n}</i><span><b>${t}</b><small>${d}</small></span>${bt && !ok ? bt : ''}</li>`;
    return `<section class="guia"><h2>Comece em 4 passos</h2><ol>
      ${p(ok1, 1, 'Seu nome e WhatsApp', 'O aluno vê seu nome no app, e os botões de WhatsApp dele vão para você.', '<button type="button" data-guia>Preencher</button>')}
      ${p(ok2, 2, 'Avisos no celular', ehIphone && !instalado ? 'No iPhone: Compartilhar → Adicionar à Tela de Início. Abra pelo ícone e ligue os avisos.' : 'Cada treino, peso e mensagem do aluno chega como notificação.', '<button type="button" data-guia>Ligar</button>')}
      ${p(false, 3, 'Cadastre o aluno', 'Nome, WhatsApp, dieta e treino. Leva 2 minutos.', '<button type="button" data-novo>Cadastrar</button>')}
      ${p(false, 4, 'Ele aceita no app', 'Cadastrou com e-mail? O pedido aparece no app do aluno e ele toca em Aceitar. Sem e-mail, toque em Mandar acesso na ficha.', '')}
    </ol></section>`;
  }
  function avisoPerfil() {
    if (!conta || !alunos.length || (perfil?.whatsapp && perfil.marca !== 'Equipe Pulso')) return '';
    return `<div class="aviso-perfil"><span><b>Seus alunos ainda veem "${e(perfil?.marca || F.marca)}"</b><small>Coloque seu nome e WhatsApp para o app deles mostrar você.</small></span><button type="button" data-guia>Preencher</button></div>`;
  }
  // dia 100%: todas as refeições do plano marcadas e água na meta (mesmo critério do servidor, dia_100)
  const fechouDieta = (a, dia) => { const x = (a.dias || []).find((y) => y.dia === dia), ref = +x?.ref || 0, meta = +x?.meta || 0;
    return !!x && ref > 0 && new Set((x.comi || []).map(Number).filter((i) => i >= 0 && i < ref)).size >= ref && (meta <= 0 || (+x.agua || 0) >= meta); };
  const ultimos7 = () => Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString('sv'));
  const emAcompanhamento = (a) => cobra(a) && (a.sit || 'ativo') === 'ativo';
  const aReceber = () => alunos.filter((a) => cobra(a) && ['pix', 'quase', 'venc'].includes(status(a)[0]));
  // rosto com selo (ex.: 4x na semana); "apagado" para quem ainda não treinou
  const rosto = (a, selo, sub, apagado) => `<button type="button" class="${apagado ? 'is-off' : ''}" data-ficha="${a.id}" data-sub="${sub}">${avatar(a, 'av--lg')}${selo ? `<i class="num">${selo}</i>` : ''}<small>${e(primeiro(a))}</small></button>`;

  // semana: quem treinou e quem não treinou, quem fechou 100% da dieta (critério do servidor, dia_100)
  function semanaHtml(hj) {
    const sem = ultimos7();
    const comTreino = alunos.filter((a) => emAcompanhamento(a) && ativo(a) && temTreino(a.contrato));
    const vezes = (a) => new Set(treinos(a).map((x) => diaKey(x.d)).filter((d) => sem.includes(d))).size;
    const foram = comTreino.filter((a) => vezes(a)).sort((x, y) => vezes(y) - vezes(x)), faltam = comTreino.filter((a) => !vezes(a));
    const comDieta = alunos.filter((a) => emAcompanhamento(a) && temDieta(a.contrato));
    const dias100 = (a) => sem.filter((d) => fechouDieta(a, d)).length;
    const d100 = comDieta.filter((a) => dias100(a)).sort((x, y) => dias100(y) - dias100(x)), hoje100 = comDieta.filter((a) => fechouDieta(a, hj)).length;
    if (!comTreino.length && !comDieta.length) return '';
    const treino = comTreino.length ? `<div class="sm__b">
        <div class="sm__h"><h3>Treino</h3><b class="num">${foram.length}<small>/${comTreino.length}</small></b></div>
        <div class="sm__bar" role="img" aria-label="${foram.length} de ${comTreino.length} treinaram"><i style="--p:${(foram.length / comTreino.length) * 100}%"></i></div>
        ${foram.length ? `<p class="sm__l">Treinaram</p><div class="faces">${foram.map((a) => rosto(a, `${vezes(a)}x`, 'progresso')).join('')}</div>` : ''}
        ${faltam.length ? `<p class="sm__l">Não treinaram</p><div class="faces">${faltam.map((a) => rosto(a, '', 'resumo', true)).join('')}</div>` : '<p class="help">Todos os alunos com treino treinaram nesta semana.</p>'}
      </div>` : '';
    const dieta = comDieta.length ? `<div class="sm__b">
        <div class="sm__h"><h3>Dieta 100%</h3><b class="num">${d100.length}<small>/${comDieta.length}</small></b></div>
        <div class="sm__bar sm__bar--d" role="img" aria-label="${d100.length} de ${comDieta.length} fecharam a dieta pelo menos um dia"><i style="--p:${(d100.length / comDieta.length) * 100}%"></i></div>
        ${d100.length ? `<div class="faces">${d100.map((a) => rosto(a, `${dias100(a)}d`, 'resumo')).join('')}</div><p class="help">${hoje100 ? `${hoje100} ${hoje100 > 1 ? 'fecharam' : 'fechou'} hoje. ` : ''}O número é quantos dias da semana a pessoa marcou todas as refeições e a água.</p>`
          : '<p class="vz">Ninguém fechou 100% da dieta nesta semana ainda. Conta quando o aluno marca todas as refeições e a água no app.</p>'}
      </div>` : '';
    return `<section class="sec card2 sm"><div class="sec__h"><h2>Últimos 7 dias</h2><small>${dataBR(sem[0]).slice(0, 5)} a ${dataBR(sem[6]).slice(0, 5)}</small></div><div class="sm__g">${treino}${dieta}</div></section>`;
  }

  // dinheiro do mês: o que entrou (verde, grande) e, à parte, o que falta receber
  function heroHtml(mk, mAnt, link = true) {
    const fat = entrouNoMes(mk), antes = entrouNoMes(mAnt), rec = aReceber(), falta = rec.reduce((t, a) => t + valorPlano(a.contrato), 0);
    const recorr = alunos.filter((a) => ativo(a) && cobra(a)).reduce((t, a) => t + precoMes(a.contrato), 0);
    return `<${link ? 'button type="button" data-aba="financeiro"' : 'div'} class="hero">
        <small class="hero__k">Entrou em ${nomeMes(mk)}</small>
        <b class="hero__v num">${Fit.brl(fat)}</b>
        ${variacao(fat, antes, nomeMes(mAnt), true) || '<span class="vr vr--novo">Os pagamentos que você marca como recebidos aparecem aqui</span>'}
        <span class="hero__row">
          <span class="hero__c hero__c--falta"><small>Falta receber</small><b class="num">${Fit.brl(falta)}</b><em>${rec.length ? `${rec.length} ${rec.length > 1 ? 'alunos' : 'aluno'}` : 'nada pendente'}</em></span>
          <span class="hero__c"><small>Recorrente por mês</small><b class="num">${Fit.brl(recorr)}</b><em>planos ativos</em></span>
        </span>
      </${link ? 'button' : 'div'}>`;
  }

  // evolução: alunos ativos e faturamento nos últimos 6 meses
  function evolucaoHtml(ms) {
    const at = ms.map(ativosNoMes), fat = ms.map(entrouNoMes);
    const vazioA = !at.some(Boolean), vazioF = !fat.some(Boolean);
    return `<section class="sec card2 evo"><div class="sec__h"><h2>Evolução</h2><small>últimos 6 meses</small></div>
      <div class="evo__g">
        <div><h3>Alunos ativos</h3>${vazioA ? '<p class="vz">O gráfico aparece quando tiver aluno com plano pago.</p>' : barras(ms, at, String, 'mbars--al')}</div>
        <div><h3>Faturamento</h3>${vazioF ? '<p class="vz">O gráfico aparece quando você marcar o primeiro pagamento.</p>' : barras(ms, fat, curto, 'mbars--fat')}</div>
      </div>
      <p class="help">Ativo no mês = aluno com plano pago naquele mês. Faturamento = pagamentos marcados como recebidos.</p></section>`;
  }

  // atalho: o profissional também treina e faz dieta no mesmo app
  function meuAtalho() {
    const m = meuPlano();
    return `<div class="eu"><span class="eu__ic">${Fit.emo('halter')}</span><span class="eu__t"><b>Seu treino e sua dieta</b><small>${m ? 'Registre seus treinos e refeições no mesmo app dos seus alunos.' : 'Monte um plano para você e registre no mesmo app dos seus alunos.'}</small></span>
      ${m?.link ? `<a class="eu__b" href="${e(m.link)}" target="_blank" rel="noopener">Abrir</a>` : '<button class="eu__b" type="button" data-novoeu>Montar</button>'}</div>`;
  }

  // topo: negócio aberto (troca quando tem mais de um), sair da conta ou entrar
  function barraConta() {
    const atual = contas.find((c) => c.id === conta), nome = atual?.marca || perfil?.marca || (F.demo ? 'Demonstração' : F.marca), varios = contas.length > 1;
    const neg = `<span class="cbar__av" style="--av:${corDe(nome)}">${e(iniciais(nome) || 'R')}</span><span class="cbar__t"><small>${varios ? `Negócio · ${contas.length} contas` : conta ? 'Seu negócio' : 'Modo'}</small><b>${e(nome)}</b></span>${varios ? '<span class="cbar__tr">Trocar ▾</span>' : ''}`;
    return `<div class="cbar">${varios ? `<button class="cbar__neg" type="button" data-negocios aria-label="Trocar de negócio. Aberto: ${e(nome)}">${neg}</button>` : `<span class="cbar__neg">${neg}</span>`}
      ${conta ? '<button class="cbar__x" type="button" data-sairconta>Sair</button>' : '<button class="cbar__x cbar__x--in" type="button" data-guia>Entrar</button>'}</div>`;
  }

  function vInicio() {
    const hj = hoje(), mk = mesKey(hj), ms = ultimosMeses(6), mAnt = ms[4];
    const treinaram = alunos.filter((a) => treinos(a).some((x) => diaKey(x.d) === hj));
    const pend = pendencias(), h = new Date().getHours(), ev = eventos();
    const quase = alunos.filter((a) => cobra(a) && status(a)[0] === 'quase').length;
    const atv = ativosNoMes(mk), atvAntes = ativosNoMes(mAnt), total = alunos.filter(cobra).length;
    const comTreino = alunos.filter((a) => emAcompanhamento(a) && ativo(a) && temTreino(a.contrato));
    const ola = h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    const quem = perfil?.marca && perfil.marca !== 'Equipe Pulso' ? `, ${e(perfil.marca.split(/\s+/)[0])}` : '';
    const card = (t, v, extra, dest, filt) => `<button class="kp__i" type="button" data-aba="${dest}"${filt ? ` data-filtro="${filt}"` : ''}><small>${t}</small><b class="num">${v}</b>${extra}</button>`;
    return `${barraConta()}${guia()}${avisoPerfil()}
      <div class="hi"><h1>${ola}${quem}</h1><p>${treinaram.length ? `${treinaram.length} ${treinaram.length > 1 ? 'alunos treinaram' : 'aluno treinou'} hoje. ` : 'Ninguém treinou ainda hoje. '}${pend.length ? `${pend.length} ${pend.length > 1 ? 'coisas precisam' : 'coisa precisa'} de você.` : 'Tudo em dia.'}</p></div>
      <div class="ini">
        <div class="ini__a">
          ${heroHtml(mk, mAnt)}
          <div class="kp kp--ini">
            ${card('Alunos ativos', atv, variacao(atv, atvAntes, nomeMes(mAnt)) || `<span>de ${total} no total</span>`, 'alunos', 'ativos')}
            ${card('Treinaram hoje', treinaram.length, `<span>${comTreino.length ? `de ${comTreino.length} com treino` : 'ver avisos'}</span>`, 'avisos')}
            ${card('Vencem em 7 dias', quase, `<span>${quase ? 'tocar para renovar' : 'nenhum'}</span>`, 'alunos', 'vencendo')}
            ${card('Total de alunos', total, `<span>${alunos.filter((a) => cobra(a) && status(a)[0] === 'pix').length} aguardando Pix</span>`, 'alunos', 'todos')}
          </div>
          ${evolucaoHtml(ms)}
          ${meuAtalho()}
        </div>
        <div class="ini__b">
          ${semanaHtml(hj)}
          <section class="sec"><h2>Precisa de você</h2>${pend.length ? pend.slice(0, 6).map(pendItem).join('') : '<p class="vz">Nada pendente. Bom trabalho.</p>'}</section>
          <section class="sec"><div class="sec__h"><h2>Últimos avisos</h2><button type="button" data-aba="avisos">Ver todos</button></div>${ev.slice(0, 4).map((x) => evItem(x)).join('') || '<p class="vz">Quando seus alunos treinarem, aparece aqui.</p>'}</section>
          <button class="btn btn--acc btn--block pv__novo" type="button" data-novo>+ Novo aluno</button>
        </div>
      </div>`;
  }

  // ---- Alunos
  const FILTROS = [['todos', 'Todos', () => true], ['ativos', 'Ativos', ativo], ['vencendo', 'Vencendo', (a) => status(a)[0] === 'quase'], ['vencidos', 'Vencidos', (a) => status(a)[0] === 'venc'], ['pix', 'Pix', (a) => status(a)[0] === 'pix']];
  const linhas = () => {
    const f = (FILTROS.find((x) => x[0] === filtro) || FILTROS[0])[2], q = busca.trim().toLowerCase();
    const l = alunos.filter(f).filter((a) => !q || a.nome.toLowerCase().includes(q));
    return l.length ? l.map((a) => {
      const [cls, txt] = status(a), u = ultimoTreino(a);
      return `<button class="al2" type="button" data-ficha="${a.id}">${avatar(a)}<span class="al2__t"><b>${e(a.nome)}${pendFb(a) ? '<i class="dot" aria-label="feedback novo"></i>' : ''}</b><small>${e(F.planos[tipoDe(a.contrato)]?.nome || '')} · ${u ? `treinou ${quando(u)}` : `até ${dataBR(a.ate)}`}</small></span><span class="st st--${cls}">${txt}</span></button>`;
    }).join('') : `<p class="vz">${alunos.length ? 'Ninguém com esse filtro.' : 'Nenhum aluno ainda.<br>Toque em <b>+ Novo aluno</b> para começar.'}</p>`;
  };
  function vAlunos() {
    return `<label class="busca">${Fit.emo('lupa')}<input id="busca" type="search" placeholder="Buscar aluno pelo nome" autocomplete="off" value="${e(busca)}"></label>
      <div class="chips">${FILTROS.map(([k, n, fn]) => `<button type="button" data-filtro="${k}" aria-pressed="${k === filtro}">${n} <span class="num">${alunos.filter(fn).length}</span></button>`).join('')}</div>
      <div class="al-l" id="alL">${linhas()}</div>
      <button class="btn btn--acc btn--block pv__novo" type="button" data-novo>+ Novo aluno</button>
      ${conta ? '<button class="bk__lix" type="button" data-lixeira>Lixeira: alunos apagados nos últimos 30 dias</button><div id="lixeira"></div>' : ''}
      <div class="pn__dados"><button class="btn btn--line" type="button" data-exportar>Exportar alunos</button><label class="btn btn--line">Importar alunos<input type="file" id="importar" accept="application/json,.json" hidden></label></div>
      <p class="help">Exportar baixa um arquivo com todos os alunos. Use Importar para levar para outro celular ou computador.</p>`;
  }

  // ---- Avisos
  function vAvisos() {
    const v = +localStorage.getItem(VISTO) || 0; let html = saidas.length ? `<section class="sec"><h2>Excluíram a conta</h2>${saidas.map((x) => `<div class="hs"><span><b>${e(x.nome)}</b><small class="num">${new Date(x.criado).toLocaleDateString('pt-BR')} · os dados foram apagados</small></span></div>`).join('')}</section>` : '', dia = '';
    eventos().slice(0, 80).forEach((x) => { const q = quando(x.d); if (q !== dia) { dia = q; html += `<h2 class="dia">${q[0].toUpperCase() + q.slice(1)}</h2>`; } html += evItem(x, x.d > v); });
    return (html || '<p class="vz">Nenhum aviso ainda. Quando um aluno treinar, mandar feedback ou comer fora do plano, aparece aqui.</p>')
      + `<p class="nota">${conta ? 'Cada treino, mensagem, peso e refeição fora do plano que o aluno manda pelo app aparece aqui. A lista atualiza quando você volta para esta tela.' : `${F.demo ? 'Estes avisos são de exemplo. ' : ''}Com login, cada treino, mensagem e refeição fora do plano que o aluno manda chega aqui.`}</p>`;
  }

  // ---- Financeiro
  function vFin() {
    const mk = mesKey(hoje()), pags = pagsDe(), ms = ultimosMeses(6), mAnt = ms[4], vals = ms.map(entrouNoMes);
    const receber = aReceber();
    return `${heroHtml(mk, mAnt, false)}
      <section class="sec card2"><div class="sec__h"><h2>Faturamento por mês</h2><small>últimos 6 meses</small></div>${vals.some(Boolean) ? barras(ms, vals, curto, 'mbars--fat') : '<p class="vz">O gráfico aparece quando você marcar o primeiro pagamento.</p>'}</section>
      <section class="sec"><h2>A receber</h2>${receber.length ? receber.map((a) => { const [k, txt] = status(a); return `<div class="pd pd--${k}">${avatar(a, 'av--sm')}<button class="pd__t" type="button" data-ficha="${a.id}"><b>${e(a.nome)}</b><small>${txt} · ${Fit.brl(valorPlano(a.contrato))}</small></button><button class="pd__b" type="button" data-pago="${a.id}">${k === 'pix' ? 'Recebi' : 'Renovar'}</button></div>`; }).join('') : '<p class="vz">Nada a receber agora.</p>'}</section>
      <section class="sec card2"><h2>Ativos por plano</h2>${Object.entries(F.planos).map(([k, p]) => { const l = alunos.filter((a) => ativo(a) && tipoDe(a.contrato) === k); return `<div class="pp"><span>${e(p.nome)}</span><b class="num">${l.length} ${l.length === 1 ? 'aluno' : 'alunos'}</b><small class="num">${Fit.brl(l.reduce((t, a) => t + precoMes(a.contrato), 0))}/mês</small></div>`; }).join('')}</section>
      <section class="sec"><h2>Pagamentos</h2>${pags.slice(0, 12).map((p) => `<div class="pg">${avatar(p.a, 'av--sm')}<span><b>${e(p.a.nome)}</b><small>${dataBR(p.d)} · ${e(p.ref || '')}</small></span><b class="num">${Fit.brl(p.v)}</b></div>`).join('') || '<p class="vz">Nenhum pagamento registrado ainda.</p>'}</section>
      <p class="nota">Os valores vêm dos pagamentos que você marca como recebidos. Cobrança automática por Pix e cartão entra na versão com login.</p>`;
  }

  function draw() {
    const v = { inicio: vInicio, alunos: vAlunos, avisos: vAvisos, financeiro: vFin }[aba];
    $('vista').innerHTML = (TIT[aba] ? `<h1 class="pv__h1">${TIT[aba]}</h1>` : '') + v();
    $('home').classList.toggle('pv--largo', aba === 'inicio');
    if (aba === 'avisos') localStorage.setItem(VISTO, Date.now());
    tabs();
  }
  function tabs() {
    const bar = $('tabs'), n = novos();
    bar.style.setProperty('--i', ABAS.indexOf(aba));
    bar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.aba === aba));
    $('badge').hidden = !n; $('badge').textContent = n > 9 ? '9+' : n;
  }
  function mostra(tela) {
    ['home', 'ficha', 'wiz'].forEach((t) => ($(t).hidden = t !== tela));
    $('tabs').hidden = tela !== 'home';
    scrollTo(0, 0);
  }
  function irAba(a, f) { aba = a; if (f) filtro = f; fichaId = null; mostra('home'); draw(); }

  // ---- ficha do aluno
  function abreFicha(id, sub) { fichaId = id; fsub = sub || 'resumo'; mostra('ficha'); desenhaFicha(); }
  const temPlano = (a) => !!(a.plano?.dieta?.refeicoes?.length || a.plano?.treino?.dias?.length);
  const sitBox = (a) => a.sit === 'pedido' ? `<div class="sitb"><b>Pedido pelo seu link</b><small>${a.anam?.respondida ? 'Já respondeu a anamnese (veja em Ficha).' : 'Ainda respondendo a anamnese.'} Aceite para acompanhar.</small><div><button type="button" class="btn btn--acc" data-aceitar>Aceitar</button><button type="button" class="btn btn--line" data-recusar>Recusar</button></div></div>`
    : a.sit === 'convite' ? `<div class="sitb"><b>${a.anam?.respondida ? 'Respondeu a anamnese' : 'Convite enviado'}</b><small>${a.anam?.respondida ? (temPlano(a) ? 'Plano pronto? Libere para o aluno ver.' : 'Monte o plano em Editar plano e depois libere.') : 'O aluno ainda não respondeu. O app mostra as perguntas assim que ele abrir o link.'}</small><div>${a.anam?.respondida ? '' : '<button type="button" class="btn btn--line" data-convite>Mandar convite</button>'}<button type="button" class="btn btn--acc" data-liberar>Liberar plano</button></div></div>` : '';
  // vínculo: com e-mail, o aluno aceita dentro do app (sem link). Sem e-mail, vale o link direto.
  const espera = (a) => conta && a.email && !a.vinc && !a.plano?.eu;
  const comoEntra = (a) => `Entre em ${base} com o e-mail ${a.email} e toque em Aceitar`;
  const vincBox = (a) => !espera(a) || a.sit === 'pedido' ? '' : a.rec ? `<div class="sitb"><b>O aluno recusou o pedido</b><small>Confira com ele. Se foi engano, peça de novo (a partir de 1 dia depois da recusa) ou corrija o e-mail em Editar plano.</small><div><button type="button" class="btn btn--line" data-pedirdenovo>Pedir de novo</button></div></div>`
    : `<div class="sitb"><b>Esperando o aluno aceitar</b><small>O pedido aparece no app quando ele entrar com ${e(a.email)}.</small><div><button type="button" class="btn btn--line" data-avisar>Avisar no WhatsApp</button>${a.sit === 'convite' && !a.anam?.respondida ? '<button type="button" class="btn btn--line" data-liberar>Liberar plano</button>' : ''}</div></div>`;
  const conviteMsg = (a) => espera(a) ? `Oi, ${primeiro(a)}! Te adicionei no Rizer Fit (${perfil?.marca || F.marca}). ${comoEntra(a)}. Depois é só responder umas perguntas rápidas que eu monto o seu plano.` : `Oi, ${primeiro(a)}! Seu acompanhamento com ${perfil?.marca || F.marca} no Rizer Fit começou. Abra o link, responda umas perguntas rápidas (3 minutos) e eu monto o seu plano: ${base}?t=${a.token}`;
  const acessoLink = (a) => (a.vinc ? `${base} (entre com o seu e-mail)` : espera(a) ? `${base} (entre com o e-mail ${a.email} e toque em Aceitar)` : a.link || `${base}?t=${a.token}`);
  // ---- backup: versões do plano e lixeira (a nuvem guarda sozinha, ver supabase/010_backup.sql)
  const quandoBR = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const descPlano = (p = {}) => [p.treino?.dias?.length ? `treino ${p.treino.dias.map((d) => String(d.nome || '').split('·')[0].trim()).join(', ')}` : '', p.dieta?.refeicoes?.length ? `${p.dieta.refeicoes.length} refeições` : ''].filter(Boolean).join(' · ') || 'plano vazio';
  async function mostraBackups(motivo, a) {
    const box = $(motivo === 'plano' ? 'versoes' : 'lixeira'); if (!box || !sb) return;
    if (box.innerHTML) { box.innerHTML = ''; return; }
    box.innerHTML = '<p class="help">Carregando…</p>';
    let q = sb.from('backups').select('id, nome, criado, dados').eq('motivo', motivo).eq('conta_id', conta).order('criado', { ascending: false }).limit(30);
    if (a) q = q.eq('aluno_id', a.id);
    const r = await q;
    if (r.error) { box.innerHTML = '<p class="help">Não deu para carregar agora. Tente de novo.</p>'; return; }
    box.innerHTML = r.data.length ? `<p class="help">${motivo === 'plano' ? 'Cada vez que o plano muda, a versão anterior fica guardada aqui (as últimas 20).' : 'Ficam aqui por 30 dias, com treinos, mensagens e pagamentos. Voltam com o mesmo link.'}</p><ul class="bk">${r.data.map((x) => `<li><span><b>${motivo === 'plano' ? quandoBR(x.criado) : e(x.nome)}</b><small>${motivo === 'plano' ? e(descPlano(x.dados.plano)) : `apagado em ${quandoBR(x.criado)} · ${(x.dados.eventos || []).length} registros`}</small></span><button type="button" data-restaura="${x.id}" data-nome="${e(x.nome)}">Restaurar</button></li>`).join('')}</ul>`
      : `<p class="vz">${motivo === 'plano' ? 'Ainda não tem versão anterior. Ela aparece aqui depois da primeira mudança no plano.' : 'Lixeira vazia.'}</p>`;
  }
  async function restaura(id, nome) {
    const plano = !!$('versoes')?.querySelector(`[data-restaura="${id}"]`);
    if (!confirm(plano ? `Voltar o plano de ${nome} para esta versão? O plano de agora fica guardado nas versões.` : `Trazer ${nome} de volta?`)) return;
    await sincronizarAgora();
    const r = await sb.rpc('backup_restaurar', { p_id: id });
    if (r.error) return toast(r.error.message.includes('não') ? r.error.message : 'Não deu para restaurar agora. Tente de novo.');
    await carregar();
    if (plano) desenhaFicha(); else draw();
    toast(plano ? 'Plano restaurado. O aluno já vê esta versão.' : `${nome} voltou, com o mesmo link`);
  }
  // fotos que o aluno colocou nas refeições; o profissional pode tirar uma foto imprópria
  async function fotosPrato(a) {
    if (!sb || !conta) return;
    let r; try { r = await sb.from('fotos_refeicao').select('chave,foto').eq('aluno_id', a.id).order('quando', { ascending: false }).limit(12); } catch { return; }
    const l = (r.data || []).filter((x) => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.foto || '')), cx = $('ficha').querySelector('.fc__body');
    if (r.error || !l.length || fichaId !== a.id || fsub !== 'resumo' || !cx || cx.querySelector('.ftp')) return;
    const s = document.createElement('section'); s.className = 'ftp';
    s.innerHTML = `<h2 class="pn__h2">Fotos das refeições</h2><div>${l.map((x) => `<figure><img src="${x.foto}" alt=""><figcaption>${e(x.chave)}<button type="button" data-tirafoto="${e(x.chave)}">Tirar</button></figcaption></figure>`).join('')}</div>`;
    s.onclick = async (ev) => { const b = ev.target.closest('[data-tirafoto]'); if (!b || !confirm('Tirar esta foto do app do aluno?')) return; ev.stopPropagation();
      const q = await sb.from('fotos_refeicao').delete().eq('aluno_id', a.id).eq('chave', b.dataset.tirafoto); if (q.error) return toast('Não deu agora. Tente de novo.'); b.closest('figure').remove(); if (!s.querySelector('figure')) s.remove(); toast('Foto tirada'); };
    cx.append(s);
  }
  function desenhaFicha() {
    const a = porId(fichaId); if (!a) return irAba('alunos');
    const [cls, txt] = status(a);
    const subs = [['resumo', 'Resumo'], ['progresso', 'Progresso'], ['feedback', 'Feedback'], ['ficha', 'Ficha']];
    $('ficha').innerHTML = `<header class="fc__top"><button class="fc__back" type="button" data-voltar>‹ Voltar</button></header>
      <div class="fc__hero"><label class="fc__foto" aria-label="Trocar a foto de ${e(a.nome)}">${avatar(a, 'av--xl')}<span class="fc__cam">${Fit.emo('camera')}</span><input type="file" accept="image/*" id="foto" hidden></label>
        <h1>${e(a.nome)}</h1><p>${e(nomeContrato(a.contrato))} · até ${dataBR(a.ate)}</p><span class="st st--${cls}">${txt}</span>${vincBox(a)}${espera(a) && a.sit === 'convite' && !a.anam?.respondida ? '' : sitBox(a)}
        <div class="fc__acts"><button type="button" data-wa>${Fit.emo('mensagem')}<small>WhatsApp</small></button><button type="button" data-enviar>${Fit.emo('celular')}<small>Mandar acesso</small></button><button type="button" data-ver>${Fit.emo('olho')}<small>Ver o app</small></button><button type="button" data-editar>${Fit.emo('lapis')}<small>Editar plano</small></button></div></div>
      <div class="seg fc__seg">${subs.map(([k, n]) => `<button type="button" data-fsub="${k}" aria-pressed="${k === fsub}">${n}${k === 'feedback' && pendFb(a) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>
      <div class="fc__body">${{ resumo: fResumo, progresso: fProg, feedback: fFeed, ficha: fFicha }[fsub](a)}</div>`;
    if (fsub === 'resumo') fotosPrato(a);
    if (fsub === 'feedback') { const c = $('ficha').querySelector('.chat'); if (c) c.scrollTop = c.scrollHeight; }
  }
  const resumoPlano = (a) => {
    const p = a.plano || {}, l = [];
    if (p.dieta?.refeicoes?.length) { const m = Fit.macros(p.dieta.refeicoes.flatMap((r) => r.itens)); l.push(`<div class="pl">${Fit.emo('maca')}<span><b>Dieta</b><small class="num">${p.dieta.refeicoes.length} refeições · ${Math.round(m.kcal)} kcal por dia · ${String(p.dieta.agua).replace('.', ',')} L de água</small></span></div>`); }
    if (p.treino?.dias?.length) l.push(`<div class="pl">${Fit.emo('halter')}<span><b>Treino</b><small>${p.treino.dias.length} dias: ${p.treino.dias.map((d) => e(d.nome.split('·')[0].trim())).join(', ')}</small></span></div>`);
    return l.join('') || '<p class="vz">Plano ainda vazio.</p>';
  };
  // últimos 7 dias do aluno: refeições marcadas e água (vem do app, tabela dias)
  function diasHtml(a) {
    if (!conta || !temDieta(a.contrato)) return '';
    const l = a.dias || [], sem = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString('sv'));
    if (!l.length) return '<section class="sec card2"><div class="sec__h"><h2>Dieta e água</h2></div><p class="vz">Quando o aluno marcar refeições e água no app, os últimos 7 dias aparecem aqui.</p></section>';
    const ult = l[l.length - 1];
    return `<section class="sec card2"><div class="sec__h"><h2>Dieta e água</h2><small>últimos 7 dias</small></div><div class="dd7">${sem.map((d) => { const x = l.find((y) => y.dia === d), ref = x?.ref || 0, c = x?.comi?.length || 0, ag = x?.agua || 0, meta = x?.meta || 0;
      return `<div class="dd7__d"><small>${new Date(d + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small><b class="num ${ref && c >= ref ? 'ok' : ''}">${x ? `${c}/${ref}` : '–'}</b><i class="num ${meta && ag >= meta ? 'ok' : ''}">${x && ag ? `${virgula(Math.round(ag / 100) / 10)} L` : '–'}</i></div>`; }).join('')}</div>
      <p class="help">Em cima, refeições marcadas; embaixo, água. ${ult.propria ? `O aluno definiu a própria meta de água: ${virgula(ult.meta / 1000)} L.` : ult.meta ? `Meta de água: ${virgula(ult.meta / 1000)} L.` : ''}</p>${ult.suplN?.length ? `<p class="help"><b>Suplementos em ${ult.dia === hoje() ? 'hoje' : dataBR(ult.dia)}:</b> ${e(ult.suplN.join(', '))}</p>` : ''}</section>`;
  }
  function fResumo(a) {
    const [cls, txt] = status(a), tr = treinos(a).sort((x, y) => y.d - x.d), mes = tr.filter((x) => mesKey(diaKey(x.d)) === mesKey(hoje())), u = ultimoTreino(a);
    const ult = tr.filter((x) => !x.ativ).slice(0, 10), media = ult.length ? ult.reduce((t, x) => t + (x.estrelas || 0), 0) / ult.length : 0;
    return `${temTreino(a.contrato) ? `<div class="kp kp--3"><div class="kp__i"><small>Treinos no mês</small><b class="num">${mes.length}</b></div><div class="kp__i"><small>Nota média</small><b class="num">${media ? virgula(media) + ' ★' : '–'}</b></div><div class="kp__i"><small>Último treino</small><b>${u ? quando(u) : '–'}</b></div></div>` : ''}
      ${diasHtml(a)}
      <section class="sec card2"><div class="sec__h"><h2>Pagamento</h2><button type="button" data-dados>Editar</button></div>
        <p class="pay"><b class="num">${Fit.brl(valorPlano(a.contrato))}</b><small>${e(nomeContrato(a.contrato))} · ${Fit.brl(precoMes(a.contrato))} por mês</small></p>
        <p class="help">Válido até ${dataBR(a.ate)} · ${txt}</p>
        <button class="btn ${cls === 'ok' ? 'btn--line' : 'btn--acc'} btn--block" type="button" data-pago="${a.id}">${cls === 'pix' ? 'Recebi o Pix' : 'Registrar renovação'}</button>
        ${cls !== 'ok' ? '<button class="btn btn--line btn--block" type="button" data-cobrar>Cobrar no WhatsApp</button>' : ''}
        ${(a.pags || []).length ? `<ul class="pags">${[...a.pags].reverse().slice(0, 4).map((p) => `<li><span>${dataBR(p.d)}</span><small>${e(p.ref || '')}</small><b class="num">${Fit.brl(p.v)}</b></li>`).join('')}</ul>` : ''}</section>
      <section class="sec card2"><div class="sec__h"><h2>Plano</h2><span>${conta ? '<button type="button" data-versoes>Versões</button> ' : ''}<button type="button" data-editar>Editar</button></span></div>${resumoPlano(a)}<div id="versoes"></div></section>
      <section class="sec"><h2>Atividade</h2>${eventos(a).slice(0, 6).map((x) => evItem(x)).join('') || '<p class="vz">Sem atividade ainda.</p>'}</section>
      ${conta ? '<button class="fc__del fc__novo" type="button" data-novolink>Gerar link novo (o link antigo para de funcionar)</button>' : ''}
      <button class="fc__del" type="button" data-apagar>Apagar aluno</button>`;
  }
  const semanaIni = (t) => { const x = new Date(t); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); };
  function linha(tit, sub, pts) {
    if (pts.length < 2) return '';
    const vs = pts.map((p) => p[1]), mn = Math.min(...vs), mx = Math.max(...vs), r = mx - mn || 1, w = 300, h = 80;
    const xy = pts.map((p, i) => [(i / (pts.length - 1)) * w, h - ((p[1] - mn) / r) * (h - 14) - 7]);
    const d = xy.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return `<section class="sec card2"><div class="sec__h"><h2>${tit}</h2><small class="num">${sub}</small></div><svg class="ln" viewBox="-6 -6 312 92" preserveAspectRatio="none" aria-hidden="true"><path class="ln__a" d="${d} L${w} ${h} L0 ${h} Z"/><path class="ln__p" d="${d}"/></svg><div class="ln__x">${pts.map((p) => `<small>${p[0]}</small>`).join('')}</div></section>`;
  }
  const MEDS = [['cintura', 'Cintura'], ['quadril', 'Quadril'], ['peito', 'Peito'], ['braco', 'Braço'], ['coxa', 'Coxa']];
  const medTxt = (x) => [x.kg ? `${virgula(x.kg)} kg` : '', ...MEDS.filter(([k]) => x.cm?.[k]).map(([k, t]) => `${t} ${virgula(x.cm[k])} cm`)].filter(Boolean).join(' · ');
  function fProg(a) {
    const tr = treinos(a).sort((x, y) => y.d - x.d), pes = (a.ev || []).filter((x) => x.t === 'peso' && x.kg).sort((x, y) => x.d - y.d), meds = (a.ev || []).filter((x) => x.t === 'peso' && x.cm).sort((x, y) => x.d - y.d);
    if (!tr.length && !pes.length && !meds.length) return '<p class="vz">Quando o aluno treinar ou registrar o peso, o progresso aparece aqui.</p>';
    let html = '';
    if (pes.length > 1) { const d = pes[pes.length - 1].kg - pes[0].kg; html += linha('Peso', `${virgula(pes[0].kg)} → ${virgula(pes[pes.length - 1].kg)} kg (${d > 0 ? '+' : ''}${virgula(d)})`, pes.map((p) => [new Date(p.d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), p.kg])); }
    if (meds.length) {
      const pri = meds[0], ult = meds[meds.length - 1];
      html += `<section class="sec card2"><div class="sec__h"><h2>Medidas</h2><small class="num">${meds.length} registro${meds.length > 1 ? 's' : ''}</small></div>${MEDS.filter(([k]) => meds.some((m) => m.cm[k])).map(([k, t]) => { const l = meds.filter((m) => m.cm[k]), a0 = l[0].cm[k], a1 = l[l.length - 1].cm[k], d = Math.round((a1 - a0) * 10) / 10;
        return `<div class="hs"><span><b>${t}</b><small class="num">${l.length > 1 ? `${virgula(a0)} → ${virgula(a1)} cm` : `${virgula(a1)} cm`} · ${new Date(l[l.length - 1].d).toLocaleDateString('pt-BR')}</small></span>${l.length > 1 ? `<b class="num">${d > 0 ? '+' : ''}${virgula(d)}</b>` : ''}</div>`; }).join('')}</section>`;
    }
    if (tr.length) {
      const meta = a.plano?.treino?.dias?.length || 3, ag = semanaIni(Date.now()), sem = Array.from({ length: 8 }, (_, i) => ag - (7 - i) * 7 * 864e5);
      const qt = sem.map((w) => tr.filter((x) => semanaIni(x.d) === w).length), mx = Math.max(meta, ...qt);
      html += `<section class="sec card2"><div class="sec__h"><h2>Constância</h2><small>meta de ${meta} por semana</small></div><div class="mbars mbars--meta" style="--meta:${(meta / mx) * 100}%">${qt.map((q, i) => `<span class="${q >= meta ? 'is-meta ' : ''}${i === 7 ? 'is-now' : ''}"><em class="num">${q || ''}</em><i style="--h:${(q / mx) * 100}%;--d:${i * 0.05}s"></i><small>${i === 7 ? 'esta' : new Date(sem[i]).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</small></span>`).join('')}<b class="mbars__l"></b></div></section>`;
      const v = tr.filter((x) => x.vol).slice(0, 8).reverse();
      if (v.length > 1) { const df = Math.round(((v[v.length - 1].vol - v[0].vol) / v[0].vol) * 100); html += linha('Volume levantado', `${df >= 0 ? '+' : ''}${df}% em ${v.length} treinos`, v.map((x) => [e(x.nome.split('·')[0].trim()), x.vol])); }
      // feed: cada treino abre e mostra as séries (carga × repetições), notas, recordes e como o aluno se sentiu
      const SENS = ['', 'Leve', 'No ponto', 'Pesado', 'Muito pesado'];
      const sets = (x) => (x.s || []).map(([kg, r]) => (x.tempo ? `${r}s` : kg ? `${String(kg).replace(".", ",")}×${r}` : `${r} reps`)).join(' · ');
      const card = (x) => `<details class="tfp"><summary><span><b>${e(x.nome)}</b><small class="num">${new Date(x.d).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })} · ${x.total ? `${x.feitas}/${x.total} séries · ` : ''}${Math.round(x.ms / 6e4)} min${x.vol ? ` · ${x.vol.toLocaleString('pt-BR')} kg` : ''}</small></span><span class="tfp__r">${estrelas(x.estrelas || 0)}${x.sens ? `<em class="tfp__s tfp__s--${x.sens}">${SENS[x.sens]}</em>` : ''}</span></summary>
        <div class="tfp__b">${x.motivos?.length ? `<p class="tfp__m">${x.motivos.map(e).join(' · ')}</p>` : ''}${x.ex?.length ? x.ex.map((y) => `<div class="tfp__e"><b>${e(y.n)}${y.pr ? ' <em class="tfp__pr">recorde</em>' : ''}</b><small class="num">${y.s?.length ? sets(y) : y.ms ? 'feito' : 'não feito'}</small>${y.nota ? `<small class="tfp__n">“${e(y.nota)}”</small>` : ''}</div>`).join('') : `<p class="tfp__m">${x.pr ? `Recorde em ${e(x.pr)}. ` : ''}As séries aparecem nos treinos feitos com o app atualizado.</p>`}</div></details>`;
      html += `<section class="sec"><div class="sec__h"><h2>Treinos</h2><small class="num">${tr.length} no total</small></div>${tr.slice(0, 6).map(card).join('')}${tr.length > 6 ? `<details class="tfp__mais"><summary>Ver mais ${tr.length - 6} treinos</summary>${tr.slice(6).map(card).join('')}</details>` : ''}</section>`;
    }
    return html;
  }
  function fFeed(a) {
    const l = a.fb || [];
    return `<div class="chat">${l.length ? l.map((m) => `<div class="msg msg--${m.de}"><p>${e(m.txt)}</p><time>${quandoCurto(m.d)}</time></div>`).join('') : '<p class="vz">Nenhum feedback ainda. O aluno manda pelo app, no fim do treino.</p>'}</div>
      <div class="chat__in"><textarea id="fbTxt" rows="2" placeholder="Responder ${e(primeiro(a))}"></textarea><button class="btn btn--acc" type="button" data-fbenvia>Enviar</button></div>
      <p class="nota">Nesta versão a resposta sai pelo WhatsApp. Com login, chega direto no app do aluno.</p>`;
  }
  const CAMPOS = [['objetivo', 'Objetivo', 'Ex.: perder 6 kg até o verão'], ['idade', 'Idade', 'anos'], ['altura', 'Altura', 'cm'], ['peso', 'Peso inicial', 'kg'], ['rotina', 'Rotina e horários', 'Ex.: trabalha das 8h às 18h, treina à noite'], ['restricoes', 'Alergias e restrições', 'Ex.: intolerância à lactose'], ['lesoes', 'Lesões e dores', 'Ex.: dor no joelho direito'], ['obs', 'Observações', '']];
  const LONGOS = ['rotina', 'restricoes', 'lesoes', 'obs'], CURTOS = ['idade', 'altura', 'peso'];
  const ANQ = [['objetivo', 'Objetivo'], ['sexo', 'Sexo'], ['idade', 'Idade'], ['altura', 'Altura (cm)'], ['peso', 'Peso (kg)'], ['rotina', 'Rotina'], ['sono', 'Sono por noite'], ['restricoes', 'Alergias e intolerâncias'], ['naoCome', 'Não come'], ['gosta', 'Mais gosta de comer'], ['refeicoes', 'Refeições por dia'], ['diaTipico', 'Um dia normal'], ['agua', 'Água por dia'], ['suplementos', 'Suplementos'], ['experiencia', 'Treina há'], ['diasSemana', 'Dias por semana'], ['tempoTreino', 'Tempo por treino'], ['local', 'Onde treina'], ['lesoes', 'Lesões e dores'], ['hormonios', 'Hormônios / remédios para emagrecer'], ['remedios', 'Remédios em uso'], ['obs', 'Mais alguma coisa']];
  const PQ = ['Problema no coração', 'Dor no peito ao se exercitar', 'Dor no peito em repouso no último mês', 'Tontura ou desmaio', 'Problema nos ossos ou articulações', 'Remédio para pressão ou coração', 'Outro motivo para não se exercitar'];
  function anamHtml(a) {
    const r = a.anam || {}; if (!r.respondida) return a.sit && a.sit !== 'ativo' ? '<section class="sec card2"><h2>Anamnese</h2><p class="help">O aluno ainda não respondeu. As respostas aparecem aqui.</p></section>' : '';
    const sim = (r.parq || []).map((x, i) => (x === 'sim' ? PQ[i] : '')).filter(Boolean);
    return `<section class="sec card2 anm"><div class="sec__h"><h2>Anamnese do aluno</h2><small class="num">${new Date(r.respondida).toLocaleDateString('pt-BR')}</small></div>
      ${r.parq ? (sim.length ? `<p class="anm__alerta"><b>Triagem de saúde: respondeu sim em</b> ${sim.map(e).join(', ')}. Peça uma liberação médica antes de começar.</p>` : '<p class="anm__ok">Triagem de saúde: respondeu não nas 7 perguntas.</p>') : ''}
      <dl>${ANQ.filter(([k]) => r[k]).map(([k, n]) => `<dt>${n}</dt><dd>${e(r[k])}</dd>`).join('')}</dl>
      <button type="button" class="btn btn--line btn--block" data-usaanam>Copiar para a ficha abaixo</button></section>`;
  }
  function fFicha(a) {
    const f = a.ficha || {}, alt = num(f.altura) / 100, imc = alt && num(f.peso) ? num(f.peso) / (alt * alt) : 0;
    return `${anamHtml(a)}<div class="card2 ff">${CAMPOS.map(([k, n, ph]) => `<label${CURTOS.includes(k) ? ' class="ff--meio"' : ''}>${n}${LONGOS.includes(k) ? `<textarea data-ff="${k}" rows="2" placeholder="${ph}">${e(f[k] || '')}</textarea>` : `<input data-ff="${k}" value="${e(f[k] || '')}" placeholder="${ph}"${CURTOS.includes(k) ? ' inputmode="decimal"' : ''}>`}</label>`).join('')}
        ${imc ? `<p class="ff__imc">IMC inicial <b class="num">${virgula(imc)}</b></p>` : ''}</div>
      <section class="sec card2"><div class="sec__h"><h2>Contato</h2><button type="button" data-dados>Editar</button></div><p class="help">WhatsApp: ${a.fone ? e(a.fone) : 'não informado'}<br>Aluno desde ${dataBR(a.criado || hoje())}</p></section>
      <p class="nota">A ficha salva sozinha enquanto você digita.</p>`;
  }

  // ---- pagamento: Pix recebido ou renovação (estende a validade e refaz o link com a data nova)
  async function marcarPago(id) {
    const a = porId(id); if (!a) return;
    const [k] = status(a), m = meses(a.contrato), v = valorPlano(a.contrato);
    if (!confirm(k === 'pix' ? `Confirmar o Pix de ${a.nome} (${Fit.brl(v)})?` : `Renovar o plano de ${a.nome} por mais ${m} ${m > 1 ? 'meses' : 'mês'} (${Fit.brl(v)})?`)) return;
    if (k !== 'pix') {
      const d = k === 'venc' ? new Date() : new Date(a.ate + 'T12:00'); d.setMonth(d.getMonth() + m);
      a.ate = d.toLocaleDateString('sv');
      if (a.plano) { a.plano.ate = a.ate; try { a.link = linkDe(a.token, await Fit.encode(a.plano)); } catch { /* mantém o link */ } }
    }
    a.status = 'ok'; (a.pags ||= []).push({ d: hoje(), v, ref: nomeContrato(a.contrato) }); save();
    toast(k === 'pix' ? 'Pagamento registrado' : `Renovado até ${dataBR(a.ate)}`);
    if (fichaId && !$('ficha').hidden) desenhaFicha(); else draw();
  }

  // ---- foto: recorta quadrada, reduz para 240 px e guarda junto do aluno
  function poeFoto(file, a) {
    if (!file || !file.type.startsWith('image/')) return;
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const t = 240, c = document.createElement('canvas'), lado = Math.min(img.width, img.height);
      c.width = c.height = t;
      c.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, t, t);
      a.foto = c.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(url);
      try { save(); toast('Foto salva'); } catch { delete a.foto; toast('Sem espaço para a foto neste navegador'); }
      desenhaFicha();
    };
    img.src = url;
  }

  // ---- demonstração: alunos fictícios com treinos, feedbacks e pagamentos (uma vez por navegador)
  async function semear() {
    if (!F.demo || localStorage.getItem('rf-painel-demo') || !window.PLANO_EXEMPLO) return;
    const D = 864e5, agora = Date.now();
    const em = (n, h, mi = 0) => { const d = new Date(agora - n * D); d.setHours(h, mi, 0, 0); return n === 0 ? Math.min(d.getTime(), agora - (((h * 13 + mi) % 150) + 4) * 6e4) : d.getTime(); };
    const data = (n) => new Date(agora + n * D).toLocaleDateString('sv');
    const dias = PLANO_EXEMPLO.treino.dias;
    const gente = [
      { nome: 'Ana Souza', fone: '71900000001', contrato: 'combo:trimestral', pago: 2, status: 'ok', treinos: [0, 1, 3, 4, 6, 8, 9, 11, 13, 15, 16, 18, 21, 23, 25, 28, 30, 32], peso: [74.2, 73.5, 72.9, 72.1, 71.6, 70.8],
        ficha: { objetivo: 'Perder 6 kg até o fim do ano', idade: '29', altura: '165', peso: '74,2', rotina: 'Trabalha das 8h às 17h, treina às 18h30', restricoes: 'Não gosta de peixe' },
        fb: [[2, 'aluno', 'Posso trocar o arroz do almoço por macarrão?'], [2, 'pro', 'Pode sim! A troca já está liberada no app, é só tocar em Trocar.'], [0, 'aluno', 'Hoje o treino de pernas foi pesado, mas fiz tudo!']], fora: [[1, 'Jantar: 2 fatias de pizza de calabresa', 570]] },
      { nome: 'Bruno Lima', fone: '71900000002', contrato: 'treino:mensal', pago: 26, status: 'ok', treinos: [1, 3, 5, 8, 10, 12, 15, 17, 19, 22, 26],
        ficha: { objetivo: 'Ganhar massa', idade: '24', altura: '178', peso: '71', lesoes: 'Dor leve no ombro direito no supino' },
        fb: [[1, 'aluno', 'Senti o ombro no supino de novo.'], [1, 'pro', 'Troca o supino reto pelo inclinado com halteres essa semana e me conta.']] },
      { nome: 'Carla Mendes', fone: '71900000003', contrato: 'dieta:mensal', pago: null, status: 'pix', treinos: [], peso: [68.0, 67.6],
        ficha: { objetivo: 'Comer melhor e desinchar', idade: '34', altura: '160', peso: '68', restricoes: 'Intolerância à lactose' }, fora: [[0, 'Almoço: feijoada no restaurante', 820]] },
      { nome: 'Diego Rocha', fone: '71900000004', contrato: 'combo:mensal', pago: 33, status: 'ok', treinos: [10, 12, 15, 19, 22, 26, 29],
        ficha: { objetivo: 'Voltar a treinar', idade: '41', altura: '182', peso: '96' } },
      { nome: 'Fernanda Alves', fone: '71900000005', contrato: 'combo:anual', pago: 3, status: 'ok', treinos: [0, 2, 3, 5, 7, 9, 10, 12, 14, 16, 17, 19, 21, 24, 26, 28, 31, 33], peso: [61.0, 61.4, 61.9, 62.3], pr: 'Agachamento livre',
        ficha: { objetivo: 'Ganhar 3 kg de massa magra', idade: '27', altura: '168', peso: '61' },
        fb: [[0, 'aluno', 'Bati recorde no agachamento hoje!'], [0, 'pro', 'Que orgulho! Semana que vem a gente sobe mais um pouco.']] },
      { nome: 'Gabriel Costa', fone: '71900000006', contrato: 'treino:trimestral', pago: 50, status: 'ok', treinos: [9, 11, 14, 16, 18, 21, 23, 25],
        ficha: { objetivo: 'Definição', idade: '31', altura: '175', peso: '80' } },
      { nome: 'Júlia Santos', fone: '71900000007', contrato: 'dieta:trimestral', pago: 1, status: 'ok', treinos: [], peso: [82.5, 81.3, 80.6, 79.4, 78.9],
        ficha: { objetivo: 'Perder 10 kg', idade: '38', altura: '163', peso: '82,5', restricoes: 'Diabetes tipo 2 na família' },
        fb: [[3, 'aluno', 'Essa semana foi difícil, muito aniversário.'], [3, 'pro', 'Normal! O importante é voltar na refeição seguinte.']], fora: [[1, 'Aniversário: bolo e salgados', 650]] }
    ];
    const lista = [];
    for (const g of gente) {
      const tipo = g.contrato.split(':')[0], m = meses(g.contrato), ult = new Date(agora - (g.pago || 0) * D);
      const ate = g.pago == null ? data(30) : (() => { const d = new Date(ult); d.setMonth(d.getMonth() + m); return d.toLocaleDateString('sv'); })();
      const plano = JSON.parse(JSON.stringify(PLANO_EXEMPLO)); plano.nome = g.nome; plano.ate = ate;
      if (tipo === 'treino') delete plano.dieta;
      if (tipo === 'dieta') delete plano.treino;
      const ev = [], pags = [];
      g.treinos.slice().reverse().forEach((n, k) => {
        const D2 = dias[k % dias.length], total = D2.ex.reduce((t, x) => t + x.s, 0), falta = k % 5 === 3 ? 2 : 0;
        ev.push({ t: 'treino', d: em(n, 7 + ((k * 5) % 12), (k * 17) % 60), nome: D2.nome, feitas: total - falta, total, ms: (40 + (k % 4) * 7) * 6e4,
          vol: D2.nome.startsWith('D') ? 0 : Math.round((3800 + k * 120 + (k % 3) * 90) / 10) * 10, estrelas: falta ? 3 : 3 + ((k * 7) % 3), pr: n === 0 && g.pr ? g.pr : '', sens: 1 + ((k * 3) % 4), motivos: falta ? ['Faltaram 2 séries'] : ['Treino completo'],
          ex: D2.ex.map((x, xi) => { const kg = x.tipo === 'tempo' ? 0 : Math.round((10 + xi * 6 + k * 0.6) / 2.5) * 2.5, r = x.tipo === 'tempo' ? +x.r : parseInt(x.r) || 10; return { n: x.n, s: Array.from({ length: x.s }, (_, si) => [kg, Math.max(1, r - (si > 1 ? 1 : 0))]), ms: 24e4, ...(x.tipo === 'tempo' ? { tempo: 1 } : {}) }; }) });
      });
      (g.peso || []).forEach((kg, i, l) => ev.push({ t: 'peso', d: em((l.length - 1 - i) * 7 + 1, 7), kg }));
      (g.fora || []).forEach(([n, txt, kcal]) => ev.push({ t: 'fora', d: em(n, 13, 10), txt, kcal }));
      const fb = (g.fb || []).map(([n, de, txt], i) => ({ de, txt, d: em(n, 9 + i * 2, 5) }));
      if (g.pago != null) for (let j = 0; j <= 8; j++) {
        const d = new Date(ult); d.setMonth(d.getMonth() - j * m);
        if (agora - d > 175 * D) break;
        pags.push({ d: d.toLocaleDateString('sv'), v: valorPlano(g.contrato), ref: nomeContrato(g.contrato) });
      }
      lista.push({ id: 'ex' + lista.length + Date.now().toString(36), nome: g.nome, fone: g.fone, contrato: g.contrato, ate, status: g.status, plano, link: `${base}#${await Fit.encode(plano)}`,
        criado: new Date(agora - 120 * D).toLocaleDateString('sv'), editado: hoje(), ev, fb, pags: pags.reverse(), ficha: g.ficha || {}, exemplo: true });
    }
    alunos = [...alunos, ...lista]; localStorage.setItem('rf-painel-demo', '1');
    localStorage.setItem(VISTO, String(agora - 40 * 6e4)); // o que aconteceu nos últimos 40 min chega como novo
    save();
  }

  // ---------- nuvem (Supabase): login do profissional por link no e-mail + sincronização ----------
  // Sem login, tudo segue como antes (só neste navegador). Com login, os alunos vêm da conta e cada mudança sobe sozinha.
  const NV = window.NUVEM;
  // login do painel guardado à parte: entrar ou sair no app do aluno (mesmo site) não derruba mais o profissional
  const KAUTH = 'rf-painel-auth';
  const sb = NV && window.supabase ? supabase.createClient(NV.url, NV.chave, { auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: KAUTH } }) : null;
  let perfil = null, conta = null, contas = [], usuario = null, ultimo = new Map(), sincTimer = 0, sincOk = true, sincRodando = false, sincDeNovo = false, entrando = false;
  const NEG_KEY = () => 'rf-negocio-' + (usuario?.id || '');
  // troca de negócio: manda o que falta, troca o canal de avisos e carrega só os alunos do outro negócio
  async function trocarConta(id) {
    if (!id || id === conta || !contas.some((x) => x.id === id)) { $('contaBox').hidden = true; return; }
    clearTimeout(sincTimer); await sincronizarAgora();
    if (!sincOk && !confirm('Algumas mudanças ainda não foram para a nuvem. Trocar mesmo assim? Elas ficam guardadas e sobem quando você voltar para este negócio.')) return;
    const antes = conta;
    try {
      conta = id; localStorage.setItem(NEG_KEY(), id);
      if (canal) { sb.removeChannel(canal); canal = null; }
      await carregar(); ouvir();
      $('contaBox').hidden = true; filtro = 'todos'; busca = ''; irAba('inicio');
      toast(`Agora em ${contas.find((x) => x.id === id)?.marca || 'outro negócio'}`);
    } catch (err) { console.warn('[nuvem]', err); conta = antes; localStorage.setItem(NEG_KEY(), antes); toast('Não deu para trocar agora. Tente de novo.'); try { await carregar(); ouvir(); draw(); } catch { /* segue no cache */ } }
  }
  function abreNegocios() {
    const box = $('contaBox');
    box.querySelector('.cb__in').innerHTML = `<h2>Trocar de negócio</h2><p class="help">Cada negócio tem os próprios alunos, pagamentos e avisos. Nada se mistura.</p>
      <div class="ng">${contas.map((c) => `<button type="button" class="ng__i${c.id === conta ? ' is-on' : ''}" data-trocaconta="${c.id}"><span class="cbar__av" style="--av:${corDe(c.marca)}">${e(iniciais(c.marca) || 'R')}</span><b>${e(c.marca)}</b><small>${c.id === conta ? 'aberto agora' : 'abrir'}</small></button>`).join('')}</div>
      <button class="btn btn--line btn--block" type="button" data-sair>Sair da conta</button>
      <button class="btn btn--line btn--block" type="button" data-fecha>Fechar</button>`;
    box.hidden = false;
  }
  const ehUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || '');
  // situação só vai quando o profissional muda (sitNova): o que o aluno responde não é sobrescrito
  const rowDe = (a) => ({ id: a.id, conta_id: conta, nome: a.nome, fone: a.fone || null, email: a.email || null, contrato: a.contrato, ate: a.ate, status: a.status === 'ok' ? 'ok' : 'pix', plano: a.plano || {}, ficha: a.ficha || {}, foto: a.foto || null, token: a.token, ...(a.sitNova ? { situacao: a.sitNova } : {}) });

  async function carregar() {
    const c = await sb.rpc('criar_conta', { p_marca: F.marca });
    if (c.error) throw c.error;
    // a pessoa pode ser de mais de um negócio (membros): abre o último que usou e cada consulta pega só o dele, sem misturar
    const cs = await sb.from('contas').select('id,marca').order('criado');
    contas = cs.error ? [{ id: c.data, marca: F.marca }] : cs.data;
    const salvo = localStorage.getItem(NEG_KEY());
    conta = conta && contas.some((x) => x.id === conta) ? conta : contas.some((x) => x.id === salvo) ? salvo : c.data;
    let ct = await sb.from('contas').select('marca,whatsapp,inscricao,inscricao_max').eq('id', conta).single();
    if (ct.error) ct = await sb.from('contas').select('marca,whatsapp').eq('id', conta).single();
    sb.from('saidas').select('*').eq('conta_id', conta).order('criado', { ascending: false }).limit(20).then((r) => { saidas = r.error ? [] : r.data; if (aba === 'avisos' && !fichaId) draw(); }, () => {});
    if (ct.error) throw ct.error;
    perfil = ct.data; aplicaPerfil();
    const desde = new Date(Date.now() - 120 * 864e5).toISOString();
    const [al, pg, ev, ms] = await Promise.all([
      sb.from('alunos').select('*').eq('conta_id', conta).order('criado', { ascending: false }),
      sb.from('pagamentos').select('*').eq('conta_id', conta).order('pago_em'),
      sb.from('eventos').select('*').eq('conta_id', conta).gte('criado', desde),
      sb.from('mensagens').select('*').eq('conta_id', conta).order('criado')
    ]);
    for (const r of [al, pg, ev, ms]) if (r.error) throw r.error;
    const dd = await sb.from('dias').select('aluno_id,dia,dados').eq('conta_id', conta).gte('dia', new Date(Date.now() - 14 * 864e5).toLocaleDateString('sv')); // refeições e água do aluno (sem a tabela, segue sem)
    const diasDe = (id) => (dd.error ? [] : dd.data).filter((x) => x.aluno_id === id).map((x) => ({ dia: x.dia, ...x.dados }));
    const lista = [];
    for (const r of al.data) {
      const a = {
        id: r.id, nome: r.nome, fone: r.fone || '', email: r.email || '', contrato: r.contrato, ate: r.ate, status: r.status, plano: r.plano || {}, ficha: r.ficha || {}, foto: r.foto || '', token: r.token, sit: r.situacao || 'ativo', anam: r.anamnese || {}, fotoAluno: r.foto_aluno || '', vinc: !!r.usuario_id, rec: !!r.convite_recusado,
        criado: r.criado.slice(0, 10), editado: r.editado.slice(0, 10),
        pags: pg.data.filter((p) => p.aluno_id === r.id).map((p) => ({ id: p.id, d: p.pago_em, v: +p.valor, ref: p.ref || '' })),
        ev: ev.data.filter((x) => x.aluno_id === r.id).map((x) => ({ ...x.dados, id: x.id, t: x.tipo, d: x.dados?.quando || Date.parse(x.criado) })),
        dias: diasDe(r.id),
        fb: ms.data.filter((m) => m.aluno_id === r.id).map((m) => ({ id: m.id, de: m.de, txt: m.txt, d: Date.parse(m.criado) }))
      };
      a.link = linkDe(a.token, await Fit.encode(a.plano));
      lista.push(a);
    }
    alunos = lista; chaveLocal = 'rf-painel-nuvem';
    ultimo = new Map(alunos.map((a) => [a.id, JSON.stringify(rowDe(a))]));
    localStorage.setItem(chaveLocal, JSON.stringify(alunos));
  }

  // primeiro login: oferece levar os alunos que já estavam neste navegador (os de exemplo da demo ficam de fora)
  async function levarLocais() {
    let locais = [];
    try { locais = JSON.parse(localStorage.getItem(KEY) || '[]').filter((a) => !a.exemplo); } catch { locais = []; }
    const ja = new Set(alunos.map((a) => a.token).filter(Boolean));
    locais = locais.filter((a) => !a.token || !ja.has(a.token));
    if (!locais.length || !confirm(`Levar ${locais.length} aluno(s) deste aparelho para a sua conta?`)) return;
    for (const a of locais) {
      if (!ehUuid(a.id)) a.id = novoId();
      a.token ||= novoId();
      a.link = linkDe(a.token, await Fit.encode(a.plano || {}));
      alunos.push(a);
    }
    await sincronizarAgora();
    toast(`${locais.length} aluno(s) levado(s) para a conta`);
  }

  // manda para a nuvem só o que mudou desde a última vez
  async function sincronizarAgora() {
    if (!sb || !conta) return;
    if (sincRodando) { sincDeNovo = true; return; }
    sincRodando = true;
    try {
      alunos.forEach((a) => { if (!ehUuid(a.id)) { const velho = a.id; a.id = novoId(); if (fichaId === velho) fichaId = a.id; } a.token ||= novoId(); });
      const mudou = alunos.filter((a) => ultimo.get(a.id) !== JSON.stringify(rowDe(a)));
      if (mudou.length) {
        const r = await sb.from('alunos').upsert(mudou.map(rowDe)).select('*');
        if (r.error) throw r.error;
        // o banco manda no vínculo e no código do link: se o aluno aceitou com o painel aberto, atualiza aqui
        for (const x of r.data || []) { const a = mudou.find((y) => y.id === x.id); if (!a) continue; a.vinc = !!x.usuario_id; a.rec = !!x.convite_recusado; if (x.token && x.token !== a.token) { a.token = x.token; a.link = linkDe(a.token, await Fit.encode(a.plano || {})); } }
        mudou.forEach((a) => { delete a.sitNova; ultimo.set(a.id, JSON.stringify(rowDe(a))); });
      }
      const ids = new Set(alunos.map((a) => a.id)), sairam = [...ultimo.keys()].filter((id) => !ids.has(id));
      if (sairam.length) {
        const r = await sb.from('alunos').delete().in('id', sairam);
        if (r.error) throw r.error;
        sairam.forEach((id) => ultimo.delete(id));
      }
      const pg = alunos.flatMap((a) => (a.pags || []).filter((p) => !p.id).map((p) => [a, p]));
      if (pg.length) {
        const r = await sb.from('pagamentos').insert(pg.map(([a, p]) => ({ aluno_id: a.id, conta_id: conta, valor: p.v, ref: p.ref || null, pago_em: p.d }))).select('id');
        if (r.error) throw r.error;
        r.data.forEach((x, i) => (pg[i][1].id = x.id));
      }
      const ms = alunos.flatMap((a) => (a.fb || []).filter((m) => !m.id && m.de === 'pro').map((m) => [a, m]));
      if (ms.length) {
        const r = await sb.from('mensagens').insert(ms.map(([a, m]) => ({ aluno_id: a.id, conta_id: conta, de: 'pro', txt: m.txt }))).select('id');
        if (r.error) throw r.error;
        r.data.forEach((x, i) => (ms[i][1].id = x.id));
      }
      localStorage.setItem(chaveLocal, JSON.stringify(alunos));
      sincOk = true;
    } catch (err) {
      console.warn('[nuvem]', err);
      if (sincOk) toast('Sem conexão com a nuvem: ficou salvo neste aparelho e enviamos depois');
      sincOk = false;
    } finally {
      sincRodando = false;
      marcaConta();
      if (sincDeNovo) { sincDeNovo = false; sincronizarAgora(); }
    }
  }
  sincroniza = () => { if (!conta) return; clearTimeout(sincTimer); sincTimer = setTimeout(sincronizarAgora, 700); };
  addEventListener('online', () => { if (conta && !sincOk) sincronizarAgora(); });
  // voltou para o painel: manda o que falta e traz o que os alunos mandaram (só na tela inicial, para não atrapalhar uma edição)
  addEventListener('visibilitychange', async () => {
    if (document.hidden || !conta || $('home').hidden || sincRodando) return;
    clearTimeout(sincTimer); await sincronizarAgora(); if (!sincOk) return;
    try { await carregar(); draw(); } catch (err) { console.warn('[nuvem]', err); }
  });

  function aplicaPerfil() {
    F.demo = false; Fit.semDemo();
    if (perfil?.marca) F.marca = perfil.marca;
    if (perfil?.whatsapp) F.whatsapp = perfil.whatsapp;
    $('titulo').textContent = `Painel · ${F.marca}`;
  }
  const foneBR = (d) => (d || '').replace(/^55/, '').replace(/^(\d{2})(\d{4,5})(\d{4})$/, '$1 $2-$3');
  // ---- tempo real: treino, peso, refeição fora do plano e mensagem chegam sem recarregar
  let canal = null;
  const TXT = { treino: (x) => `treinou ${x.nome || ''}`, peso: (x) => x.kg ? `registrou ${String(x.kg).replace('.', ',')} kg` : 'registrou medidas', fora: () => 'comeu fora do plano' };
  function ouvir() {
    if (canal || !conta) return;
    canal = sb.channel('conta-' + conta)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'eventos', filter: `conta_id=eq.${conta}` }, (p) => chegou('ev', p.new))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensagens', filter: `conta_id=eq.${conta}` }, (p) => chegou('msg', p.new))
      .subscribe();
  }
  function chegou(tipo, r) {
    const a = alunos.find((x) => x.id === r.aluno_id); if (!a) return;
    if (tipo === 'msg') {
      a.fb ||= [];
      if (a.fb.some((m) => m.id === r.id)) return;
      const minha = r.de === 'pro' && a.fb.find((m) => !m.id && m.de === 'pro' && m.txt === r.txt); // a resposta que este aparelho acabou de mandar
      if (minha) { minha.id = r.id; return; }
      a.fb.push({ id: r.id, de: r.de, txt: r.txt, d: Date.parse(r.criado) });
      if (r.de === 'aluno') toast(`${primeiro(a)}: ${r.txt.slice(0, 60)}`);
    } else {
      a.ev ||= [];
      if (a.ev.some((x) => x.id === r.id)) return;
      a.ev.push({ ...r.dados, id: r.id, t: r.tipo, d: r.dados?.quando || Date.parse(r.criado) });
      toast(`${primeiro(a)} ${(TXT[r.tipo] || (() => 'mandou um aviso'))(r.dados || {})}`);
    }
    localStorage.setItem(chaveLocal, JSON.stringify(alunos));
    if (!$('home').hidden) draw(); else if (!$('ficha').hidden && fichaId === a.id) desenhaFicha();
  }
  // ---- notificação no celular do profissional (web push pela função "avisar")
  const podeAvisar = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ehIphone = /iPhone|iPad|iPod/.test(navigator.userAgent), instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const b64 = (s) => { const r = atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };
  async function ligarAvisos(calado) {
    try {
      if (!podeAvisar()) { if (!calado) toast(ehIphone ? 'No iPhone: adicione o painel à Tela de Início e abra por lá' : 'Este navegador não mostra notificações'); return false; }
      if (Notification.permission !== 'granted') {
        if (calado) return false;
        if ((await Notification.requestPermission()) !== 'granted') { toast('Notificações bloqueadas. Libere nas configurações do navegador.'); return false; }
      }
      const reg = await navigator.serviceWorker.register('sw.js');
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const r = await sb.functions.invoke('avisar', { method: 'GET' });
        if (r.error || !r.data?.publica) throw r.error || new Error('sem chave');
        sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(r.data.publica) });
      }
      const r = await sb.from('push_subs').upsert({ endpoint: sub.endpoint, conta_id: conta, sub: sub.toJSON() });
      if (r.error) throw r.error;
      if (!calado) toast('Pronto: os avisos dos alunos chegam neste aparelho');
      return true;
    } catch (err) { console.warn('[avisos]', err); if (!calado) toast('Não deu para ligar as notificações agora'); return false; }
  }
  async function entrou(user) {
    if (entrando || conta) return;
    entrando = true; usuario = user;
    try { await carregar(); await levarLocais(); ouvir(); ligarAvisos(true); sb.rpc('meus_planos').then((r) => { paraMim = (r.data || []).filter((p) => !p.eu); }, () => {}); toast('Você entrou na sua conta'); }
    catch (err) { console.warn('[nuvem]', err); conta = null; toast('Não deu para abrir sua conta agora. Tente de novo.'); }
    finally { entrando = false; }
    $('contaBox').hidden = true; marcaConta(); irAba('inicio');
    if (conta && !perfil?.whatsapp) abreConta(); // primeiro acesso: falta o nome e o WhatsApp que o aluno vê
  }
  function saiu() { localStorage.removeItem('rf-painel-nuvem'); location.reload(); }
  async function nuvemInicio() {
    if (!sb) return semear();
    let user = null;
    try { user = (await sb.auth.getSession()).data.session?.user || null; } catch { user = null; }
    const querEu = new URLSearchParams(location.search).has('eu'); // "Montar meu plano": quem não é profissional monta o próprio plano
    if (querEu && !user) localStorage.setItem('rf-painel-demo', '1');
    if (user) await entrou(user); else if (querEu) sessionStorage.setItem('rf-entrada', '1'); else { await semear(); if (!sessionStorage.getItem('rf-entrada')) setTimeout(abreConta, 300); }
    if (querEu) { const m = meuPlano(); if (m) abrir(alunos.indexOf(m), 2); else { novoEu = true; abrir(null); $('fNome').value = cur.nome = 'Meu plano'; $('wzTitulo').textContent = 'Meu plano'; } }
    sb.auth.onAuthStateChange((ev, s) => {
      if (ev === 'SIGNED_IN' && s?.user && !conta) entrou(s.user);
      if (ev === 'SIGNED_OUT' && conta) saiu();
    });
    marcaConta();
  }

  function marcaConta() {
    const b = $('conta'); if (!b) return;
    b.classList.toggle('on', !!conta); b.classList.toggle('err', !!conta && !sincOk);
    b.setAttribute('aria-label', conta ? 'Configurações' : 'Entrar no seu painel');
  }
  function abreConta() {
    const box = $('contaBox');
    box.querySelector('.cb__in').innerHTML = !sb
      ? '<h2>Conta</h2><p class="help">Não deu para falar com a nuvem agora. Verifique a internet e tente de novo.</p><button class="btn btn--line btn--block" type="button" data-fecha>Fechar</button>'
      : conta
        ? `<h2>${perfil?.whatsapp ? 'Configurações' : 'Falta só isso'}</h2><p class="help">${perfil?.whatsapp ? `Você entrou como <b>${e(usuario?.email || '')}</b>. Seus alunos ficam salvos na nuvem e aparecem em qualquer celular ou computador em que você entrar.` : 'Como seus alunos vão ver você no app. Os botões de WhatsApp do app (renovar, mandar resumo) vão para este número.'}</p>
          <details class="cb__senha"><summary>🔒 Criar ou trocar minha senha</summary><p class="help">Com senha você entra direto com e-mail e senha, sem esperar o link.</p><label>Nova senha (mínimo 8)<input id="cbNovaSenha" type="password" autocomplete="new-password" minlength="8"></label><button class="btn btn--acc btn--block" type="button" data-salvasenha>Salvar senha</button><p class="help" id="cbSenhaMsg"></p></details>
          <label>Seu nome ou marca<input id="cbMarca" maxlength="80" value="${e(perfil?.whatsapp ? perfil.marca : '')}" placeholder="Ex.: Daniel Personal"></label>
          <label>Seu WhatsApp com DDD<input id="cbZap" inputmode="tel" value="${e(foneBR(perfil?.whatsapp))}" placeholder="71 99999-9999"></label>
          <button class="btn btn--acc btn--block" type="button" data-perfil>Salvar</button>
          <p class="cb__st ${sincOk ? 'is-ok' : 'is-err'}">${sincOk ? 'Tudo salvo na nuvem' : 'Algo ainda não foi enviado. Tentamos de novo sozinhos.'}</p>
          ${podeAvisar() && Notification.permission === 'granted' ? '<p class="cb__st is-ok">Avisos ligados neste aparelho</p>'
            : `<button class="btn btn--line btn--block" type="button" data-avisos>Receber avisos neste ${ehIphone ? 'iPhone' : 'aparelho'}</button>${ehIphone && !instalado ? '<p class="help">No iPhone, primeiro toque em Compartilhar e depois em "Adicionar à Tela de Início". Abra o painel pelo ícone e ative aqui.</p>' : ''}`}
          ${meuPlanoHtml()}
          <div class="cb__insc"><b>Meu link de inscrição</b><small>Coloque na bio do Instagram. Quem abre se inscreve, responde a anamnese e aparece aqui como pedido novo.</small>
            <label class="cb__sw"><input type="checkbox" id="cbInsc"${perfil?.inscricao ? ' checked' : ''}> Receber inscrições pelo link</label>
            ${perfil?.inscricao ? `<code class="cb__link">${e(base)}?p=${e(conta)}</code><div class="cb__row"><button class="btn btn--acc" type="button" data-insccopia>Copiar link</button><a class="btn btn--line" href="${Fit.wa('', `Faça sua inscrição comigo pelo Rizer Fit: ${base}?p=${conta}`)}" target="_blank" rel="noopener">Mandar no WhatsApp</a></div>
            <label>Pedidos novos por dia, no máximo<input id="cbInscMax" inputmode="numeric" value="${perfil?.inscricao_max || 10}"></label>` : ''}</div>
          <button class="btn btn--line btn--block" type="button" data-sincro>Sincronizar agora</button>
          <button class="btn btn--line btn--block" type="button" data-sair>Sair da conta</button>
          <details class="cb__del"><summary>Excluir minha conta</summary><p class="help">Apaga sua conta, todos os alunos, planos, treinos e mensagens. Não dá para desfazer.</p><label>Digite EXCLUIR para confirmar<input id="cbDel" autocomplete="off"></label><button class="btn btn--block cb__delbtn" type="button" data-excluirconta>Excluir minha conta</button></details>
          <p class="help"><a href="privacidade.html" target="_blank" rel="noopener"><u>Privacidade dos alunos</u></a></p>`
        : `<h2>Entrar no seu painel</h2><p class="help">Seus alunos ficam salvos na nuvem, em qualquer celular ou computador. Entre com e-mail e senha, ou deixe a senha vazia e receba um link no e-mail.</p>
          <label>Seu e-mail<input id="cbEmail" type="email" inputmode="email" autocomplete="email" placeholder="voce@email.com"></label>
          <label>Senha <small>(se já criou uma)</small><input id="cbSenha" type="password" autocomplete="current-password" placeholder="Deixe vazio para receber o link"></label>
          <button class="btn btn--acc btn--block" type="button" data-entrar>Entrar</button>
          <p class="help" style="font-size:12px">Ao entrar, você concorda com os <a href="privacidade.html#termos" target="_blank" rel="noopener"><u>Termos de uso</u></a>. O Rizer Fit é uma ferramenta: os treinos e dietas que você monta são de sua responsabilidade como profissional habilitado.</p>
          <p class="help" id="cbMsg"></p>
          ${F.demo ? '<button class="btn btn--line btn--block" type="button" data-fecha>Só ver a demonstração</button><p class="help">Na demonstração, os alunos são de exemplo e nada vai para a sua conta.</p>' : ''}`;
    box.hidden = false;
    box.querySelector('input')?.focus();
  }
  $('conta').onclick = abreConta;
  document.addEventListener('click', (ev) => { if (ev.target.closest('[data-guia]')) abreConta(); });
  $('ficha').addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-novolink]'); if (!b || !conta) return;
    const a = porId(fichaId); if (!a) return;
    if (!confirm(`Gerar um link novo para ${primeiro(a)}? O link que ${primeiro(a)} tem hoje para de funcionar.`)) return;
    await sincronizarAgora();
    const r = await sb.rpc('trocar_token', { p_aluno: a.id });
    if (r.error || !r.data) return toast('Não deu para gerar agora. Tente de novo.');
    a.token = r.data; a.link = linkDe(a.token, await Fit.encode(a.plano || {})); save(); desenhaFicha();
    toast('Link novo pronto. Toque em Mandar acesso para enviar');
  });
  $('contaBox').addEventListener('change', async (ev) => {
    if (ev.target.id === 'cbInsc') { const v = ev.target.checked, r = await sb.from('contas').update({ inscricao: v }).eq('id', conta); if (r.error) { ev.target.checked = !v; return toast('Não deu para mudar agora'); } perfil = { ...perfil, inscricao: v }; abreConta(); return toast(v ? 'Link de inscrição ligado' : 'Link de inscrição desligado'); }
    if (ev.target.id === 'cbInscMax') { const n = Math.round(+ev.target.value); if (!(n >= 1 && n <= 100)) return toast('Entre 1 e 100'); const r = await sb.from('contas').update({ inscricao_max: n }).eq('id', conta); if (r.error) return toast('Não deu para salvar'); perfil = { ...perfil, inscricao_max: n }; toast('Limite salvo'); }
  });
  $('contaBox').addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (ev.target === ev.currentTarget || b?.dataset.fecha != null) { $('contaBox').hidden = true; sessionStorage.setItem('rf-entrada', '1'); return; }
    if (!b) return;
    if (b.dataset.entrar != null) {
      const email = $('cbEmail').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Digite um e-mail válido'); return; }
      const senha = $('cbSenha')?.value || '';
      if (senha) { b.disabled = true; const r = await sb.auth.signInWithPassword({ email, password: senha }); b.disabled = false;
        if (r.error) { $('cbMsg').textContent = /invalid/i.test(r.error.message) ? 'E-mail ou senha não conferem. Sem senha ainda? Deixe a senha vazia e receba o link.' : 'Não deu para entrar: ' + r.error.message; return; }
        location.reload(); return; }
      b.disabled = true;
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
      b.disabled = false;
      if (error) { $('cbMsg').textContent = /rate|seconds|limit/i.test(error.message) ? 'Muitos pedidos seguidos. Espere um pouco e tente de novo.' : 'Não deu para mandar o link: ' + error.message; return; }
      $('cbMsg').innerHTML = `Pronto! Abra o e-mail que mandamos para <b>${e(email)}</b> e toque no link. Pode fechar esta tela.`;
    }
    if (b.dataset.salvasenha != null) {
      const pw = $('cbNovaSenha').value; if (pw.length < 8) { $('cbSenhaMsg').textContent = 'Use pelo menos 8 caracteres.'; return; } if (/^(\d)\1+$|^(12345678|123456789|1234567890|87654321|senha123|senha1234|password|qwerty123|abcdef12|11223344)$/i.test(pw)) { $('cbSenhaMsg').textContent = 'Essa senha é fácil demais de adivinhar. Misture letras e números.'; return; }
      b.disabled = true; let { error } = await sb.auth.updateUser({ password: pw });
      if (error && /session/i.test(error.message) && usuario?.email) { // login venceu neste aparelho: manda o link de novo em vez de mostrar erro técnico
        const r = await sb.auth.signInWithOtp({ email: usuario.email, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: false } }); b.disabled = false;
        $('cbSenhaMsg').innerHTML = r.error ? 'Seu acesso venceu neste aparelho. Toque em Sair da conta e entre de novo pelo e-mail.' : `Seu acesso venceu neste aparelho. Mandamos um link para <b>${e(usuario.email)}</b>: abra, e aí crie a senha aqui.`; return; }
      b.disabled = false;
      $('cbSenhaMsg').textContent = error ? 'Não deu para salvar: ' + error.message : 'Senha salva. Da próxima vez, entre com e-mail e senha.'; if (!error) $('cbNovaSenha').value = ''; return;
    }
    if (b.dataset.avisos != null) { b.disabled = true; await ligarAvisos(false); abreConta(); return; }
    if (b.dataset.insccopia != null) { navigator.clipboard?.writeText(`${base}?p=${conta}`).then(() => toast('Link copiado'), () => toast('Não deu para copiar')); return; }
    if (b.dataset.excluirconta != null) {
      if ($('cbDel').value.trim().toUpperCase() !== 'EXCLUIR') return toast('Digite EXCLUIR para confirmar');
      b.disabled = true; const r = await sb.rpc('conta_excluir'); b.disabled = false;
      if (r.error) return toast('Não deu para excluir agora. Tente de novo.');
      try { await sb.auth.signOut({ scope: 'local' }); } catch { /* já saiu */ }
      Object.keys(localStorage).filter((k) => k.startsWith('rf-painel')).forEach((k) => localStorage.removeItem(k));
      alert('Conta excluída. Seus dados foram apagados.'); location.replace('../index.html'); return;
    }
    if (b.dataset.sincro != null) { await sincronizarAgora(); abreConta(); if (sincOk) toast('Tudo salvo na nuvem'); }
    if (b.dataset.sair != null) { await sb.auth.signOut({ scope: 'local' }); saiu(); }
    if (b.dataset.trocaconta) return trocarConta(b.dataset.trocaconta);
    if (b.dataset.perfil != null) {
      const marca = $('cbMarca').value.trim(); let zap = $('cbZap').value.replace(/\D/g, '');
      if (zap.length === 10 || zap.length === 11) zap = '55' + zap;
      if (!marca) return toast('Escreva seu nome ou marca');
      if (!/^\d{12,13}$/.test(zap)) return toast('WhatsApp com DDD, ex.: 71 99999-9999');
      b.disabled = true;
      const r = await sb.from('contas').update({ marca, whatsapp: zap }).eq('id', conta);
      b.disabled = false;
      if (r.error) return toast('Não deu para salvar. Tente de novo.');
      perfil = { ...perfil, marca, whatsapp: zap }; contas = contas.map((x) => (x.id === conta ? { ...x, marca } : x)); aplicaPerfil(); $('contaBox').hidden = true; toast('Salvo. Seus alunos já veem seu nome e WhatsApp');
    }
  });

  // ---- cliques e campos do painel e da ficha
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b || b.closest('#wiz')) return;
    const d = b.dataset, a = porId(fichaId);
    if (b.id === 'tema') { localStorage.setItem('rf-tema', temaAtual() === 'claro' ? 'escuro' : 'claro'); return aplicaTema(); }
    if (d.aba) return irAba(d.aba, d.filtro);
    if (d.negocios != null) return abreNegocios();
    if (d.sairconta != null) { if (confirm('Sair da conta neste aparelho? Para voltar, é só entrar de novo com o seu e-mail.')) { clearTimeout(sincTimer); sincronizarAgora().finally(() => sb.auth.signOut({ scope: 'local' }).finally(saiu)); } return; }
    if (d.filtro) { filtro = d.filtro; return draw(); }
    if (d.ficha) return abreFicha(d.ficha, d.sub);
    if (d.novo != null) return abrir(null);
    if (d.pago) return marcarPago(d.pago);
    if (d.exportar != null) return exportar();
    if (d.chamar) { const x = porId(d.chamar); return zap(x, `Oi, ${primeiro(x)}! Senti sua falta nos treinos. Está tudo bem? Se precisar, a gente ajusta o plano.`); }
    if (d.voltar != null) return irAba(aba);
    if (d.fsub) { fsub = d.fsub; return desenhaFicha(); }
    if (d.lixeira != null) return mostraBackups('apagado');
    if (d.restaura) return restaura(+d.restaura, d.nome);
    if (!a) return;
    if (d.versoes != null) return mostraBackups('plano', a);
    if (d.wa != null) return zap(a, `Oi, ${primeiro(a)}!`);
    if (d.enviar != null) return a.sit === 'convite' && !a.anam?.respondida ? zap(a, conviteMsg(a)) : zap(a, `Oi, ${primeiro(a)}! ${espera(a) ? `Seu plano está no Rizer Fit. ${comoEntra(a)}.` : `Seu plano está aqui. Abra e salve nos favoritos: ${acessoLink(a)}`}`);
    if (d.convite != null) return zap(a, conviteMsg(a));
    if (d.avisar != null) return zap(a, `Oi, ${primeiro(a)}! ${temPlano(a) ? 'Seu plano está pronto no Rizer Fit.' : 'Te adicionei no Rizer Fit.'} ${comoEntra(a)}.`);
    if (d.pedirdenovo != null) return sb.rpc('pedido_refazer', { p_aluno: a.id }).then((r) => { if (r.error) return toast('Não deu agora. Tente de novo.'); if (!r.data) return toast('Espere 1 dia depois da recusa para pedir de novo'); a.rec = false; desenhaFicha(); toast('Pedido enviado de novo'); });
    if (d.liberar != null) {
      if (!temPlano(a)) { toast('Monte o plano antes de liberar'); return abrir(alunos.indexOf(a), 2); }
      a.sit = 'ativo'; a.sitNova = 'ativo'; save(); desenhaFicha(); toast('Plano liberado');
      return zap(a, `Oi, ${primeiro(a)}! Seu plano está pronto no Rizer Fit. Abra aqui: ${acessoLink(a)}`);
    }
    if (d.aceitar != null) { a.sit = 'convite'; a.sitNova = 'convite'; save(); desenhaFicha(); toast('Aceito. Monte o plano e libere'); return; }
    if (d.recusar != null) { if (!confirm(`Recusar o pedido de ${a.nome}? Os dados dele são apagados.`)) return; alunos.splice(alunos.indexOf(a), 1); save(); toast('Pedido recusado'); return irAba('inicio'); }
    if (d.usaanam != null) { const f = (a.ficha ||= {}); [['objetivo'], ['idade'], ['altura'], ['peso'], ['rotina'], ['restricoes'], ['lesoes'], ['obs']].forEach(([k]) => { if (!f[k] && a.anam[k]) f[k] = String(a.anam[k]); }); save(); desenhaFicha(); return toast('Respostas copiadas para a ficha'); }
    if (d.cobrar != null) return zap(a, mensagem(a));
    if (d.ver != null) return open(a.link, '_blank', 'noopener');
    if (d.editar != null) return abrir(alunos.indexOf(a), 2);
    if (d.dados != null) return abrir(alunos.indexOf(a), 1);
    if (d.apagar != null) {
      if (!confirm(conta ? `Apagar ${a.nome}? Ele vai para a Lixeira por 30 dias (em Alunos), com treinos e pagamentos, e dá para trazer de volta.` : `Apagar ${a.nome} deste navegador? Não dá para desfazer (o link que o aluno já tem continua funcionando).`)) return;
      alunos.splice(alunos.indexOf(a), 1); save(); toast('Aluno apagado'); return irAba('alunos');
    }
    if (d.fbenvia != null) {
      const t = $('fbTxt').value.trim(); if (!t) return toast('Escreva a resposta');
      (a.fb ||= []).push({ de: 'pro', txt: t, d: Date.now() }); save(); desenhaFicha();
      if (a.fone) Fit.abreWa(Fit.wa(foneWa(a.fone), t)); else toast('Resposta salva');
    }
  });
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'busca') { busca = t.value; $('alL').innerHTML = linhas(); return; }
    if (t.dataset.ff) { const a = porId(fichaId); if (!a) return; (a.ficha ||= {})[t.dataset.ff] = t.value; save(); }
  });
  document.addEventListener('change', (ev) => {
    if (ev.target.id === 'foto') { const a = porId(fichaId); if (a) poeFoto(ev.target.files[0], a); }
    if (ev.target.id === 'importar') importar(ev);
  });

  // ---------- assistente ----------
  let cur = null, idx = null, passo = 1, dataManual = false;
  const suplTxt = (l) => (l || []).map((s) => [s.n, s.dose, s.quando, s.como].filter(Boolean).join(' · ')).join('\n'); // suplementos: um por linha, "nome · dose · quando · como"
  const vazioItem = () => ({ a: '', q: '', kcal: '', p: '', c: '', g: '' });
  const REF_PADRAO = [['07:00', 'Café da manhã'], ['10:00', 'Lanche da manhã'], ['12:30', 'Almoço'], ['16:00', 'Lanche da tarde'], ['20:00', 'Jantar'], ['22:00', 'Ceia']];
  const vazioRef = (i = 0) => { const [h, t] = REF_PADRAO[Math.min(i, REF_PADRAO.length - 1)]; return { h, t, itens: [vazioItem()], trocas: '' }; }; // já vem com horário e nome; o profissional muda se quiser
  const vazioEx = () => ({ n: '', s: 3, r: '12', d: 60, tipo: 'reps', o: '' });
  const vazioDia = () => ({ nome: '', ex: [vazioEx()] });
  const ateDe = (contrato) => { const m = F.periodos[contrato.split(':')[1]]?.meses || 1, d = new Date(); d.setMonth(d.getMonth() + m); return d.toLocaleDateString('sv'); };

  $('fPlano').innerHTML = Object.entries(F.planos).map(([k, p]) => `<optgroup label="${e(p.nome)}">${Object.entries(F.periodos).map(([pk, per]) => `<option value="${k}:${pk}">${e(p.nome)} · ${e(per.nome)} (${Fit.brl(p[pk])}/mês)</option>`).join('')}</optgroup>`).join('');

  // o profissional também pode ser aluno: um plano marcado como "eu" (vê o app como o aluno vê e usa no dia a dia)
  let novoEu = false, paraMim = []; // paraMim: planos que outro profissional fez para este e-mail
  const meuPlano = () => alunos.find((a) => a.plano?.eu);
  function meuPlanoHtml() {
    const m = meuPlano();
    const outros = paraMim.map((p) => `<a class="btn btn--line btn--block" href="${e(base)}?t=${e(p.token)}" target="_blank" rel="noopener">${e(p.nome)} · feito por ${e(p.marca)}</a>`).join('');
    return `<div class="cb__eu"><b>Modo aluno · seu treino e sua dieta</b>${outros ? `<small>Planos que fizeram para você:</small>${outros}` : ''}<small>Monte um treino e uma dieta para você e use o mesmo app que seus alunos usam.</small>${m?.link ? `<a class="btn btn--acc btn--block" href="${e(m.link)}" target="_blank" rel="noopener">Abrir meu app</a><button class="btn btn--line btn--block" type="button" data-editaeu>Editar meu plano</button>` : '<button class="btn btn--acc btn--block" type="button" data-novoeu>Criar meu plano</button>'}</div>`;
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-novoeu],[data-editaeu]'); if (!b) return;
    $('contaBox').hidden = true;
    if (b.dataset.editaeu != null) return abrir(alunos.indexOf(meuPlano()));
    novoEu = true; abrir(null); $('fNome').value = cur.nome = `${perfil?.marca && perfil.marca !== 'Equipe Pulso' ? perfil.marca : 'Meu plano'} (eu)`; novoEu = true; $('wzTitulo').textContent = 'Meu plano';
  });
  // só o convite: cadastra sem plano; o aluno responde a anamnese e o plano vem depois
  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('#soConvite')) return;
    const nome = $('fNome').value.trim(); if (!nome) return toast('Escreva o nome do aluno');
    if (!conta && !F.demo) return toast('Para mandar convite, entre na sua conta (botão no topo)');
    juntaContrato(); const contrato = cur.contrato, antes = alunos[idx];
    const a = { ...(antes || {}), id: antes?.id || novoId(), token: antes?.token || novoId(), nome, fone: $('fFone').value.replace(/\D/g, ''), email: $('fEmail').value.trim().toLowerCase(), contrato, ate: $('fAte').value || ateDe(contrato), status: cur.status, plano: antes?.plano || {}, criado: antes?.criado || hoje(), editado: hoje(), sit: 'convite', sitNova: 'convite', anam: antes?.anam || {}, pags: antes?.pags || [] };
    if (antes) alunos[idx] = a; else alunos.unshift(a);
    save(); abreFicha(a.id); zap(a, conviteMsg(a));
  });
  function abrir(i, p) {
    idx = i;
    const a = i == null ? null : alunos[i];
    const contrato = a?.contrato || 'combo:mensal';
    cur = {
      nome: a?.nome || '', fone: a?.fone || '', email: a?.email || '', contrato, ate: a?.ate || ateDe(contrato), status: a?.status || (novoEu ? 'ok' : 'pix'),
      obs: a?.plano?.obs || '',
      dieta: clone(a?.plano?.dieta || { agua: 2.5, refeicoes: [vazioRef()] }),
      treino: clone(a?.plano?.treino || { dias: [vazioDia()] }),
      link: a?.link || '', eu: !!a?.plano?.eu || novoEu
    };
    novoEu = false;
    if (!cur.dieta.refeicoes?.length) cur.dieta.refeicoes = [vazioRef()];
    if (!cur.treino.dias?.length) cur.treino.dias = [vazioDia()];
    dataManual = !!a;
    $('wzTitulo').textContent = a ? a.nome : 'Novo aluno';
    $('fNome').value = cur.nome; $('fFone').value = cur.fone; $('fEmail').value = cur.email; $('lbEmail').hidden = !conta; $('fPlano').value = baseContrato(cur.contrato); $('fAte').value = cur.ate; $('fValor').value = semCobranca(cur.contrato) ? '' : String(valorProprio(cur.contrato) ?? '').replace('.', ','); $('lbValor').hidden = !!cur.eu || semCobranca(cur.contrato);
    $('fAgua').value = String(cur.dieta.agua ?? '').replace('.', ','); $('fObs').value = cur.obs; $('fSupl').value = suplTxt(cur.dieta.suplementos);
    marcaStatus();
    $('wiz').classList.toggle('wz--eu', !!cur.eu); // plano para si: sem WhatsApp, pagamento nem convite
    $('fNome').previousSibling.textContent = cur.eu ? 'Nome do plano' : 'Nome do aluno';
    $('fPlano').previousSibling.textContent = cur.eu ? 'O que você quer montar' : 'Plano contratado';
    { // plano para si: só "Dieta / Treino / Dieta + Treino", sem preço nem período (isso é coisa do profissional)
      const pk0 = Object.keys(F.periodos)[0], k0 = String(cur.contrato || '').split(':')[0];
      $('fPlano').innerHTML = cur.eu ? Object.entries(F.planos).map(([k, pl]) => `<option value="${k}:${pk0}">${e(pl.nome)}</option>`).join('')
        : Object.entries(F.planos).map(([k, pl]) => `<optgroup label="${e(pl.nome)}">${Object.entries(F.periodos).map(([pk, per]) => `<option value="${k}:${pk}">${e(pl.nome)} · ${e(per.nome)} (${Fit.brl(pl[pk])}/mês)</option>`).join('')}</optgroup>`).join('');
      $('fPlano').value = cur.eu ? `${k0}:${pk0}` : baseContrato(cur.contrato); if (!$('fPlano').value) $('fPlano').selectedIndex = 0;
    }
    mostra('wiz');
    ir(p || (a ? 2 : 1));
  }
  function fechar() { const a = alunos[idx]; if (a) abreFicha(a.id, fsub === 'ficha' ? 'ficha' : 'resumo'); else irAba(aba); }

  function marcaStatus() { const g = semCobranca(cur.contrato); $('fStatus').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', g ? b.dataset.v === 'gratis' : b.dataset.v === cur.status)); }
  const juntaContrato = () => { const b = $('fPlano').value, g = $('fStatus').querySelector('[data-v="gratis"]')?.getAttribute('aria-pressed') === 'true', v = String($('fValor').value || '').replace(/[^\d,.]/g, '').replace(',', '.'); cur.contrato = b + (g ? ':0' : v && +v > 0 ? ':' + (+v) : ''); };

  function ir(p) {
    passo = p; $('err').textContent = '';
    document.querySelectorAll('[data-passo]').forEach((s) => (s.hidden = +s.dataset.passo !== p));
    $('passos').querySelectorAll('li').forEach((li) => { li.classList.toggle('on', +li.dataset.p === p); li.classList.toggle('feito', +li.dataset.p < p); });
    $('anterior').textContent = p === 1 ? 'Cancelar' : 'Voltar';
    $('proximo').textContent = p === 2 ? 'Gerar link' : p === 3 ? 'Concluir' : 'Próximo';
    if (p === 2) desenharPlano();
    if (p === 3) desenharEnvio();
    scrollTo(0, 0);
  }

  // ---- passo 1
  $('fNome').oninput = (ev) => (cur.nome = ev.target.value);
  $('fFone').oninput = (ev) => (cur.fone = ev.target.value);
  $('fEmail').oninput = (ev) => (cur.email = ev.target.value);
  $('fAte').oninput = (ev) => { cur.ate = ev.target.value; dataManual = true; };
  $('fPlano').onchange = () => { juntaContrato(); if (!dataManual) $('fAte').value = cur.ate = ateDe(cur.contrato); };
  $('fValor').oninput = () => juntaContrato();
  $('fStatus').onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.v === 'gratis') { cur.status = 'ok'; $('fStatus').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('lbValor').hidden = true; } else { cur.status = b.dataset.v; $('fStatus').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('lbValor').hidden = !!cur.eu; } juntaContrato(); };

  // ---- passo 2
  const campo = (rot, path, val, extra = '') => `<label>${rot}<input data-path="${path}" value="${e(val ?? '')}" ${extra}></label>`;
  const numAttr = 'inputmode="decimal" autocomplete="off"';
  const virgN = (v) => (typeof v === 'number' ? String(v).replace('.', ',') : v); // número salvo aparece com vírgula

  function desenharPlano() {
    const d = temDieta(cur.contrato), t = temTreino(cur.contrato);
    $('blocoDieta').hidden = !d; $('blocoTreino').hidden = !t;
    $('incluiTxt').textContent = `${F.planos[tipoDe(cur.contrato)]?.nome}: preencha ${d && t ? 'a dieta e o treino' : d ? 'a dieta' : 'o treino'}.`;
    if (d) desenharDieta();
    if (t) desenharTreino();
  }

  function desenharDieta() {
    $('refeicoes').innerHTML = cur.dieta.refeicoes.map((r, ri) => `
      <div class="card bloco">
        <div class="bloco__top">
          ${campo('Horário', `r.${ri}.h`, r.h, 'type="time"')}
          ${campo('Refeição', `r.${ri}.t`, r.t, 'placeholder="Ex.: Café da manhã"')}
          <button class="x" type="button" data-del="r.${ri}" aria-label="Apagar refeição">×</button>
        </div>
        ${r.itens.map((it, ii) => `
          <div class="item">
            <div class="item__l1 item__l1--food">
              ${campo('Alimento', `r.${ri}.itens.${ii}.a`, it.a, 'placeholder="Ex.: Ovo mexido"')}
              ${campo('Quantidade', `r.${ri}.itens.${ii}.q`, it.q, 'placeholder="2 unidades"')}
              <button class="x" type="button" data-del="r.${ri}.itens.${ii}" aria-label="Apagar alimento">×</button>
            </div>
            <div class="item__l2">
              ${campo('kcal', `r.${ri}.itens.${ii}.kcal`, virgN(it.kcal), numAttr)}
              ${campo('Prot. g', `r.${ri}.itens.${ii}.p`, virgN(it.p), numAttr)}
              ${campo('Carbo g', `r.${ri}.itens.${ii}.c`, virgN(it.c), numAttr)}
              ${campo('Gord. g', `r.${ri}.itens.${ii}.g`, virgN(it.g), numAttr)}
            </div>
            ${it.ref ? `<small class="item__ref" id="ref-${ri}-${ii}">${refTxt(it.ref)}</small>` : ''}
            ${trocasHtml(it, ri, ii)}
          </div>`).join('')}
        <div class="bloco__acts"><button class="btn btn--acc mini" type="button" data-bibal="${ri}">Biblioteca de alimentos</button><button class="btn btn--line mini" type="button" data-add="r.${ri}">+ alimento</button></div>
        ${r.ops?.length ? `<p class="ops-nota">Esta refeição tem ${r.ops.length + 1} opções para o aluno escolher: ${e([r.opN || 'Opção A', ...r.ops.map((o) => o.n)].join(' · '))}. Os alimentos acima são da ${e(r.opN || 'Opção A')}; as outras opções vão junto como estão.</p>` : ''}
        ${campo('Trocas liberadas', `r.${ri}.trocas`, r.trocas, 'placeholder="Ex.: Pão ↔ 2 fatias de pão integral"')}
      </div>`).join('');
    total();
  }

  // ---- biblioteca de exercícios: busca pelo nome, filtra por grupo, escolhe vários e adiciona ao dia
  const CATX = window.EXERCICIOS || [];
  const semAc = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const chave = (t) => semAc(t).replace(/[^a-z0-9]+/g, ' ').trim(); // busca: sem acento, hífen nem parênteses
  let bibDia = 0, bibSel = [], bibG = 'Todos', bibQ = '';
  function abreBib(di) {
    bibDia = di; bibSel = []; bibG = 'Todos'; bibQ = '';
    let box = $('bibBox');
    if (!box) {
      box = document.createElement('div'); box.id = 'bibBox'; box.className = 'cb bibx'; document.body.appendChild(box);
      box.addEventListener('click', cliqueBib);
      box.addEventListener('input', (ev) => { if (ev.target.id === 'bibQ') { bibQ = ev.target.value; listaBib(); } });
    }
    box.innerHTML = `<div class="cb__in bibx__in" role="dialog" aria-modal="true" aria-label="Biblioteca de exercícios">
      <div class="bibx__top"><h2>Biblioteca de exercícios</h2><button type="button" class="x" data-bibfecha aria-label="Fechar">×</button></div>
      <input id="bibQ" type="search" placeholder="Buscar: supino, agachamento, prancha…" autocomplete="off">
      <div class="chips bibx__g">${['Todos', ...new Set(CATX.map((c) => c.g))].map((g) => `<button type="button" data-bibg="${e(g)}" aria-pressed="${g === bibG}">${e(g)}</button>`).join('')}</div>
      <div class="bibx__lista" id="bibLista"></div>
      <button class="btn btn--acc btn--block" type="button" data-bibok id="bibOk" disabled>Escolha os exercícios</button></div>`;
    box.hidden = false; listaBib();
  }
  function listaBib() {
    const q = chave(bibQ), l = CATX.filter((c) => (bibG === 'Todos' || c.g === bibG) && (!q || chave(c.n).includes(q)));
    $('bibLista').innerHTML = l.map((c) => { const on = bibSel.includes(c.n);
      return `<button type="button" class="bibx__i ${on ? 'on' : ''}" data-bibex="${e(c.n)}">${c.m ? `<span class="bibx__img mov"><picture><source media="(prefers-reduced-motion: reduce)" srcset="img/mov/p/${c.m}.webp"><img src="img/mov/${c.m}.webp" alt="" loading="lazy"></picture></span>` : c.f ? `<span class="bibx__img anim"><img src="img/ex/${c.f}-1.svg" alt="" loading="lazy"><img src="img/ex/${c.f}-2.svg" alt="" loading="lazy"></span>` : `<span class="bibx__img is-ic">${Fit.emo(c.ic || 'halter')}</span>`}<span><b>${e(c.n)}</b><small>${e(c.g)}</small></span><i>${on ? '✓' : '+'}</i></button>`; }).join('')
      || '<p class="vz">Nenhum exercício com esse nome. Feche e digite o nome direto no campo do exercício.</p>';
    const ok = $('bibOk'); ok.disabled = !bibSel.length; ok.textContent = bibSel.length ? `Adicionar ${bibSel.length} ao treino` : 'Escolha os exercícios';
  }
  function cliqueBib(ev) {
    const box = $('bibBox'), b = ev.target.closest('button');
    if (ev.target === box || b?.dataset.bibfecha != null) { box.hidden = true; return; }
    if (!b) return;
    if (b.dataset.bibg) { bibG = b.dataset.bibg; box.querySelectorAll('[data-bibg]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.bibg === bibG)); return listaBib(); }
    if (b.dataset.bibex) { const n = b.dataset.bibex; bibSel = bibSel.includes(n) ? bibSel.filter((x) => x !== n) : [...bibSel, n]; return listaBib(); }
    if (b.dataset.bibok != null) {
      const dia = cur.treino.dias[bibDia]; dia.ex = dia.ex.filter((x) => String(x.n).trim());
      bibSel.forEach((n) => {
        const c = CATX.find((x) => x.n === n) || {}, cardio = c.g === 'Cardio', aq = c.g === 'Aquecimento' || c.g === 'Alongamento';
        dia.ex.push({ n, s: cardio ? 1 : aq ? 2 : 3, r: cardio ? '600' : aq ? String(c.t || 30) : '10', d: cardio ? 0 : aq ? 15 : 60, tipo: cardio || aq ? 'tempo' : 'reps', o: '',
          alt: CATX.filter((x) => x.g === c.g && x.n !== n).slice(0, 2).map((x) => x.n).join(', ') }); // troca sugerida: mesmo grupo
      });
      if (!dia.ex.length) dia.ex.push(vazioEx());
      box.hidden = true; desenharTreino(); toast(`${bibSel.length} exercício(s) no treino. Ajuste séries, repetições e descanso.`);
    }
  }
  // ---- biblioteca de alimentos (TACO, alimentos.js) + alimentos criados pelo profissional (localStorage 'rf-alimentos')
  // item vindo da biblioteca guarda ref = valores da porção de referência; mudando a quantidade, as calorias se ajustam
  const CHAVE_AL = 'rf-alimentos', UNS = { g: 'g', ml: 'ml', un: 'unidade' };
  const virg = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  const porTxt = (por, un) => un === 'un' ? `${virg(por)} ${por === 1 ? 'unidade' : 'unidades'}` : `${virg(por)} ${un}`;
  const macTxt = (x) => `${porTxt(x.por, x.un)} · ${Math.round(x.kcal)} kcal · P ${virg(x.p)} · C ${virg(x.c)} · G ${virg(x.g)}${x.rot ? ' · conferir rótulo' : ''}`;
  const refTxt = (r) => `Da biblioteca: ${macTxt(r)}. Mude a quantidade (${r.un === 'un' ? 'ex.: 2 unidades' : `ex.: 150 ${r.un}`}) e as calorias se ajustam.`;
  const meusAl = () => { try { const l = JSON.parse(localStorage.getItem(CHAVE_AL) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
  const todosAl = () => [...meusAl().map((x) => ({ ...x, seu: true, id: 'u:' + x.n })), ...(window.ALIMENTOS || []).map((x) => ({ ...x, id: 't:' + (x.taco ?? x.n) }))];
  const catsAl = () => [...new Set([...(window.ALIMENTOS || []).map((x) => x.cat), ...meusAl().map((x) => x.cat)])];
  // "150 g", "0,2 kg", "200ml", "150" → número na unidade da referência; null se não der para entender (ex.: "2 colheres")
  function qtdRef(q, un) {
    const s = String(q || '').trim().toLowerCase().replace(',', '.'), m = s.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
    if (!m) return null;
    const x = +m[1], u = m[2].replace(/\.$/, '').trim();
    if (un === 'un') return /^(g|gr|gramas?|kg|ml|l|litros?)$/.test(u) ? null : x;
    if (!u || /^(g|gr|gramas?|ml)$/.test(u)) return x;
    if (/^(kg|l|litros?)$/.test(u)) return x * 1000;
    return null;
  }
  const escala = (r, x) => { const f = x / (r.por || 1); return { kcal: Math.round(r.kcal * f), p: Math.round(r.p * f * 10) / 10, c: Math.round(r.c * f * 10) / 10, g: Math.round(r.g * f * 10) / 10 }; };
  // ---- trocas equivalentes: mesma categoria, quantidade que iguala o macro principal; o resto da diferença aparece
  const CHAVE_CAT = { 'Carboidratos': 'c', 'Frutas': 'c', 'Proteínas': 'p', 'Laticínios': 'p', 'Gorduras e castanhas': 'g' };
  const NOME_MAC = { c: 'carboidrato', p: 'proteína', g: 'gordura', kcal: 'calorias' };
  const achaAl = (n) => { const k = semAc(String(n || '').trim()); return k ? todosAl().find((x) => semAc(x.n) === k) : null; };
  function refDe(it) { // item da biblioteca, ou digitado com nome igual a um alimento da biblioteca
    if (it.ref?.cat) return it.ref;
    const x = achaAl(it.a); if (!x) return it.ref || null;
    const r = { por: x.por, un: x.un, kcal: x.kcal, p: x.p, c: x.c, g: x.g, cat: x.cat };
    return it.ref ? { ...it.ref, cat: x.cat } : r;
  }
  function equivalentes(it) {
    const r = refDe(it); if (!r?.cat || !String(it.a).trim()) return [];
    const k = CHAVE_CAT[r.cat] || 'kcal', alvo = { kcal: num(it.kcal), p: num(it.p), c: num(it.c), g: num(it.g) };
    if (!(alvo[k] > 0)) return [];
    const fora = new Set((it.trFora || []).map(semAc));
    const w1 = (n) => semAc(n).split(/[\s-]/)[0], ingr = /^(farinha|fecula|fuba)/; // nada da mesma base (arroz cru p/ arroz cozido) nem ingrediente solto
    return todosAl().filter((x) => x.cat === r.cat && w1(x.n) !== w1(it.a) && (!ingr.test(semAc(x.n)) || ingr.test(semAc(it.a))) && !fora.has(semAc(x.n)) && x[k] > 0)
      .map((x) => {
        let q = (alvo[k] / x[k]) * x.por; q = x.un === 'un' ? Math.max(0.5, Math.round(q * 2) / 2) : Math.max(5, Math.round(q / 5) * 5);
        const m = escala({ por: x.por, kcal: x.kcal, p: x.p, c: x.c, g: x.g }, q);
        return { a: x.n, q: porTxt(q, x.un), ...m, nota: k, ok: q <= (x.un === 'un' ? 6 : 500), pts: Math.abs(m.kcal - alvo.kcal) / 9 + Math.abs(m.p - alvo.p) + Math.abs(m.c - alvo.c) + Math.abs(m.g - alvo.g) };
      }).filter((x) => x.ok).sort((a, b) => a.pts - b.pts).slice(0, 6).map(({ ok, pts, ...x }) => x);
  }
  const dif = (o, x) => ['kcal', 'p', 'c', 'g'].map((k) => { const d = Math.round((x[k] - num(o[k])) * (k === 'kcal' ? 1 : 10)) / (k === 'kcal' ? 1 : 10); return Math.abs(d) >= (k === 'kcal' ? 10 : 1) ? `${d > 0 ? '+' : ''}${virg(d)}${k === 'kcal' ? ' kcal' : ' ' + k.toUpperCase()}` : ''; }).filter(Boolean).join(' ');
  function trocasHtml(it, ri, ii) {
    const l = equivalentes(it); it.tr = l;
    if (!l.length) return `<div class="trx" id="tr-${ri}-${ii}"></div>`;
    return `<div class="trx" id="tr-${ri}-${ii}"><small>Trocas equivalentes (mesma quantidade de ${NOME_MAC[l[0].nota]}) que o aluno pode escolher:</small><div class="trx__l">${l.map((x) => `<span class="trx__i"><b>${e(x.a)}</b> ${e(x.q)}${dif(it, x) ? ` <em>${dif(it, x)}</em>` : ' <em class="ok">igual</em>'}<button type="button" data-trfora="${ri}.${ii}" data-n="${e(x.a)}" aria-label="Tirar ${e(x.a)} das trocas">×</button></span>`).join('')}</div></div>`;
  }
  function recalc(it, base) {
    const x = qtdRef(it.q, it.ref.un), dica = $(`ref-${base.split('.')[1]}-${base.split('.')[3]}`);
    if (x == null) { if (dica) dica.textContent = `Não entendi a quantidade. ${it.ref.un === 'un' ? 'Escreva o número de unidades, ex.: 2' : `Escreva em ${it.ref.un}, ex.: 150 ${it.ref.un}`}. As calorias ficaram como estavam.`; return; }
    Object.assign(it, escala(it.ref, x));
    ['kcal', 'p', 'c', 'g'].forEach((k) => { const el = s2.querySelector(`[data-path="${base}.${k}"]`); if (el) el.value = String(it[k]).replace('.', ','); });
    if (dica) dica.textContent = refTxt(it.ref);
    const [, ri, , ii] = base.split('.'), t = $(`tr-${ri}-${ii}`); if (t) t.outerHTML = trocasHtml(it, ri, ii);
  }

  let alRef = 0, alSel = [], alCat = 'Todos', alQ = '';
  function abreBibAl(ri) {
    alRef = ri; alSel = []; alCat = 'Todos'; alQ = '';
    let box = $('alBox');
    if (!box) {
      box = document.createElement('div'); box.id = 'alBox'; box.className = 'cb bibx'; document.body.appendChild(box);
      box.addEventListener('click', cliqueAl);
      box.addEventListener('input', (ev) => { if (ev.target.id === 'alQ') { alQ = ev.target.value; listaAl(); } });
      box.addEventListener('submit', salvaNovoAl);
    }
    telaAl(); box.hidden = false;
  }
  function telaAl() {
    $('alBox').innerHTML = `<div class="cb__in bibx__in alx__in" role="dialog" aria-modal="true" aria-label="Biblioteca de alimentos">
      <div class="bibx__top"><h2>Biblioteca de alimentos</h2><button type="button" class="x" data-alfecha aria-label="Fechar">×</button></div>
      <input id="alQ" type="search" placeholder="Buscar: arroz, frango, banana…" autocomplete="off" value="${e(alQ)}">
      <div class="chips bibx__g">${['Todos', ...catsAl()].map((c) => `<button type="button" data-alcat="${e(c)}" aria-pressed="${c === alCat}">${e(c)}</button>`).join('')}</div>
      <div class="bibx__lista" id="alLista"></div>
      <div class="alx__pe"><button class="btn btn--line" type="button" data-alnovo>Adicionar alimento novo</button><button class="btn btn--acc" type="button" data-alok id="alOk" disabled>Escolha os alimentos</button></div>
      <small class="alx__fonte">Valores por 100 g da Tabela TACO (Unicamp) e, no que falta nela, da tabela do USDA. Confira o rótulo quando for marca específica.</small></div>`;
    listaAl();
  }
  function listaAl() {
    const q = chave(alQ), l = todosAl().filter((x) => (alCat === 'Todos' || x.cat === alCat) && (!q || chave(x.n).includes(q)));
    $('alLista').innerHTML = l.map((x) => { const on = alSel.includes(x.id);
      return `<button type="button" class="bibx__i ${on ? 'on' : ''}" data-alid="${e(x.id)}">${x.f ? `<span class="bibx__img alx__img"><img src="img/alimentos/${e(x.f)}.webp" alt="" loading="lazy"></span>` : `<span class="bibx__img is-ic">${Fit.emo('maca')}</span>`}<span><b>${e(x.n)}${x.seu ? '<em class="alx__seu">seu</em>' : ''}</b><small class="num">${macTxt(x)}</small></span><i>${on ? '✓' : '+'}</i></button>${x.seu ? `<button type="button" class="alx__apaga" data-alapaga="${e(x.n)}" aria-label="Apagar ${e(x.n)}">Apagar</button>` : ''}`; }).join('')
      || '<p class="vz">Nenhum alimento com esse nome. Toque em "Adicionar alimento novo" para cadastrar.</p>';
    const ok = $('alOk'); ok.disabled = !alSel.length; ok.textContent = alSel.length ? `Adicionar ${alSel.length} à refeição` : 'Escolha os alimentos';
  }
  function formAl() {
    const cats = catsAl();
    $('alBox').innerHTML = `<form class="cb__in bibx__in alx__in alx__form" role="dialog" aria-modal="true" aria-label="Alimento novo" novalidate>
      <div class="bibx__top"><h2>Alimento novo</h2><button type="button" class="x" data-alvolta aria-label="Voltar">×</button></div>
      <div class="alx__campos">
        <label>Nome<input name="n" placeholder="Ex.: Whey da marca X" autocomplete="off" required></label>
        <label>Categoria<select name="cat">${cats.map((c) => `<option>${e(c)}</option>`).join('')}</select></label>
        <div class="alx__2"><label>Porção<input name="por" inputmode="decimal" value="100" autocomplete="off"></label>
          <label>Medida<select name="un">${Object.entries(UNS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label></div>
        <p class="help">Valores dessa porção, como estão no rótulo ou na tabela.</p>
        <div class="alx__2"><label>Calorias (kcal)<input name="kcal" inputmode="decimal" autocomplete="off"></label><label>Proteína (g)<input name="p" inputmode="decimal" autocomplete="off"></label></div>
        <div class="alx__2"><label>Carboidrato (g)<input name="c" inputmode="decimal" autocomplete="off"></label><label>Gordura (g)<input name="g" inputmode="decimal" autocomplete="off"></label></div>
        <p class="err" id="alErr" role="alert"></p>
      </div>
      <div class="alx__pe"><button class="btn btn--line" type="button" data-alvolta>Voltar</button><button class="btn btn--acc" type="submit">Salvar alimento</button></div></form>`;
    $('alBox').querySelector('[name=n]').focus();
  }
  function salvaNovoAl(ev) {
    ev.preventDefault();
    const f = ev.target.elements, v = (k) => String(f[k].value).trim(), err = [];
    const nb = (k, rot, obr) => { const t = v(k).replace(',', '.'); if (!t) { if (obr) err.push(`Preencha ${rot.toLowerCase()}.`); return 0; } const x = Number(t); if (!Number.isFinite(x) || x < 0) { err.push(`${rot}: use só número (ex.: 12,5).`); return 0; } return x; };
    const n = v('n'); if (!n) err.push('Dê um nome ao alimento.');
    const por = nb('por', 'Porção', true); if (!err.length && por <= 0) err.push('A porção precisa ser maior que zero.');
    const kcal = nb('kcal', 'Calorias', true), p = nb('p', 'Proteína'), c = nb('c', 'Carboidrato'), g = nb('g', 'Gordura');
    const lista = meusAl();
    if (n && lista.some((x) => semAc(x.n) === semAc(n))) err.push('Você já tem um alimento com esse nome.');
    if (err.length) { $('alErr').textContent = err.join(' '); return; }
    const novo = { n, cat: v('cat') || 'Outros', por, un: UNS[v('un')] ? v('un') : 'g', kcal, p, c, g };
    lista.unshift(novo); localStorage.setItem(CHAVE_AL, JSON.stringify(lista));
    alSel = [...alSel, 'u:' + n]; alQ = ''; alCat = 'Todos';
    telaAl(); toast('Alimento salvo. Ele fica na sua biblioteca.');
  }
  function cliqueAl(ev) {
    const box = $('alBox'), b = ev.target.closest('button');
    if (ev.target === box || b?.dataset.alfecha != null) { box.hidden = true; return; }
    if (!b) return;
    if (b.dataset.alvolta != null) return telaAl();
    if (b.dataset.alnovo != null) return formAl();
    if (b.dataset.alcat) { alCat = b.dataset.alcat; box.querySelectorAll('[data-alcat]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.alcat === alCat)); return listaAl(); }
    if (b.dataset.alapaga != null) {
      const n = b.dataset.alapaga; if (!confirm(`Apagar "${n}" da sua biblioteca? Os planos que já usam continuam iguais.`)) return;
      localStorage.setItem(CHAVE_AL, JSON.stringify(meusAl().filter((x) => x.n !== n))); alSel = alSel.filter((x) => x !== 'u:' + n);
      toast('Alimento apagado.'); return listaAl();
    }
    if (b.dataset.alid) { const id = b.dataset.alid; alSel = alSel.includes(id) ? alSel.filter((x) => x !== id) : [...alSel, id]; return listaAl(); }
    if (b.dataset.alok != null) {
      const ref = cur.dieta.refeicoes[alRef], todos = todosAl();
      ref.itens = ref.itens.filter((x) => String(x.a).trim());
      alSel.forEach((id) => {
        const x = todos.find((y) => y.id === id); if (!x) return;
        const r = { por: x.por, un: x.un, kcal: x.kcal, p: x.p, c: x.c, g: x.g, cat: x.cat };
        ref.itens.push({ a: x.n, q: porTxt(x.por, x.un), ...escala(r, x.por), ref: r });
      });
      if (!ref.itens.length) ref.itens.push(vazioItem());
      box.hidden = true; desenharDieta(); toast(`${alSel.length} alimento(s) na refeição. Ajuste as quantidades.`);
    }
  }

  function desenharTreino() {
    $('dias').innerHTML = cur.treino.dias.map((dia, di) => `
      <div class="card bloco">
        <div class="bloco__top bloco__top--dia">
          ${campo('Nome do dia', `d.${di}.nome`, dia.nome, 'placeholder="Ex.: A · Peito e tríceps"')}
          <button class="x" type="button" data-del="d.${di}" aria-label="Apagar dia">×</button>
        </div>
        ${dia.ex.map((x, xi) => `
          <div class="item">
            <div class="item__l1">
              ${campo('Exercício', `d.${di}.ex.${xi}.n`, x.n, 'placeholder="Comece a digitar: supino, agachamento…" list="catalogo-ex" autocomplete="off"')}
              <button class="x" type="button" data-del="d.${di}.ex.${xi}" aria-label="Apagar exercício">×</button>
            </div>
            <div class="item__l2 item__l2--ex">
              <label>Tipo<select data-path="d.${di}.ex.${xi}.tipo"><option value="reps"${x.tipo !== 'tempo' ? ' selected' : ''}>Repetições</option><option value="tempo"${x.tipo === 'tempo' ? ' selected' : ''}>Tempo</option></select></label>
              ${campo('Séries', `d.${di}.ex.${xi}.s`, x.s, 'inputmode="numeric"')}
              ${campo(x.tipo === 'tempo' ? 'Segundos' : 'Reps', `d.${di}.ex.${xi}.r`, x.r, x.tipo === 'tempo' ? 'inputmode="numeric"' : 'placeholder="8–10"')}
              ${campo('Descanso (s)', `d.${di}.ex.${xi}.d`, x.d, 'inputmode="numeric"')}
            </div>
            ${campo('Observação', `d.${di}.ex.${xi}.o`, x.o, 'placeholder="Opcional"')}
            ${campo('Opções de troca (aparelho ocupado)', `d.${di}.ex.${xi}.alt`, Array.isArray(x.alt) ? x.alt.join(', ') : x.alt || '', 'placeholder="Ex.: Leg press, Agachamento no Smith" list="catalogo-ex" autocomplete="off"')}
          </div>`).join('')}
        <div class="bloco__acts"><button class="btn btn--acc mini" type="button" data-bib="${di}">Biblioteca de exercícios</button><button class="btn btn--line mini" type="button" data-add="d.${di}">+ exercício</button></div>
      </div>`).join('');
  }

  function total() {
    const t = Fit.macros(cur.dieta.refeicoes.flatMap((r) => r.itens).map((i) => ({ kcal: num(i.kcal), p: num(i.p), c: num(i.c), g: num(i.g) })));
    const r = (v) => Math.round(v);
    $('total').innerHTML = `<div><small>Total do dia</small><b class="num">${r(t.kcal)}</b> <small>kcal</small></div><div><small>Proteína</small><b class="num">${r(t.p)}g</b></div><div><small>Carbo</small><b class="num">${r(t.c)}g</b></div><div><small>Gordura</small><b class="num">${r(t.g)}g</b></div>`;
  }

  // caminho "r.0.itens.1.kcal" → objeto dentro de cur.dieta.refeicoes / cur.treino.dias
  function alvo(path) {
    const p = path.split('.'), raiz = p.shift() === 'r' ? cur.dieta.refeicoes : cur.treino.dias, chave = p.pop();
    return [p.reduce((o, k) => o[k], raiz), chave];
  }
  const s2 = $('wiz');
  s2.addEventListener('input', (ev) => {
    const path = ev.target.dataset.path; if (!path) return;
    const [o, k] = alvo(path); o[k] = ev.target.value;
    if (o.ref && /^r\.\d+\.itens\.\d+\.q$/.test(path)) recalc(o, path.slice(0, -2));
    else if (o.ref && /^r\.\d+\.itens\.\d+\.(kcal|p|c|g)$/.test(path)) { delete o.ref; const [, ri, , ii] = path.split('.'); $(`ref-${ri}-${ii}`)?.remove(); } // valor digitado à mão: vira item manual
    if (path.startsWith('r.')) total();
  });
  s2.addEventListener('change', (ev) => { if (ev.target.dataset.path?.endsWith('.tipo')) desenharTreino(); });
  s2.addEventListener('click', (ev) => {
    const bib = ev.target.closest('[data-bib]'); if (bib) return abreBib(+bib.dataset.bib);
    const bal = ev.target.closest('[data-bibal]'); if (bal) return abreBibAl(+bal.dataset.bibal);
    const tf = ev.target.closest('[data-trfora]'); if (tf) { const [ri, ii] = tf.dataset.trfora.split('.'), it = cur.dieta.refeicoes[ri].itens[ii]; (it.trFora ||= []).push(tf.dataset.n); $(`tr-${ri}-${ii}`).outerHTML = trocasHtml(it, ri, ii); return; }
    const add = ev.target.closest('[data-add]'), del = ev.target.closest('[data-del]');
    if (add) {
      const [tipo, i] = add.dataset.add.split('.');
      if (tipo === 'r') { cur.dieta.refeicoes[i].itens.push(vazioItem()); desenharDieta(); } else { cur.treino.dias[i].ex.push(vazioEx()); desenharTreino(); }
    } else if (del) {
      // "r.0" = refeição 0 · "r.0.itens.1" = alimento 1 da refeição 0 (idem "d." para treino)
      const p = del.dataset.del.split('.'), i = +p.pop(), raiz = p[0] === 'r' ? cur.dieta.refeicoes : cur.treino.dias;
      const arr = p.length === 1 ? raiz : raiz[p[1]][p[2]];
      arr.splice(i, 1);
      if (!arr.length) arr.push(p.length === 1 ? (p[0] === 'r' ? vazioRef() : vazioDia()) : (p[0] === 'r' ? vazioItem() : vazioEx()));
      p[0] === 'r' ? desenharDieta() : desenharTreino();
    }
  });
  $('addRef').onclick = () => { cur.dieta.refeicoes.push(vazioRef(cur.dieta.refeicoes.length)); desenharDieta(); };
  $('addDia').onclick = () => { cur.treino.dias.push(vazioDia()); desenharTreino(); };
  $('fAgua').oninput = (ev) => (cur.dieta.agua = ev.target.value);
  $('fSupl').oninput = (ev) => (cur.dieta.suplTxt = ev.target.value);
  $('fObs').oninput = (ev) => (cur.obs = ev.target.value);
  $('exemplo').onclick = () => {
    const x = window.PLANO_EXEMPLO, temAlgo = cur.dieta.refeicoes.some((r) => r.itens.some((i) => i.a)) || cur.treino.dias.some((d) => d.ex.some((z) => z.n));
    if (temAlgo && !confirm('Trocar o que já foi preenchido pelo exemplo?')) return;
    cur.dieta = clone(x.dieta); cur.treino = clone(x.treino); cur.obs = x.obs;
    $('fAgua').value = String(x.dieta.agua).replace('.', ','); $('fObs').value = x.obs;
    desenharPlano(); toast('Exemplo preenchido');
  };

  // plano no formato que a página do aluno lê (sem linhas vazias)
  function montarPlano() {
    const erros = [], plano = { v: 1, nome: cur.nome.trim(), ate: cur.ate, obs: cur.obs.trim(), ...(cur.eu ? { eu: true } : {}) };
    if (temDieta(cur.contrato)) {
      const refeicoes = cur.dieta.refeicoes.map((r) => ({
        h: r.h, t: r.t.trim() || 'Refeição', trocas: (r.trocas || '').trim(), ...(r.foto ? { foto: r.foto } : {}), ...(r.opN ? { opN: r.opN } : {}), ...(r.ops?.length ? { ops: r.ops } : {}),
        itens: r.itens.filter((i) => String(i.a).trim()).map((i) => ({ a: String(i.a).trim(), q: String(i.q || '').trim(), kcal: num(i.kcal), p: num(i.p), c: num(i.c), g: num(i.g), ...(i.ref ? { ref: i.ref } : {}), ...(i.trFora?.length ? { trFora: i.trFora } : {}), ...(equivalentes(i).length ? { tr: equivalentes(i).map(({ nota, ...x }) => x) } : {}) }))
      })).filter((r) => r.itens.length);
      if (!refeicoes.length) erros.push('Coloque pelo menos um alimento na dieta (ou toque em "Usar exemplo").');
      const suplementos = String(cur.dieta.suplTxt ?? suplTxt(cur.dieta.suplementos)).split('\n').map((l) => l.split(/\s+·\s+|\s*\|\s*/).map((x) => x.trim())).filter((p) => p[0]).slice(0, 20).map(([n, dose = '', quando = '', como = '']) => ({ n, dose, quando, como }));
      plano.dieta = { agua: num(cur.dieta.agua) || 2, refeicoes, ...(suplementos.length ? { suplementos } : {}) };
    }
    if (temTreino(cur.contrato)) {
      const dias = cur.treino.dias.map((d, i) => ({
        nome: d.nome.trim() || `Treino ${String.fromCharCode(65 + i)}`,
        ex: d.ex.filter((x) => String(x.n).trim()).map((x) => {
          const o = { n: String(x.n).trim(), s: Math.max(1, Math.round(num(x.s)) || 1), r: String(x.r ?? '').trim() || '10', d: Math.round(num(x.d)), tipo: x.tipo === 'tempo' ? 'tempo' : 'reps' };
          if (String(x.o || '').trim()) o.o = String(x.o).trim();
          const alt = (Array.isArray(x.alt) ? x.alt : String(x.alt || '').split(',')).map((t) => String(t).trim()).filter((t) => t && t !== o.n).slice(0, 4);
          if (alt.length) o.alt = alt;
          return o;
        })
      })).filter((d) => d.ex.length);
      if (!dias.length) erros.push('Coloque pelo menos um exercício no treino (ou toque em "Usar exemplo").');
      plano.treino = { dias };
    }
    return { plano, erros };
  }

  async function salvar() {
    const { plano, erros } = montarPlano();
    if (erros.length) { $('err').textContent = erros.join('\n'); return false; }
    const tk = alunos[idx]?.token || novoId(), link = linkDe(tk, await Fit.encode(plano));
    const antes = alunos[idx] || {}, pags = [...(antes.pags || [])];
    if (cur.status === 'ok' && !semCobranca(cur.contrato) && (!alunos[idx] || antes.status === 'pix')) pags.push({ d: hoje(), v: valorPlano(cur.contrato), ref: nomeContrato(cur.contrato) });
    const a = { ...antes, pags, id: antes.id || novoId(), token: tk, nome: plano.nome, fone: cur.fone.replace(/\D/g, ''), email: cur.email.trim().toLowerCase(), contrato: cur.contrato, ate: cur.ate, status: cur.status, plano, link, criado: alunos[idx]?.criado || hoje(), editado: hoje(), ...(alunos[idx] ? {} : { sit: 'ativo', sitNova: 'ativo' }) };
    if (a.sit === 'convite' && temPlano(a)) { a.sit = 'ativo'; a.sitNova = 'ativo'; toast('Plano liberado: o aluno já vê no app'); } // montou o plano = liberou (antes ficava preso em "em preparação")
    if (idx == null || !alunos[idx]) { alunos.unshift(a); idx = 0; } else alunos[idx] = a;
    save(); cur.link = link; $('wzTitulo').textContent = a.nome;
    return true;
  }

  // ---- passo 3
  function mensagem(a) {
    const primeiro = a.nome.split(' ')[0], [st] = status(a);
    if (st === 'pix') return `Oi, ${primeiro}! Para confirmar seu plano (${nomeContrato(a.contrato)}), o Pix é: CHAVE-PIX-AQUI. Me manda o comprovante por aqui que eu libero seu acesso.`;
    if (st === 'quase' || st === 'venc') return `Oi, ${primeiro}! Seu plano ${st === 'venc' ? 'venceu' : 'vence'} em ${dataBR(a.ate)}. Quer renovar? É só me responder por aqui.`;
    if (a.vinc) return `Oi, ${primeiro}! Atualizei seu plano no Rizer Fit. Abra o app: ${base}`;
    if (espera(a)) return `Oi, ${primeiro}! Seu plano está pronto no Rizer Fit. ${comoEntra(a)}.`;
    return `Oi, ${primeiro}! Seu plano está pronto. Abra aqui e salve nos favoritos: ${a.link}`;
  }
  function desenharEnvio() {
    const a = alunos[idx], [, txt] = status(a);
    document.querySelector('[data-passo="3"] .pn__h2').innerHTML = a.plano?.eu ? 'Seu plano está pronto' : 'Link de <span id="envNome"></span>';
    if (!a.plano?.eu) $('envNome').textContent = a.nome.split(' ')[0];
    $('envInfo').textContent = `${nomeContrato(a.contrato)} · até ${dataBR(a.ate)} · ${txt}`;
    const semLink = !a.plano?.eu && (a.vinc || espera(a)); // com e-mail não precisa de link: o pedido (ou o plano) já está no app
    if (semLink) document.querySelector('[data-passo="3"] .pn__h2').innerHTML = a.vinc ? `Plano de ${e(a.nome.split(' ')[0])} atualizado` : `Pedido enviado para ${e(a.nome.split(' ')[0])}`;
    $('envComo').hidden = !semLink; $('envComo').textContent = a.vinc ? 'Já aparece no app do aluno. Não precisa mandar nada.' : `O pedido já está no app. Quando ele entrar com ${a.email}, é só tocar em Aceitar.`;
    $('envLink').hidden = $('copiar').hidden = semLink; $('enviar').textContent = semLink ? 'Avisar no WhatsApp' : 'Enviar no WhatsApp';
    $('envLink').value = a.link;
    $('envMsg').textContent = `Mensagem: "${mensagem(a).replace(a.link, '[link]')}"`;
    $('enviarEmail').hidden = !(conta && a.email);
    if (a.email) $('enviarEmail').textContent = a.vinc ? `Mandar link de entrada para ${a.email}` : 'Avisar por e-mail';
    // plano para si: abrir o app em vez de mandar no WhatsApp
    const eu = !!a.plano?.eu, p3 = document.querySelector('[data-passo="3"]');
    p3.classList.toggle('wz--eu', eu);
    if (eu) {
      $('envInfo').textContent = conta ? 'Salvo na sua conta: abre em qualquer celular em que você entrar.' : 'Salvo neste celular. Abra o app e salve nos favoritos (ou na tela de início). Para não perder em outro celular, entre com seu e-mail no botão do topo.';
      $('envMsg').textContent = '';
    }
    let ab = $('abrirEu'); if (!ab) { ab = document.createElement('a'); ab.id = 'abrirEu'; ab.className = 'btn btn--acc btn--block'; ab.target = '_blank'; ab.rel = 'noopener'; ab.textContent = 'Abrir meu app'; $('enviar').before(ab); }
    ab.hidden = !eu; ab.href = a.link;
  }
  // aluno com e-mail: recebe um link de acesso; ao entrar no app, o plano dele aparece (meus_planos no banco)
  $('enviarEmail').onclick = async () => {
    const a = alunos[idx], b = $('enviarEmail'); if (!a?.email || !sb) return;
    b.disabled = true;
    try {
      await sincronizarAgora();
      const { error } = await sb.auth.signInWithOtp({ email: a.email, options: { emailRedirectTo: base, shouldCreateUser: true } });
      if (error) throw error;
      toast(`Acesso enviado para ${a.email}. Peça para olhar o spam também.`);
    } catch (err) { toast(/rate|limit|seconds/i.test(String(err?.message)) ? 'Muitos e-mails em pouco tempo. Tente de novo em alguns minutos ou mande o link pelo WhatsApp.' : 'Não deu para mandar o e-mail agora. Mande o link pelo WhatsApp.'); }
    finally { b.disabled = false; }
  };
  $('enviar').onclick = () => {
    const a = alunos[idx];
    if (!a.fone) { toast('Coloque o WhatsApp do aluno no passo 1'); return; }
    Fit.abreWa(Fit.wa(foneWa(a.fone), mensagem(a)));
  };
  $('copiar').onclick = async () => {
    const l = alunos[idx].link;
    try { await navigator.clipboard.writeText(l); } catch { $('envLink').select(); document.execCommand('copy'); }
    toast('Link copiado');
  };
  $('ver').onclick = () => open(alunos[idx].link, '_blank', 'noopener');
  $('envLink').onfocus = (ev) => ev.target.select();
  $('apagar').onclick = () => {
    if (idx == null || !alunos[idx]) return;
    if (!confirm(conta ? `Apagar ${alunos[idx].nome}? Ele vai para a Lixeira por 30 dias (em Alunos), com treinos e pagamentos, e dá para trazer de volta.` : `Apagar ${alunos[idx].nome} deste navegador? Não dá para desfazer (o link que o aluno já tem continua funcionando).`)) return;
    alunos.splice(idx, 1); idx = null; save(); toast('Aluno apagado'); irAba('alunos');
  };

  // ---- navegação do assistente
  $('proximo').onclick = async () => {
    if (passo === 1) {
      if (!cur.nome.trim()) { $('err').textContent = 'Escreva o nome do aluno.'; $('fNome').focus(); return; }
      if (!cur.ate) { $('err').textContent = 'Escolha a data de validade.'; return; }
      const f = cur.fone.replace(/\D/g, '');
      if (f && f.length < 10) { $('err').textContent = 'WhatsApp com DDD: pelo menos 10 números.'; return; }
      if (cur.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cur.email.trim())) { $('err').textContent = 'Confira o e-mail do aluno (ex.: nome@gmail.com).'; $('fEmail').focus(); return; }
      // aluno já salvo: atualiza status/validade sem obrigar a refazer o plano
      ir(2);
    } else if (passo === 2) {
      $('proximo').disabled = true;
      try { if (await salvar()) { ir(3); toast('Link pronto'); } } finally { $('proximo').disabled = false; }
    } else fechar();
  };
  $('anterior').onclick = () => (passo === 1 ? fechar() : ir(passo - 1));
  $('passos').onclick = async (ev) => {
    const li = ev.target.closest('li'); if (!li) return;
    const p = +li.dataset.p;
    if (p < passo) ir(p);
    else if (p > passo) $('proximo').click();
  };
  $('fechar').onclick = fechar;

  // ---------- exportar / importar ----------
  const exportar = () => {
    if (!alunos.length) { toast('Nenhum aluno para exportar'); return; }
    const blob = new Blob([JSON.stringify({ app: 'rizer-fit', versao: 1, exportado: new Date().toISOString(), alunos }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `alunos-${hoje()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const importar = async (ev) => {
    const file = ev.target.files[0]; ev.target.value = ''; if (!file) return;
    try {
      const j = JSON.parse(await file.text()), lista = Array.isArray(j) ? j : j.alunos;
      if (!Array.isArray(lista)) throw new Error();
      const validos = lista.filter((a) => a && a.nome && a.ate);
      if (!validos.length) throw new Error();
      const ids = new Set(alunos.map((a) => a.id));
      const novos = validos.filter((a) => !a.id || !ids.has(a.id));
      if (!confirm(`Importar ${novos.length} aluno(s)? ${validos.length - novos.length ? `${validos.length - novos.length} já estavam aqui e serão ignorados.` : ''}`)) return;
      alunos = [...novos, ...alunos]; await migrar(); save(); draw(); toast(`${novos.length} aluno(s) importado(s)`);
    } catch { toast('Arquivo inválido'); }
  };

  migrar().then(nuvemInicio).then(draw);
})();

// sugestões de exercício (catálogo com desenho): o profissional digita e escolhe; o aluno vê o boneco certo
(() => {
  const dl = document.createElement('datalist'); dl.id = 'catalogo-ex';
  dl.innerHTML = (window.EXERCICIOS || []).map((c) => `<option value="${c.n}">${c.g}</option>`).join('');
  document.body.appendChild(dl);
})();
