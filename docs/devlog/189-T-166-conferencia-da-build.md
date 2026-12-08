# 189 — Conferência da build

- **Data** 2026-12-08 · **T-166** · **REQ-231**, **D-185**, **D-191** · README §4.4, §8.2 · spec 1.66 · CONTRATO v1.77 (FEAT-39 `acordado`) · status: aguardando revisão

## Objetivo
`POST /catalog/classes/:playerClass/build-check` devolve o `BuildCheck` pronto (`buildSize`, `minDeckSize`, `deckLockMet`, `lockMinimums`, `issues`, `standardBasics`); forma inválida → `400 BUILD_INVALID`; classe não publicada → `404 CLASS_NOT_FOUND`.

## Decisões (D-191)
- Carta que não é básica padrão de atributo → `notStandardBasic`; só cartas de atributo contam para a trava.
- `buildSize` soma todas as entradas com `copies > 0`.
- Forma: `required` para ausente, `unknownKey` com o nome da chave (corpo e itens), `duplicateCard` na repetição, tudo junto.
- Classe conferida antes da forma (404 antes de 400).
- Rota ligada no `CampaignModule` (precisa da config, sempre ligada).

## Passos e comandos
Sem dependências novas. Testes primeiro (red: módulos inexistentes), depois implementação:
- `npx vitest run src/domain/catalog/enterprise/check-starting-build src/domain/catalog/enterprise/build-input src/domain/catalog/application/use-cases/check-build`
- `npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/check-build`
- `npm run typecheck`, `node .claude/hooks/domain-guard.mjs --all`, `npm run format:check`, `npm run build`

## Arquivos
- Domínio: `enterprise/build-input` (`parseBuild`, `parseBuildCheckBody`), `enterprise/check-starting-build` (`checkStartingBuild`, pura, para reuso na T-167), `use-cases/check-build`, `_errors/build-invalid-error.ts`.
- Infra: `controllers/check-build/index.controller.ts`, `campaign.module.ts`, `errors/domain-error-status.ts` (`BUILD_INVALID` → 400).
- Testes: 11 + 11 + 4 unitários; e2e `index.controller.e2e-spec.ts` (7, conteúdo temporário com `fixture.strength-exclusive`) e `index.nolab.controller.e2e-spec.ts` (1, sem laboratório).

## Como verificar
`curl -s -X POST http://localhost:3333/catalog/classes/warrior/build-check -H 'Content-Type: application/json' -d '{"build":[{"cardId":"fixture.strength-basic","copies":30},{"cardId":"fixture.endurance-basic","copies":30}]}'` → 200 sem `issues`.

## Problemas
Setup do teste do caso de uso sem coleção no catálogo em memória; corrigido no próprio teste.

## Checks
Tipos, guarda, prettier e build OK; ESLint limpo nos arquivos tocados (os 119 erros do `npm run lint` são de `test/*.cjs`, preexistentes). Unitários 26/26, e2e 8/8. Revisão do spec-reviewer: aprovado.

## Ponte com o frontend
Nenhum aviso: contrato já `acordado`; o lado BE da FEAT-39 fecha com as T-166 a T-171.

## Commit sugerido
`feat/build check (t-166)`
