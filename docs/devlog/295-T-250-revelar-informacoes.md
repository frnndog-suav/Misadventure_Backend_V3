# 295 — T-250 — Conteúdo de revealEnemyInfo

2026-12-28 · Concluída · SPEC-BACKEND v1.139 · CONTRATO v1.169 · ROADMAP v1.138 · Horas a preencher

## Objetivo e decisões

REQ-315, AG3 e cenário 12 da FEAT-50. Validar a revelação ao salvar, publicar e importar. O enum de quatro informações e a recusa de repetições limitam a lista a quatro. O alvo individual exige recurso ativado com custo ou habilidade contra oponente. A habilidade exige jogador, inclusive se só Amplificar revelar. Encantamentos seguem a validação de efeitos sem escolha. Duração immediate. A execução em combate fica para T-251.

## Arquivos

- src/domain/catalog/enterprise/ — value-objects/effect/index.ts, effect-rules/index.ts e index.test.ts, catalog-integrity/index.ts e blacksmith.test.ts, library-ability/index.test.ts.
- src/infra/content/ — effect-schemas.ts, effect-schemas.test.ts e content-messages.ts.
- src/infra/http/controllers/ — index.controller.e2e-spec.ts de create-card, create-ability e import-collection.
- docs/EFEITOS-CATALOGO.md e docs/devlog/ (entrada, índice e tempo).

## Passos e verificações

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- src/domain/catalog src/infra/content architecture
npm run test:e2e -- create-card create-ability import-collection list-editor-cards list-editor-abilities publish-card publish-ability
npm run typecheck
```

O autor confirmou o PostgreSQL antes dos E2E. Aplicação em processo. Falhas iniciais de schema, alvo e holder confirmadas. O Zod devolvia uma enumeração para valor desconhecido. Ajustadas as mensagens e a contagem de ativações para 60. A expectativa anterior do Tônico de Força omitia completionItem false, já presente na resposta antes da implementação.

- 1.235 unitários passaram em 103 arquivos. 111 E2E passaram. A migração histórica T-210 foi pulada por ausência de T210_CONTENT.
- Tipos, ESLint e Prettier nos arquivos TypeScript alterados conferidos. Domínio sem dependência nova de infraestrutura, relógio ou aleatoriedade.
- Roteiro automatizado REQ-315 — salvar e publicar item com allEnemies. Editar com vigor repetido deve retornar 400 CONTENT_INVALID em effects.0.activation.0.info.1 com “Valor repetido.” e preservar a carta. Importar atributo com enemy deve preservar a coleção.

## Ponte e retomada

Contrato inalterado. Backend local continua condicionado à T-364. Próxima tarefa T-251 (REQ-316, D-235), mediante autorização.

## Commit sugerido

`feat/validate enemy info reveal content (t-250)`
