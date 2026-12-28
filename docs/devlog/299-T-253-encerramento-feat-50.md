# 299 — T-253 — Encerramento da FEAT-50

2026-12-28 · concluída · SPEC-BACKEND v1.140 · CONTRATO v1.171 · ROADMAP v1.140 · Horas a preencher

## Retorno da T-365 e decisões

O frontend confirmou 12/12 cenários na API real (1.170), sem MSW. Em 11 grupos temporários já removidos, os 33 ajudantes cobriram as 12 classes e os IDs constavam no catálogo. A porta 8080 recusou conexão e as imagens ficaram sem conferência visual. No cenário 12, a tabela corrigida distingue o índice inválido em `info` do campo `target` inválido. A API já fazia essa distinção.

## Arquivos e verificações

Copiados integralmente `docs/CONTRATO.md` e `docs/ROADMAP.md` do frontend, com hashes iguais. Atualizados o progresso em `docs/SPEC-BACKEND.md`, o índice do devlog, `src/infra/http/contract-version.ts`, `src/infra/http/controllers/health/index.controller.e2e-spec.ts` e `test/prepare-feat-50.cjs` (D-06, REQ-01).

Sintaxe do preparador aprovada. GET /health passou em Nest isolado com Supertest (200, status ok, contractVersion 1.171). Usado TypeScript após falha de acesso ao cache do SWC. Sem nova execução do E2E com PostgreSQL. Para reproduzir com o banco disponível e o runner iniciando a aplicação em processo, esperar um teste aprovado.

```bash
cd /d/Github/Misadventure_Backend_V3
node --check test/prepare-feat-50.cjs
npm run test:e2e -- src/infra/http/controllers/health/index.controller.e2e-spec.ts
```

FEAT-50 encerrada. Os textos da arena e do Editor ficam fora da entrega. Mantida a pausa antes do Momento 3.

## Commit sugerido

`chore/close feat-50 and sync contract v1.171 (t-253)`
