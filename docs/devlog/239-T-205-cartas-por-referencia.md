# 239 · T-205 · FEAT-43 · 2026-12-19

Status: aguardando revisão · Spec 1.92 · Contrato 1.109 (`acordado`, sem mudança) · Horas 0,85 (auto, 17:47–18:38).

## Objetivo
Cartas citam a lista global de habilidades por id (REQ-261, REQ-266, D-208 a D-210): `abilityIds` em equipamento, montaria e inimigos (combate, missão, chefe final), `abilityId` no encantamento `ability` do ferreiro; resolução no catálogo; script `migrate:abilities` com relatório; renomeações aplicadas aos saves (v12).

## Decisões (spec)
- **D-213**: no disco e na entrada só ids; em memória `abilities` resolvidas e `abilityIds?` opcional; resolução preguiçosa no `FileContentStore` (mudar a habilidade aparece na leitura seguinte); regras de REQ-261 em `enterprise/ability-references`, chamadas por `validateCandidate` e `loadContent` (não por `checkCatalogIntegrity`); motivos `abilityNotFound`, `abilityHolderMismatch`, `abilityRestricted`, `abilityNotPublished`; encantamento `effect` exige `effects`.
- **D-214**: migração no JSON cru; iguais unidos, sufixo `-N`, `holder` pelos papéis, `status` publicado se carta publicada usa; divisão do ferreiro; habilidade antiga/inválida fica na carta e vai ao relatório; idempotente; save `< 12` passa por `applyAbilityRenames` (token `ABILITY_RENAMES`, arquivo `ability-renames.json`).

## Passos e comandos
Sem dependência nova. Script novo em `package.json`: `migrate:abilities`.
```bash
cd /d/Github/Misadventure_Backend_V3
npm run migrate:abilities                 # migra content/ (o autor roda)
npm run validate:content -- content
npm test
npm run test:e2e                          # Postgres no ar
```
Validação feita pelo agente numa cópia de `content/` (backup, migração, testes, restauração): 198 habilidades na lista, 17 arquivos de carta alterados, 25 renomeadas, 0 não convertidas, 0 divisões do ferreiro; `validate:content` válido (8 coleções, 779 cartas); 2ª execução "Nada a migrar"; habilidades resolvidas iguais às originais (271 conferidas, só o id muda nas renomeadas). O `content/` foi devolvido ao estado do HEAD.

## Arquivos
- Novos: `enterprise/ability-references` (+ teste), `use-cases/_shared/req-261.test.ts`; infra `content/migrate-abilities.ts`, `.cli.ts`, teste; `content/ability-renames-file.ts`; `mappers/ability-renames.ts` (+ teste); `content/ability-references.test.ts`; e2e `create-card/ability-references.controller.e2e-spec.ts`; `test/library-abilities.ts`.
- Alterados: tipos de carta e conteúdo, `card-schemas` (`abilityIds`, `savedEnemy`, `appliedBlacksmithEnchantment`), `blacksmith-content`, `catalog-integrity`, `equipment-state`, `card-validation`, `ContentStore` (`listAbilities` no leitor), `create/replace/publish-card`, `import-collection` (+ prévia), `load-content`, `file-content-store`, `abilities-file`, `content-messages`, mapper (v12), `DrizzlePartiesRepository`, `database.module`/`tokens`, `package.json`.
- Fixture `test/fixtures/content` migrada pelo script (5 habilidades: `cleave`, `pony-rest`, `fixture.*`); factory `make-card` (`abilityIds`, `withAbilityIds`).
- Testes ajustados ao formato novo (sem afrouxar asserção): esperados de `schemaVersion` 11→12, listas de ids da lista global, `abilityIds: []` nas entradas; e2e T-162/T-163/T-199 de `batch.e2e-spec.ts` removidos (regras de habilidade só na lista, T-204); `amplify*.e2e` acrescentam variações à lista (`channel-cleave`, `plain-cleave`, `guard`, `mend`, `steed-rest`).

## Como verificar
- `POST /lab/content/collections/fixture/cards` com equipamento e `abilityIds: ["fixture.shatter"]` → 400 `CONTENT_INVALID`, campo `abilityIds.0`.
- `GET /lab/content/cards/fixture.rune-axe` → `abilityIds: ["cleave"]` e `abilities[0].id: "cleave"`.
- `npm run migrate:abilities` 2ª vez → "Nada a migrar".

## Problemas
- `content/` real fica inválido (710 problemas) até o autor rodar o script: `REQ-10: o conteúdo publicado (content/) é válido` vermelho até lá, e e2e que sobem com o conteúdo real não sobem.
- e2e: 49 falhas já existiam no HEAD (`git stash`); mesmo conjunto antes e depois (com `content/` migrado).
- Roteiros manuais antigos `test/prepare-feat-13/14/17/42.cjs` ainda escrevem habilidades dentro das cartas (D-214 f).
- Vitest às vezes falha na 1ª execução com "failed to find the runner"; repetir.

## Checks
Unitários 216 arquivos / 2761 testes verdes (com `content/` migrado; sem a migração, só o REQ-10 falha). e2e 558 verdes, 49 falhas = baseline. `tsc`, ESLint (arquivos alterados), Prettier, `domain-guard`, `build` e `validate:content` da fixture OK. `spec-reviewer` iniciado e interrompido pelo autor (sem resultado).

## Ponte com o frontend
Sem mudança de contrato. O frontend deixa de mandar `abilities` nas cartas e passa a mandar `abilityIds`/`abilityId` (CONTRATO FEAT-43, já acordado). O relatório da migração vai ao frontend depois que o autor rodar o script.

## Commit sugerido
`feat/cards reference global abilities and migration script (t-205)`
