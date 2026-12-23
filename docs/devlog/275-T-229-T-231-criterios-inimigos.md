# T-229 a T-231 — Critérios dos inimigos implementados (FEAT-46)

2026-12-23 · Concluída · SPEC-BACKEND v1.114 · CONTRATO v1.144 · Horas 0.75 (auto, 11:16–12:13)

## Objetivo e decisões

Implementar REQ-287 a REQ-289 depois do acordo da FEAT-46. O autor pediu a feature inteira, por isso as tarefas têm uma entrada só. T-231 fica `[ ]` até a validação do frontend.

- **Alvo fixo no turno (D-226 f).** O código anterior escolhia o alvo de novo depois de uma habilidade de área. README B.30 (b) manda escolher uma vez por turno. O alvo passou para `turn.targetMemberId`, opcional no save e fora da projeção. Prós: segue a regra e sobrevive a uma reação pendente. Contra: com os padrões, o Caçador pode bater em outro alvo depois de uma área.
- **Validação no schema da carta (D-226 g).** `checkCatalogIntegrity` trocaria a mensagem no chefe final e nas missões.
- **Área e finalizar (D-226 h).** A Canalizada que libera como Área conta como área; o uso que só acumula carga não finaliza.
- **Fixture.** `test/fixtures/content` não mudou, porque o frontend mantém cópia dela. A carta com `targetPriority` é criada no e2e e relida do arquivo após reiniciar o app.

## Arquivos

- Domínio: `src/domain/catalog/enterprise/value-objects/card/index.ts`, `src/domain/lab/enterprise/value-objects/game-config/{defaults,index}.ts`, `src/domain/campaign/enterprise/combat/index.ts` (`enemyTarget`, `chooseEnemyAbility`, `estimateEnemyStrike`), `ai-turn/risk.ts` (usa a mesma estimativa), `entities/party/index.ts`.
- Infra: `src/infra/content/card-schemas.ts`, `src/infra/database/drizzle/mappers/{drizzle-party-mapper,drizzle-game-config-mapper}.ts`, `src/infra/http/contract-version.ts` (1.143). Sem migração.
- Testes novos: `combat/enemy-criteria.test.ts`, `update-lab-config/index.enemy-criteria.controller.e2e-spec.ts` (cenários 1 a 6), `create-card/enemy-criteria.controller.e2e-spec.ts` (cenários 7 e 8). Ampliados: `combat-recruitment`, `update-game-config`, `zod-card-input-parser` e os dois mappers.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npm test
CONTENT_DIR=test/fixtures/content npm run test:e2e -- enemy-criteria health
```

## Checks

- Unitários: 2958 passaram, 1 ignorado. Inclui as regressões da simulação de IA, sem mudança.
- E2E completo com `CONTENT_DIR=test/fixtures/content`: 656 passaram, 1 ignorado, 10 falharam.
- As mesmas 10 falham numa cópia limpa de d9bc47f: `create-card/index`, `delete-asset`, `delete-collection`, `get-card` (2), `get-editor-collection`, `list-collections`, `list-editor-collections` e `take-party-action/index.combat` (2, REQ-182). São anteriores a esta etapa e não foram corrigidas.
- Typecheck, guarda do domínio e build sem erros. ESLint sem erros em `src`; os 118 restantes são de scripts `.cjs` e `.mjs` não alterados.
- O teste do alvo fixo falha quando a trava é retirada.
- O servidor no ar ainda era o 1.139. Os cenários não foram repetidos por `curl`. A revisão foi do próprio agente, sem o `spec-reviewer`.

## Ponte e retomada

Levar CONTRATO v1.143 e ROADMAP v1.108 ao frontend. Não gravar `targetPriority`, `area` ou `finisher` em conteúdo real até o frontend estar alinhado. A T-231 fecha com o `validado`.

Commit sugerido `feat/add enemy targeting and ability criteria (t-229 to t-231)`

## Retorno do frontend em 2026-12-23

Na T-327, os oito cenários passaram contra a API real, sem MSW. O cenário 4 foi por HTTP, porque a tela não envia outros perfis. Essa validação substitui o preparador e os `curl` previstos na T-231, que não foram feitos aqui. A escolha do alvo e da habilidade em combate continua coberta só pelos testes do backend.

FEAT-46 validada e T-231 concluída na SPEC-BACKEND v1.114 e no índice do devlog. CONTRATO v1.144 e ROADMAP v1.110 copiados integralmente do frontend, com SHA-256 idêntico em cada par. Sem mudança de formato ou código e sem nova execução de testes. `CONTRACT_VERSION` continua 1.143, porque só a situação da seção mudou.

O frontend já preserva `targetPriority`, `area` e `finisher`. A restrição de não gravá-los em conteúdo real acabou.

Commit sugerido `docs/close feat-46 after integrated validation (t-231)`
