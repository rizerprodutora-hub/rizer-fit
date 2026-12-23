# Foto do prato com IA e venda como sistema (estudo de 22/12/2026)

Nada daqui está no app ainda. É a base para decidir.

## 1. Foto do prato → calorias

**Dá para fazer, mas como estimativa.** Num estudo sueco com modelos de 2024, ChatGPT e Claude erraram cerca de 36% nas calorias; o Gemini da época errou mais. Num teste mais novo, o tamanho da porção continua sendo o ponto fraco, e piora em prato misturado. A IA reconhece bem *o que* é; erra mais em *quanto* é.

**Como o Rizer Fit deve fazer**
1. A pessoa tira a foto (o app já reduz e valida).
2. A IA devolve só a lista: alimento + gramas estimadas ("arroz 120 g, frango 100 g").
3. O app procura cada item no nosso banco (TACO/USDA) e calcula. A conta não sai da IA.
4. A pessoa ajusta: "metade", "igual", "o dobro" ou gramas. Só então salva.
5. O profissional vê a foto e a marca "estimado".

Mostrar sempre como aproximado. Não usar para dose de insulina nem decisão clínica.

**Caminhos**

| Caminho | Prós | Contras |
|---|---|---|
| API pronta (Claude) | rápido de ligar, entende prato brasileiro, sem servidor próprio | paga por uso; a foto sai para outro serviço |
| Projeto do GitHub ([Oatsty/nutrition5k](https://github.com/Oatsty/nutrition5k), [pic2kcal](https://github.com/phiresky/pic2kcal)) | sem custo por foto | precisa de servidor com placa de vídeo, treino com comida brasileira; o primeiro usa câmera de profundidade; licença a conferir |

Recomendação: começar pela API e guardar as correções das pessoas (com permissão) para medir o erro real.

**Custo por foto (conta estimada: 3.000 tokens de entrada, 600 de saída, dólar a R$ 5,50)**

| Modelo | Por foto | 3 fotos por dia, 30 dias |
|---|---|---|
| Claude Haiku 5.5 | US$ 0,0006 (menos de R$ 0,01) | cerca de R$ 0,30 por pessoa |
| Claude Sonnet 5.6 | US$ 0,012 (cerca de R$ 0,07) | cerca de R$ 6 por pessoa |

Medir com 50 pratos pesados na balança antes de escolher. Precisa de: função no servidor (a chave nunca fica no site), limite por pessoa por dia, permissão clara para enviar a foto e recusa de imagem que não seja comida.

## 2. Vender como sistema

**Modelo sugerido: licença de uso, sem entregar o código.** Três partes no contrato:
1. **Implantação** (uma vez): marca, cores, domínio, cadastro inicial e treinamento.
2. **Mensalidade**: hospedagem, cópia de segurança, correções e suporte, com limite de pessoas ativas.
3. **Extras**: função nova, IA por uso, integração.

O contrato precisa dizer: de quem é o código (Rizer), de quem são os dados (do cliente), prazo de resposta, reajuste anual, o que acontece se parar de pagar e como o cliente leva os dados.

**Referência de mercado:** software de nutricionista individual aparece na faixa de R$ 50 a R$ 92 por mês (Dietbox, em comparadores, não confirmado no site oficial). Empresa com marca própria é outra venda: cobrar por implantação + mensalidade, não por profissional.

**Antes de vender:** banco em plano pago (o grátis pausa e não tem cópia automática), um banco separado por empresa, contrato de tratamento de dados e revisão de um advogado.

## 3. Versão para idosos (empresa de nutrição)

- Letra e botões maiores, uma tarefa por tela, poucas abas.
- **Acesso do cuidador ou familiar**, com a permissão da pessoa.
- Lembrete de refeição e de água, com botão grande "Já comi".
- Foto do prato no lugar de digitar.
- Consistência do alimento (normal, pastosa, líquida), alergias e restrições.
- Alerta ao profissional: dias sem registrar, perda de peso.
- Exercícios: alongamento, mobilidade e equilíbrio (as animações novas já ajudam).

**Cuidado legal:** a RDC 657/2022 da Anvisa deixa de fora software de bem-estar. Se o app passar a tratar ou monitorar doença (diabetes, desnutrição, rim), pode virar dispositivo médico e exigir registro. Dado de saúde é sensível na LGPD. Confirmar com advogado antes de fechar.

## 4. Ordem sugerida

1. Publicar o que está pronto e testar com 3 profissionais reais.
2. Montar 50 pratos pesados e medir a IA.
3. Ligar a IA para poucos usuários, com limite diário.
4. Fazer a demonstração para idosos e levar ao CEO.
5. Fechar contrato e só então separar o banco da empresa.

## Fontes

- [Estudo com 3 modelos (ChatGPT, Claude, Gemini)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12513282/) · [OmniFood-Bench](https://arxiv.org/pdf/2607.08423) · [Nutrition5k](https://arxiv.org/abs/2103.03375)
- [Preços da API do Claude](https://platform.claude.com/docs/en/about-claude/pricing)
- [Comparador de software para nutricionista](https://hackceleration.com/pt/labs/melhor/software-para-nutricionista) · [Capterra: Dietbox](https://www.capterra.com.au/compare/173803/216141/nutrium/vs/dietbox)
- [RDC 657/2022](https://antigo.anvisa.gov.br/documents/10181/5141677/RDC_657_2022_COMP.pdf/d2da154d-bd76-40ba-87ee-3d9baadb5dd3)
