# 161 — FEAT-38: planejamento do backend

- **ID** — FEAT-38 · **Data** — 2026-12-03 · **Status** — concluída · **Spec** — v1.51 · **Contrato** — v1.56 §3.38 · **Horas** — a preencher

## Objetivo

Planejar a implementação da FEAT-38 e a preparação dos dados da T-182 do frontend.

## Decisões

- REQ-219 a REQ-224 cobrem Editor, pré-pronto, disponibilidade e validação por posse, boosters e compatibilidade legada.
- T-156 a T-159 organizam a implementação. T-160 verifica a API real e entrega os dados reproduzíveis do Editor, pré-pronto, cenários 7/8, boosters e save legado.

## Arquivos e verificações

`docs/SPEC-BACKEND.md`, esta entrada e o índice do devlog. Critérios e tarefas revisados com o CONTRATO v1.56 §3.38 e o README B.23. `git diff --check` passou. Etapa documental sem execução de testes.

## Ponte com o frontend

A T-182 aguarda a entrega da T-160, com confirmação da implementação, URL da API, versão observada no health, IDs e estado inicial dos cenários. A próxima etapa do backend é a T-156, mediante autorização do autor.

## Commit sugerido

`docs/plan feat-38 backend (spec v1.51)`
