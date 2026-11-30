# 131 — FEAT-23 — Fechamento da negociação

Data: 2026-11-29

## Objetivo
Aplicar o retorno do frontend: FEAT-23 `validado` após a matriz da T-120 contra a API real, com MSW desligado (devlog FE 158).

## O que mudou
- `docs/CONTRATO.md` 1.26 → 1.27: seção FEAT-23 `validado` e linha 1.27 no histórico. Sem mudança de formato.
- `docs/ROADMAP.md` 1.16 → 1.17: FEAT-23 `validado` nas duas colunas e linha 1.17 no histórico.
- Conferido por diff que as cópias daqui ficaram iguais às anexadas pelo frontend nessas partes.

## Decisões
- `CONTRACT_VERSION` (`src/infra/http/contract-version.ts`) continua `1.13`: anuncia a versão de interface implementada; a v1.27 não muda formato. Nenhum código alterado.

## Checks
Nenhum (só documentos).

## Ponte com o frontend
Nada a levar: as cópias vieram do frontend.

## Commit sugerido
`docs/close feat-23 negotiation`
