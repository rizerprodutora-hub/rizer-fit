/* Funções comuns (bio, aluno, painel). Sem biblioteca externa.
   O plano do aluno vai DENTRO do link, depois do #, compactado.
   O que vem depois do # não é enviado para servidor nenhum. */
if (window.self !== window.top) document.documentElement.classList.add('in-frame'); // dentro da moldura da LP
window.Fit = (() => {
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

  async function encode(obj) {
    return b64(await pipe(new TextEncoder().encode(JSON.stringify(obj)), new CompressionStream('deflate-raw')));
  }
  async function decode(str) {
    return JSON.parse(new TextDecoder().decode(await pipe(unb64(str), new DecompressionStream('deflate-raw'))));
  }

  const n = (v) => (Number.isFinite(+v) ? +v : 0);
  // soma de calorias e macros de uma lista de itens (valores já digitados pelo profissional)
  function macros(itens) {
    return itens.reduce((t, i) => ({ kcal: t.kcal + n(i.kcal), p: t.p + n(i.p), c: t.c + n(i.c), g: t.g + n(i.g) }), { kcal: 0, p: 0, c: 0, g: 0 });
  }
  // volume = soma de carga × repetições das séries feitas, sem aquecimento e sem exercício por tempo
  function volume(series) {
    return series.reduce((t, s) => (s.feito && !s.aquec && s.tipo !== 'tempo' ? t + n(s.kg) * n(s.reps) : t), 0);
  }
  const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: v % 1 ? 2 : 0 });
  const wa = (num, msg) => `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
  const emo = (c) => window.ICONE ? ICONE(c) : ''; // ícones próprios (icones.js)
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function tema() {
    const r = document.documentElement.style;
    r.setProperty('--acc', FIT.cor); r.setProperty('--on-acc', FIT.corTexto);
  }
  // tempo em m:ss ou h:mm:ss (cronômetro do treino)
  const relogio = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; };

  // barra da demonstração (só quando dados.js tem demo: true): liga as 3 telas e explica cada uma
  const TELAS = { // ordem da demonstração: app primeiro, bio é bônus
    aluno: ['Aluno', 'aluno.html?demo', 'o app do aluno', 'Treino com cronômetro, dieta e meta de água num link só dele. Sem baixar app e sem senha. Pode testar à vontade.', 'Próximo: teste o painel'],
    painel: ['Painel', 'painel.html', 'o painel do profissional', 'Cadastre o aluno, monte a dieta e o treino e gere o link dele. Veja quem pagou e quem vence.', 'Próximo: bônus, a bio'],
    bio: ['Bio', 'bio.html', 'o bônus: a bio do profissional', 'É o link da bio do Instagram. O cliente vê os planos e cai no WhatsApp com o plano escolhido.', 'Voltar à apresentação']
  };
  function dock(atual) {
    if (!window.FIT?.demo || window.self !== window.top) return; // dentro da moldura da LP não aparece
    const qs = new URLSearchParams(location.search);
    if (qs.has('app') || qs.has('t')) return; // ?app = só o app; ?t = link de aluno de verdade: nada da demonstração
    if ((atual === 'aluno' || atual === 'painel') && !qs.has('demo')) return; // app do aluno de verdade (entrada do rizerfit.site): sem barra de demonstração
    document.body.classList.add('has-dock');
    const t = TELAS[atual], d = document.createElement('div'), ks = Object.keys(TELAS), prox = TELAS[ks[ks.indexOf(atual) + 1]];
    d.className = 'dock';
    d.innerHTML = `<div class="dock__info" hidden><b>Você está vendo ${t[2]}</b>${t[3]}<br><small>Demonstração da Rizer com pessoas e preços fictícios.</small>
      <a class="btn btn--q" data-rizer href="${wa('5571999016925', 'Oi! Vi a demonstração do Rizer Fit e quero um site assim para mim.')}" target="_blank" rel="noopener">Quero um site assim</a></div>
      <nav class="dock__bar dock__sw" aria-label="Trocar de visão"><a href="aluno.html?demo"${atual === 'aluno' ? ' aria-current="page"' : ''}>Aluno</a><a href="painel.html"${atual === 'painel' ? ' aria-current="page"' : ''}>Profissional</a><button class="dock__q" type="button" aria-expanded="false" aria-label="O que é esta tela">?</button></nav>`;
    // rodapé com o caminho de volta para cada parte
    const pe = document.createElement('nav');
    pe.className = 'foot-nav'; pe.setAttribute('aria-label', 'Partes da demonstração');
    pe.innerHTML = [['aluno.html?demo', 'App do aluno'], ['painel.html', 'Painel do profissional'], ['bio.html', 'Bônus: bio'], ['../apresentacao.html', 'Conheça o Rizer Fit']]
      .map(([h, n]) => `<a href="${h}"${TELAS[atual][1] === h ? ' aria-current="page"' : ''}>${n}</a>`).join('');
    document.body.appendChild(pe);
    document.body.appendChild(d);
    const info = d.querySelector('.dock__info'), q = d.querySelector('.dock__q');
    const show = (on) => { info.hidden = !on; q.setAttribute('aria-expanded', on); };
    q.onclick = () => show(info.hidden);
    // arrastar a barra para o lado esconde a demonstração (fica só o app); a aba na borda traz de volta
    const aba = document.createElement("button");
    aba.className = "dock-tab"; aba.type = "button"; aba.setAttribute("aria-label", "Mostrar a barra da demonstração"); aba.textContent = "Demo";
    document.body.appendChild(aba);
    const some = (off, lado = 1) => { d.classList.toggle("dock--off", off); d.style.setProperty("--lado", lado); d.style.transform = ""; aba.hidden = !off; document.body.classList.toggle("has-dock", !off); show(false); try { sessionStorage.setItem("rf-dock", off ? "off" : ""); } catch {} };
    aba.onclick = () => some(false);
    some(sessionStorage.getItem("rf-dock") === "off");
    const bar = d.querySelector(".dock__bar"); let x0 = null, dx = 0;
    bar.addEventListener("pointerdown", (ev) => { x0 = ev.clientX; dx = 0; });
    bar.addEventListener("pointermove", (ev) => { if (x0 == null) return; dx = ev.clientX - x0; if (Math.abs(dx) > 8) { if (!bar.hasPointerCapture(ev.pointerId)) bar.setPointerCapture(ev.pointerId); d.style.transition = "none"; d.style.transform = `translateX(${dx}px)`; d.style.opacity = 1 - Math.min(.7, Math.abs(dx) / 300); } });
    const solta = () => { if (x0 == null) return; x0 = null; d.style.transition = d.style.opacity = ""; if (Math.abs(dx) > 60) some(true, Math.sign(dx)); else d.style.transform = ""; };
    bar.addEventListener("pointerup", solta); bar.addEventListener("pointercancel", solta); bar.addEventListener("lostpointercapture", solta);
    bar.addEventListener("click", (ev) => { if (Math.abs(dx) > 8) { ev.preventDefault(); ev.stopPropagation(); } }, true);
  }
  // Na demonstração, os botões de WhatsApp do app e da bio não saem da página: mostram a mensagem que o profissional receberia.
  // Só "Quero um site assim" (data-rizer) vai para o WhatsApp da Rizer.
  function simulaWa(url, titulo) {
    const msg = decodeURIComponent((url.split("text=")[1] || "").replace(/\+/g, " "));
    let el = document.getElementById("waSim");
    if (!el) { el = document.createElement("div"); el.id = "waSim"; el.className = "wasim"; document.body.appendChild(el); }
    el.innerHTML = `<div class="wasim__card" role="dialog" aria-modal="true" aria-labelledby="waSimT"><b id="waSimT">${esc(titulo || "No site real, isso abre o WhatsApp do profissional")}</b>
      <p>Esta é a mensagem que chega pronta para ele:</p><pre class="wasim__msg">${esc(msg)}</pre><button class="btn btn--acc btn--block" data-wasim-ok>Entendi</button></div>`;
    el.hidden = false; el.querySelector("[data-wasim-ok]").focus();
    el.onclick = (ev) => { if (ev.target === el || ev.target.closest("[data-wasim-ok]")) el.hidden = true; };
  }
  const abreWa = (url) => (window.FIT?.demo ? simulaWa(url) : open(url, "_blank", "noopener"));
  if (typeof document !== "undefined") document.addEventListener("click", (ev) => {
    const a = ev.target.closest?.("a[href^=\"https://wa.me/\"]");
    if (!a || !window.FIT?.demo || a.hasAttribute("data-rizer")) return;
    ev.preventDefault(); simulaWa(a.href);
  }, true);
  // conta de verdade (profissional logado): tira a barra e o rodapé da demonstração
  function semDemo() { document.querySelectorAll('.dock,.foot-nav,.dock-tab').forEach((el) => el.remove()); document.body.classList.remove('has-dock'); }
  return { encode, decode, macros, volume, brl, wa, esc, emo, tema, relogio, dock, abreWa, semDemo };
})();
