/* Catálogo de exercícios com desenho (2 posições em img/ex/<f>-1.svg e -2.svg).
   Desenhos: Everkinetic (github.com/everkinetic/data), CC BY-SA 4.0. "e" = id original do desenho.
   Cardio não tem desenho: usa o ícone "cardio". O painel sugere estes nomes; o aluno acha a imagem pelo nome. */
window.EXERCICIOS = [
  // Peito
  { n: 'Supino reto com barra', f: 'supino-reto-barra', g: 'Peito', e: '0042', d: 'Pés firmes no chão, escápulas juntas. Desça a barra até o meio do peito e empurre sem tirar o quadril do banco.' },
  { n: 'Supino reto com halteres', f: 'supino-reto-halteres', g: 'Peito', e: '0055', d: 'Desça os halteres na linha do peito com os cotovelos a uns 45° do corpo e suba juntando levemente.' },
  { n: 'Supino inclinado com halteres', f: 'supino-inclinado-halteres', g: 'Peito', e: '0061', d: 'Banco entre 30° e 45°. Desça até a parte de cima do peito e suba sem bater os halteres.' },
  { n: 'Crucifixo com halteres', f: 'crucifixo', g: 'Peito', e: '0056', d: 'Cotovelos levemente dobrados o tempo todo. Abra até sentir o peito alongar e feche como num abraço.' },
  { n: 'Flexão de braço', f: 'flexao', g: 'Peito', e: '0077', d: 'Corpo reto da cabeça ao calcanhar. Desça o peito perto do chão e empurre sem deixar o quadril cair.' },
  // Ombro
  { n: 'Desenvolvimento com halteres', f: 'desenvolvimento-halteres', g: 'Ombro', e: '0031', d: 'Costas apoiadas, abdômen firme. Suba os halteres acima da cabeça sem arquear a lombar.' },
  { n: 'Elevação lateral', f: 'elevacao-lateral', g: 'Ombro', e: '0018', d: 'Suba os braços pelos lados até a altura dos ombros, cotovelos levemente dobrados, sem balançar o corpo.' },
  // Costas
  { n: 'Puxada na frente', f: 'puxada-frente', g: 'Costas', e: '0093', d: 'Peito aberto, puxe a barra até a altura do queixo levando os cotovelos para baixo e para trás.' },
  { n: 'Barra fixa', f: 'barra-fixa', g: 'Costas', e: '0087', d: 'Pegada um pouco mais aberta que os ombros. Suba até o queixo passar a barra e desça controlando.' },
  { n: 'Remada baixa', f: 'remada-baixa', g: 'Costas', e: '0025', d: 'Coluna reta, puxe o pegador até o abdômen apertando as escápulas. Volte sem curvar as costas.' },
  { n: 'Remada curvada', f: 'remada-curvada', g: 'Costas', e: '0026', d: 'Tronco inclinado à frente, costas retas. Puxe a barra até o umbigo e desça devagar.' },
  // Bíceps
  { n: 'Rosca direta', f: 'rosca-direta', g: 'Bíceps', e: '0211', d: 'Cotovelos colados ao corpo. Suba a barra sem jogar o tronco e desça até quase esticar os braços.' },
  { n: 'Rosca alternada', f: 'rosca-alternada', g: 'Bíceps', e: '0223', d: 'Um braço de cada vez, girando o punho na subida. Cotovelo parado ao lado do corpo.' },
  { n: 'Rosca martelo', f: 'rosca-martelo', g: 'Bíceps', e: '0227', d: 'Palmas viradas uma para a outra o tempo todo. Suba sem mexer os cotovelos.' },
  // Tríceps
  { n: 'Tríceps na polia', f: 'triceps-polia', g: 'Tríceps', e: '0205', d: 'Cotovelos colados ao corpo. Estenda os braços até o fim e volte só até 90°.' },
  { n: 'Tríceps corda', f: 'triceps-corda', g: 'Tríceps', e: '0206', d: 'No fim do movimento, abra a corda para os lados. Cotovelos parados.' },
  { n: 'Tríceps testa', f: 'triceps-testa', g: 'Tríceps', e: '0183', d: 'Cotovelos apontando para o teto. Desça a barra em direção à testa e estenda sem abrir os cotovelos.' },
  // Pernas
  { n: 'Agachamento livre', f: 'agachamento', g: 'Pernas', e: '0122', d: 'Pés na largura dos ombros, peito aberto. Desça como se fosse sentar, joelhos na direção dos pés.' },
  { n: 'Leg press 45°', f: 'leg-press', g: 'Pernas', e: '0127', d: 'Lombar encostada no banco. Desça até os joelhos formarem 90° e empurre sem travar os joelhos.' },
  { n: 'Cadeira extensora', f: 'extensora', g: 'Pernas', e: '0142', d: 'Ajuste o encosto para o joelho ficar no eixo da máquina. Estenda as pernas e segure 1 segundo em cima.' },
  { n: 'Cadeira flexora', f: 'flexora', g: 'Pernas', e: '0119', d: 'Quadril encostado, flexione os joelhos trazendo o rolo para baixo e volte devagar.' },
  { n: 'Stiff', f: 'stiff', g: 'Pernas', e: '0118', d: 'Joelhos levemente dobrados, costas retas. Desça a barra rente às pernas sentindo o posterior da coxa.' },
  { n: 'Afundo com halteres', f: 'afundo', g: 'Pernas', e: '0115', d: 'Dê um passo à frente e desça até o joelho de trás quase tocar o chão. Tronco reto.' },
  { n: 'Elevação pélvica', f: 'elevacao-pelvica', g: 'Pernas', e: '0109', d: 'Costas apoiadas no banco, pés firmes. Suba o quadril apertando o glúteo e desça controlando.' },
  { n: 'Panturrilha em pé', f: 'panturrilha-pe', g: 'Pernas', e: '0282', d: 'Suba na ponta dos pés o mais alto possível, segure 1 segundo e desça alongando.' },
  // Abdômen
  { n: 'Abdominal', f: 'abdominal', g: 'Abdômen', e: '0291', d: 'Mãos ao lado da cabeça, sem puxar o pescoço. Suba tirando as escápulas do chão.' },
  { n: 'Abdominal bicicleta', f: 'abdominal-bicicleta', g: 'Abdômen', e: '0284', d: 'Leve o cotovelo em direção ao joelho oposto, alternando, com a lombar no chão.' },
  { n: 'Elevação de pernas', f: 'elevacao-pernas', g: 'Abdômen', e: '0021', d: 'Deitado, lombar colada no chão. Suba as pernas juntas e desça devagar sem encostar no chão.' },
  { n: 'Prancha lateral', f: 'prancha-lateral', g: 'Abdômen', e: '0113', d: 'Apoie o antebraço embaixo do ombro e mantenha o corpo reto, sem deixar o quadril cair.' },
  // Cardio (sem desenho)
  { n: 'Esteira', g: 'Cardio', ic: 'cardio', d: 'Ritmo em que você consegue conversar. Postura ereta, sem se apoiar na barra.' },
  { n: 'Bicicleta ergométrica', g: 'Cardio', ic: 'cardio', d: 'Ajuste o banco para a perna quase esticar embaixo. Cadência constante.' },
  { n: 'Elíptico', g: 'Cardio', ic: 'cardio', d: 'Movimento contínuo, braços e pernas juntos. Mantenha o abdômen firme.' }
];
