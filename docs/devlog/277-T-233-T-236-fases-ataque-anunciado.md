# T-233 a T-236 — Fases por vida e ataque anunciado implementados (FEAT-47)

2026-12-23 · Aguardando o frontend · SPEC-BACKEND v1.117 · CONTRATO v1.147 · Horas 0.25 (auto, 12:24–12:45)

## Objetivo e decisões

Implementar REQ-290 a REQ-292 depois do acordo da FEAT-47. O aviso do frontend pediu T-233 a T-236 em sequência, por isso há uma entrada só. T-236 fica `[ ]` até a validação do frontend.

- **Um ponto só para fase e cancelamento.** `settleEnemy` roda em toda mudança de vida ou de status do inimigo (`enemyWithModifiers`, `applyEnemyEffect`). As transições saem da comparação entre dois estados (`reportEnemyChanges`), logo depois do dano. Prós: vale para qualquer origem de dano. Contra: um caminho novo que mude a vida do inimigo precisa chamar `reportEnemyChanges`, ou a fase muda sem transição.
- **Um plano por uso de habilidade.** `planEnemyAbility` decide entre usar, anunciar e cancelar, e serve ao combate e à estimativa dos ajudantes (REQ-279).
- As demais estão em D-227 (i) a (n), com os contras.

## Arquivos

- Domínio: `combat/index.ts`, `ai-turn/risk.ts`, `entities/party/index.ts` (campanha); `card`, `content` e `library-ability` (catálogo).
- Infra: `card-schemas.ts`, `content-messages.ts`, `drizzle-party-mapper.ts` (save v13, sem migração do Drizzle), `contract-version.ts` (1.147).
- Testes novos: `combat/enemy-phases.test.ts`, `create-card/enemy-phases.controller.e2e-spec.ts` (cenários 1 a 3), `take-party-action/index.enemy-phases.controller.e2e-spec.ts` (cenários 4 a 8). Ampliados: `combat-recruitment`, `library-ability`, `zod-card-input-parser` e os dois testes do mapper. As expectativas de versão do save foram de 12 para 13.
- Preparador: `test/prepare-feat-47.cjs` (e `.d.cts`). Os e2e dos cenários 4 a 8 usam o mesmo conteúdo, estado inicial e ações.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npm test
CONTENT_DIR=test/fixtures/content npm run test:e2e -- enemy-phases health drizzle-parties-repository
```

## Problemas

- O custo pago na execução era calculado sobre a cópia do inimigo com o anúncio e o trazia de volta. O teste do cenário 6 pegou; as opções da execução agora partem do inimigo sem anúncio.
- O ajudante com o Cajado de Ensaio atordoava o chefe no cenário 8. No preparador, só o humano recebe a arma.

## Checks

- Unitários: 3002 passaram, 1 ignorado.
- E2E completo com `CONTENT_DIR=test/fixtures/content`: 666 passaram, 1 ignorado, 11 falharam. Dez são as já registradas na entrada 275 (mesmos arquivos e mesma contagem) e não foram corrigidas. A outra era a D-31, que esperava o save v12: corrigida e repetida com sucesso.
- Typecheck, guarda do domínio, build, ESLint e Prettier dos arquivos alterados sem erros. O conteúdo do preparador passou no `validate:content`.
- `campaigns` do preparador e os cenários por `curl` **não foram executados** contra um servidor no ar: o que está de pé é o container com a versão 1.143. A revisão foi do próprio agente, sem o `spec-reviewer`.

## Ponte e retomada

Levar CONTRATO v1.147 e ROADMAP v1.112 ao frontend. Não gravar `phases` nem `telegraphed: true` em conteúdo real até o frontend estar alinhado. O autor roda o preparador e traz a saída com os ids; só então sai a mensagem de validação. A T-236 fecha com o `validado`.

Commit sugerido `feat/add enemy phases and announced attacks (t-233 to t-236)`
