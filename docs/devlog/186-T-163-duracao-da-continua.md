# 186 — Duração da habilidade Contínua

- **Data** 2026-12-07 · **T-163** · **REQ-227**, **D-183** · README §13.4, §17 · CONTRATO v1.73 (`acordado`) → v1.74 (`implementado (BE)`)

## Objetivo
Contínua só aceita `forOwnCombatTurns` ou `forCombatCycles`; `null` na Contínua e duração fora dela são recusadas.

## Decisões
- Duração fora da lista, na Contínua: `checkAbilityDurations` (`effect-rules`), motivo `unknownEffectKind`. Substitui a recusa só de `whileSourceActive` da T-162 (que passa a ser um caso da lista).
- `null` na Contínua e duração em não-Contínua: `checkAbilities` (`catalog-integrity`), motivo `invalidAbility` («O campo é incompatível com a habilidade.»). Uma condição só: `(form === 'continuous') === (duration === null)`.
- Nenhum código, mensagem ou formato salvo novo. O motor já executava as duas durações; o teste só prova isso.

## Arquivos
- `src/domain/catalog/enterprise/effect-rules/index.ts`, `catalog-integrity/index.ts`.
- Testes: `effect-rules/continuous-duration.test.ts` (15), `take-party-action/random-event.test.ts` (motor, `forCombatCycles` 2), `import-collection/batch.e2e-spec.ts` (criar, editar, publicar, importar, lote).
- `contract-version.ts` e e2e de health: 1.71 → 1.74.

## Inventário (D-183 c)
`content/` e `test/fixtures/content/` (inclui rascunhos JSON): 0 habilidades fora da regra. Rascunhos no banco e saves não foram consultados (não há formato salvo novo; a regra é de conteúdo). Sem migração.

## Checks
Guarda, tipos, formatação e eslint dos arquivos alterados OK; 532 testes do catálogo e os e2e T-162/T-163 passam. Suíte inteira: 5 falhas já conhecidas (pastas `123teste` e `xxx-123` em `test/fixtures/content`, devlog 185).

## Commit sugerido
`feat/restrict continuous ability duration (t-163)`

## Fechamento (2026-12-07)
O frontend validou o aditivo contra a API real (devlog FE 275): 11 conferências HTTP, com caminhos e mensagens exatos. O CONTRATO v1.75 foi copiado do frontend, com a seção marcada `validado`. `CONTRACT_VERSION` do `/health` passou de 1.74 para 1.75, com o e2e de health ajustado e verde.
