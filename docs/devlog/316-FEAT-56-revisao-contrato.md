# 316 — FEAT-56 a FEAT-59 — Revisão do contrato e diagnóstico do Reforço

2026-12-29 · aguardando revisão · SPEC-BACKEND v1.148 · CONTRATO v1.184 · ROADMAP v1.157 · Horas 0,25 (auto, 18:21–18:41)

## Objetivo

Receber os documentos do frontend (README B.38, CONTRATO v1.183, ROADMAP v1.156, CONTEUDO-CLASSES v1.2), revisar as seis seções propostas e achar a causa de uma recusa no Reforço. Nenhum código mudou.

## Decisões do autor

- Pedidos de mudança do backend aprovados.
- Cinco inimigos com "Presença Opressora": Rei das Catacumbas (sem fuga), Castelão de Mithril, Esfinge Solar, Matriarca da Caldeira e Medusa de Tempestade.
- As duas correções abaixo viram tarefas.

## Resultado da revisão

- `acordado`: aditivo da FEAT-39 "Grupo sem a trava cumprida".
- `proposto (BE)`: FEAT-56 a FEAT-59 e aditivo da FEAT-39 "Travas e textos diretos das classes". As mudanças estão no CONTRATO, marcadas com v1.184.
- FEAT-56, FEAT-58 e o conteúdo da FEAT-59 só entram em uso depois que o frontend estiver preparado.

## Problemas encontrados

- **Prévia do Reforço em grupo (T-259).** Com ajudante de IA, o turno do humano é projetado em `pendingCombatDecision` com `type: "turn"`, e a prévia recusa qualquer decisão pendente. Reproduzido na API real: "Batatinha" e "Leitinhus" → `409` `combatDecisionPending`; "FEAT-54" e "FEAT-53 combat", solo → `200`. A `revision` não mudou. Os testes só cobriam o solo.
- **Ferreiro Arcano (T-260).** O código procura `arcaneSmith`; o conteúdo usa `arcane-smith`. O encantamento extra não funciona com o conteúdo real.

## Arquivos

- Criado: esta entrada.
- Alterados: `docs/README.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/CONTEUDO-CLASSES.md`, `docs/SPEC-BACKEND.md`, `docs/devlog/README.md`, `docs/devlog/tempo.html`.

## Como verificar

`curl http://localhost:3333/health` → `contractVersion` 1.181: nada das versões seguintes foi implementado.

## Checks

Testes, tipos e build não foram executados: só documentos mudaram.

## Ponte com o frontend

Levar CONTRATO v1.184 e ROADMAP v1.157. Falta o aceite do frontend.

## Commit

`docs/review feat-56 to feat-59 contract`
