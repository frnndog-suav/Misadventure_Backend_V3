# 251 — FEAT-05: aditivo de saves paginados validado

- **Data:** 2026-12-21
- **Etapa:** fechamento do aditivo FEAT-05 (saves paginados, filtrados e ordenados), após a T-212 (devlog 250).

## Objetivo
Registrar a validação do frontend contra o backend real e copiar os arquivos compartilhados.

## O que chegou
AVISO DE FRONTEND da T-296 (devlog FE 430): os 14 cenários do aditivo passaram por HTTP contra `http://localhost:3333` (health 1.119, banco limpo `misadventures_t296`, MSW desligado). Extras: data sem fuso → `400 invalidDate`; `status=idle&status=frozen` → `400 invalidValue`. O frontend envia `savedFrom`/`savedTo` com `toISOString()` (fuso `Z`).

## Passos
1. Conferido: a cópia local era CONTRATO v1.119 (a mesma versão validada).
2. Copiados por cima os arquivos enviados pelo autor: `docs/CONTRATO.md` v1.120 (aditivo `validado`, linha 1.120) e `docs/ROADMAP.md` v1.83 (linha 1.83). `git diff --stat docs`: 3 linhas em cada.
3. Nenhuma mudança de código, spec ou formato. `contract-version.ts` continua em 1.119 (só documentação mudou; o `/health` pode ficar como está).

## Ponte com o frontend
Nada pendente. O banco `misadventures_t296` pode ser descartado pelo autor.

## Commit sugerido
`docs/close feat-05 paginated saves (contract v1.120)`
