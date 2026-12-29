# 305 — T-255 — Encerramento da FEAT-51

2026-12-29 · concluída · SPEC-BACKEND v1.142 · CONTRATO v1.177 · ROADMAP v1.148 · Horas a preencher

## Retorno da T-384 (frontend, devlog 540)

Os quatro cenários passaram na API 1.176 sem MSW. Só recuperar manteve as três cartas e as contagens 53/4, com vida 10/22, Vigor 10/10 e 1 PA. Com 0 PA e com nap, HTTP devolveu respectivamente 409 noActionPoints e 400 unknownOption sem alterar o grupo. As três dicas coincidiram na API e nos tooltips. Ordem e RNG cobertos no domínio (304). Grupo solo sem IA, agora com vida 13/22 e 0 PA. Para repetir o primeiro cenário, recriar a preparação da entrada 304.

## Sincronização e verificação

Copiados docs/CONTRATO.md e docs/ROADMAP.md inteiros, hashes SHA-256 iguais aos do frontend. Atualizados este registro, docs/devlog/README.md, src/infra/http/contract-version.ts e o E2E abaixo (REQ-01, D-06). Com PostgreSQL e API disponíveis, o teste falhou com a versão anterior e passou após a atualização. GET /health real retornou 200, status ok e contractVersion 1.177. git diff --check sem erros.

```bash
cd /d/Github/Misadventure_Backend_V3
npm run test:e2e -- src/infra/http/controllers/health/index.controller.e2e-spec.ts
curl -fsS http://localhost:3333/health
```

Encerrada a pendência da T-255 na spec e no devlog 304. Próxima etapa sugerida pelo roadmap, FEAT-53, aguardando autorização do autor.
