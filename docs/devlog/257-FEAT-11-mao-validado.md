# 257 — Aditivo FEAT-11 da mão validado (T-217 / T-315 do FE)

**Data:** 2026-12-22

## Objetivo
Fechar o aditivo "Efeitos ativáveis das cartas da mão" com o retorno da validação do frontend.

## O que chegou
- T-315 do frontend: os 7 cenários de `test/prepare-feat-11-hand.cjs` passaram contra `http://localhost:3333` (health 1.131), por HTTP direto. O validador do FE aceitou os 7 estados reais, inclusive `handPayment.choices`.
- CONTRATO v1.132 (seção `validado`) e ROADMAP v1.95 copiados do frontend. README sem mudança.

## Arquivos
- `docs/CONTRATO.md` v1.132, `docs/ROADMAP.md` v1.95.
- `src/infra/http/contract-version.ts` e o e2e do health: `1.132`.
- `test/prepare-feat-11-hand.cjs` (preparador da validação, entrada anterior).

## Ponte com o frontend
Nada pendente. As campanhas 1, 3, 4, 5 e 7 foram consumidas; para repetir, rodar o preparador de novo.

## Commit sugerido
`docs/close feat-11 hand activatable effects (contract v1.132)`
