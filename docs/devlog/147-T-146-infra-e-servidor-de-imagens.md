# 147 — T-146: infra e servidor de imagens

- **ID** — T-146 · **Data** — 2026-12-02 · **Status** — concluída · **Contrato** — v1.41 (sem mudança) · **Spec** — v1.40 → v1.41

## Objetivo
Infra da FEAT-35 para imagens (REQ-206, REQ-207, REQ-211, D-167, D-169 a D-171): adaptador de disco, `assets.json`, `PUBLIC_ASSETS_URL`, rotas multipart, `nginx` no compose.

## Decisões
- `@types/multer` autorizado pelo autor (devDependency).
- D-175 (spec): limite no multer → `413 ASSET_TOO_LARGE` no filtro; multipart malformado/campo errado/sem arquivo → `400 ASSET_INVALID`; `assets/` e `assets.json` reservados na raiz do conteúdo; `assets.json` inválido derruba o boot; gravação atômica em fila; URL sem barra final; id com separador recusado; `NoAssetUsage` até a T-147; nginx só leitura (GET/HEAD, sem listagem, cache imutável).

## Passos e comandos
1. Testes primeiro (falharam por módulo inexistente e compose/nginx ausentes).
2. Implementação; `npm run format`.
3. `VITE_CONFIG_NATIVE_IGNORE_WARNING=true npx vitest run --pool=vmForks <arquivos>` (unitários e `--config vitest.config.e2e.ts`), com o Postgres do autor no ar.

## Arquivos
- Novos: `src/infra/assets/{asset-paths,file-asset-storage,file-asset-catalog,node-content-hasher,no-asset-usage}.ts` (+ testes, `image-server-config.test.ts`), `src/infra/http/controllers/{create-asset,list-assets,delete-asset}/` (+ e2e e `lab-off.e2e-spec.ts`), `src/infra/http/presenters/asset-presenter/`, `src/infra/content/assets-root.test.ts`, `nginx/nginx.conf`, `content/assets/.gitkeep`, `test/fixtures/assets/{red-4x2.png,blue-1x1.webp,fake.png,big.png}`.
- Alterados: `src/infra/env/env.ts` (+ teste), `src/infra/content/{content.module,load-content}.ts`, `src/infra/http/content-editor.module.ts`, `src/infra/http/errors/{domain-error-status,all-exceptions-filter/index}.ts`, `docker-compose.yml`, `package.json`, `package-lock.json`, `docs/SPEC-BACKEND.md`.
- Ids das fixtures: `<red>` = `b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png`; `<blue>` = `86be52bdb7547413cafb3ed175a806a798c65de98b40849e0b974c47d187de65.webp`.

## Como verificar
- e2e: `VITE_CONFIG_NATIVE_IGNORE_WARNING=true npx vitest run --pool=vmForks --config vitest.config.e2e.ts src/infra/http/controllers/create-asset src/infra/http/controllers/list-assets src/infra/http/controllers/delete-asset` → verdes.
- Compose: `docker compose up -d`, upload pelo backend e `curl -I http://localhost:8080/assets/<red>` → `200`, `image/png`, `Cache-Control: public, max-age=31536000, immutable`.

- Roteiro executado pelo autor (2026-12-02, compose no ar): upload `201` com `bytes: 73`, `width: 4`, `height: 2`; `curl -I` → `200`, `Content-Type: image/png`, `Cache-Control: public, max-age=31536000, immutable`; `fake.png` → `ASSET_INVALID`. Tudo conforme.

## Problemas
- Pool padrão do Vitest quebrado no ambiente (ver devlog 146); usado `--pool=vmForks`.
- Pré-existentes, iguais no HEAD (conferido num worktree limpo): 22 unitários falham (`test/fixtures/content/123teste` e `xxx-123` versionados; mapper sob vmForks) e 2 e2e (`catalog-published-only`, `delete-collection`). `list-avatars` e2e falha só com o `.env` local do autor (`CONTENT_DIR` vence o `??=` do `setup-e2e`).
- e2e com laboratório desligado: upload de arquivo dava `ECONNRESET` (404 antes de ler o corpo); o teste manda o POST sem arquivo.
- `.env.example` bloqueado para o agente: falta acrescentar `PUBLIC_ASSETS_URL=http://localhost:8080/assets` (opcional; há padrão).

## Checks
- Unitários novos: 37 verdes. e2e de assets + filtro + boot: 18 verdes. `typecheck`, `build`, `format:check`, `domain-guard`: OK. ESLint: 75 erros, todos pré-existentes.

## Ponte com o frontend
Nenhuma ainda (FEAT-35 fecha no BE na T-150).

## Commit sugerido
`feat/t-146 asset infra and image server`
