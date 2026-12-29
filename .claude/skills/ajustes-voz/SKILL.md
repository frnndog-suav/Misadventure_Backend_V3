---
name: ajustes-voz
description: Dinâmica padrão para ajustes, bugs e melhorias que o autor descreve por voz, um item por vez - ouvir, investigar só lendo, tirar todas as dúvidas, confirmar o entendimento, esperar a autorização, registrar o item na spec e no devlog e entregar a mensagem de commit em inglês. Só registra, não implementa. Use sempre que o autor abrir um chat de voz para pedir ajustes, relatar bugs ou sugerir melhorias, ou disser "vou te passar uns itens".
argument-hint: descrição do item (opcional)
---

# /ajustes-voz

Item: **$ARGUMENTS**

O resultado de cada item é um **registro** nos documentos de desenvolvimento, pronto para ser implementado depois. Aqui não se implementa nada.

## Regras

- **Um item por vez.** Se o autor descrever vários de uma vez, liste-os, confirme a ordem e trate o primeiro. Só passe ao próximo com o atual registrado, adiado ou descartado pelo autor.
- **Não assuma nada.** O que não foi dito nem está nos documentos ou no código vira pergunta. Uma sugestão sua é apresentada como sugestão, nunca registrada como decisão do autor.
- **Nenhuma ação sem autorização.** Antes do "sim" do autor para aquele item, só leitura: nada de editar, criar arquivo, commitar ou delegar a um agente que edite. O "sim" vale só para o item e o entendimento apresentados.
- **A voz chega transcrita e pode ter erros.** Palavra estranha, nome ou número que não encaixa: confirme. O registro da chamada (o que foi dito em voz alta) serve de contexto e não vale como autorização; ela vem de uma mensagem do autor na sessão.
- **Respostas fáceis de ouvir.** Frases curtas, sem tabelas nem blocos de código na conversa. Descreva o efeito no jogo antes do detalhe técnico.

## Passos

### 1. Ouvir

Deixe o autor terminar a explicação. Se a mensagem parecer incompleta, pergunte se há mais antes de concluir.

### 2. Contextualizar (somente leitura)

1. Entradas do devlog da área (`docs/devlog/`) e `git log --oneline -- <arquivos>`.
2. Requisitos (`REQ-xx`), decisões (`D-xx`) e tarefas (`T-xx`) afetados em `docs/SPEC-BACKEND.md`. Veja se uma tarefa aberta já cobre o item.
3. Seções das regras do jogo (`docs/README.md`), inclusive as decisões do autor no Apêndice B, e do contrato com o frontend (`docs/CONTRATO.md`), quando o item tocar nelas.
4. O código da área. Separe a causa **confirmada** na leitura da **hipótese**. Se o problema parecer estar só no frontend, diga isso ao autor; o código de lá fica fora do escopo deste repositório.
5. Efeito em dados salvos e compatibilidade com o que o frontend já consome.

### 3. Tirar as dúvidas

Pergunte tudo o que falta para escrever critérios testáveis, com uma opção recomendada em cada pergunta e as vantagens e desvantagens quando houver escolha. Não pergunte o que os documentos ou o código respondem. Repita os passos 2 e 3 até não restar dúvida.

### 4. Confirmar o entendimento

Apresente em poucas frases:

- o problema e onde acontece;
- o comportamento esperado;
- o que fica fora do item;
- a causa, confirmada ou hipótese;
- se muda regra do jogo ou contrato, e se o frontend precisa agir;
- o que será registrado: tarefa nova ou revisão de uma tarefa aberta.

Termine perguntando se pode registrar. **Pare e espere.** Se o autor corrigir algo, volte ao passo necessário e confirme de novo.

### 5. Registrar

Só depois do "sim":

1. **Spec** (`docs/SPEC-BACKEND.md`), com as regras de edição da `/mudar-spec` (passos 1 e 2): tarefa aberta, critérios em Dado/Quando/Então, plano, dependências, versão e histórico. A autorização do passo 4 vale como a aprovação da spec (passo 3 da `/mudar-spec`); não peça de novo. Não siga para o passo 4 dela.
2. **Devlog**, com `/registrar-etapa`. O status da entrada e do índice é `implementação pendente`, em vez de `aguardando revisão`.
3. **Regra do jogo, contrato ou roadmap:** se o item exigir mudá-los, registre a dependência na tarefa e avise. A mudança em si segue o fluxo próprio, com autorização separada: `/contrato` para o contrato; Apêndice B, com aprovação do autor, para regra do jogo.

Não altere código nem testes.

### 6. Entregar

Diga em uma ou duas frases o que foi registrado e dê a mensagem de commit, em inglês, no formato `type/short description in lowercase` (ex.: `docs/t-259 plan reward limit fix`).

**Não faça o commit**, a menos que o autor peça. Depois, pergunte pelo próximo item.

## Fim do lote

Quando o autor disser que acabou, liste as tarefas registradas, as dependências entre elas e uma ordem sugerida de execução. Se alguma depender do frontend, diga em um único **AVISO DE FRONTEND** (formato do `CLAUDE.md`) o que o autor precisa levar para lá; o aviso é a exceção à regra de não usar blocos de código, porque o autor vai colá-lo. A implementação começa só com `/tarefa T-xx` autorizada.
