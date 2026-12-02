# 150 — T-149: export e import v2 com imagens

- **ID** — T-149 · **Data** — 2026-12-02 · **Status** — aguardando revisão · **Contrato** — v1.41 (sem mudança) · **Spec** — v1.43 → v1.44

## Objetivo
O export da coleção sai em `formatVersion: 2` com `assets` em base64 (os citados pelas cartas); o import aceita os formatos 1 e 2, confere o hash de cada imagem, grava as que faltam e é tudo ou nada; corpo do import acima de 50 MB → `413 IMPORT_TOO_LARGE` (REQ-210).

## Decisões
- D-178 (spec), itens (a)–(e). Principais: export entrega bytes e o presenter faz o base64; asset sem catálogo ou arquivo é omitido. Import lê `assets` sempre que presente; cada entrada precisa de base64 estrito, até 2 MB, tipo declarado igual ao dos *magic bytes* e `id` = SHA-256 + extensão, senão `invalidAsset` em `assets.N` ("Imagem inválida ou corrompida."). `artAssetId` das cartas é conferido contra servidor ∪ arquivo. Gravação só depois de validar e conferir ids/uso; assets antes da coleção.
- Base64 sem `Buffer` no domínio: helper puro `core/encoding/base64` (`decodeBase64` estrito). Alternativa recusada: `atob` (aceita espaços e é global do runtime).
- Portas novas no import (`AssetStorage`, `ContentHasher`) e no export (`AssetCatalog`, `AssetStorage`) são **opcionais** no fim do construtor, como em D-176 (b): os testes antigos seguem sem elas; o módulo sempre injeta. Contra: sem as portas o `assets` do arquivo é ignorado em silêncio (só ocorre em teste).
- Limite de 50 MB só no import: `useBodyParser('json', { limit, type })` restrito à rota + `useBodyParser('json')` padrão logo depois. O segundo é obrigatório: o Nest só liga o parser padrão se não houver nenhum `jsonParser`, e sem ele todas as outras rotas ficavam sem corpo (404/400). O filtro traduz `entity.too.large` nessa rota. Função única `useImportBodyLimit` usada em `main.ts` e `test/lab-app.ts`.
- Revisão (spec-reviewer): aprovada. Aplicado: recusa por tamanho do base64 antes de decodificar; limitação de transação registrada em D-178 (d). Não aplicado: e2e do limite padrão em outra rota.
- Testes que usavam `formatVersion: 2` como "não suportado" passaram a usar 3.

## Passos e comandos
1. Spec: D-178, versão 1.44, T-149 `[x]`.
2. Testes primeiro (red confirmado): `core/encoding/base64/index.test.ts`, `export-collection/assets.test.ts`, `import-collection/assets.test.ts`, e2e `import-collection/assets.controller.e2e-spec.ts` e casos novos em `export-collection/index.controller.e2e-spec.ts`; `content-messages.test.ts` (texto novo).
3. Implementação; `npx prettier --write` nos arquivos tocados.
4. Unitários: `npm test` (PowerShell; ver Problemas). E2E com o Postgres no ar: `npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/{import-collection,export-collection,create-asset,delete-asset,list-assets,create-collection,create-card} src/infra/http/lab.module.e2e-spec.ts src/infra/http/content-in-use.e2e-spec.ts`.

## Arquivos
- Novos: `src/core/encoding/base64/{index.ts,index.test.ts}`, `use-cases/_shared/asset-file.ts`, `export-collection/assets.test.ts`, `import-collection/assets.test.ts`, `src/infra/http/import-body-limit.ts`, `import-collection/assets.controller.e2e-spec.ts`, `test/factories/make-asset-file.ts`.
- Alterados: `export-collection/index.ts`, `import-collection/index.ts`, `value-objects/content` (`TCollectionExport` v2, `TExportedAsset`, motivo `invalidAsset`), `content-messages.ts`, `collection-export-presenter`, `content-editor.module.ts`, `all-exceptions-filter`, `main.ts`, `test/lab-app.ts`, testes existentes de export/import, spec.

## Como verificar
Servidor do autor com laboratório ligado: enviar `red-4x2.png` em `POST /lab/content/assets`, criar carta com `artAssetId`, `GET /lab/content/collections/<id>/export` → `formatVersion: 2` e `assets: [{ id, contentType: "image/png", base64 }]`; apagar a coleção e o asset; `POST /lab/content/import` com o arquivo → 201 e a imagem volta em `GET /lab/content/assets`. Com `base64` alterado → 400 `CONTENT_INVALID` com `assets.0` / "Imagem inválida ou corrompida." e nada gravado.

Resultado real (2026-12-02, backend reconstruído, conteúdo de produção): export de `base` → `2 []`; import com `base64` "AAAA" → 400 `CONTENT_INVALID`, `assets.0` "Imagem inválida ou corrompida.".

## Problemas
- No Bash do ambiente o Vitest falha com "Cannot read properties of undefined (reading 'config')"; no PowerShell funciona.
- Primeira versão do limite de 50 MB com um só `useBodyParser` quebrou todas as rotas com corpo (ver Decisões); corrigido registrando também o parser padrão.
- Falhas anteriores à tarefa, iguais com `git stash` (conferido): 22 unitários (`123teste`/`xxx-123` na fixture, mapper de saves, take-party-action REQ-56) e 1 e2e (`create-card` REQ-98/REQ-101); ESLint com 76 erros em `test/*.cjs`.

## Checks
`typecheck`, `build`, `format:check`, `domain-guard --all`, ESLint dos arquivos tocados: OK. `npm test`: 2078 passam, 22 falham (os mesmos do baseline). E2E afetados: 52 passam, 1 falha (baseline).

## Ponte com o frontend
Nenhuma ainda (FEAT-35 fecha no BE na T-150, que traz o AVISO DE FRONTEND).

## Commit sugerido
`feat/t-149 export and import v2 with images`
