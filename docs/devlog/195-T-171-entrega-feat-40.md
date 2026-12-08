# 195 — Verificação e entrega da FEAT-40

- **Data** 2026-12-08 · **T-171** · **REQ-236**, **REQ-237**, **REQ-238**, **D-188**, **D-195** · spec 1.72 · CONTRATO v1.81 (FEAT-40 `implementado (BE)`) · ROADMAP v1.55

## Objetivo
Conferir o Dockerfile com `sharp`, rodar o cenário da FEAT-40 e o `assets:thumbnails` contra a API real e entregar a FEAT ao frontend.

## Decisões
- Dockerfile sem mudança: `node:22-alpine` e o `package-lock.json` já trazem `@img/sharp-linuxmusl-x64`/`-arm64` (D-188 d). O build da imagem não foi executado.
- Nome da miniatura = id do asset com extensão + `.webp` (`<hash>.png.webp`), como REQ-237 já diz; registrado no histórico do contrato para o frontend.

## Passos e comandos
- 1ª tentativa: o backend no ar gravava fora de `./content` (outro `CONTENT_DIR`), e a miniatura deu 404 no nginx. O autor rebuildou e subiu com `CONTENT_DIR=./content`.
- `curl -F file=@test/fixtures/assets/card-848x1264.png http://localhost:3333/lab/content/assets` → 201 com `thumbnailUrl`; `GET` nela → 200 `image/webp`, `Cache-Control: public, max-age=31536000, immutable`, 258×384.
- Miniatura `0074e73f…cb43c.webp.webp` removida → 404; `CONTENT_DIR=./content npm run assets:thumbnails` → "Miniaturas geradas: 1." → 200; 2ª execução → 0.
- `fake.png` → 400 `ASSET_INVALID`. O asset de teste foi apagado (`DELETE` 204); `content/` ficou sem mudança.
- `CONTRACT_VERSION` → `1.81` (e o e2e do `/health`).

## Arquivos
`test/fixtures/assets/card-848x1264.png` (novo), `src/infra/http/contract-version.ts`, `health/index.controller.e2e-spec.ts`, `docs/SPEC-BACKEND.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`.

## Checks
Tipos OK, prettier OK; e2e do `/health` e das miniaturas (`sharp` real) verdes.

## Ponte com o frontend
AVISO DE FRONTEND da FEAT-40: levar CONTRATO v1.81 e ROADMAP v1.55; o frontend valida contra o backend real.

## Commit sugerido
`docs/feat-40 implemented (t-171)`
