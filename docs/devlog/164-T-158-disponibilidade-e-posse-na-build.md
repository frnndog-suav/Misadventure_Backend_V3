# 164 — T-158 — Disponibilidade e posse na build

- **ID** — T-158 · **FEAT** — FEAT-38 · **Data** — 2026-12-03 · **Status** — concluída · **Spec** — v1.51 · **Contrato** — v1.56 §3.38 · **Horas** — a preencher

## Entrega

- REQ-221. `player.buildAvailability` publica `adjustDeck` e `editBuild`. Básicas padrão publicadas têm oferta ilimitada. Cada lista soma a build uma vez ao estoque acessível e aplica o teto de sinérgicas e aprimoradas.
- REQ-221 e REQ-224. A edição usa a oferta padrão sem alterar o estoque legado dessas cartas. As colecionáveis são movimentadas por unidade. O cofre usa o estado produzido pelas operações anteriores do lote. A troca continua usando a composição guardada, com checagem do mínimo, do teto e recálculo de travas.
- REQ-222. Os dois fluxos aceitam sete exclusivas e preservam a oferta de sete depois da transferência. O pedido de oito retorna `notOwned`. A quinta cópia de uma sinérgica ou aprimorada com teto quatro retorna `copyLimitExceeded`. As recusas preservam o save e revertem operações anteriores do mesmo lote.

## Arquivos e verificações

- Campanha. `take-party-action/index.ts` carrega os IDs solicitados. `entities/party/index.ts` e `vault/index.ts` aplicam a oferta padrão na edição. Testes de caso de uso, agregado, montaria e cofre cobrem as fontes de estoque e a atomicidade.
- HTTP. `party-presenter/index.ts` projeta a disponibilidade com o catálogo publicado. Testes do apresentador e E2E de criação, deck e cofre conferem o campo e os fluxos. A suíte de deck atualiza a expectativa de publicação da T-157 e retira chaves atuais do save sintético v3.
- Os testes novos reproduziram o crédito indevido de básicas padrão e a ausência de `buildAvailability`. A rodada final teve 2.126 unitários aprovados e as 22 falhas preexistentes dos devlogs 162 e 163.
- Os 71 E2E de criação, sessão, deck, cofre e missões passaram no PostgreSQL de teste, com `CONTENT_DIR=test/fixtures/content`. O Vitest usou configurações temporárias por causa do binding nativo do SWC, com metadados de decorators emitidos pelo TypeScript nos E2E.
- Typecheck, ESLint dos arquivos alterados e `git diff --check` passaram.

## Roteiro de verificação

1. Com sete `fixture.strength-exclusive` na pasta para `adjustDeck` ou no cofre para `editBuild`, pedir 30 Resistências padrão, 22 Forças padrão e oito exclusivas. Esperar `409 ACTION_NOT_ALLOWED` com `notOwned`, o ID da exclusiva e `operationIndex: 0` no cofre. Comparar o estado antes e depois.
2. No mesmo save, pedir 30 Resistências padrão, 23 Forças padrão e sete exclusivas. Esperar `200`, build de 60, transferência das sete unidades e oferta de sete exclusivas na lista correspondente.
3. Como caso de borda, transferir cinco sinérgicas ou aprimoradas para o cofre e pedir as cinco na segunda operação do lote, com teto quatro. Esperar `copyLimitExceeded` em `operationIndex: 1` e estoque de volta ao estado anterior. Com quatro na build, esperar sucesso e uma unidade no cofre.

## Retomada

A T-159 cobre elegibilidade e entrega dos boosters de atributos conforme REQ-223 e REQ-224. A entrega para a T-182 do frontend está prevista na T-160.
