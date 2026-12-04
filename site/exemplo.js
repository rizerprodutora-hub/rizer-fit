/* Plano FICTÍCIO usado na demonstração (aluno.html sem link e botão "carregar exemplo" do painel).
   Valores de calorias/macros são aproximados e só ilustrativos: no real quem preenche é a nutricionista. */
window.PLANO_EXEMPLO = {
  v: 1, nome: 'Aluno Exemplo', fone: '', ate: '2027-01-04',
  obs: 'Beba água ao longo do dia. Qualquer dor no treino, pare e me avise.',
  dieta: {
    agua: 2.5,
    refeicoes: [
      { h: '07:00', t: 'Café da manhã', itens: [
        { a: 'Ovo mexido', q: '2 unidades', kcal: 156, p: 13, c: 1, g: 11 },
        { a: 'Pão francês', q: '1 unidade (50 g)', kcal: 150, p: 4, c: 29, g: 2 },
        { a: 'Banana', q: '1 média', kcal: 90, p: 1, c: 23, g: 0 }],
        trocas: 'Pão francês ↔ 2 fatias de pão integral · Banana ↔ 1 maçã' },
      { h: '12:30', t: 'Almoço', itens: [
        { a: 'Arroz branco cozido', q: '4 colheres de sopa (100 g)', kcal: 128, p: 3, c: 28, g: 0 },
        { a: 'Feijão cozido', q: '1 concha (80 g)', kcal: 61, p: 4, c: 11, g: 0 },
        { a: 'Frango grelhado', q: '1 filé (120 g)', kcal: 190, p: 38, c: 0, g: 4 },
        { a: 'Salada à vontade', q: 'à vontade', kcal: 20, p: 1, c: 4, g: 0 }],
        trocas: 'Frango ↔ patinho moído (100 g) · Arroz ↔ 1 batata-doce média' },
      { h: '16:00', t: 'Lanche', itens: [
        { a: 'Iogurte natural', q: '1 pote (170 g)', kcal: 100, p: 6, c: 8, g: 5 },
        { a: 'Aveia', q: '2 colheres de sopa (20 g)', kcal: 78, p: 3, c: 13, g: 2 }],
        trocas: 'Iogurte ↔ 1 copo de leite' },
      { h: '20:00', t: 'Jantar', itens: [
        { a: 'Tapioca', q: '2 colheres de sopa de goma', kcal: 140, p: 0, c: 35, g: 0 },
        { a: 'Queijo branco', q: '1 fatia (30 g)', kcal: 80, p: 5, c: 1, g: 6 }],
        trocas: 'Tapioca ↔ cuscuz (100 g)' }
    ]
  },
  treino: {
    dias: [
      { nome: 'A · Peito, ombro e tríceps', ex: [
        { n: 'Supino reto com barra', s: 4, r: '8–10', d: 90, tipo: 'reps', o: 'Desça em 3 segundos.' },
        { n: 'Supino inclinado com halteres', s: 3, r: '10–12', d: 75, tipo: 'reps' },
        { n: 'Desenvolvimento com halteres', s: 3, r: '10–12', d: 75, tipo: 'reps' },
        { n: 'Elevação lateral', s: 3, r: '12–15', d: 60, tipo: 'reps' },
        { n: 'Tríceps corda', s: 3, r: '12', d: 60, tipo: 'reps' }] },
      { nome: 'B · Pernas', ex: [
        { n: 'Agachamento livre', s: 4, r: '8–10', d: 120, tipo: 'reps', o: 'Primeira série é aquecimento.' },
        { n: 'Leg press 45°', s: 3, r: '12', d: 90, tipo: 'reps' },
        { n: 'Cadeira extensora', s: 3, r: '12–15', d: 60, tipo: 'reps' },
        { n: 'Cadeira flexora', s: 3, r: '12', d: 60, tipo: 'reps' },
        { n: 'Panturrilha em pé', s: 4, r: '15', d: 45, tipo: 'reps' }] },
      { nome: 'C · Costas e bíceps', ex: [
        { n: 'Puxada na frente', s: 4, r: '10', d: 90, tipo: 'reps' },
        { n: 'Remada baixa', s: 3, r: '10–12', d: 75, tipo: 'reps' },
        { n: 'Remada curvada', s: 3, r: '10', d: 75, tipo: 'reps' },
        { n: 'Rosca direta', s: 3, r: '12', d: 60, tipo: 'reps' },
        { n: 'Rosca martelo', s: 3, r: '12', d: 60, tipo: 'reps' }] },
      { nome: 'D · Cardio e abdômen', ex: [
        { n: 'Esteira', s: 1, r: '1200', d: 60, tipo: 'tempo', o: '20 minutos em ritmo de conversa.' },
        { n: 'Abdominal', s: 3, r: '15', d: 45, tipo: 'reps' },
        { n: 'Elevação de pernas', s: 3, r: '12', d: 45, tipo: 'reps' },
        { n: 'Prancha lateral', s: 3, r: '30', d: 45, tipo: 'tempo', o: 'Tempo em segundos, cada lado.' }] }
    ]
  }
};
