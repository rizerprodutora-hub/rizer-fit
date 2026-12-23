# Rizer Fit

Site profissional para nutricionista / personal / consultoria **+ área do aluno por link**.
Não é app: é site. O produto da Rizer = site com a marca do profissional + o sistema de planos.

**Demo no ar (GitHub Pages, grátis):** https://rizerprodutora-hub.github.io/rizer-fit/site/
- Bio + planos: `site/bio.html` · Aluno: `site/aluno.html` (sem link = plano de exemplo) · Painel: `site/painel.html`
- Local: servidor `rizer-fit` (porta 5200) no `C:\.claude\launch.json` · testes: `npm test`

## Como funciona (versão grátis, 04/12/2026)
1. Aluno entra na bio, escolhe **Dieta / Treino / Dieta + Treino** e **Mensal / Trimestral / Anual** → botão abre o WhatsApp do profissional com o plano e o valor escritos.
2. Pix combinado na conversa; o profissional marca "Pago" no painel.
3. No painel ele escreve a dieta e o treino em texto simples (ou cola) → **gera um link só do aluno** → manda no WhatsApp.
4. O aluno abre o link: dieta com marcação de refeição, água, macros somados; treino com séries, carga, descanso, carga anterior, volume; botão "mandar meu resumo".

**Truque que deixa tudo grátis:** o plano vai **dentro do link** (depois do `#`, compactado). O que vem depois do `#` não é enviado a servidor nenhum → sem banco, sem login, sem custo, sem dado de saúde guardado com a gente.

## Personalizar para um cliente
Copiar `site/` e trocar só `site/dados.js` (nome, cor, WhatsApp, equipe, preços, dúvidas) + fotos.

## O que é grátis × o que custaria (preços conferidos em 04/12/2026, ver docs/PESQUISA.md)
| Item | Grátis agora | Quando pagar | Custo |
|---|---|---|---|
| Hospedagem | GitHub Pages / Cloudflare Pages | nunca obrigatório para o site | R$ 0 |
| Domínio do cliente | `usuario.github.io/...` | ao vender | ~R$ 40/ano (.com.br) |
| Alunos e planos | no link + navegador do profissional | quando o profissional quiser ver o histórico do aluno, vários aparelhos, equipe | Supabase Free para testar; **Pro US$ 25/mês** antes de dado real de saúde |
| Cobrança | Pix manual pelo WhatsApp | quando tiver volume | gateway cobra % por venda |
| E-mail automático | não precisa (WhatsApp) | lembretes automáticos | Resend tem plano grátis; pago a confirmar |
| Vídeos de exercício | espaço marcado | ao vender | Rizer grava = **serviço pago** (upsell) |

## Limites honestos da versão grátis
- Quem tem o link vê o plano (como um PDF no WhatsApp). Não pôr nome completo + dados clínicos sensíveis.
- O profissional **não vê** as cargas/refeições do aluno sozinho: o aluno manda o resumo pelo WhatsApp.
- Alunos do painel ficam no navegador do profissional (trocar de celular = perde). Próximo passo: botão exportar/importar.
- Mudou o plano → gera link novo.
- Alimentos: 461 itens com fonte (TACO, USDA ou rótulo), fotos do Wikimedia Commons com crédito em `site/img/alimentos/CREDITOS.md`. Exercícios: 351; alongamento e crossfit com animação própria (`scripts/boneco`).
- Vínculo: o aluno aceita ou recusa o profissional no app (`supabase/015`); foto própria por refeição (`supabase/016`). Estudo de IA e licença em `docs/IA-E-LICENCA.md`.

## Decisões (com motivo)
- **Site, não app; um módulo pronto antes de muitos** (Raí 04/12). Concorrentes de app (MFIT, Dietbox) já são baratos; o diferencial é a marca + venda + acompanhamento.
- **Sem código "novo" desnecessário**: reaproveitado `botoes.js` da bio do Cariani; compactação pelo próprio navegador (sem biblioteca). Avaliados e **não usados**: workout-cool (MIT, mas é app com banco/servidor), wger (AGPL: obrigaria abrir nosso código), openbio (AGPL). onelink (MIT) confirma a ideia de dados no link.
- **Base de alimentos**: TBCA exige licença paga para uso em software → fora. TACO (Unicamp) permite reprodução citando a fonte (mas é de 2011). USDA é domínio público (CC0). Open Food Facts = ODbL (compartilhar de volta) → só se precisar de código de barras.
- **Exercícios**: nenhuma mídia grátis com direito comercial claro (free-exercise-db é Unlicense, mas origem das fotos em dúvida; wger CC-BY-SA por item). Rizer grava vídeos = upsell.
- Dois briefs conflitavam (preço e cor). Vale o master de 04/12; preços e nomes da demo são **fictícios**.

## Próximos passos (um por vez)
1. Raí aprova o visual da bio → fotos (ChatGPT gera pessoas fictícias para a demo ou foto real do primeiro cliente).
2. Painel: exportar/importar alunos, chave Pix no `dados.js`, modelos de dieta/treino reaproveitáveis.
3. Página de venda da Rizer Fit (para o profissional): o que inclui, setup + mensal.
4. Só com 3 clientes pagando: Supabase (login, histórico do aluno visível ao profissional, equipe), domínio, LGPD revisada.

## Créditos de imagens (04/12/2026)
- Desenhos dos exercícios (`site/img/ex/*.svg`, duas posições por exercício, alternadas como GIF): [Everkinetic](https://github.com/everkinetic/data), licença **CC BY-SA 4.0**: grátis, inclusive para uso comercial, desde que o crédito apareça (aparece no rodapé do treino). Se os desenhos forem modificados, a versão modificada precisa ser compartilhada sob a mesma licença.
- Boneco 3D cinza com músculo em vermelho (estilo Gym visual / ExerciseDB): é **pago**, não usamos.
- Fotos das refeições e da equipe (`site/img/*.webp`): geradas no ChatGPT, fictícias, só para a demonstração.
