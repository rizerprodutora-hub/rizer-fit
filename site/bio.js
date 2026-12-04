(() => {
  const F = window.FIT, $ = (id) => document.getElementById(id), e = Fit.esc;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  Fit.tema(); Fit.dock('bio');
  document.title = `${F.marca} · Nutrição e treino`;
  $('marca').textContent = F.marca;
  $('papel').textContent = F.papel;
  $('convite').textContent = F.convite;
  $('cidade').textContent = F.cidade;
  $('mark').textContent = F.marca.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  $('lnkPerdi').href = Fit.wa(F.whatsapp, 'Oi! Sou aluno e preciso do meu link do plano de novo.');
  $('lnkRenovar').href = Fit.wa(F.whatsapp, 'Oi! Quero renovar meu plano.');
  $('news').href = F.conteudo.link; $('newsTipo').textContent = F.conteudo.tipo; $('newsTitulo').textContent = F.conteudo.titulo;
  $('redes').innerHTML = F.redes.map(([n, u]) => `<a href="${e(u)}" target="_blank" rel="noopener">${e(n)}<span>Abrir</span></a>`).join('');

  // destaques
  $('hl').innerHTML = Object.entries(F.stories).map(([k, s]) => `<button class="hl__item" data-story="${k}"><span class="hl__ring"><span>${s.ic ? Fit.emo(s.ic) : e(s.name.slice(0, 2))}</span></span><span class="hl__name">${e(s.name)}</span></button>`).join('');
  // link "#planos" de dentro do story leva para a aba planos
  addEventListener('click', (ev) => { const a = ev.target.closest('.story__cta[href="#planos"]'); if (a) { ev.preventDefault(); document.querySelector('.story__close').click(); choose($('t-planos')); $('t-planos').scrollIntoView({ behavior: 'smooth', block: 'center' }); } });

  // ---- planos
  let plano = Object.keys(F.planos).find((k) => F.planos[k].destaque) || 'dieta', periodo = 'trimestral', ultimo = 0;
  const seg = (box, obj, get, set) => {
    box.innerHTML = Object.entries(obj).map(([k, v]) => `<button type="button" data-k="${k}">${e(v.nome)}</button>`).join('');
    box.onclick = (ev) => { const b = ev.target.closest('button'); if (b) { set(b.dataset.k); draw(); stopAuto(); } };
    return () => box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === get()));
  };
  const markPlano = seg($('segPlano'), F.planos, () => plano, (k) => (plano = k));
  const markPer = seg($('segPeriodo'), F.periodos, () => periodo, (k) => (periodo = k));

  function conta(el, de, para) { // número sobe/desce até o valor novo (resposta ao toque)
    if (reduce || de === para) { el.textContent = para; return; }
    const t0 = performance.now(), d = 380;
    const f = (t) => { const k = Math.min(1, (t - t0) / d), v = Math.round(de + (para - de) * (1 - (1 - k) ** 3)); el.textContent = v; if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  function draw() {
    markPlano(); markPer();
    const p = F.planos[plano], per = F.periodos[periodo];
    const mes = p[periodo], total = mes * per.meses, economia = (p.mensal - mes) * per.meses;
    const nome = `${p.nome} · ${per.nome}`, msg = `Oi! Quero o plano ${nome} (${Fit.brl(total)}). Como faço o Pix?`;
    $('price').innerHTML = `
      ${p.destaque ? '<span class="price__tag">Mais escolhido</span>' : ''}
      <p class="price__name">${e(nome)}</p>
      <p class="price__val num"><small>R$</small><span id="valor">${ultimo || mes}</span><small>/mês</small></p>
      <p class="price__total num">${per.meses > 1 ? `${Fit.brl(total)} no Pix a cada ${per.meses} meses` : 'Pago todo mês, sem fidelidade'}${economia > 0 ? ` <b>economia de ${Fit.brl(economia)}</b>` : ''}</p>
      <p class="price__desc">${e(p.desc)}</p>
      <ul class="price__list">${F.inclui[plano].map((i) => `<li>${e(i)}</li>`).join('')}</ul>
      <a class="btn btn--ink btn--block" href="${Fit.wa(F.whatsapp, msg)}" target="_blank" rel="noopener" data-magnet>Quero esse plano</a>`;
    conta($('valor'), ultimo || mes, mes); ultimo = mes;
    $('stickyBtn').href = Fit.wa(F.whatsapp, msg);
    $('stickyBtn').textContent = `Quero ${p.nome} · ${Fit.brl(mes)}/mês`;
  }
  draw();
  const sticky = () => { const r = $('price').getBoundingClientRect(); $('sticky').classList.toggle('on', scrollY > 420 && (r.height === 0 || r.bottom < 0 || r.top > innerHeight)); };
  addEventListener('scroll', sticky, { passive: true }); setInterval(sticky, 800);

  // ---- conteúdo
  $('passos').innerHTML = F.passos.map(([t, d], i) => `<li><span class="steps__n num">${i + 1}</span><div><b>${e(t)}</b><p>${e(d)}</p></div></li>`).join('');
  $('equipe').innerHTML = F.equipe.map((p) => `<article class="member">${p.foto ? `<img class="member__ph" src="${e(p.foto)}" alt="${e(p.nome)}">` : `<div class="member__ph">Foto de<br>${e(p.nome)}</div>`}<b>${e(p.nome)}</b><span>${e(p.papel)}</span><small>${e(p.registro)}</small></article>`).join('');
  $('duvidas').innerHTML = F.duvidas.map(([q, a]) => `<details><summary>${e(q)}</summary><p>${e(a)}</p></details>`).join('');

  // ---- abas: passam sozinhas a cada 6 s enquanto estão na tela; param ao tocar
  const tabs = [...document.querySelectorAll('[role="tab"]')], box = document.querySelector('.tabs');
  function choose(tab) {
    tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $(t.getAttribute('aria-controls')).hidden = !on; });
  }
  tabs.forEach((t, i) => {
    t.onclick = () => { choose(t); stopAuto(); };
    t.onkeydown = (ev) => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { const n = tabs[(i + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; choose(n); n.focus(); stopAuto(); } };
  });
  let auto = !reduce, visto = false, acc = 0, last = 0;
  function stopAuto() { auto = false; box.classList.remove('is-auto'); }
  document.querySelector('.panels').addEventListener('pointerdown', stopAuto, { passive: true });
  new IntersectionObserver(([en]) => { visto = en.isIntersecting; }, { threshold: 0.4 }).observe(box);
  const loop = (t) => {
    if (!auto) return;
    const dt = last ? t - last : 0; last = t;
    if (visto && !document.hidden) {
      box.classList.add('is-auto'); acc += dt;
      if (acc >= 6000) { acc = 0; const i = tabs.findIndex((x) => x.getAttribute('aria-selected') === 'true'); choose(tabs[(i + 1) % tabs.length]); }
      box.style.setProperty('--p', (acc / 6000).toFixed(3));
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // ---- abertura (uma vez por sessão): monograma desce, nome sobe
  if (!reduce && !sessionStorage.getItem('rf-intro')) {
    sessionStorage.setItem('rf-intro', 1);
    document.body.classList.add('intro');
  }
})();
