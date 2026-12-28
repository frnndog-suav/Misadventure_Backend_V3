# 291 — T-246 — Limite de 40 ciclos e avatar dos ajudantes

2026-12-28 · Aguardando revisão · SPEC-BACKEND v1.136 · CONTRATO v1.169 · ROADMAP v1.138

## Objetivo

Primeira tarefa da FEAT-50: `maxCombatCycles` padrão 40 (REQ-308) e avatar do ajudante pela classe (REQ-309). Antes, receber o retorno do frontend (T-364 pronta com MSW).

## Decisões

- As duas ROADMAP v1.137, escritas em paralelo, viraram a v1.138: FE `pronto`, BE `em andamento`. A CONTRATO v1.168 que veio do frontend não foi aplicada, porque a v1.169 daqui a contém e acrescenta os esclarecimentos.
- D-232: sem `maxCombatCycles` no save, o mapper lê 20. Três testes de saves antigos (v3, v4 e v5) comparavam com todos os padrões e passaram a esperar 20.
- D-236: a tabela classe → avatar fica em `helper-avatar`. `CreatePartyUseCase` informa os ids da galeria padrão em `galleryAvatarIds`, separados de `avatarIds`, que também tem as imagens enviadas por jogadores.
- O laboratório grava a configuração inteira. Se qualquer valor já foi ajustado, o 20 antigo está salvo e continua valendo, como pede o REQ-308; `POST /lab/config/reset` leva a 40.

## Arquivos

- Criados: `src/domain/campaign/enterprise/helper-avatar/` (`index.ts` e `index.test.ts`) e esta entrada.
- Código: `game-config/defaults.ts`, `entities/party/index.ts`, `create-party/index.ts`, `drizzle-party-mapper.ts`.
- Testes: `create-party`, `game-config`, `combat`, `drizzle-party-mapper` e os e2e de `get-lab-config`, `reset-lab-config`, `create-party`, `delete-avatar` e `take-party-action` (combate).
- Documentos: `docs/ROADMAP.md`, índice do devlog e `tempo.html`.

## Como verificar

Com o Docker Desktop aberto e `docker compose up -d postgres`:

```bash
cd /d/Github/Misadventure_Backend_V3
npm test
CONTENT_DIR=test/fixtures/content npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/get-lab-config src/infra/http/controllers/reset-lab-config src/infra/http/controllers/create-party src/infra/http/controllers/delete-avatar src/infra/http/controllers/take-party-action/index.combat.controller.e2e-spec.ts
```

## Checks

- Unitários: 3122 passaram, 1 pulado. Tipos, guarda do domínio e build: ok.
- E2E afetados: 363 passaram (42 arquivos: configuração do laboratório, criação do grupo, avatares, ações e repositórios). Sem `CONTENT_DIR=test/fixtures/content` eles leem o conteúdo real do `.env` e 31 falham (devlog 282).
- `npm run lint` e `npm run format:check` acusam só arquivos que esta tarefa não tocou (118 erros em 5 scripts de apoio; 3 arquivos sem formatação).

## Ponte com o frontend

Levar CONTRATO v1.169 e ROADMAP v1.138. A validação na API real (T-365) espera a T-253.

## Commit sugerido

`feat/combat cycle limit and helper avatars (t-246)`
