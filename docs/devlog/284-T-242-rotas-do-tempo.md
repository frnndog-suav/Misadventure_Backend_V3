# 284 — T-242 — Rotas do tempo da partida e das dimensões (FEAT-48)

2026-12-26 · Aguardando revisão · SPEC-BACKEND v1.129 · CONTRATO v1.159 (sem mudança) · Horas 0,5 (auto, 20:10–21:23)

## Objetivo

Expor em HTTP o que a T-240 (domínio) e a T-241 (persistência) prepararam: `GET /catalog/dimensions`, `POST /parties/:partyId/play-time`, `POST /parties/:partyId/dimension-completion/acknowledge` e os campos novos de `PartySummary` e `DimensionCompletionResult` (REQ-299 a REQ-305).

## Decisões (D-229 e, D-230)

- `PartyAdvanceService.startSession` apaga a marca depois do trecho que chama `open`, que é pulado com decisão humana ou avanço pendente. Uma chave já concluída retorna antes e não mexe na marca.
- `currentDimensionCard`, em `party-presenter`, decide quando não há dimensão atual, para `objectives.current` e para a lista.
- `completionToHTTP` devolve `playTimeSeconds: null` quando o campo falta. Vale para o save e para os recibos anteriores à FEAT-48 (`restoreReceipt`).
- A lista busca no catálogo só as dimensões e coleções dos saves da página (`findSummaryDimensions`).
- O teste da REQ-18 comparava o item da lista por igualdade exata. Ganhou os dois campos do contrato e continua exato.

## Arquivos

- Criados: `use-cases/list-catalog-dimensions/` (em `src/domain/catalog/application/`); em `src/infra/http/`, os controllers `list-catalog-dimensions`, `record-play-time` e `acknowledge-dimension-completion` e o `catalog-dimension-presenter`; `test/feat-48-content.ts` (conteúdo dos cenários).
- Alterados, em `src/infra/http/`: `http.module.ts`, `campaign.module.ts`, `party-advance.service.ts`, `party-presenter`, `party-summary-presenter`, `list-parties`, `domain-error-status.ts` e `all-exceptions-filter` (JSON malformado em `/parties/*/play-time`). Também `client.http`.
- Testes: os vizinhos dos criados, `list-parties` e `ai-advance` (decisão humana pendente).

## Como verificar

Com o Postgres no ar:

```bash
cd /d/Github/Misadventure_Backend_V3
CONTENT_DIR=test/fixtures/content npm run test:e2e -- list-catalog-dimensions record-play-time acknowledge-dimension-completion --reporter=verbose
```

Esperado: 23 testes passando. No cenário 1, o rascunho é uma terceira coleção (`fixture-draft`), e não a `fixture-next`; o filtro é o mesmo.

## Problemas

- O Vitest falhou várias vezes seguidas no Git Bash com "failed to find the runner" e "no tests", inclusive em seis tentativas da regressão completa. No PowerShell passou. Depois, seis execuções no Git Bash (com `/d/` e `D:/`) passaram. Causa não identificada.
- `npm run format` reescreve o projeto inteiro e tocou três arquivos de fora da tarefa (`content/base/class.json`, `combatEvent.json` da fixture e `dimension-completion.controller.e2e-spec.ts`). Foram restaurados.

## Checks

- E2E da campanha e das dimensões: 436 passaram (48 arquivos). Unitários afetados: 191 passaram, mais 1 do presenter novo.
- Domain-guard, typecheck e build sem erros. ESLint e Prettier sem erros nos arquivos da tarefa.
- No projeto inteiro continuam os 118 erros de ESLint e os 3 arquivos fora do Prettier já anotados no devlog 282.
- `spec-reviewer`: aprovado. Duas lacunas de teste apontadas foram cobertas.
- Não feito: `curl` contra o servidor real, que estava fora do ar. Fica para a T-243.

## Ponte com o frontend

Nada a levar ainda: contrato sem mudança. O aviso sai na T-243, com `implementado (BE)`.

## Commit sugerido

`feat/play time and campaign dimensions routes (t-242)`
