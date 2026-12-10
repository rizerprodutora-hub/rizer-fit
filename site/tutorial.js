// Rizer Fit · boas-vindas do aluno: 4 telas na primeira vez, dá para pular a qualquer momento.
window.Tutorial = (() => {
  const CHAVE = 'rf-tutorial';
  const raio = '<svg viewBox="0 0 24 36" aria-hidden="true"><defs><linearGradient id="trg" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#FFF3A3"/><stop offset=".45" stop-color="#FFD60A"/><stop offset="1" stop-color="#FF9F0A"/></linearGradient></defs><path d="M17.5 0 2 20.5h8.2L5.5 36 22.5 13.2h-8.6z" fill="url(#trg)"/></svg>';
  const TELAS = (emo) => [
    [raio, 'Bem-vindo ao Rizer Fit', 'Seu treino e sua dieta num app só, direto no celular.'],
    [emo('halter'), 'Treino guiado', 'Marque cada série, o descanso conta sozinho e seus recordes ficam guardados.'],
    [emo('garrafa'), 'Dieta e água', 'Toque para marcar as refeições e cada gole. Dá até para trocar um alimento.'],
    [emo('celular'), 'Seu profissional junto', 'Ele ajusta seu plano por aqui. Ligue os lembretes para não esquecer.']
  ];
  function abre(emo, aoFechar) {
    const L = TELAS(emo); let i = 0;
    const d = document.createElement('div'); d.className = 'tut'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Boas-vindas');
    d.innerHTML = `<button class="tut__pular" type="button">Pular</button><div class="tut__palco"></div>
      <div class="tut__pe"><div class="tut__dots">${L.map(() => '<i></i>').join('')}</div><button class="btn btn--acc btn--block tut__ok" type="button">Próximo</button></div>`;
    const palco = d.querySelector('.tut__palco'), ok = d.querySelector('.tut__ok'), dots = [...d.querySelectorAll('.tut__dots i')];
    const fecha = () => { localStorage.setItem(CHAVE, '1'); d.classList.add('tut--sai'); setTimeout(() => { d.remove(); aoFechar?.(); }, 350); };
    const mostra = () => {
      const [ic, t, s] = L[i];
      palco.innerHTML = `<div class="tut__tela"><div class="tut__ic">${ic}</div><h2>${t}</h2><p>${s}</p></div>`;
      dots.forEach((x, k) => x.classList.toggle('on', k === i)); ok.textContent = i === L.length - 1 ? 'Começar' : 'Próximo';
    };
    ok.onclick = () => { if (i < L.length - 1) { i++; mostra(); window.Sons?.serie(); } else { window.Sons?.meta(); fecha(); } };
    d.querySelector('.tut__pular').onclick = fecha;
    let x0 = null; palco.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    palco.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) < 40) return; if (dx < 0 && i < L.length - 1) { i++; mostra(); } else if (dx > 0 && i > 0) { i--; mostra(); } });
    document.body.appendChild(d); mostra();
  }
  return { abre, visto: () => !!localStorage.getItem(CHAVE), mostraSePrecisa: (emo, fn) => { if (localStorage.getItem(CHAVE) || window.self !== window.top) return fn?.(); abre(emo, fn); } };
})();
