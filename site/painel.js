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
  const save = () => localStorage.setItem(KEY, JSON.stringify(alunos));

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
  const precoMes = (c) => { const [k, pk] = c.split(':'); return F.planos[k]?.[pk] || 0; };
  const nomeContrato = (c) => { const [k, pk] = c.split(':'); return `${F.planos[k]?.nome || ''} · ${F.periodos[pk]?.nome || ''}`; };

  function status(a) {
    if (a.status === 'pix') return ['pix', 'Aguardando Pix'];
    const d = diasPara(a.ate);
    return d < 0 ? ['venc', 'Vencido'] : d <= 7 ? ['quase', d === 0 ? 'Vence hoje' : `Vence em ${d}d`] : ['ok', 'Ativo'];
  }

  // ---------- tela inicial ----------
  function home() {
    const c = { pix: 0, ok: 0, quase: 0, venc: 0 };
    alunos.forEach((a) => c[status(a)[0]]++);
    const receita = alunos.filter((a) => ['ok', 'quase'].includes(status(a)[0])).reduce((t, a) => t + precoMes(a.contrato), 0);
    $('kpis').innerHTML = [['Ativos', c.ok + c.quase], ['Aguardando Pix', c.pix], ['Vence em 7 dias', c.quase], ['Receita/mês', Fit.brl(receita)]]
      .map(([t, v]) => `<div class="kpi"><small>${t}</small><b class="num">${v}</b></div>`).join('');
    $('lista').innerHTML = alunos.length
      ? alunos.map((a, i) => { const [cls, txt] = status(a); return `<button class="al" type="button" data-i="${i}"><span><b>${e(a.nome)}</b><small>${e(nomeContrato(a.contrato))} · até ${dataBR(a.ate)}</small></span><span class="st st--${cls}">${txt}</span></button>`; }).join('')
      : '<p class="vazio">Nenhum aluno ainda.<br>Toque em <b>+ Novo aluno</b> para começar.</p>';
  }

  // ---------- assistente ----------
  let cur = null, idx = null, passo = 1, dataManual = false;
  const vazioItem = () => ({ a: '', q: '', kcal: '', p: '', c: '', g: '' });
  const vazioRef = () => ({ h: '', t: '', itens: [vazioItem()], trocas: '' });
  const vazioEx = () => ({ n: '', s: 3, r: '12', d: 60, tipo: 'reps', o: '' });
  const vazioDia = () => ({ nome: '', ex: [vazioEx()] });
  const ateDe = (contrato) => { const m = F.periodos[contrato.split(':')[1]]?.meses || 1, d = new Date(); d.setMonth(d.getMonth() + m); return d.toLocaleDateString('sv'); };

  $('fPlano').innerHTML = Object.entries(F.planos).map(([k, p]) => `<optgroup label="${e(p.nome)}">${Object.entries(F.periodos).map(([pk, per]) => `<option value="${k}:${pk}">${e(p.nome)} · ${e(per.nome)} (${Fit.brl(p[pk])}/mês)</option>`).join('')}</optgroup>`).join('');

  function abrir(i) {
    idx = i;
    const a = i == null ? null : alunos[i];
    const contrato = a?.contrato || 'combo:mensal';
    cur = {
      nome: a?.nome || '', fone: a?.fone || '', contrato, ate: a?.ate || ateDe(contrato), status: a?.status || 'pix',
      obs: a?.plano?.obs || '',
      dieta: clone(a?.plano?.dieta || { agua: 2.5, refeicoes: [vazioRef()] }),
      treino: clone(a?.plano?.treino || { dias: [vazioDia()] }),
      link: a?.link || ''
    };
    if (!cur.dieta.refeicoes?.length) cur.dieta.refeicoes = [vazioRef()];
    if (!cur.treino.dias?.length) cur.treino.dias = [vazioDia()];
    dataManual = !!a;
    $('wzTitulo').textContent = a ? a.nome : 'Novo aluno';
    $('fNome').value = cur.nome; $('fFone').value = cur.fone; $('fPlano').value = cur.contrato; $('fAte').value = cur.ate;
    $('fAgua').value = String(cur.dieta.agua ?? '').replace('.', ','); $('fObs').value = cur.obs;
    marcaStatus();
    $('home').hidden = true; $('wiz').hidden = false;
    ir(a ? 2 : 1);
  }
  function fechar() { $('wiz').hidden = true; $('home').hidden = false; home(); scrollTo(0, 0); }

  function marcaStatus() { $('fStatus').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === cur.status)); }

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
  $('fAte').oninput = (ev) => { cur.ate = ev.target.value; dataManual = true; };
  $('fPlano').onchange = (ev) => { cur.contrato = ev.target.value; if (!dataManual) $('fAte').value = cur.ate = ateDe(cur.contrato); };
  $('fStatus').onclick = (ev) => { const b = ev.target.closest('button'); if (b) { cur.status = b.dataset.v; marcaStatus(); } };

  // ---- passo 2
  const campo = (rot, path, val, extra = '') => `<label>${rot}<input data-path="${path}" value="${e(val ?? '')}" ${extra}></label>`;
  const numAttr = 'inputmode="decimal" autocomplete="off"';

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
              ${campo('kcal', `r.${ri}.itens.${ii}.kcal`, it.kcal, numAttr)}
              ${campo('Prot. g', `r.${ri}.itens.${ii}.p`, it.p, numAttr)}
              ${campo('Carbo g', `r.${ri}.itens.${ii}.c`, it.c, numAttr)}
              ${campo('Gord. g', `r.${ri}.itens.${ii}.g`, it.g, numAttr)}
            </div>
          </div>`).join('')}
        <button class="btn btn--line mini" type="button" data-add="r.${ri}">+ alimento</button>
        ${campo('Trocas liberadas', `r.${ri}.trocas`, r.trocas, 'placeholder="Ex.: Pão ↔ 2 fatias de pão integral"')}
      </div>`).join('');
    total();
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
          </div>`).join('')}
        <button class="btn btn--line mini" type="button" data-add="d.${di}">+ exercício</button>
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
    if (path.startsWith('r.')) total();
  });
  s2.addEventListener('change', (ev) => { if (ev.target.dataset.path?.endsWith('.tipo')) desenharTreino(); });
  s2.addEventListener('click', (ev) => {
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
  $('addRef').onclick = () => { cur.dieta.refeicoes.push(vazioRef()); desenharDieta(); };
  $('addDia').onclick = () => { cur.treino.dias.push(vazioDia()); desenharTreino(); };
  $('fAgua').oninput = (ev) => (cur.dieta.agua = ev.target.value);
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
    const erros = [], plano = { v: 1, nome: cur.nome.trim(), ate: cur.ate, obs: cur.obs.trim() };
    if (temDieta(cur.contrato)) {
      const refeicoes = cur.dieta.refeicoes.map((r) => ({
        h: r.h, t: r.t.trim() || 'Refeição', trocas: (r.trocas || '').trim(),
        itens: r.itens.filter((i) => String(i.a).trim()).map((i) => ({ a: String(i.a).trim(), q: String(i.q || '').trim(), kcal: num(i.kcal), p: num(i.p), c: num(i.c), g: num(i.g) }))
      })).filter((r) => r.itens.length);
      if (!refeicoes.length) erros.push('Coloque pelo menos um alimento na dieta (ou toque em "Usar exemplo").');
      plano.dieta = { agua: num(cur.dieta.agua) || 2, refeicoes };
    }
    if (temTreino(cur.contrato)) {
      const dias = cur.treino.dias.map((d, i) => ({
        nome: d.nome.trim() || `Treino ${String.fromCharCode(65 + i)}`,
        ex: d.ex.filter((x) => String(x.n).trim()).map((x) => {
          const o = { n: String(x.n).trim(), s: Math.max(1, Math.round(num(x.s)) || 1), r: String(x.r ?? '').trim() || '10', d: Math.round(num(x.d)), tipo: x.tipo === 'tempo' ? 'tempo' : 'reps' };
          if (String(x.o || '').trim()) o.o = String(x.o).trim();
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
    const link = `${base}#${await Fit.encode(plano)}`;
    const a = { id: alunos[idx]?.id || Date.now().toString(36), nome: plano.nome, fone: cur.fone.replace(/\D/g, ''), contrato: cur.contrato, ate: cur.ate, status: cur.status, plano, link, criado: alunos[idx]?.criado || hoje(), editado: hoje() };
    if (idx == null || !alunos[idx]) { alunos.unshift(a); idx = 0; } else alunos[idx] = a;
    save(); cur.link = link; $('wzTitulo').textContent = a.nome;
    return true;
  }

  // ---- passo 3
  function mensagem(a) {
    const primeiro = a.nome.split(' ')[0], [st] = status(a);
    if (st === 'pix') return `Oi, ${primeiro}! Para confirmar seu plano (${nomeContrato(a.contrato)}), o Pix é: CHAVE-PIX-AQUI. Me manda o comprovante por aqui que eu libero seu acesso.`;
    if (st === 'quase' || st === 'venc') return `Oi, ${primeiro}! Seu plano ${st === 'venc' ? 'venceu' : 'vence'} em ${dataBR(a.ate)}. Quer renovar? É só me responder por aqui.`;
    return `Oi, ${primeiro}! Seu plano está pronto. Abra aqui e salve nos favoritos: ${a.link}`;
  }
  function desenharEnvio() {
    const a = alunos[idx], [, txt] = status(a);
    $('envNome').textContent = a.nome.split(' ')[0];
    $('envInfo').textContent = `${nomeContrato(a.contrato)} · até ${dataBR(a.ate)} · ${txt}`;
    $('envLink').value = a.link;
    $('envMsg').textContent = `Mensagem: "${mensagem(a).replace(a.link, '[link]')}"`;
  }
  const foneWa = (f) => (f.length === 10 || f.length === 11 ? '55' + f : f);
  $('enviar').onclick = () => {
    const a = alunos[idx];
    if (!a.fone) { toast('Coloque o WhatsApp do aluno no passo 1'); return; }
    open(Fit.wa(foneWa(a.fone), mensagem(a)), '_blank', 'noopener');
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
    if (!confirm(`Apagar ${alunos[idx].nome} deste navegador? Não dá para desfazer (o link que o aluno já tem continua funcionando).`)) return;
    alunos.splice(idx, 1); save(); toast('Aluno apagado'); fechar();
  };

  // ---- navegação do assistente
  $('proximo').onclick = async () => {
    if (passo === 1) {
      if (!cur.nome.trim()) { $('err').textContent = 'Escreva o nome do aluno.'; $('fNome').focus(); return; }
      if (!cur.ate) { $('err').textContent = 'Escolha a data de validade.'; return; }
      const f = cur.fone.replace(/\D/g, '');
      if (f && f.length < 10) { $('err').textContent = 'WhatsApp com DDD: pelo menos 10 números.'; return; }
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
  $('novo').onclick = () => abrir(null);
  $('lista').onclick = (ev) => { const b = ev.target.closest('[data-i]'); if (b) abrir(+b.dataset.i); };

  // ---------- exportar / importar ----------
  $('exportar').onclick = () => {
    if (!alunos.length) { toast('Nenhum aluno para exportar'); return; }
    const blob = new Blob([JSON.stringify({ app: 'rizer-fit', versao: 1, exportado: new Date().toISOString(), alunos }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `alunos-${hoje()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('importar').onchange = async (ev) => {
    const file = ev.target.files[0]; ev.target.value = ''; if (!file) return;
    try {
      const j = JSON.parse(await file.text()), lista = Array.isArray(j) ? j : j.alunos;
      if (!Array.isArray(lista)) throw new Error();
      const validos = lista.filter((a) => a && a.nome && a.ate);
      if (!validos.length) throw new Error();
      const ids = new Set(alunos.map((a) => a.id));
      const novos = validos.filter((a) => !a.id || !ids.has(a.id));
      if (!confirm(`Importar ${novos.length} aluno(s)? ${validos.length - novos.length ? `${validos.length - novos.length} já estavam aqui e serão ignorados.` : ''}`)) return;
      alunos = [...novos, ...alunos]; await migrar(); save(); home(); toast(`${novos.length} aluno(s) importado(s)`);
    } catch { toast('Arquivo inválido'); }
  };

  migrar().then(home);
})();

// sugestões de exercício (catálogo com desenho): o profissional digita e escolhe; o aluno vê o boneco certo
(() => {
  const dl = document.createElement('datalist'); dl.id = 'catalogo-ex';
  dl.innerHTML = (window.EXERCICIOS || []).map((c) => `<option value="${c.n}">${c.g}</option>`).join('');
  document.body.appendChild(dl);
})();
