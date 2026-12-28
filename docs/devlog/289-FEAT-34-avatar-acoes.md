# 289 — FEAT-34 · Preservar avatar nas ações

2026-12-28 · aguardando validação integrada · spec 1.134 · contrato 1.165 · horas a preencher

## Diagnóstico e correção

REQ-202 e REQ-203, T-130. Na API local (1.164), a partida de diagnóstico
`7c787bcf-4c10-45d7-889c-2d04c7f1b5f0` devolveu guerreiro na criação e abertura
e null após move e startEvent (revisões 3 e 4), inclusive nos GETs.
Em `src/domain/campaign/enterprise/entities/party/index.ts`, replaceActor,
resolveTrade e updateStatuses agora copiam avatarId ao recriar o membro.
Sem dependências novas ou alteração no determinismo, nas regras ou no contrato.

## Verificação

Em `src/infra/http/controllers/create-party/index.controller.e2e-spec.ts`,
o teste falhou com null após mover antes da correção. Os dois casos finais
partem da abertura para garantir que cada ação esteja disponível na fixture.
PostgreSQL local com esquema isolado e catálogo de teste explícito.

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- src/domain/campaign/enterprise/entities/party/ src/infra/database/drizzle/mappers/drizzle-party-mapper.test.ts src/domain/campaign/application/use-cases/create-party/index.test.ts
CONTENT_DIR=test/fixtures/content npm run test:e2e -- src/infra/http/controllers/{create-party,get-party,take-party-action}/index.controller.e2e-spec.ts
npm run typecheck
```

Passaram 516 testes unitários e 46 E2E, além da checagem de tipos.
Após reconstruir o backend, repetir POST /parties com guerreiro, abrir sessão,
mover para zona com evento e iniciar evento. Conferir avatar nas respostas e
no GET após cada passo. Sem escolha e para ajudantes, esperar null.

## Validação na API local

A partida `8fdec0a0-8e3a-41cc-92de-18e1d4fde6ba` preservou guerreiro na
criação (201), abertura, movimento para Floresta Negra de Espinhos e início
do evento (200), além dos quatro GETs. PostgreSQL confirmou guerreiro na
revisão 4. A imagem do Guerreiro respondeu 200 (WebP). /health informou 1.164.

## Pendências

Aguardar validação visual do frontend (ponto 8). Sem reparo automático.
O recibo de sessão de e3b86753-1952-4aac-bace-b6b694fd23bf registra guerreiro.
O save original permanece intacto.
