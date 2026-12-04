/* Plano FICTÍCIO usado na demonstração (aluno.html sem link e botão "carregar exemplo" do painel).
   Valores de calorias/macros são aproximados e só ilustrativos: no real quem preenche é a nutricionista. */
window.PLANO_EXEMPLO = {
  v: 1, nome: 'Aluno Exemplo', fone: '', ate: '2027-01-04',
  obs: 'Beba água ao longo do dia. Qualquer dor no treino, pare e me avise.',
  dieta: {
    agua: 2.5,
    // "tr" = trocas liberadas para aquele alimento (o aluno escolhe e as contas mudam). Valores aproximados, fictícios.
    refeicoes: [
      { h: '07:00', t: 'Café da manhã', itens: [
        { a: 'Ovo mexido', q: '2 unidades', kcal: 156, p: 13, c: 1, g: 11, tr: [
          { a: 'Omelete de claras', q: '3 claras', kcal: 51, p: 11, c: 1, g: 0 },
          { a: 'Queijo branco', q: '2 fatias (60 g)', kcal: 160, p: 10, c: 2, g: 12 }] },
        { a: 'Pão francês', q: '1 unidade (50 g)', kcal: 150, p: 4, c: 29, g: 2, tr: [
          { a: 'Pão integral', q: '2 fatias', kcal: 140, p: 6, c: 24, g: 2 },
          { a: 'Tapioca', q: '2 colheres de sopa de goma', kcal: 140, p: 0, c: 35, g: 0 }] },
        { a: 'Banana', q: '1 média', kcal: 90, p: 1, c: 23, g: 0, tr: [
          { a: 'Maçã', q: '1 média', kcal: 72, p: 0, c: 19, g: 0 },
          { a: 'Mamão', q: '1 fatia média', kcal: 60, p: 1, c: 15, g: 0 }] }] },
      { h: '12:30', t: 'Almoço', itens: [
        { a: 'Arroz branco cozido', q: '4 colheres de sopa (100 g)', kcal: 128, p: 3, c: 28, g: 0, tr: [
          { a: 'Batata-doce cozida', q: '150 g', kcal: 129, p: 2, c: 30, g: 0 },
          { a: 'Macarrão cozido', q: '100 g', kcal: 158, p: 6, c: 31, g: 1 }] },
        { a: 'Feijão cozido', q: '1 concha (80 g)', kcal: 61, p: 4, c: 11, g: 0, tr: [
          { a: 'Lentilha cozida', q: '1 concha (80 g)', kcal: 93, p: 7, c: 16, g: 0 }] },
        { a: 'Frango grelhado', q: '1 filé (120 g)', kcal: 190, p: 38, c: 0, g: 4, tr: [
          { a: 'Patinho moído', q: '100 g', kcal: 219, p: 30, c: 0, g: 10 },
          { a: 'Tilápia grelhada', q: '1 filé (150 g)', kcal: 144, p: 30, c: 0, g: 3 }] },
        { a: 'Salada', q: 'à vontade', kcal: 20, p: 1, c: 4, g: 0 }] },
      { h: '16:00', t: 'Lanche', itens: [
        { a: 'Iogurte natural', q: '1 pote (170 g)', kcal: 100, p: 6, c: 8, g: 5, tr: [
          { a: 'Leite', q: '1 copo (200 ml)', kcal: 120, p: 6, c: 9, g: 7 },
          { a: 'Whey protein', q: '1 scoop (30 g)', kcal: 120, p: 24, c: 3, g: 2 }] },
        { a: 'Aveia', q: '2 colheres de sopa (20 g)', kcal: 78, p: 3, c: 13, g: 2, tr: [
          { a: 'Granola sem açúcar', q: '2 colheres de sopa (20 g)', kcal: 90, p: 2, c: 14, g: 3 }] }] },
      { h: '20:00', t: 'Jantar', itens: [
        { a: 'Tapioca', q: '2 colheres de sopa de goma', kcal: 140, p: 0, c: 35, g: 0, tr: [
          { a: 'Cuscuz', q: '100 g', kcal: 112, p: 2, c: 25, g: 0 }] },
        { a: 'Queijo branco', q: '1 fatia (30 g)', kcal: 80, p: 5, c: 1, g: 6, tr: [
          { a: 'Frango desfiado', q: '50 g', kcal: 80, p: 16, c: 0, g: 2 }] }] }
    ],
    receitas: [
      { t: 'Panqueca de banana e aveia', foto: 'cafe', min: 10, rend: '1 porção', kcal: 290, p: 16, c: 40, g: 8,
        ing: ['1 banana madura', '2 ovos', '3 colheres de sopa de aveia', 'Canela a gosto'],
        modo: ['Amasse a banana e misture com os ovos e a aveia.', 'Despeje numa frigideira antiaderente quente.', 'Doure dos dois lados e finalize com canela.'] },
      { t: 'Frango desfiado com legumes', foto: 'almoco', min: 25, rend: '3 porções', kcal: 210, p: 32, c: 8, g: 6,
        ing: ['400 g de peito de frango cozido', '1 cenoura ralada', '1 abobrinha em cubos', 'Tomate, cebola e alho'],
        modo: ['Desfie o frango.', 'Refogue alho e cebola, junte os legumes e o tomate.', 'Acrescente o frango e cozinhe por 5 minutos.'] },
      { t: 'Iogurte com frutas e granola', foto: 'lanche', min: 3, rend: '1 porção', kcal: 230, p: 9, c: 34, g: 7,
        ing: ['1 pote de iogurte natural', 'Frutas picadas', '2 colheres de sopa de granola'],
        modo: ['Monte em camadas: iogurte, frutas e granola por cima.'] }
    ],
    suplementos: [
      { n: 'Creatina', dose: '3 g', quando: 'Todo dia, no horário que preferir', como: 'Misture em água ou suco. Não precisa ciclar.' },
      { n: 'Whey protein', dose: '1 scoop (30 g)', quando: 'No lanche ou depois do treino', como: 'Bata com água ou leite. Conta como a proteína do lanche.' },
      { n: 'Vitamina D', dose: '1 cápsula', quando: 'No almoço', como: 'Tome junto com a refeição.' },
      { n: 'Ômega 3', dose: '2 cápsulas', quando: 'No almoço ou no jantar', como: 'Tome junto com a refeição para evitar refluxo.' },
      { n: 'Magnésio', dose: '1 cápsula', quando: 'À noite', como: 'Tome depois do jantar. Ajuda no descanso.' },
      { n: 'Cafeína', dose: '200 mg', quando: '30 min antes do treino', como: 'Só em dia de treino e nunca depois das 17h.' },
      { n: 'Multivitamínico', dose: '1 cápsula', quando: 'No café da manhã', como: 'Tome junto com a refeição.' }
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
