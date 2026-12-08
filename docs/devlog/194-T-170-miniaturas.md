# 194 — Miniaturas

- **Data** 2026-12-08 · **T-170** · **REQ-236**, **REQ-237**, **REQ-238**, **D-188**, **D-195** · README §27, II.6 · spec 1.71 · CONTRATO v1.80 (FEAT-40 `acordado`)

## Objetivo
Gerar uma miniatura WebP (lado maior ≤ 384 px, sem ampliar) para cada imagem nova, no upload do laboratório, no upload do jogador e no import v2. Expor `thumbnailUrl` e `coverThumbnailUrl` em todas as respostas com imagem, servir `thumbs/` pelo nginx e gerar as que faltam com `npm run assets:thumbnails`.

## Decisões (D-195)
- `ThumbnailGenerator.generate` devolve `null` quando falha; o upload responde `ASSET_INVALID` e não grava nada.
- Presenters recebem `TAssetUrls` (`EnvService.assetUrls()`). A miniatura é conferida no disco a cada resposta; sem ela, `thumbnailUrl` repete `imageUrl`.
- No import, a miniatura é gerada na validação, só para assets que faltam; falha → `assets.N invalidAsset`.
- `DELETE` do asset remove a miniatura. `thumbnailUrl` é ignorada no import e no `ClassInput`.
- e2e: fake por padrão; o `sharp` real fica em `create-asset/thumbnail.controller.e2e-spec.ts`.

## Passos e comandos
- Red: unitários dos casos de uso, storage, `AssetUrls`, nginx, script, presenter e adaptador; e2e com o `sharp` real.
- `npm install sharp` (o autor rodou).
- `npm run assets:thumbnails` sobre `content/`: 60 geradas; a segunda execução gerou 0.

## Arquivos
- Domínio: `core/ports/thumbnail-generator`, `core/ports/asset-storage` (`thumbnailId`), `upload-asset`, `delete-asset`, `import-collection`, `_shared/asset-file`.
- Infra: `assets/sharp-thumbnail-generator.ts`, `assets/asset-urls.ts`, `assets/file-asset-storage.ts`, `scripts/generate-missing-thumbnails.ts`, `scripts/generate-thumbnails.cli.ts`, `env.service.ts`, `content.module.ts`, `content-editor.module.ts`, `http.module.ts`, 10 presenters, 32 controllers, `zod-class-input-parser.ts`, `nginx/nginx.conf`, `package.json`.
- Testes: `test/fakes/fixed-thumbnail-generator.ts`, `test/fakes/fake-asset-urls.ts`, `test/lab-app.ts`, `test/content-app.ts`; e2e com expectativas de `thumbnailUrl`.
- Conteúdo: `content/assets/thumbs/` (60 miniaturas geradas pelo script).

## Como verificar
`curl -s -F file=@test/fixtures/assets/red-4x2.png http://localhost:3333/lab/content/assets` → 201 com `thumbnailUrl`; `curl -sI http://localhost:8080/assets/thumbs/<id>.webp` → `image/webp`, `immutable` (cenário completo na T-171).

## Problemas
- Preexistentes, iguais na linha de base de HEAD (worktree): 6 unitários (`assets-root`, `file-content-store`, `load-content`) e 15 e2e com `CONTENT_DIR=test/fixtures/content` (fixture versionada no commit `38b2b93`).
- O `prettier --write test/` reformatou `test/prepare-feat-39.cjs` por engano; o autor restaurou.

## Checks
Tipos, guarda do domínio, prettier, ESLint (arquivos tocados) e build OK. Unitários 2469/2475 (6 preexistentes). e2e 513/540 (15 preexistentes, 12 pulados); o e2e do `sharp` real está verde.

## Ponte com o frontend
Nenhuma ainda: a entrega e o AVISO DE FRONTEND da FEAT-40 ficam na T-171.

## Commit sugerido
`feat/image thumbnails (t-170)`
