# 209 — Isolamento das fixtures de conteúdo

2026-12-17 · concluída · Spec 1.82 · Contrato 1.100 · Horas ___

## Objetivo e decisões

Resolver as seis falhas do registro 208. Cinco testes pressupunham uma coleção ou pasta única e encontravam também outras entradas da raiz. O sexto recebia EEXIST ao criar assets/ (D-168). Cada cenário agora copia apenas test/fixtures/content/fixture para a subpasta fixture da raiz temporária. As asserções, coleções e regras foram preservadas.

## Arquivos

- src/infra/content/assets-root.test.ts (REQ-206), file-content-store.test.ts (REQ-41 e REQ-49) e load-content.test.ts (REQ-10 e REQ-100) no mesmo diretório.
- Este registro e docs/devlog/README.md.

## Verificação

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- assets-root file-content-store load-content
npm test
npm run typecheck
./node_modules/.bin/eslint src/infra/content/{assets-root,file-content-store,load-content}.test.ts
git diff --check
```

Antes da correção, 40 passaram e 6 falharam nos três arquivos. Depois, a suíte completa passou com 2.550 testes em 195 arquivos. Tipos, ESLint dos três arquivos e git diff --check passaram. Mesmo com 123teste, xxx-123 e assets na origem, a exclusão de fixture deve deixar a lista temporária vazia e a falha de substituição deve restaurar somente a pasta original.

## Pendências e ponte

Pendência do registro 208 resolvida. Sem alteração de contrato ou ação do frontend. Mantida a pausa do ROADMAP §3.

Commit sugerido `test/isolate content fixtures`
