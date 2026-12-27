# 287 — T-244 — Ordens e tamanhos de página da campanha (FEAT-49)

2026-12-27 · Aguardando revisão · SPEC-BACKEND v1.133 · CONTRATO v1.163 · ROADMAP v1.131 · Horas 0,25 (auto, 20:03–20:15)

## Objetivo

`GET /parties` com as cinco ordens novas (REQ-306) e `pageSize` de 1 a 10, 25 ou 50 (REQ-307).

## Decisões

- D-231 (b): as funções compartilhadas ficam em `src/domain/campaign/application/current-dimension.ts`. `summaryDimensionOf` decide se o save tem `currentDimension`; a ordem e o `PartySummaryPresenter` usam essa mesma função.
- O controller continua buscando as dimensões da página depois do caso de uso. Nas três ordens da dimensão, o catálogo é lido duas vezes: na ordenação e na exibição. Pró: a resposta do caso de uso não muda. Contra: leituras repetidas, no catálogo em memória.
- Uma coleção tem no máximo uma Carta de Dimensão. Por isso S1 (Ártico / Vale) e S3 (Ártico / Cume) usam duas coleções com o nome "Ártico". O preparador da T-245 precisa fazer o mesmo.

## Arquivos

- Criados: `src/domain/campaign/application/current-dimension.ts`, `src/infra/http/controllers/list-parties/sorting.controller.e2e-spec.ts` e `test/feat-49-saves.ts` (saves S1 a S6 e a tabela de ordens, usados pelos unitários e pelo e2e).
- Alterados: `list-parties` (caso de uso, controller e testes), `party-presenter` e `party-summary-presenter`.
- Documentos: spec, índice do devlog e `tempo.html`.

## Como verificar

No PowerShell, com o Postgres no ar:

```powershell
$env:CONTENT_DIR='test/fixtures/content'
npx vitest run src/domain/campaign/application/use-cases/list-parties
npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/list-parties/
```

## Problemas

- Sem `CONTENT_DIR=test/fixtures/content`, o e2e lê o `content` do `.env` e o teste do REQ-18 falha (devlog 282).
- No Git Bash, o Vitest voltou a falhar com "failed to find the runner" (devlog 284). No PowerShell rodou.

## Checks

- Unitários afetados: 476 passaram (12 arquivos). E2E das rotas de `/parties`: 458 passaram (48 arquivos).
- Domain-guard, typecheck e build sem erros. ESLint e Prettier sem erros nos arquivos da tarefa.
- No repositório inteiro, `npm run lint` acusa 118 erros em cinco scripts antigos (`test/prepare-feat-13.cjs`, `-14`, `-33` e `docs/devlog/fixtures/t-155` e `t-160`). `npm run format:check` acusa três arquivos: `content/base/class.json`, `test/fixtures/content/fixture/combatEvent.json` e `start-session/dimension-completion.controller.e2e-spec.ts`. Nenhum foi alterado nesta tarefa.
- `spec-reviewer`: aprovado, sem bloqueantes. `client.http` ainda usa `pageSize=7` como exemplo; fica para a T-245.
- Servidor real: não conferido nesta tarefa.

## Ponte com o frontend

Nada novo: o contrato não mudou. A FEAT-49 só fica `implementado (BE)` na T-245.

## Commit sugerido

`feat/campaign sorting and page sizes (t-244)`
