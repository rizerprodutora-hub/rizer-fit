# Estudo: login e dados na nuvem (Rizer Fit)

04/12/2026 · Claude · estado: **Testado** (etapas 1 a 4 feitas e testadas no ar)

## O problema que o login resolve

Hoje o Rizer Fit funciona sem servidor. O plano vai dentro do link do aluno e o painel guarda tudo no navegador do profissional. Isso é grátis e simples, mas tem quatro limites:

1. **Avisos e feedback não chegam sozinhos.** O que o aluno faz fica só no celular dele. O painel mostra avisos de exemplo.
2. **Trocar de aparelho perde tudo** (só dá para levar com Exportar/Importar).
3. **Mudou a dieta, tem que mandar link novo.**
4. **A equipe não divide os alunos** (a nutri e o personal veem coisas separadas).

## Recomendação: Supabase, sem trocar o que já funciona

| | Supabase | Firebase | Lovable |
|---|---|---|---|
| O que é | Banco + login + tempo real | Banco + login (Google) | Construtor de app com IA (usa Supabase por baixo) |
| Grátis | 50 mil usuários/mês, banco de 500 MB, 1 GB de arquivos, 2 projetos | 50 mil leituras e 20 mil gravações por dia, 1 GB | 5 créditos por dia, no máximo 30 por mês |
| Pago | Pro US$ 25/mês (sem pausa, mais espaço) | Por uso | Pro US$ 25/mês (100 créditos) |
| Ponto fraco | Grátis pausa depois de 1 semana sem uso | Banco sem tabelas, difícil para relatório de faturamento | Refaz o app do zero em React; código fica preso lá; créditos acabam rápido |
| Rizer já usa? | **Sim** (Rizer OS) | Não | Sim (Influency), travado por falta de crédito |

**Escolha: Supabase.** A Rizer já conhece, tem tabelas de verdade (faturamento, relatórios), tempo real para os avisos e tem região em São Paulo. O site continua no GitHub Pages; só entra a biblioteca do Supabase. **Lovable não**: ele reconstruiria o app inteiro, e a regra é não refazer o que já funciona.

## Como fica (sem mudar a experiência do aluno)

- **Profissional:** entra com o e-mail e recebe um link de acesso (sem senha para lembrar). Pode entrar no celular e no computador.
- **Aluno:** continua sem login. O link dele ganha um código secreto. Com esse código o app:
  - busca o plano mais novo (mudou a dieta, o aluno já vê, sem link novo);
  - manda para o painel cada treino, feedback, refeição fora do plano e peso;
  - recebe as respostas do profissional dentro do app.
- **Painel:** os avisos chegam na hora (tempo real). Notificação no celular é possível com o painel instalado na tela inicial (no iPhone, só assim).
- **Equipe:** os dois profissionais da mesma conta veem os mesmos alunos.
- **Link vazou?** Botão "gerar link novo", que invalida o código antigo.

### Tabelas (um projeto só para todos os clientes do Rizer Fit)

`profissionais` · `alunos` (plano, ficha, foto, código do link) · `eventos` (treino, fora do plano, peso) · `mensagens` (feedback) · `pagamentos`.
Cada profissional só enxerga os próprios alunos (regra de segurança no banco). O aluno só grava pelo código dele, sem enxergar nada de ninguém.

**Espaço (estimativa):** um aviso tem menos de 1 KB. 100 alunos com 1 aviso por dia dão cerca de 36 mil linhas por ano, perto de 30 MB. Cabe com folga nos 500 MB. As fotos (240 px, cerca de 20 KB cada) cabem no 1 GB.

## Custos e riscos

- **Para começar: R$ 0.** O grátis cabe. O Rizer OS já usa um dos 2 projetos grátis; o Rizer Fit usaria o outro.
- **Pausa do grátis:** se ninguém usar por 1 semana, o projeto dorme. Com cliente de verdade isso não acontece; com demo parada, pode acontecer.
- **Antes de dado de saúde real** (peso, lesões, alergias): Pro US$ 25/mês. Ele não pausa e tem backup. Isso já estava decidido no README.
- **LGPD:** peso e lesões são dados sensíveis. Precisa de aceite do aluno no primeiro acesso, política de privacidade e projeto na região São Paulo.
- **Chave secreta** do Supabase nunca vai para arquivo. Só a chave pública, que é segura com as regras do banco.

## Etapas (uma de cada vez, publicando a cada parte)

1. Criar o projeto Supabase (São Paulo), as tabelas e as regras de segurança.
2. Login do profissional no painel, levando os alunos de hoje para a nuvem (o painel continua funcionando sem internet e sincroniza depois).
3. App do aluno: plano sempre atualizado, envio de treino/feedback/fora do plano/peso, respostas dentro do app.
4. Avisos em tempo real no painel e notificação no celular.
5. Depois, à parte: cobrança automática (Pix/cartão) e domínio próprio.

A demo pública continua como está (sem login), para qualquer um testar.

## Andamento

