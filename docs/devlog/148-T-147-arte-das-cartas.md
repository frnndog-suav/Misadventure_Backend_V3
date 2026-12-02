# 148 — T-147: arte das cartas

- **ID** — T-147 · **Data** — 2026-12-02 · **Status** — concluída · **Contrato** — v1.41 (sem mudança) · **Spec** — v1.41 → v1.42

## Objetivo
Cartas passam a citar uma imagem (REQ-208, D-176): `artAssetId` no schema, conferência de existência ao salvar, publicar, importar e no boot/`validate:content`, e `imageUrl` montada pelo backend em catálogo, editor e export. O `AssetUsage` real substitui o `NoAssetUsage` (REQ-207).

## Decisões
- D-176 (spec): `artAssetId?: string | null` no `TCard` (ausente = sem arte); resposta sempre com `artAssetId` e `imageUrl`; conferência pela integridade (`assetIds?` + motivo `assetNotFound`); `AssetCatalog` como último parâmetro **opcional** dos casos de uso (os testes antigos não mudam; o módulo sempre injeta); `imageUrl` só na resposta (parser estrito, mas o import a ignora para o export voltar); `ContentAssetUsage` (`inContent` = carta de qualquer status; `inSave` = essa carta está em um save). Conferência dos assets dentro do import v2 fica na T-149.
- Trade-off do parâmetro opcional: menos arquivos de teste tocados, mas esquecer de injetar desliga a conferência em silêncio. Mitigado: só o `content-editor.module.ts` constrói os casos de uso em produção, e os e2e cobrem.

## Passos e comandos
1. Testes primeiro: `_shared/req-208.test.ts`, `content-asset-usage.test.ts`, `card-art.test.ts`, `card-presenter/index.test.ts`, `replace-card/index.art.controller.e2e-spec.ts` (falharam: tipo, motivo e módulo ausentes).
2. Implementação; `npm run format`.
3. `VITE_CONFIG_NATIVE_IGNORE_WARNING=true npx vitest run --pool=vmForks <arquivos>` (unitários) e, com o Postgres no ar, `CONTENT_DIR=test/fixtures/content VITE_CONFIG_NATIVE_IGNORE_WARNING=true npx vitest run --pool=vmForks --config vitest.config.e2e.ts <pastas>`.
4. Os e2e antigos que comparam a carta inteira ganharam `artAssetId: null, imageUrl: null` (contrato mudou); os `inputOf` dos e2e de Ferreiro, Mercado e Montaria tiram `imageUrl` do corpo do PUT (`CardInput` não a tem).

## Arquivos
- Novos: `src/domain/catalog/application/use-cases/_shared/{asset-ids.ts,req-208.test.ts}`, `src/infra/assets/content-asset-usage(.test).ts`, `src/infra/content/card-art.test.ts`, `src/infra/http/presenters/card-presenter/index.test.ts`, `src/infra/http/controllers/replace-card/index.art.controller.e2e-spec.ts`.
- Removido: `src/infra/assets/no-asset-usage.ts`.
- Alterados: `value-objects/card` (`TCardArt`), `catalog-integrity` (`assetIds`, `assetNotFound`), `card-validation` (`validateCandidate`), casos de uso create/replace/publish/import, `card-schemas.ts`, `content-messages.ts`, `load-content.ts`, `content.module.ts`, `content-editor.module.ts`, presenters (card, editor-card, collection-export), 8 controllers (injetam `EnvService`), `test/factories/make-card`, e2e antigos citados acima, spec e devlog.

## Como verificar
- Unitários e e2e acima (verdes). CLI: `npm run validate:content -- <pasta>` com `artAssetId` inexistente → `campo artAssetId: Imagem não encontrada.`.
- Request (servidor do autor): enviar `test/fixtures/assets/red-4x2.png` em `POST /lab/content/assets`, `PUT /lab/content/cards/<id>` com `artAssetId`, `GET /catalog/cards/<id>` → `imageUrl`.

## Problemas
- Pré-existentes, iguais no HEAD (conferido com `git stash`): 22 unitários (`123teste`/`xxx-123` e mapper) e e2e `catalog-published-only`, `delete-collection`, `create-card` REQ-98, `get-card` REQ-101/REQ-28 e `list-editor-collections` (campos/coleções fora das fixtures versionadas). Com `CONTENT_DIR` do `.env` do autor os e2e de catálogo dão 404; rodar com `CONTENT_DIR=test/fixtures/content`.
- Um `...art` caiu fora do schema da dimensão por deslocamento de linhas num script; achado pelo e2e de import (`cards.25.card.artAssetId` desconhecido) e corrigido.

## Checks
`typecheck`, `build`, `format:check`, `domain-guard` e ESLint dos arquivos alterados: OK.

## Ponte com o frontend
Nenhuma ainda (FEAT-35 fecha no BE na T-150).

## Commit sugerido
`feat/t-147 card art asset reference`
