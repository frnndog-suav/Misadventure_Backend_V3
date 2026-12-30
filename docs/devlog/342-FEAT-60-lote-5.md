# 342 — FEAT-60 — Lote 5: zonas e ações

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.175 (REQ-380 a REQ-386, T-296 a T-300) · CONTRATO 1.209 · ROADMAP 1.180 · README B.39 · CONTEUDO-CLASSES 1.7

**Sem validação do frontend** (D-259): a validação dos lotes 3 a 9 é uma só, no fim.

## Objetivo

Efeitos de Rastreador, Metamorfo, Xamã, Guardião, Trovador e Explorador, com os textos e números aprovados pelo autor em 2026-12-30.

## O que foi feito

| Tarefa | Resultado | Commit |
|---|---|---|
| — | Planejamento nos documentos | `docs/plan feat-60 lot 5 specialization effects` |

## Decisões

- A condição de zona usa um formato que a coleção já tinha, sem ação (D-264). Por isso 16 equipamentos da `123-123-123` passam a valer como está escrito neles.
- Entrar na zona é terminar um Movimentar nela (D-265).
- Definições que o texto aprovado não trazia: o bônus do Rastreador é um status visível desde o Movimentar e se renova sem somar; o Vigor do Trovador vai só para quem está de pé.
