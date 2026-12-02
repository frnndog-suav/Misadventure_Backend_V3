# 146 — T-145: domínio dos assets

- **ID** — T-145 · **Data** — 2026-12-02 · **Status** — concluída · **Contrato** — v1.41 (sem mudança) · **Spec** — v1.39 → v1.40

## Objetivo
Domínio da FEAT-35 para imagens (REQ-206, REQ-207, D-168): portas, leitura de cabeçalho PNG/JPEG/WebP, hash e casos de uso de upload, listagem e exclusão. Sem infra (T-146).

## Decisões
- D-174 (spec): (a) SHA-256 pela porta `ContentHasher` (sem cripto própria no domínio); (b) uso do asset pela porta `AssetUsage` `{ inSave, inContent }`, completada no infra pelas T-147 e T-148; (c) extensão `png`/`jpg`/`webp`; (d) tamanho (413) antes do tipo (400); (e) reenvio devolve o asset existente; (f) `CONTENT_REFERENCED` com referência `asset`.
- Ordem da exclusão: `ASSET_NOT_FOUND`, `CONTENT_IN_USE`, `CONTENT_REFERENCED` (FEAT-31).

## Passos e comandos
1. Testes primeiro (falharam por módulo inexistente), depois a implementação.
2. `npm run format`; `VITE_CONFIG_NATIVE_IGNORE_WARNING=true npx vitest run --pool=vmForks <arquivos>`.

## Arquivos
- Novos: `src/core/ports/asset-storage`, `src/core/ports/content-hasher`, `src/domain/catalog/application/repositories/{asset-catalog,asset-usage}`, `src/domain/catalog/enterprise/asset-header`, `src/domain/catalog/application/use-cases/{upload-asset,list-assets,delete-asset}`, `_errors/asset-{invalid,too-large,not-found}-error.ts`.
- Testes e fakes: `test/factories/make-image`, `test/fakes/{in-memory-asset-storage,in-memory-asset-usage,sha256-hasher}.ts`, `test/repositories/in-memory-asset-catalog.ts`.
- Alterados: `_errors/content-referenced-error.ts`, `docs/SPEC-BACKEND.md`.

## Como verificar
`VITE_CONFIG_NATIVE_IGNORE_WARNING=true npx vitest run --pool=vmForks src/domain/catalog/enterprise/asset-header src/domain/catalog/application/use-cases/upload-asset src/domain/catalog/application/use-cases/list-assets src/domain/catalog/application/use-cases/delete-asset` → 4 arquivos verdes.

## Problemas
- O Vitest 5.1.0 com Node 26.13.1 falha no pool padrão em qualquer teste (`Cannot read properties of undefined (reading 'config')`), inclusive nos antigos. Com `--pool=vmForks` (ou `vmThreads`) roda. A configuração não foi alterada; fica para o autor decidir.
- Heredoc longo no Bash falhou; os arquivos foram escritos com a ferramenta Write.

## Checks
- Testes da tarefa + delete-card/delete-class: 6 arquivos, 30 testes verdes. `typecheck` sem erros. `domain-guard`: OK. ESLint nos arquivos novos: limpo (o erro em `ai-turn/index.ts` e os de `.cjs` já existiam).

## Ponte com o frontend
Nenhuma (contrato inalterado).

## Commit sugerido
`feat/t-145 asset domain`
