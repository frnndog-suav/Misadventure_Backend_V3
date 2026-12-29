# 318 — CHORE — Planejamento e verificação por escopo

2026-12-29 · aguardando revisão · SPEC-BACKEND v1.150 · CONTRATO v1.185 · Horas `null`

## Objetivo e decisões

Consolidar o fluxo de trabalho local. Conferir reutilização antes de criar e selecionar verificações conforme o impacto. Sem mudança no produto ou dependência do frontend.

## Passos e arquivos

Consulta de `git status`, histórico, registros anteriores e scripts do projeto. Revisão das orientações locais, desta entrada e do índice.

## Como verificar

Em `git diff --stat`, confira o escopo e consulte `git status --short` para a entrada nova. Uma mudança apenas textual sem teste consumidor dispensa testes. Se duas verificações compartilharem um banco sem isolamento, devem ocorrer em sequência. É erro iniciar a suíte completa por padrão.

## Verificações e pendências

Zero testes executados por se tratar de documentação. Revisão do autor pendente.

Commit sugerido — `chore/streamline agent instructions`
