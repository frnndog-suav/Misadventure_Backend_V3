# 201 — Aditivo FEAT-13 / FEAT-20 (README B.26) validado

- **Data:** 2026-12-16 · **Contrato:** 1.95 (cópia do frontend)

## O que mudou
- `docs/CONTRATO.md` substituído pela v1.95 do frontend: aditivo `validado` e linha 1.95 no histórico.
- `src/infra/http/contract-version.ts` e o e2e do `/health` passam a 1.95.

## Observação
O frontend viu `contractVersion: "1.89"`, mas o código já estava em 1.94 (commit `ebaa3f6`). O backend que estava no ar era anterior: basta reiniciá-lo.

## Como verificar
Com o backend no ar: `curl http://localhost:3333/health` → `{"status":"ok","contractVersion":"1.95"}`.

## Commit sugerido
`docs/contract 1.95 b26 validated`
