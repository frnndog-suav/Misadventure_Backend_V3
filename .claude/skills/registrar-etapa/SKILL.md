---
name: registrar-etapa
description: Cria ou atualiza a entrada do devlog (docs/devlog/NNN-<id>-<slug>.md) de uma etapa - objetivo, decisões, passos e comandos, arquivos, como verificar, problemas, checks, ponte com o frontend e commit sugerido - e atualiza o índice. Use ao fim de cada tarefa (a /tarefa chama) e depois de qualquer trabalho fora das tarefas que mude configuração, dependências, contrato ou estrutura.
argument-hint: T-xx, FEAT-nn ou descrição da etapa
---

# /registrar-etapa

Etapa: **$ARGUMENTS**

O devlog existe para que **outra IA consiga replicar o projeto** lendo as entradas em ordem. Concreto, com comandos exatos e o porquê de cada decisão.

## Passos
1. De `docs/devlog/README.md`, leia só o formato (início do arquivo) e o fim do índice; leia também a última entrada.
2. Junte os fatos, sem inventar: `git status`, `git diff --stat` (inclua não rastreados); comandos executados (instalações com versão); decisões e onde estão na spec; versão do contrato; avisos de frontend emitidos; resultado real dos checks.
3. Número: o próximo `NNN`. Etapa com entrada já existente → acrescente "Revisão AAAA-MM-DD".
4. Crie a entrada no formato do README do devlog.
5. Atualize o índice (`aguardando revisão`). Uma entrada anterior só vira `concluída` com o aval do autor: o commit do agente não conta. `implementação pendente` só vira `concluída` quando a tarefa estiver `[x]` na spec.
6. Se mudou guarda, convenção ou forma de trabalhar que um projeto novo também precisaria, atualize **Como replicar**.
7. **Registro de tempo (automático):** rode `node .claude/hooks/tempo.mjs fechar <ID>`. Ele soma o tempo ativo (hora do sistema, gravada pelos hooks `UserPromptSubmit`/`Stop` em `.claude/tempo.jsonl`; pausas acima de 30 min não contam) desde o último fechamento e imprime `{ data, horas, inicio, fim }`. Acrescente a linha no array `SESSOES` de `docs/devlog/tempo.html` (`{ data, horas, etapa: '<ID>', nota: '<resumo curto> (auto, <inicio>–<fim>)' }`) sem perguntar ao autor. Rode `fechar` **uma vez por etapa** (ele grava o marco). Mesma data e etapa já registradas → some as horas na linha existente.

## Regras
- **Texto neutro:** a entrada e o índice não citam nome de IA, arquivo de instruções, skill, comando com barra nem agente. Diga o que foi feito e por quê ("instruções de trabalho", "propor a seção no contrato"), de um jeito que qualquer IA entenda.
- **Cada coisa uma vez só:** o detalhe fica na entrada; o índice e os históricos levam uma linha curta. Etapa pequena, entrada curta: omita as seções do formato que não têm o que dizer.
- Datas absolutas (AAAA-MM-DD).
- Não copie código longo; aponte o arquivo. Comandos, por inteiro.
- Registre a mensagem do commit da etapa (formato e quem faz: `CLAUDE.md`, Convenções, "Commits").
- Nunca registre segredos (`.env`, senhas).
