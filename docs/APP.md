# Rizer Fit · um app só (profissional + aluno)

Estado em 06/12/2026. A landing page fica de lado; o foco é o app.

## O que já funciona (no ar)
- **Profissional** entra no painel com o e-mail (link de acesso, sem senha). Alunos, planos, pagamentos e mensagens ficam na nuvem (Supabase).
- **Aluno** abre o app por um link pessoal (`aluno.html?t=<código>`), sem login. Toca em "Concordo" e o que ele faz chega ao painel na hora.
- **Profissional também como aluno:** em Configurações (engrenagem), "Criar meu plano" monta um plano marcado como "eu" e abre o mesmo app que o aluno usa.
- **Trocas equivalentes:** cada alimento da biblioteca ganha até 6 trocas da mesma categoria, com a quantidade que iguala o macro principal (carboidrato, proteína ou gordura) e a diferença que sobra (kcal, P, C, G). O profissional tira as que não quer; o aluno escolhe no app e as contas do dia mudam.
- **Peso e medidas:** peso + cintura, quadril, peito, braço e coxa. O aluno pode marcar "Não quero ver meu peso e medidas aqui": os números somem da tela dele, mas a equipe continua recebendo.
- **Exercícios:** 271 com desenho (Everkinetic) + aquecimento (10) e funcional/CrossFit (12) sem desenho, com ícone.

## Aluno com login por e-mail (feito em 06/12, SQL 005)
Como fica o fluxo:
1. O profissional cadastra o aluno com o **e-mail** dele (além do WhatsApp).
2. O sistema manda um e-mail: "Seu plano está pronto, toque para entrar".
3. O aluno toca, entra (link de acesso, sem senha) e cai direto no plano dele.
4. Se a mesma pessoa for profissional e aluno (de outro profissional ou dela mesma), o app mostra os dois: **Meu plano** e **Meus alunos**, com uma troca no topo.

O que muda por dentro:
- Tabela `alunos` ganha `email` e `usuario_id`. Uma regra no banco liga o aluno à conta quando ele entra com aquele e-mail.
- Regras de acesso: o aluno só lê o próprio plano e só grava os próprios registros.
- O histórico do aluno (refeições marcadas, treinos, cargas) passa a ficar na nuvem também, não só no celular. Hoje ele fica no celular; trocar de aparelho perde o histórico local (os treinos, pesos e mensagens já enviados ficam no painel).
- O link sem login continua existindo, para quem não quiser criar conta.

Limitações e custos:
- **E-mail:** o Supabase grátis manda poucos e-mails por hora (feito para testes). Com alunos de verdade, precisa de um serviço de e-mail próprio (ex.: Resend, grátis até 3 mil por mês) ligado ao Supabase.
- **Banco grátis:** 500 MB e pausa após 7 dias sem uso (o ping diário do rizer-base evita a pausa). Com clientes pagando, plano Pro (US$ 25/mês).
- **Avisos no iPhone:** só funcionam com o app instalado na tela de início.
- **Fotos de progresso:** precisariam de armazenamento (Supabase Storage, 1 GB grátis).

Já no ar: e-mail no cadastro do aluno, botão "Mandar acesso para ..." no passo 3, "Já tem um plano? Entrar" no app, função meus_planos (abre o plano direto; se houver mais de um, mostra a lista) e "Planos que fizeram para você" na engrenagem do profissional.
Falta: histórico do aluno na nuvem e fotos de progresso. E-mail próprio (Resend) antes de muitos alunos.
