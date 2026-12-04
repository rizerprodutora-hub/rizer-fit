/* Tudo que muda de um profissional para outro fica AQUI.
   Para criar o site de um cliente: copiar a pasta site/ e trocar só este arquivo (+ fotos).
   Demo: pessoas, registros e preços são FICTÍCIOS. */
window.FIT = {
  marca: 'Equipe Pulso',
  slogan: 'Nutrição e treino com acompanhamento de verdade.',
  cidade: 'Salvador · online para todo o Brasil',
  whatsapp: '5571999016925', // demo: WhatsApp da Rizer
  instagram: 'rizeroficial',
  cor: '#2340F5',            // cor da marca: vira o chão da bio e os destaques
  corTexto: '#FFFFFF',       // texto em cima da cor da marca
  demo: true,
  papel: 'Nutricionista e personal trainer',
  convite: 'Atendimento online para todo o Brasil',
  conteudo: { titulo: '3 cafés da manhã com 25 g de proteína', tipo: 'Post novo no Instagram', link: 'https://instagram.com/rizeroficial' },
  redes: [['Instagram', 'https://instagram.com/rizeroficial'], ['TikTok', 'https://tiktok.com/'], ['YouTube', 'https://youtube.com/']],

  equipe: [
    { nome: 'Lia Moraes', papel: 'Nutricionista', registro: 'CRN-5 00000 (exemplo)', foto: '' },
    { nome: 'Caio Brandão', papel: 'Personal trainer', registro: 'CREF 000000-G/BA (exemplo)', foto: '' }
  ],

  // preço por mês em cada período; o total é calculado (mês × meses)
  planos: {
    dieta:  { nome: 'Dieta',          desc: 'Plano alimentar feito para sua rotina, com substituições.', mensal: 149, trimestral: 129, anual: 99 },
    treino: { nome: 'Treino',         desc: 'Treino montado para seu objetivo e o que você tem de equipamento.', mensal: 129, trimestral: 109, anual: 89 },
    combo:  { nome: 'Dieta + Treino', desc: 'Os dois profissionais juntos, um plano conversando com o outro.', mensal: 249, trimestral: 209, anual: 169, destaque: true }
  },
  periodos: { mensal: { nome: 'Mensal', meses: 1 }, trimestral: { nome: 'Trimestral', meses: 3 }, anual: { nome: 'Anual', meses: 12 } },

  inclui: {
    dieta:  ['Consulta inicial online', 'Plano alimentar no seu link', 'Lista de substituições', 'Ajuste a cada 30 dias', 'Dúvidas pelo WhatsApp'],
    treino: ['Avaliação inicial online', 'Treino no seu link com descanso e carga', 'Vídeo ou explicação de cada exercício', 'Ajuste a cada 30 dias', 'Dúvidas pelo WhatsApp'],
    combo:  ['Tudo da dieta', 'Tudo do treino', 'Dieta e treino ajustados juntos', 'Check-in quinzenal']
  },

  passos: [
    ['Escolha o plano', 'Toque em "Quero esse" e fale com a gente no WhatsApp.'],
    ['Pague por Pix', 'A chave vem na conversa. Confirmamos o pagamento na hora.'],
    ['Preencha a avaliação', 'Você responde as perguntas e marca sua consulta.'],
    ['Receba seu link', 'Dieta e treino abrem num link só seu. Sem app e sem senha.']
  ],

  duvidas: [
    ['Preciso baixar aplicativo?', 'Não. Seu plano abre num link que fica salvo no celular. Dá para adicionar na tela inicial.'],
    ['Como funciona o pagamento?', 'Por Pix, direto com a equipe. Depois que confirmamos, você recebe a avaliação.'],
    ['Em quanto tempo recebo o plano?', 'Até 3 dias úteis depois da consulta (prazo de exemplo).'],
    ['Posso trocar alimentos?', 'Pode. Cada refeição vem com as trocas que a nutricionista liberou para você.'],
    ['E se eu treinar em casa?', 'O treino é montado com o que você tem. Se mudar, a gente ajusta.']
  ]
,

  // destaques em stories (art = desenho simples enquanto não tem foto)
  stories: {
    planos: { name: 'Planos', ic: '1f4b3', slides: [
      { art: '<b>Dieta</b><i>a partir de R$ 99/mês</i>', kicker: 'Planos', title: 'Escolha como quer ser acompanhado', text: 'Dieta, treino ou os dois juntos. Mensal, trimestral ou anual.', cta: { label: 'Ver planos', href: '#planos' } },
      { art: '<b>Dieta + Treino</b><i>o mais escolhido</i>', kicker: 'Combo', title: 'Os dois profissionais juntos', text: 'Um plano conversando com o outro, com check-in quinzenal.', cta: { label: 'Quero o combo', href: '#planos' } }] },
    dentro: { name: 'Por dentro', ic: '1f4f1', slides: [
      { art: '<b>Seu plano</b><i>num link só seu</i>', kicker: 'Área do aluno', title: 'Sem app e sem senha', text: 'Dieta, treino, água e lembretes abrem num link que fica no seu celular.', cta: { label: 'Testar a área do aluno', href: 'aluno.html' } },
      { art: '<b>Treino</b><i>carga · descanso · histórico</i>', kicker: 'Treino', title: 'Registre cada série', text: 'Veja a carga da última vez e o descanso conta sozinho.', cta: { label: 'Testar o treino', href: 'aluno.html?aba=treino' } }] },
    como: { name: 'Como funciona', ic: '2705', slides: [
      { art: '<b>1</b><i>Escolha</i>', kicker: 'Passo 1', title: 'Escolha o plano', text: 'Toque em Quero esse plano e fale com a gente no WhatsApp.' },
      { art: '<b>2</b><i>Pix</i>', kicker: 'Passo 2', title: 'Pague por Pix', text: 'A chave vem na conversa. Confirmamos na hora.' },
      { art: '<b>3</b><i>Link</i>', kicker: 'Passo 3', title: 'Receba seu link', text: 'Depois da avaliação, seu plano chega no WhatsApp.' }] },
    equipe: { name: 'Equipe', ic: '1f465', slides: [
      { art: '<b>Lia</b><i>nutricionista</i>', kicker: 'CRN-5 00000 (exemplo)', title: 'Lia Moraes', text: 'Monta sua dieta com o que você gosta e consegue comprar.' },
      { art: '<b>Caio</b><i>personal</i>', kicker: 'CREF 000000-G/BA (exemplo)', title: 'Caio Brandão', text: 'Monta seu treino com o que você tem, em casa ou na academia.' }] }
  }
};