/* Funções comuns (bio, aluno, painel). Sem biblioteca externa.
   O plano do aluno vai DENTRO do link, depois do #, compactado.
   O que vem depois do # não é enviado para servidor nenhum. */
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
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function tema() {
    const r = document.documentElement.style;
    r.setProperty('--acc', FIT.cor); r.setProperty('--on-acc', FIT.corTexto);
  }
  return { encode, decode, macros, volume, brl, wa, esc, tema };
})();
