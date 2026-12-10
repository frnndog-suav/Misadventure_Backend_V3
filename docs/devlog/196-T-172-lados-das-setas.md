# 196 — Lados das setas de conexão

- **Data** 2026-12-09 · **T-172** · **REQ-239**, **REQ-240**, **D-196** (a)–(i) · spec 1.74 · CONTRATO v1.85 (aditivo FEAT-06 / FEAT-31 `implementado (BE)`) · ROADMAP v1.60

## Objetivo
Gravar e validar `ZoneCard.arrowSides`, e preencher os lados das zonas sem o campo.

## Decisões
- O domínio ganhou `ARROW_SIDES`, `deriveArrowLayout` e `legacyArrowSides` (em `value-objects/card`), e `TZoneCard.arrowSides`.
- `checkCatalogIntegrity` confere, nesta ordem, tamanho → lado/ordem → Urbana → forma, com os motivos `arrowSidesCount`, `arrowSidesInvalid`, `urbanZoneRequiresFourSides` e `arrowLayoutMismatch`, todos no caminho `arrowSides`. As mensagens estão em `content-messages.ts`.
- D-196 (h), decisão do autor: com os lados bem formados, qualquer `arrowLayout` diferente do derivado sai como «A forma das setas não combina com os lados marcados.». Os motivos de D-37 só valem com os lados malformados.
- D-196 (f): criar, editar e publicar exigem `arrowSides`. O legado vale só na leitura dos arquivos (`withLegacyArrowSides` em `load-content`) e na importação de `CollectionExport`, pela opção `{ legacyArrowSides: true }` da porta `CardInputParser`. O lote em modo `cards` exige o campo.
- D-196 (g): com setas fora de 1 a 4, os lados não são conferidos. D-196 (i): o schema aceita o lado como texto, e a integridade recusa lado desconhecido.
- Mapeamento legado de 3 setas = norte, leste, oeste (contrato). O gerador do mapa não muda (D-196 e).

## Passos e comandos
- `content/base/zone.json`, `content/teste123/zone.json` e `test/fixtures/content/fixture/zone.json` regravados com `arrowSides` por um script de uma vez só (o mapeamento legado inserido após `arrowLayout`).
- `npm run validate:content -- content/base` (66 cartas) e `-- test/fixtures/content/fixture` (30): válidos.
- e2e: `CONTENT_DIR=test/fixtures/content npm run test:e2e`. O `.env` local aponta `CONTENT_DIR` para outra pasta, e o `setup-e2e` usa `??=`, então sem essa variável os testes da `fixture` dão 404.
- `CONTRACT_VERSION` passou para `1.85` (com o e2e do `/health`).

## Arquivos
- Domínio: `value-objects/card/index.ts`, `catalog-integrity/index.ts` e `index.test.ts`, `card-input-parser/index.ts`, `import-collection/index.ts`.
- Infra: `card-schemas.ts`, `load-content.ts`, `zod-card-input-parser.ts`, `content-messages.ts`, `contract-version.ts`.
- Testes: `make-card`, `load-content.test.ts`, `mount-content.test.ts`, `zod-card-input-parser.test.ts`, os e2e `get-card`, `create-card`, `import-collection/batch` e `health`.
- Conteúdo: os três `zone.json`.
- Outros: `client.http`, spec, contrato e ROADMAP.

## Como verificar
Com o backend no ar e lendo a `fixture`:
- `GET /catalog/cards/fixture.stone-bend` → `["north","east"]`; `whispering-grove` → N/S; `old-mine` → `["north"]`; `gray-harbor` → os quatro.
- Requests T-172 do `client.http`:
  - zona E/O reta → 201;
  - E/S reta → 400 em `arrowSides` («A forma…»);
  - 3 setas com 2 lados → 400 «Marque um lado para cada seta.»;
  - apagar a coleção → 204.

## Problemas
- `batch.e2e-spec.ts` não subia desde a FEAT-39/40: faltavam `PlayerUploadsRepository` e `assetUrls` no mock. Corrigido no próprio teste.
- `npm run format` reformatou `test/prepare-feat-39.cjs`, que já estava fora do Prettier no HEAD.
- Falhas que já existiam e continuam: 6 unitárias e 15 e2e. Vêm de `test/fixtures/content/123teste`, `xxx-123` e `assets/` commitados, e de dois testes de item e Dimensão em `get-card`/`create-card`. Conferido com `git stash`: as mesmas falham no HEAD.

## Checks
- Tipos OK, lint OK nos arquivos tocados, `format:check` OK, `domain-guard` OK.
- Unitários: 2482 passam e 6 falham (as falhas antigas).
- e2e da T-172 verdes; a suíte e2e tem as mesmas 15 falhas do HEAD.
- `spec-reviewer`: aprovado sem bloqueantes.

## Ponte com o frontend
AVISO DE FRONTEND do aditivo FEAT-06 / FEAT-31: levar CONTRATO v1.85 e ROADMAP v1.60. O ROADMAP local estava em 1.58, embora o commit `ebc271b` cite a v1.59, por isso o número saltou para 1.60.

## Commit sugerido
`feat/arrow sides (t-172)`
