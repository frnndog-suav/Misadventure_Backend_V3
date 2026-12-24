# 279 — FIX — Ajudante de IA dá o golpe final em vez de fugir ou passar (REQ-182, REQ-279)

2026-12-24 · aguardando revisão · SPEC-BACKEND v1.122 · CONTRATO v1.152 (sem mudança) · Horas 0.25 (auto, 14:13–14:30)

## Objetivo

Corrigir as duas falhas e2e de `index.combat.controller.e2e-spec.ts` (poção e cura da montaria) registradas no devlog 278. Trabalho fora das tarefas, aprovado pelo autor.

## Causa

Comparando cópias isoladas (`git archive`) dos commits, os testes passam em `9a0c4e7` (T-218) e falham em `dd85b99` (T-219), que criou a estimativa de risco. A tolerância de 5% (T-226) corrigiu outras duas falhas do mesmo arquivo, mas não estas.

Com 15 de 22 de vida, diante de um inimigo com 1 de vida, 0 de ataque e 1 de reflexão, o golpe final tinha risco 1/15 (6,7%), acima da tolerância. Fugir e encerrar o turno tinham risco 0. O ajudante passava turnos parado, gastava o Vigor e fugia. No teste da montaria, só vencia depois de se curar até a vida cheia.

## Decisão

REQ-279: se algum golpe ou habilidade deve derrotar o último inimigo sem nocautear o ajudante, a nota `avoidKnockout` de fugir e de encerrar o turno não passa da maior nota desses golpes. As demais notas não mudam. A estimativa é uma média (D-221), então com ataques incertos a vitória é prevista, não garantida.

Alternativas recusadas:
- Risco 0 para todo golpe que vence. Corrige os dois testes, mas quebra outros dois do mesmo arquivo: a IA deixa de preferir o dano sem reflexão.
- Mudar só os testes. Manteria o defeito.

## Arquivos

- `src/domain/campaign/enterprise/ai-turn/risk.ts`: a estimativa informa `wins`.
- `src/domain/campaign/enterprise/ai-turn/combat.ts`: limite da nota de `escapeCombat` e `endCombatTurn`.
- `src/domain/campaign/enterprise/ai-turn/victory.test.ts` (novo): golpe final com reflexo não letal; reflexo letal; dois inimigos de pé; preferência por dano sem reflexo.
- `docs/SPEC-BACKEND.md` (REQ-279, v1.122), este registro, o índice e `tempo.html`.

## Como verificar

Com o PostgreSQL no ar:

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- enterprise/ai-turn
CONTENT_DIR=test/fixtures/content npm run test:e2e -- index.combat.controller
MEASURE_AI=1 npx vitest run src/infra/http/ai-simulation-regression.test.ts -t 'REQ-283'
```

## Checks

- O primeiro caso do teste novo falhou antes da correção (nota 1 para fugir, em vez de 14/15) e passou depois. Os outros três já passavam e fixam os limites da regra.
- Unitários, suíte inteira: 3008 passaram, 1 ignorado (medição opcional). Inclui a regressão da simulação (REQ-277), sem mudar a linha de base.
- E2E dos 44 arquivos de campanha, com as fixtures: 396 de 396. `index.combat.controller`: 12 de 12.
- Medição de REQ-283 em processo: 50,9 s. Limite: 68,2 s. Não foi repetida por HTTP.
- Typecheck, build, domain-guard, ESLint e Prettier de `ai-turn` sem erros.
- Os e2e fora de campanha não foram executados. Revisão feita pelo próprio agente, sem o `spec-reviewer`.

## Ponte com o frontend

Nenhuma. Contrato, save e regra do jogo intactos.

## Commit sugerido

`fix/ai helper lands the winning blow instead of fleeing (req-279)`
