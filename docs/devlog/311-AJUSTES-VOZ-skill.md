# 311 — AJUSTES-VOZ — Skill `/ajustes-voz`

2026-12-29 · aguardando revisão · SPEC-BACKEND v1.145 (sem mudança) · CONTRATO v1.181 (sem mudança)

## Objetivo

Trazer para o backend a dinâmica de ajustes por voz que já existe no frontend: um item por vez, só leitura até a autorização do autor, registro na spec e no devlog, mensagem de commit em inglês. A implementação vem depois, com `/tarefa` autorizada.

## Decisões

- O texto segue o modelo fornecido pelo autor, com os nomes daqui: `docs/SPEC-BACKEND.md`, `/mudar-spec`, `/registrar-etapa`, `/tarefa`, `/contrato` e AVISO DE FRONTEND.
- A autorização do item vale como a aprovação da spec (passo 3 da `/mudar-spec`), como no modelo. O passo 4 dela não é seguido, porque leva ao contrato e à implementação.
- Status novo no devlog, `implementação pendente`. Sem ele, a `/registrar-etapa` marcaria o registro como `concluída` assim que entrasse em commit. A regra está no formato de `docs/devlog/README.md`.
- O AVISO DE FRONTEND do fim do lote pode usar bloco de código, porque o autor vai colá-lo.
- Nenhuma exceção à regra de commits: aqui o autor já faz os commits e o agente só sugere a mensagem.

## Arquivos

- Criados: `.claude/skills/ajustes-voz/SKILL.md` e esta entrada.
- Alterados: `CLAUDE.md` (Fluxo de trabalho), `docs/devlog/README.md` (formato, índice, Como replicar), `docs/devlog/tempo.html`.

## Como verificar

Em uma sessão nova, dizer "vou te passar uns itens" e descrever um ajuste. O agente deve investigar só lendo, perguntar, resumir e parar à espera do "sim", sem editar arquivos.

## Problemas

O registro de tempo não era fechado desde a T-249. As 0,75 h lançadas incluem todo o tempo ativo desde então, não só esta etapa.

## Checks

Só documentação e configuração do agente: testes, tipos e build não foram executados. A skill apareceu na lista da sessão após a criação; a dinâmica ainda não foi exercitada.

## Ponte com o frontend

Nada a levar.

## Commit sugerido

`chore/add voice adjustments skill`