- **04/12 · Etapa 1 feita.** O Raí aprovou o grátis. Projeto `rizer-fit` criado na organização `rizer` (a mesma do Rizer OS), região São Paulo, plano grátis. O banco foi aplicado com `supabase/001_rizer_fit.sql`: 6 tabelas, todas com regra de segurança. O endereço e a chave pública estão em `site/nuvem.js`.
  Testado com a chave pública: ler a tabela de alunos é negado; código falso devolve "link inválido"; criar conta sem login é negado.
- **04/12 · Etapa 2 feita (commit 54588ac).** O endereço do site está configurado no login do Supabase. O painel tem um botão de nuvem: sem senha, o profissional recebe um link no e-mail. Quando entra, os alunos vêm da conta e cada mudança sobe sozinha (alunos, pagamentos, respostas). Sem internet, salva no aparelho e envia depois. No primeiro acesso, o painel oferece levar os alunos daquele aparelho; os de exemplo da demo ficam de fora. Sem login, a demo funciona como antes.
  Testado no ar com o e-mail do Raí: o link chegou e o painel entrou. Um aluno de teste e o pagamento dele subiram para a nuvem e voltaram depois de apagar a cópia do aparelho (como se fosse outro celular). Apagar o aluno também apagou na nuvem.
- **04/12 · Etapa 3 feita.**
  - O link do aluno tem um código (?t=). Com ele, o app busca o plano mais novo na nuvem; sem internet, usa o último guardado.
  - Primeiro acesso: tela de aceite (LGPD) que diz o que vai para a equipe. Com "Agora não", tudo fica só no celular, e dá para ligar depois.
  - Vão para o painel: treino concluído (estrelas, séries, tempo, recorde), peso, refeição fora do plano e mensagens. Tudo passa por uma fila: sem internet, sobe depois, com a hora certa.
  - Na Home, o cartão "Fale com a equipe" mostra as respostas do profissional. O cartão "Meu peso" registra o peso.
  - Link trocado (botão gerar link novo) mostra "Este link foi trocado".
  - Testado com aluno de teste na conta do Raí: aceite, mensagem, peso e treino chegaram no painel; a resposta do painel apareceu no app. O aluno de teste foi apagado e a nuvem ficou vazia.
  - Links antigos sem código continuam funcionando só no celular.
- **04/12 · Pronto para teste real (commit 0ee9ca5 + supabase/002).**
  - Cada conta tem nome e WhatsApp próprios, pedidos no primeiro login. O app do aluno mostra esse nome, e os botões de WhatsApp vão para esse número.
  - Link de aluno (?t=) e painel logado não mostram nada da demonstração, e o WhatsApp abre de verdade.
  - O painel traz os avisos novos quando o profissional volta para a tela inicial.
  - Primeiro teste: Daniel (profissional, amigo do Raí) e a paciente dele, Júlia.
- **04/12 · Etapa 4 feita e testada no ar.**
  - **Tempo real:** treino, peso, refeição fora do plano e mensagem aparecem no painel na hora, sem recarregar, com um aviso na tela.
  - **App do aluno:** procura a resposta da equipe a cada 20 s enquanto está aberto e avisa "Sua equipe respondeu".
  - **Notificação no celular do profissional:** função `avisar` no Supabase (supabase/functions/avisar).
    - Ela cria sozinha as chaves de envio, guardadas em push_cfg, que ninguém além dela lê.
    - O app do aluno chama a função depois de enviar. Ela junta os avisos novos e manda para cada aparelho com notificação ligada (push_subs).
    - Verificação de JWT desligada, porque a chave pública nova não é JWT. Chamar de novo não repete o aviso.
  - **Painel instalável:** manifesto, ícone R, sw.js. No iPhone, a notificação só funciona com o painel adicionado à Tela de Início (exigência da Apple).
  - **Gerar link novo:** botão na ficha. O link antigo mostra "Este link foi trocado".
  - **Página de privacidade:** site/privacidade.html, ligada no aceite do aluno e na conta do profissional.
  - **Banco:** supabase/003 (tabelas de notificação) e 004 (acesso da função às tabelas). Testado que a chave pública não lê nenhuma tabela.
  - **Falta validar:** a notificação chegando num celular de verdade. Precisa que alguém toque em Permitir no próprio aparelho.
  - **Limite conhecido:** ao gerar link novo, o histórico guardado só no celular do aluno (gráficos de treino) recomeça. O que está na nuvem fica.
- **Próximo:** teste real com o Daniel e a Júlia. Antes de clientes pagando: plano Pro (backup, sem pausa).

## O que precisava do Raí (resolvido)

1. Aprovar o Supabase grátis agora, ou esperar os 3 primeiros clientes pagando (o README hoje diz esperar).
2. Fazer login na conta do Supabase (/mcp) para o Claude criar o projeto. Senha e chave não passam pelo chat.

Fontes: [Supabase preços](https://supabase.com/pricing) · [Supabase cobrança](https://supabase.com/docs/guides/platform/billing-on-supabase) · [Lovable créditos](https://docs.lovable.dev/introduction/plans-and-credits.md) · [Lovable preços](https://lovable.dev/pricing) · [Firestore cotas](https://firebase.google.com/docs/firestore/quotas) · [Firebase preços](https://firebase.google.com/pricing)
