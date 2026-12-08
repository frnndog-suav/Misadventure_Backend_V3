# 188 — Capa da coleção

- **Data** 2026-12-08 · **T-165** · **REQ-230**, **D-184**, **D-190** · README §27 · spec 1.65 · CONTRATO v1.77 (FEAT-39 `acordado`) · status: aguardando revisão

## Objetivo
`coverAssetId` em `CollectionInput`/`CollectionPatch`; `coverAssetId` e `coverImageUrl` em `CollectionSummary` (catálogo), `EditorCollectionSummary` e `EditorCollection`; export/import v2 levam a capa; a imagem usada como capa não pode ser excluída.

## Decisões (D-190)
- Campo opcional no tipo; ausente = `null` na leitura. `collection.json` e export só trazem o campo quando há capa (como `description`, D-47): sem migração e sem mudar arquivos antigos.
- Parser de input omite o campo se ausente/`null`; patch aceita `null` para remover. Outro tipo → `invalidFormat`.
- Existência do asset conferida no caso de uso (`AssetCatalog` opcional): `assetNotFound` em `coverAssetId`; no import, em `collection.coverAssetId`, contra servidor + `assets` do arquivo.
- Capa entra em `assets` do export; `ContentAssetUsage` conta capa só como `inContent` (`CONTENT_REFERENCED`).
- Sem conferência da capa na carga do disco (contrato só exige ao salvar).

## Passos e comandos
Sem dependências novas. Testes primeiro (red), depois implementação:
- `npx vitest run src/domain/catalog src/infra/content src/infra/assets`
- `CONTENT_DIR=test/fixtures/content npx vitest run --config vitest.config.e2e.ts`
- `npm run typecheck`, `node .claude/hooks/domain-guard.mjs --all`, `npm run format`, `npm run build`

## Arquivos
- Domínio: `value-objects/content`, `value-objects/card` (`TCollection`), `collection-input`, `editor-collection`, casos de uso `create-collection`, `update-collection`, `list-collections`, `export-collection`, `import-collection`.
- Infra: `card-schemas.ts`, `load-content.ts`, `file-content-store.ts`, `content-asset-usage.ts`, `content-editor.module.ts` (`withStoreAndAssets`), presenters `collection`, `editor-collection`, `collection-export`, 5 controllers de coleção (`PUBLIC_ASSETS_URL`).
- Testes: `_shared/req-230.test.ts` (16), e2e `update-collection/index.cover.controller.e2e-spec.ts` (inclui o `DELETE` de asset usado como arte de classe, pendência da T-164), `content-asset-usage.test.ts` (+2), `file-content-store.test.ts` (+1), `load-content.test.ts` (+1); expectativas de list/get/create de coleção ganharam os campos novos.

## Como verificar
`GET /catalog/collections` e `GET /lab/content/collections` trazem `coverAssetId`/`coverImageUrl` (`null` sem capa). `PATCH /lab/content/collections/fixture {"coverAssetId":"nope.png"}` → 400 `CONTENT_INVALID` (`coverAssetId`, "Imagem não encontrada."). Com a imagem usada como capa, `DELETE /lab/content/assets/:id` → 409 `CONTENT_REFERENCED`.

## Problemas
Parser devolvendo `coverAssetId: null` sempre quebrava vários testes de formato; passou a omitir o campo (D-190).

## Checks
Tipos, guarda do domínio, prettier e build OK. Unitários: 2372 passam, 5 falhas já conhecidas (`123teste`/`xxx-123`). e2e: 498 passam, 8 falhas já existentes (fixtures extras, create-party, get-card); o e2e novo da capa passa.

## Ponte com o frontend
Nenhum aviso: contrato v1.77 já `acordado`. O lado BE da FEAT-39 só fecha com as T-166 a T-171.

## Commit sugerido
`feat/collection cover (t-165)`
