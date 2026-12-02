# 149 — T-148: avatares no editor

- **ID** — T-148 · **Data** — 2026-12-02 · **Status** — concluída · **Contrato** — v1.41 (sem mudança) · **Spec** — v1.42 → v1.43

## Objetivo
A galeria de avatares passa a ser editada no laboratório (REQ-209): `GET`/`POST /lab/content/avatars`, `PUT`/`DELETE /lab/content/avatars/:avatarId`, `assetId` e `imageUrl` em `AvatarOption` (também em `GET /catalog/avatars`), proteção dos avatares escolhidos por saves e imagens de avatares contadas no uso de assets.

## Decisões
- D-177 (spec), itens (a)–(g): porta `AvatarCatalog` com `find`/`add`/`replace`/`delete`; adaptador grava `avatars.json` por fila única + temporário + `rename`; parser `parseAvatarInput` no domínio (sem Zod), problemas juntos na ordem `id`, `name`, `assetId`; texto de `CONTENT_ID_TAKEN` do avatar no `message` do problema; ordem do PUT 404 → 400 → `CONTENT_ID_TAKEN` → `CONTENT_IN_USE` (só quando o `id` muda); `findContentInUse` com `avatarIds`; `ContentAssetUsage` considera avatares.
- Trade-off do parser no domínio: menos uma porta e sem Zod no domínio, mas as mensagens de formato vêm da tabela do infra (`content-messages.ts`), que já tinha `invalidIdFormat`, `required` em `name` e `assetNotFound` com os textos do contrato.
- Revisão (spec-reviewer): aprovada. Nota não bloqueante: verificar-uso-e-depois-gravar não é atômico (mesmo padrão da FEAT-31 e do `DeleteAsset`).

## Passos e comandos
1. Testes primeiro: `avatar-input/index.test.ts`, `create-avatar`, `replace-avatar`, `delete-avatar` (unitários), `parties-repository/index.test.ts` (avatarIds), `content-asset-usage.test.ts`, `file-avatar-catalog.test.ts`, e2e `create-avatar`, `replace-avatar`, `delete-avatar`, `list-editor-avatars` (inclui `lab-off`), `list-avatars` atualizado.
2. Implementação; `npm run format`.
3. `VITE_CONFIG_NATIVE_IGNORE_WARNING=true npx vitest run --pool=vmForks src/domain/catalog src/domain/campaign/application/repositories src/infra/assets src/infra/content src/infra/http/presenters`
4. Com o Postgres no ar: `CONTENT_DIR=test/fixtures/content VITE_CONFIG_NATIVE_IGNORE_WARNING=true npx vitest run --config vitest.config.e2e.ts --pool=vmForks src/infra/http/controllers/{create-avatar,replace-avatar,delete-avatar,list-editor-avatars,list-avatars,delete-asset,create-party}` → 13 arquivos, 59 testes verdes.

## Arquivos
- Novos: `src/domain/catalog/enterprise/avatar-input/`, `use-cases/{create-avatar,replace-avatar,delete-avatar}/`, `_errors/avatar-not-found-error.ts`, `_shared/avatar-id-taken.ts`, controllers `create-avatar`, `replace-avatar`, `delete-avatar`, `list-editor-avatars`.
- Alterados: porta `avatar-catalog`, `parties-repository` (+ in-memory, Drizzle, stub da simulação), `file-avatar-catalog.ts`, `content-asset-usage.ts`, `content.module.ts`, `content-editor.module.ts`, `domain-error-status.ts` (`AVATAR_NOT_FOUND` 404), `avatar-presenter`, `list-avatars` controller, `test/repositories/in-memory-avatar-catalog.ts`, testes citados, spec.

## Como verificar
Testes acima. Request (servidor do autor, laboratório ligado): enviar `red-4x2.png` em `POST /lab/content/assets`, `POST /lab/content/avatars` com `{ id, name, assetId }` → 201 com `imageUrl`; `GET /catalog/avatars` traz o avatar no fim.

## Problemas
- O pool padrão do Vitest falha neste ambiente ("Cannot read properties of undefined (reading 'config')", também no HEAD); usar `--pool=vmForks`.
- Pré-existentes, iguais no HEAD (conferido com `git stash`): 22 unitários (fixtures `123teste`/`xxx-123`, mapper, take-party-action REQ-56) e, na suíte e2e completa, 31 arquivos/9 testes com falha.

## Checks
`typecheck`, `build`, `format:check`, `domain-guard --all` e ESLint dos arquivos tocados: OK.

## Ponte com o frontend
Nenhuma ainda (FEAT-35 fecha no BE na T-150).

## Commit sugerido
`feat/t-148 avatar gallery editor`
