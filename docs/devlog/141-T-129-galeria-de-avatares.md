# 141 — T-129: Galeria de avatares

- **ID** — T-129 · **Data** — 2026-12-01 · **Status** — aguardando revisão · **Contrato** — v1.36 (sem mudança) · **Spec** — v1.32 → v1.33

## Objetivo
`GET /catalog/avatars` (REQ-201, D-166 a): a galeria vem de `CONTENT_DIR/avatars.json`, fora do `CardCatalog`.

## Decisões
- Porta `AvatarCatalog` (`list()`), caso de uso `ListAvatarsUseCase` (padrão dos demais controllers), adaptador `FileAvatarCatalog` + `loadAvatars(root)` em `src/infra/content/file-avatar-catalog.ts`.
- Validação com Zod (lista de `{ id, name }` textos não vazios) e `id` repetido; qualquer falha vira `TContentProblem` e o `ContentModule` lança `InvalidContentError` (boot falha, REQ-10). Arquivo ausente → `[]`.
- `loadContent` passa a ignorar `avatars.json` na raiz; sem isso a fixture com o arquivo daria "Arquivo desconhecido" e derrubaria o boot.
- `test/fixtures/content/avatars.json` com `test-avatar-a` e `test-avatar-b`.

## Arquivos
- `src/domain/catalog/application/repositories/avatar-catalog/index.ts`, `use-cases/list-avatars/index.ts` (+ teste).
- `src/infra/content/file-avatar-catalog.ts` (+ teste), `avatars-boot.test.ts`, `content.module.ts`, `load-content.ts`.
- `src/infra/http/controllers/list-avatars/` (controller, e2e com lab desligado e ligado), `presenters/avatar-presenter/`, `http.module.ts`.
- `test/fixtures/content/avatars.json`; spec e devlog.

## Como verificar
```
npx vitest run src/infra/content/file-avatar-catalog.test.ts src/infra/content/avatars-boot.test.ts src/domain/catalog/application/use-cases/list-avatars
npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/list-avatars   # precisa do Postgres
```

## Checks (2026-12-01)
- Unitários novos: 14 passando. `npm run typecheck`, domain-guard e eslint dos arquivos tocados: OK.
- Neste ambiente o pool padrão do Vitest falha ("failed to find the runner") em qualquer teste, inclusive os antigos; rodei com `--pool=vmThreads`.
- 5 falhas anteriores, as mesmas sem `avatars.json`: `load-content.test.ts` (30 cartas/2 classes) e 4 em `file-content-store.test.ts`, por causa da fixture ampliada (38b2b93).
- E2E **não rodou**: precisa do Postgres (ECONNREFUSED :5432); fica para o autor.

## Ponte com o frontend
Nenhuma (contrato v1.36 já `acordado`; o FE só valida na FEAT-34 inteira, T-132).

## Commit sugerido
`feat/avatar gallery endpoint`
