/* Painel do profissional (versão grátis): alunos salvos neste navegador; o plano vira um link. */
(() => {
  const F = window.FIT, $ = (id) => document.getElementById(id), e = Fit.esc, f = $('form');
  Fit.tema();
  $('titulo').textContent = `Painel · ${F.marca}`;
  const KEY = 'rf-painel';
  let alunos = JSON.parse(localStorage.getItem(KEY) || '[]'), sel = null;
  const save = () => localStorage.setItem(KEY, JSON.stringify(alunos));
  const toast = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 1800); };
  const base = new URL('aluno.html', location.href).href;
  const diasPara = (d) => Math.ceil((new Date(d + 'T23:59') - new Date()) / 864e5);

  f.plano.innerHTML = Object.entries(F.planos).flatMap(([k, p]) => Object.entries(F.periodos).map(([pk, per]) => `<option value="${k}:${pk}">${e(p.nome)} · ${e(per.nome)}</option>`)).join('');

  function status(a) {
    if (a.status === 'pix') return ['pix', 'Aguardando Pix'];
    const d = diasPara(a.ate);
    return d < 0 ? ['venc', 'Vencido'] : d <= 7 ? ['quase', `Vence em ${d}d`] : ['ok', 'Ativo'];
  }

  function lista() {
    const c = { pix: 0, ok: 0, quase: 0, venc: 0 };
    alunos.forEach((a) => c[status(a)[0]]++);
    const receita = alunos.filter((a) => status(a)[0] !== 'pix' && status(a)[0] !== 'venc').reduce((t, a) => { const [k, pk] = a.plano.split(':'); return t + (F.planos[k]?.[pk] || 0); }, 0);
    $('kpis').innerHTML = [['Ativos', c.ok + c.quase], ['Aguardando Pix', c.pix], ['Renovar (7 dias)', c.quase], ['Vencidos', c.venc], ['Receita/mês ativa', Fit.brl(receita)]]
      .map(([t, v]) => `<div class="kpi"><small>${t}</small><b class="num">${v}</b></div>`).join('');
    $('lista').innerHTML = alunos.length ? alunos.map((a, i) => { const [cls, txt] = status(a); return `<button class="al ${i === sel ? 'sel' : ''}" data-i="${i}"><span><b>${e(a.nome)}</b><small>${e(F.planos[a.plano.split(':')[0]]?.nome || '')} · até ${new Date(a.ate + 'T12:00').toLocaleDateString('pt-BR')}</small></span><span class="st st--${cls}">${txt}</span></button>`; }).join('')
      : '<p class="mut">Nenhum aluno ainda. Toque em "Novo aluno" ou "Preencher exemplo".</p>';
  }

  function abrir(i) {
    sel = i; const a = alunos[i] || { nome: '', fone: '', status: 'pix', ate: new Date(Date.now() + 30 * 864e5).toLocaleDateString('sv'), plano: 'combo:trimestral', obs: '', dieta: '', treino: '', agua: '2,5' };
    for (const k of ['nome', 'fone', 'status', 'ate', 'plano', 'obs', 'dieta', 'treino', 'agua']) f[k].value = a[k] ?? '';
    $('err').textContent = ''; lista();
  }

  async function montar() {
    const d = Formato.lerDieta(f.dieta.value), t = Formato.lerTreino(f.treino.value);
    const [k] = f.plano.value.split(':');
    const usaDieta = k !== 'treino', usaTreino = k !== 'dieta';
    const erros = [...(usaDieta ? d.erros : []), ...(usaTreino ? t.erros : [])];
    if (usaDieta && !d.refeicoes.length) erros.push('O plano inclui dieta, mas nenhuma refeição com alimento foi lida.');
    if (usaTreino && !t.dias.length) erros.push('O plano inclui treino, mas nenhum dia com exercício foi lido.');
    $('err').textContent = erros.join('\n');
    if (erros.length) return null;
    const plano = { v: 1, nome: f.nome.value.trim(), ate: f.ate.value, obs: f.obs.value.trim() };
    if (usaDieta) plano.dieta = { agua: parseFloat(f.agua.value.replace(',', '.')) || 2, refeicoes: d.refeicoes };
    if (usaTreino) plano.treino = { dias: t.dias };
    return `${base}#${await Fit.encode(plano)}`;
  }

  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const link = await montar(); if (!link) return;
    const a = { nome: f.nome.value.trim(), fone: f.fone.value.replace(/\D/g, ''), status: f.status.value, ate: f.ate.value, plano: f.plano.value, obs: f.obs.value, dieta: f.dieta.value, treino: f.treino.value, agua: f.agua.value, link };
    if (sel == null || !alunos[sel]) { alunos.unshift(a); sel = 0; } else alunos[sel] = a;
    save(); lista(); toast(`Link pronto (${link.length} caracteres)`);
  };
  const atual = () => alunos[sel]?.link || (toast('Salve primeiro'), null);
  $('copiar').onclick = async () => { const l = atual(); if (l) { await navigator.clipboard.writeText(l); toast('Link copiado'); } };
  $('abrir').onclick = () => { const l = atual(); if (l) open(l, '_blank'); };
  $('enviar').onclick = () => {
    const a = alunos[sel], l = atual(); if (!l) return;
    if (!a.fone) return toast('Coloque o WhatsApp do aluno');
    const primeiro = a.nome.split(' ')[0], msg = a.status === 'pix'
      ? `Oi, ${primeiro}! Para confirmar seu plano, o Pix é: CHAVE-PIX-AQUI. Me manda o comprovante por aqui.`
      : diasPara(a.ate) <= 7 ? `Oi, ${primeiro}! Seu plano vence em ${new Date(a.ate + 'T12:00').toLocaleDateString('pt-BR')}. Quer renovar?` : `Oi, ${primeiro}! Seu plano está pronto. Abra aqui (salve nos favoritos): ${l}`;
    open(Fit.wa(a.fone.length <= 11 ? '55' + a.fone : a.fone, msg), '_blank');
  };
  $('exemplo').onclick = () => {
    const x = window.PLANO_EXEMPLO;
    f.nome.value ||= x.nome; f.obs.value = x.obs; f.dieta.value = Formato.escreverDieta(x.dieta); f.treino.value = Formato.escreverTreino(x.treino);
    f.agua.value = String(x.dieta.agua).replace('.', ',');
  };
  $('apagar').onclick = () => { if (sel != null && alunos[sel] && confirm(`Apagar ${alunos[sel].nome} deste navegador?`)) { alunos.splice(sel, 1); save(); abrir(null); } };
  $('novo').onclick = () => abrir(null);
  $('lista').onclick = (ev) => { const b = ev.target.closest('[data-i]'); if (b) abrir(+b.dataset.i); };
  abrir(alunos.length ? 0 : null);
})();
