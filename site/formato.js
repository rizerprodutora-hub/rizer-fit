/* Texto simples ↔ plano. O profissional digita (ou cola de onde quiser) e o painel entende.
   Dieta:  "07:00 Café da manhã" · "- Ovo | 2 un | 156 | 13 | 1 | 11" · "ou Omelete | 1 un | 150 | 12 | 2 | 10" (troca do alimento de cima)
   Treino: "A · Peito" · "- Supino | 4 | 8-10 | 90 | obs"   (reps "30s" = exercício por tempo) */
(function (root) {
  const num = (s) => { const v = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(v) ? v : 0; };
  const cols = (l) => l.replace(/^-\s*/, '').split('|').map((s) => s.trim());

  function lerDieta(txt) {
    const refeicoes = [], erros = [];
    txt.split('\n').forEach((raw, i) => {
      const l = raw.trim(); if (!l) return;
      const atual = refeicoes[refeicoes.length - 1];
      if (l.startsWith('-')) {
        if (!atual) return erros.push(`Dieta linha ${i + 1}: alimento antes de qualquer refeição`);
        const [a, q = '', kcal, p, c, g] = cols(l);
        if (!a) return erros.push(`Dieta linha ${i + 1}: falta o nome do alimento`);
        atual.itens.push({ a, q, kcal: num(kcal), p: num(p), c: num(c), g: num(g) });
      } else if (/^ou\s/i.test(l)) {
        const it = atual?.itens[atual.itens.length - 1];
        if (!it) return erros.push(`Dieta linha ${i + 1}: troca sem alimento antes`);
        const [a, q = '', kcal, p, c, g] = cols(l.replace(/^ou\s+/i, ''));
        (it.tr ||= []).push({ a, q, kcal: num(kcal), p: num(p), c: num(c), g: num(g) });
      } else if (/^trocas?:/i.test(l)) {
        if (atual) atual.trocas = l.replace(/^trocas?:\s*/i, '');
      } else {
        const m = l.match(/^(\d{1,2}[:h]\d{2})\s+(.+)$/);
        refeicoes.push({ h: m ? m[1].replace('h', ':') : '', t: m ? m[2] : l, itens: [] });
      }
    });
    return { refeicoes: refeicoes.filter((r) => r.itens.length), erros };
  }

  function lerTreino(txt) {
    const dias = [], erros = [];
    txt.split('\n').forEach((raw, i) => {
      const l = raw.trim(); if (!l) return;
      if (l.startsWith('-')) {
        const dia = dias[dias.length - 1];
        if (!dia) return erros.push(`Treino linha ${i + 1}: exercício antes do nome do dia`);
        const [n, s, r = '', d, o] = cols(l);
        if (!n) return erros.push(`Treino linha ${i + 1}: falta o nome do exercício`);
        const tempo = /\d\s*s$/i.test(r);
        dia.ex.push({ n, s: Math.max(1, Math.round(num(s)) || 3), r: tempo ? r.replace(/\s*s$/i, '') : r, d: Math.round(num(d)) || 60, tipo: tempo ? 'tempo' : 'reps', ...(o ? { o } : {}) });
      } else dias.push({ nome: l, ex: [] });
    });
    return { dias: dias.filter((d) => d.ex.length), erros };
  }

  const escreverDieta = (d) => (d?.refeicoes || []).map((r) => [`${r.h} ${r.t}`.trim(), ...r.itens.flatMap((i) => [`- ${i.a} | ${i.q} | ${i.kcal} | ${i.p} | ${i.c} | ${i.g}`, ...(i.tr || []).map((o) => `ou ${o.a} | ${o.q} | ${o.kcal} | ${o.p} | ${o.c} | ${o.g}`)]), ...(r.trocas ? [`troca: ${r.trocas}`] : [])].join('\n')).join('\n\n');
  const escreverTreino = (t) => (t?.dias || []).map((d) => [d.nome, ...d.ex.map((x) => `- ${x.n} | ${x.s} | ${x.r}${x.tipo === 'tempo' ? 's' : ''} | ${x.d}${x.o ? ` | ${x.o}` : ''}`)].join('\n')).join('\n\n');

  const api = { lerDieta, lerTreino, escreverDieta, escreverTreino };
  if (typeof module !== 'undefined') module.exports = api; else root.Formato = api;
})(typeof window !== 'undefined' ? window : globalThis);
