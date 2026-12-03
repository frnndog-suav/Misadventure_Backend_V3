# 162 — T-156 — Editor e classificação de atributos

- **ID** — T-156 · **FEAT** — FEAT-38 · **Data** — 2026-12-03 · **Status** — concluída · **Spec** — v1.51 · **Contrato** — v1.56 §3.38 · **Horas** — a preencher

## Entrega

- REQ-219. Os schemas aceitam `attributeArt` em cartas de atributo. A validação limita `standard` a básicas sem vínculo. Exclusivas aceitam rascunho sem vínculo e a publicação exige um asset existente. O erro de vínculo ausente usa `400 CONTENT_INVALID`, com o campo e o texto acordados.
- REQ-224. O domínio infere a classificação de cartas legadas. O apresentador usado pelo catálogo, pelo Editor e pela exportação conserva o ID e a classificação, inclusive quando `imageUrl` é nula.

## Arquivos e verificações

- Domínio de catálogo. Tipos de carta e conteúdo, integridade, validação e caso de uso de publicação.
- Infraestrutura. Schemas, mensagens e apresentador de cartas. Testes do parser, da publicação, do apresentador e das rotas de criação, duplicação, consulta, listagem e exportação.
- 28 unitários focados e 41 E2E focados passaram. A rodada ampliada anterior ao último teste do apresentador teve 2.117 unitários aprovados e 22 falhas também reproduzidas em HEAD. A rodada ampliada de E2E teve 93 aprovados e duas falhas de expectativas antigas no catálogo, também reproduzidas em HEAD.
- O Vitest usou configurações temporárias porque o ambiente recusou o cache do SWC nativo. Os E2E usaram metadados de decorators do TypeScript, o PostgreSQL de teste confirmado pelo autor e `CONTENT_DIR=test/fixtures/content`.
- Typecheck, ESLint dos arquivos alterados, validação das três coleções e 70 cartas de `content/` e `git diff --check` passaram.

## Roteiro de verificação

1. Criar uma básica exclusiva sem vínculo no Editor. Esperar `201`, `attributeArt: 'exclusive'`, `artAssetId: null` e `imageUrl: null`.
2. Publicar o rascunho. Esperar `400 CONTENT_INVALID` em `artAssetId`. Vincular um asset válido e publicar novamente. Esperar `200` e verificar o vínculo e a classificação no catálogo, no Editor e na exportação.
3. Como caso de borda, consultar e exportar uma sinérgica publicada legada sem vínculo. Esperar o mesmo ID, `attributeArt: 'exclusive'` e `imageUrl: null`. Uma básica legada sem vínculo aparece como `standard`.

## Retomada

A T-157 cobre pré-pronto e decks guardados conforme REQ-220 e REQ-224. A entrega para a T-182 do frontend está prevista na T-160.

## Commit sugerido

`feat/classify attribute card art in the editor (t-156)`
