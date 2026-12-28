# 296 — T-251 — Revelação no combate

2026-12-28 · Concluída · SPEC-BACKEND v1.139 · CONTRATO v1.169 · Horas a preencher

## Objetivo e decisões

REQ-316, D-235 e AG3 da FEAT-50. Cada inimigo guarda as informações reveladas ao grupo na ordem de EnemyInfo. Cada ativação emite uma transição depois do dano e da vida, mesmo ao repetir informações. Saves antigos recebem lista vazia. Sem migração, alteração do RNG ou nova dependência de infraestrutura no domínio.

Para gatilhos de zona e dimensão, a revelação identifica o membro ativo em actorId, obrigatório no contrato. A mudança de vida continua sem autor conforme D-238.

## Arquivos

- src/domain/campaign/enterprise/combat/index.ts e abilities.test.ts, enterprise/entities/party/index.ts e application/use-cases/take-party-action/combat-transitions.test.ts.
- src/infra/database/drizzle/mappers/drizzle-party-mapper.ts e drizzle-party-mapper.test.ts.
- src/infra/http/controllers/take-party-action/index.combat-transitions.controller.e2e-spec.ts.
- docs/devlog/ com entrada, índice e tempo.

## Passos e verificações

PostgreSQL confirmado pelo autor antes dos E2E. Aplicação em processo.

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- src/domain/campaign drizzle-party-mapper.test architecture
npm run test:e2e -- combat
npm run typecheck
```

Oito falhas iniciais nos unitários e mapper. O GET revelou a falta do campo na projeção. Área sempre acerta conforme README §18, então a precisão zero foi testada em ataque dirigido. Reproduzidas e corrigidas as falhas do gatilho de zona e do gatilho após golpe fatal.

Passaram 1.683 testes em 95 arquivos e 19 E2E em dois arquivos. Tipos, ESLint e Prettier conferidos nos arquivos TypeScript alterados.

Roteiro automatizado — iniciar com dois inimigos sem informações. Revelar modificadores do primeiro e habilidades e Vigor de todos. Repetir sem duplicar, conferir persistência por GET em grupo e lista vazia em novo combate. Se o único atingido morrer, o gatilho allEnemies ainda revela os sobreviventes.

## Ponte e retomada

Contrato inalterado. Aguardar confirmação da T-364 do frontend antes de subir o backend local ou iniciar a T-252 com autorização do autor.

## Commit sugerido

`feat/reveal enemy information in combat (t-251)`
