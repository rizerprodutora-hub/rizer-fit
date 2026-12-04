(() => {
  const F = window.FIT, $ = (id) => document.getElementById(id), e = Fit.esc;
  Fit.tema();
  document.title = `${F.marca} · Nutrição e treino`;
  $('demoBar').hidden = !F.demo;
  $('marca').textContent = F.marca;
  $('slogan').textContent = F.slogan;
  $('cidade').textContent = F.cidade;
  $('registros').innerHTML = F.equipe.map((p) => `<span class="chip">${e(p.papel)} · ${e(p.registro)}</span>`).join('');
  $('lnkWa').href = Fit.wa(F.whatsapp, `Oi! Vim pelo link da bio da ${F.marca}.`);
  $('lnkIg').href = `https://instagram.com/${F.instagram}`;
  $('lnkPerdi').href = Fit.wa(F.whatsapp, 'Oi! Sou aluno e preciso do meu link do plano de novo.');

  // ---- planos
  let plano = Object.keys(F.planos).find((k) => F.planos[k].destaque) || 'dieta', periodo = 'trimestral';
  const seg = (box, obj, get, set) => {
    box.innerHTML = Object.entries(obj).map(([k, v]) => `<button type="button" data-k="${k}">${e(v.nome)}</button>`).join('');
    box.onclick = (ev) => { const b = ev.target.closest('button'); if (b) { set(b.dataset.k); draw(); } };
    return () => box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === get()));
  };
  const markPlano = seg($('segPlano'), F.planos, () => plano, (k) => (plano = k));
  const markPer = seg($('segPeriodo'), F.periodos, () => periodo, (k) => (periodo = k));

  function draw() {
    markPlano(); markPer();
    const p = F.planos[plano], per = F.periodos[periodo];
    const mes = p[periodo], total = mes * per.meses, economia = (p.mensal - mes) * per.meses;
    const nomeCompleto = `${p.nome} · ${per.nome}`;
    const msg = `Oi! Quero o plano ${nomeCompleto} (${Fit.brl(total)}). Como faço o Pix?`;
    $('price').innerHTML = `
      ${p.destaque ? '<span class="price__tag">Mais escolhido</span>' : ''}
      <p class="price__name">${e(nomeCompleto)}</p>
      <p class="price__val num"><small>R$</small>${mes}<small>/mês</small></p>
      <p class="price__total num">${per.meses > 1 ? `${Fit.brl(total)} no Pix a cada ${per.meses} meses` : 'Pago todo mês, sem fidelidade'}
        ${economia > 0 ? `<b>economia de ${Fit.brl(economia)}</b>` : ''}</p>
      <p class="price__desc">${e(p.desc)}</p>
      <ul class="price__list">${F.inclui[plano].map((i) => `<li>${e(i)}</li>`).join('')}</ul>
      <a class="btn btn--acc btn--block" href="${Fit.wa(F.whatsapp, msg)}" target="_blank" rel="noopener" data-magnet>Quero esse plano</a>`;
    $('stickyBtn').href = Fit.wa(F.whatsapp, msg);
    $('stickyBtn').textContent = `Quero ${p.nome} · ${Fit.brl(mes)}/mês`;
  }
  draw();

  // botão fixo aparece só quando o card de preço sai da tela
  new IntersectionObserver(([en]) => $('sticky').classList.toggle('on', !en.isIntersecting && en.boundingClientRect.top < 0))
    .observe($('price'));

  // ---- conteúdo
  $('passos').innerHTML = F.passos.map(([t, d], i) => `<li><span class="steps__n num">${i + 1}</span><div><b>${e(t)}</b><p>${e(d)}</p></div></li>`).join('');
  $('equipe').innerHTML = F.equipe.map((p) => `
    <article class="member">
      ${p.foto ? `<img src="${e(p.foto)}" alt="${e(p.nome)}" loading="lazy">` : `<div class="slot member__ph">Foto de<br>${e(p.nome)}</div>`}
      <b>${e(p.nome)}</b><span>${e(p.papel)}</span><small>${e(p.registro)}</small>
    </article>`).join('');
  $('duvidas').innerHTML = F.duvidas.map(([q, a]) => `<details><summary>${e(q)}</summary><p>${e(a)}</p></details>`).join('');
})();
