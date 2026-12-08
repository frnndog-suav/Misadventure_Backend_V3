# 187 — Apresentação das classes no catálogo e no Editor

- **Data** 2026-12-08 · **T-164** · **REQ-228**, **REQ-229**, **D-184**, **D-189** · README §8, §27 · CONTRATO v1.77 (FEAT-39 `acordado`)

## Objetivo
`ClassDefinition` e especializações ganham `description`, `flavorText`, `attributeAffinity` (9 atributos, 4 níveis) e arte (`artAssetId`/`imageUrl`), validados ao salvar, publicar e importar, e levados no export.

## Decisões (D-189)
- `description` > 600 → `outOfRange`. Afinidade inconsistente com os essenciais → motivo novo `affinityEssentialMismatch` em `attributeAffinity.<atributo>`. Afinidade incompleta ou nível desconhecido → formato (Zod).
- Leitura legada: textos `null`, essenciais `essential`, demais `low` (`resolveAttributeAffinity`), arte `null`. Sem migração.
- `imageUrl` é ignorada pelo parser da classe (GET → PUT) e pelo import (export → import). Regressão achada no e2e de PUT e corrigida.
- `ContentAssetUsage`: classe que cita a imagem → `inContent`; `inSave` se o `playerClass` está num save.

## Arquivos
- Domínio: `value-objects/card`, `catalog-integrity`, `class-validation`, `_shared/class-validation`, casos de uso `create/replace/publish-class` (`AssetCatalog` opcional), `import-collection`, `export-collection`.
- Infra: `card-schemas.ts`, `content-messages.ts`, `zod-class-input-parser.ts`, `content-asset-usage.ts`, presenters de classe/editor/export, 5 controllers (`PUBLIC_ASSETS_URL`), `content-editor.module.ts`.
- Fixture: `warrior`/`rogue` com textos e afinidades.
- Testes: `_shared/req-228.test.ts` (13), `content-asset-usage.test.ts` (+3), `zod-class-input-parser.test.ts` (+4), e2e `list-classes`, `create-class` (+2), `import-collection`.

## Checks
Tipos, guarda do domínio, formatação e eslint dos arquivos tocados OK. Unitários: 2351 passam; 5 falhas já conhecidas (`123teste`/`xxx-123`). e2e (com `CONTENT_DIR=test/fixtures/content`): classes 45/45; suíte 491/499, 8 falhas já existentes (fixtures extras, `paymentRestrictions` no create-party). Revisão do spec-reviewer: aprovado.

## Pendências
- Fixture sem especializações: textos delas só em testes unitários.
- e2e de `DELETE` de asset usado como arte de classe → T-165.

## Commit sugerido
`feat/class presentation and editor fields (t-164)`
