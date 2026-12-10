// Rizer Fit · sons curtos feitos no próprio celular (sem arquivo de áudio). O aluno desliga em Configurações.
window.Sons = (() => {
  let ctx;
  const ligado = () => localStorage.getItem('rf-sons') !== 'off';
  const ac = () => { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); } if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  function nota(f, ini, dur, { tipo = 'sine', vol = .18, ate = null, filtro = 0 } = {}) {
    const c = ac(); if (!c) return; const t = c.currentTime + ini, o = c.createOscillator(), g = c.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dur * .8);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    let fim = g; if (filtro) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = filtro; g.connect(lp); fim = lp; }
    o.connect(g); fim.connect(c.destination); o.start(t); o.stop(t + dur + .05);
  }
  const toca = (fn) => () => { if (ligado()) try { fn(); } catch {} };
  return {
    ligado, liga: (on) => localStorage.setItem('rf-sons', on ? 'on' : 'off'),
    agua: toca(() => { nota(320, 0, .16, { ate: 980, vol: .22, filtro: 2400 }); nota(520, .09, .12, { ate: 1300, vol: .1, filtro: 3000 }); }),      // gota
    comi: toca(() => { nota(1046, 0, .12, { tipo: 'triangle', vol: .14 }); nota(1318, .07, .16, { tipo: 'triangle', vol: .12 }); }),          // pop
    serie: toca(() => { nota(1500, 0, .05, { tipo: 'square', vol: .05, filtro: 4000 }); nota(2000, .04, .07, { vol: .08 }); }),               // tique
    meta: toca(() => [1318, 1568, 2093, 2637].forEach((f, i) => nota(f, i * .07, .22, { tipo: 'triangle', vol: .1 }))),                       // brilho
    treino: toca(() => { [523, 659, 784, 1046].forEach((f, i) => nota(f, i * .11, .25, { tipo: 'triangle', vol: .15 }));                      // fanfarra
      [523, 659, 784, 1046].forEach((f) => nota(f, .5, .9, { tipo: 'triangle', vol: .07 })); nota(130, .5, .5, { vol: .2, filtro: 600 }); })
  };
})();
