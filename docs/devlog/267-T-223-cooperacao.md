# 267 — T-223 — Cooperação da IA

2026-12-22 · concluída · SPEC-BACKEND v1.107 · CONTRATO v1.135 · horas a preencher

## Objetivo e decisões

FEAT-44, REQ-284, REQ-279, REQ-281 e REQ-194. D-156 e D-222 a D-224. A projeção aplica cura e buff ao aliado em pé, calcula 1 − risco dele na ordem real do combate e cobra o custo do ajudante. O desempate após as prioridades favorece o alvo atacado por outro membro no ciclo. O mapa opcional attacksThisCycle persiste no JSON do combate e é limpo na virada. Saves antigos começam sem esse histórico. lastAttacker continua independente para a reação inimiga.

Na negociação, conservam-se os vetos, a conclusão integral e a exigência de ganho próprio. Em igualdade de ganho, a oferta considera os atributos que faltam na mão para as habilidades e na build e pastas para as travas de classe e especialização. Sem alteração de contrato, migração ou aviso ao frontend.

## Arquivos

Em src/domain/campaign/enterprise, ai-turn/{amplify.test,build,combat,index,information,risk,sequence,trade}.ts, combat/index.ts e entities/party/index.ts. Também src/infra/database/drizzle/mappers/drizzle-party-mapper.ts e docs/devlog/{README,267-T-223-cooperacao}.md.

## Roteiro e resultados

Na raiz, com PostgreSQL local disponível para a última linha. A aplicação E2E sobe em processo e usa schema isolado.

```bash
cd /d/Github/Misadventure_Backend_V3
npm run typecheck
node_modules/.bin/eslint src/domain/campaign/enterprise/{ai-turn/{amplify.test,build,combat,index,information,risk,sequence,trade},combat/index,entities/party/index}.ts src/infra/database/drizzle/mappers/drizzle-party-mapper.ts
npm test -- enterprise/ai-turn/amplify.test.ts -t REQ-284
npm test -- enterprise/ai-turn entities/party/ enterprise/trade party-action/trade take-party-action enterprise/combat drizzle-party-mapper.test.ts simulate-ai-campaigns run-ai-simulation ai-simulation/index.test.ts ai-simulation-regression.test.ts --maxWorkers=3
npm test -- ai-simulation-regression.test.ts -t REQ-277 --silent=false
CONTENT_DIR=test/fixtures/content npm run test:e2e -- ai-advance.controller.e2e-spec.ts
```

Quatro falhas iniciais confirmadas. Esperado que cura e defesa pontuem pelo aliado sem alterar sua vida real e que o segundo inimigo vença o empate apenas com foco aliado no ciclo. Na virada o histórico fica vazio. A oferta prefere Força quando falta para pagar. Com Força na mão volta à ordem estável, salvo se faltar para a trava da build. Os dois casos de borda falharam antes dos respectivos ajustes.

SWC exigiu Vitest fora do sandbox. Tipos e ESLint passaram. 49 arquivos, 895 testes passaram e a medição opcional de REQ-283 ficou desativada. No E2E inicial faltaram fixtures, com 7 falhas. Com CONTENT_DIR explícito passaram os 24 casos, incluindo aceite, recusa, reenvio e recuperação da FEAT-23.

## Retomada

REQ-277 determinístico nas duas configurações de 20 execuções, 2 IAs com semente 42 e 6 com semente 7. Como na T-218, conclusão e nocautes por 100 rodadas em zero, média de rodadas para concluir nula. Falta melhora estrita. Próxima tarefa T-224, aceite da FEAT-44 e ajuste das notas se necessário.
