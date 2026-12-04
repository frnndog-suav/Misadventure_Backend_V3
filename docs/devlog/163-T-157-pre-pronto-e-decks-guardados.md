# 163 — T-157 — Pré-pronto e decks guardados

- **ID** — T-157 · **FEAT** — FEAT-38 · **Data** — 2026-12-03 · **Status** — concluída · **Spec** — v1.51 · **Contrato** — v1.56 §3.38 · **Horas** — a preencher

## Entrega

- REQ-220. A publicação de classe recusa cartas de atributo colecionáveis com `400 CONTENT_INVALID` no campo `starterDeck.N.cardId`. A validação usa a classificação da T-156, inclusive para cartas sem `attributeArt`.
- REQ-220. Saves novos guardam a composição padrão do pré-pronto no cofre. A build inicial continua disponível para jogar, com mão e deck sorteados pelo RNG do save. Com a capacidade de laboratório configurada em um slot, o pré-pronto ainda é criado e guardar outro deck continua sujeito à capacidade, que também conta a build em uso.
- REQ-220/REQ-224. `saveDeck` e `unpackDeck` movimentam o estoque do cofre por unidade para as colecionáveis. Básicas padrão entram na composição sem débito ou crédito, inclusive em decks mistos legados. A leitura e a regravação de saves anteriores preservam build, decks guardados, mão, descarte, pasta e cofre.

## Arquivos e verificações

- Catálogo e Editor. Validação de classe candidata, motivo e mensagem de conteúdo, testes do caso de uso e teste HTTP de publicação.
- Campanha. Estado inicial e operações de deck no cofre, testes de domínio e HTTP de criação de grupo e uso do cofre.
- Persistência. Teste de leitura e regravação no mapper do Drizzle, com cobertura adicional de não reaplicação do pré-pronto no cenário HTTP de save v5.
- A primeira rodada reproduziu as falhas esperadas de REQ-220. A rodada unitária final teve 2.122 testes aprovados e 22 falhas nas áreas já registradas no devlog 162. Os testes de REQ-220 e REQ-224 desta tarefa passaram.
- Os 43 E2E afetados passaram com PostgreSQL de teste e `CONTENT_DIR=test/fixtures/content`. O Vitest usou configuração temporária por causa da falha do binding nativo do SWC, com emissão de metadados de decorators pelo TypeScript para os E2E.
- Typecheck, ESLint dos arquivos alterados, validação de conteúdo e `git diff --check` passaram.

## Roteiro de verificação

1. Publicar uma classe cujo pré-pronto cite uma básica exclusiva. Esperar `400 CONTENT_INVALID` no índice da entrada e a classe em rascunho.
2. Criar um save com uma classe cujo pré-pronto usa só básicas padrão. Esperar a composição em `vault.decks`, com `vault.slots` e `tcgFolder` vazios.
3. Guardar e desmontar uma composição com básicas padrão e duas cópias de uma colecionável. Esperar consumo e retorno de duas unidades da colecionável e conservação de qualquer saldo legado de básicas padrão. Como caso de borda, desmontar com todos os slots de cartas ocupados e a colecionável já empilhada. A operação deve caber no próprio slot da colecionável.
4. Reabrir e regravar um save anterior com composições e estoque de básicas padrão. Esperar as mesmas composições e unidades, sem inserir o pré-pronto.

## Retomada

A T-158 cobre disponibilidade e posse na build conforme REQ-221, REQ-222 e REQ-224, incluindo a oferta ilimitada de básicas padrão na edição. A entrega para a T-182 do frontend segue prevista na T-160.
