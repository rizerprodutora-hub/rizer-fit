/* Tudo que muda de um profissional para outro fica AQUI.
   Para criar o site de um cliente: copiar a pasta site/ e trocar só este arquivo (+ fotos).
   Demo: pessoas, registros e preços são FICTÍCIOS. */
window.FIT = {
  marca: 'Equipe Pulso',
  slogan: 'Nutrição e treino com acompanhamento de verdade.',
  cidade: 'Salvador · online para todo o Brasil',
  whatsapp: '5571999016925', // demo: WhatsApp da Rizer
  instagram: 'rizeroficial',
  cor: '#C8FA65',            // cor de destaque (o resto é preto/branco)
  corTexto: '#10150A',       // texto em cima da cor de destaque
  demo: true,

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
};
