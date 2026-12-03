# 160 — FEAT-38: acordo de contrato com o frontend

- **ID** — FEAT-38 · **Data** — 2026-12-03 · **Status** — concluída · **Contrato** — v1.55 → v1.56 · **Roadmap** — v1.47 → v1.48 · **Regras** — B.23 · **Horas** — a preencher

## Objetivo

Sincronizar os três documentos compartilhados e confirmar a §3.38 após a aprovação do autor.

## Decisões

- Confirmados `attributeArt` no catálogo, Editor e exportação, os campos de arte e o tratamento de conteúdo legado.
- Confirmadas as fontes de `buildAvailability` por operação, a oferta ilimitada de básicas padrão e os limites das colecionáveis. Com 7 exclusivas disponíveis, pedir 7 mantém o total da build em 60 e transfere as 7 unidades. Pedir 8 com a mesma posse retorna `notOwned` e preserva build, estoque, PA e `savedAt`.
- Boosters filtram básicas padrão antes do sorteio e contabilizam cada cópia entregue. O pré-pronto de novos saves ocupa um slot como composição de básicas padrão. Guardar e desmontar básicas padrão não movimenta estoque. Saves legados preservam composições e estoques.

## Arquivos e verificações

`docs/README.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`, esta entrada e o índice. Os hashes SHA-256 das três cópias conferiram antes do registro do acordo. A revisão documental cruzou a §3.38 com as regras B.23 e os requisitos vigentes da spec para build, classes, cofre e boosters. `git diff --check` passou. Etapa documental sem execução de testes.

## Ponte com o frontend

Levar o CONTRATO v1.56 e o ROADMAP v1.48 integrais. T-179 segue com fixtures locais. T-180 e T-181 estão liberadas pelo acordo. T-182 aguarda a implementação e os dados de teste do backend. A próxima etapa do backend é planejar a FEAT-38 na SPEC-BACKEND após autorização do autor.

## Commit sugerido

`docs/feat-38 contract agreed (contract v1.56)`
