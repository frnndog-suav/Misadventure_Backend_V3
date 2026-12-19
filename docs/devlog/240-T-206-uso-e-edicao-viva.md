# 240 — T-206 — Uso, edição viva e remoção de habilidades (FEAT-43)

Data: 2026-12-19 · REQ-262 · D-215 · Spec v1.93 · CONTRATO v1.110

## Objetivo
`usedBy` real; `PUT` que invalida carta → 400 com `details.usedBy`; `DELETE` em uso → 409 `CONTENT_IN_USE`; carta publicada com habilidade em rascunho → 400 (já existia desde a T-205; agora tem e2e).

## Decisões (D-215, aprovadas pelo autor)
- (a) Renomear um rascunho em uso → 400 em `id`.
- (b) Mensagem própria no 409 de habilidade.
- (c) Encantamento do ferreiro: `cardId` = zona, `name` = nome do encantamento.
- (d) O 400 aponta o campo da habilidade (motivo `abilityInUse`) e traz `usedBy` só com as cartas afetadas.
- (e) Criadas `abilityUses`, `abilityEditFields` e `incompatibility`.
- (f) `usedByCount` conta citações.
- (g) Pendência do REQ-261: a carta de inimigo não confere `amplify`.

## Arquivos
- Domínio:
  - `enterprise/ability-references`
  - `value-objects/content` (motivo `abilityInUse`)
  - `_errors/ability-in-use-error.ts` (novo)
  - `_errors/content-invalid-error.ts` (`usedBy`)
  - `_shared/ability-usage.ts` (novo)
  - `_shared/editor-ability.ts`
  - casos de uso `delete-ability`, `replace-ability` e `list-editor-abilities`
- Infra:
  - `content-messages.ts`
  - `all-exceptions-filter` (`details.usedBy` no `CONTENT_INVALID`)
- Testes:
  - `_shared/req-262.test.ts` (11 casos)
  - `controllers/replace-ability/index.controller.e2e-spec.ts` (5 casos)

## Checks
- Pool `vmForks`, como na entrada 238.
- Passaram: `tsc`, prettier, domain-guard e `build`.
- Unitários: 2773 verdes.
- e2e afetados verdes.
- `lint`: 119 erros, todos em `test/*.cjs`; nenhum nos arquivos tocados.
- 2 e2e já falhavam no HEAD limpo: `create-card` (REQ-98/101) e `import-collection/batch` (REQ-217/218).

## Commit sugerido
`feat/ability usage, live edit and removal (t-206)`
