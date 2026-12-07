# 177 — Correção das 17 falhas de teste preexistentes

- **Data** 2026-12-06 · **etapa fora das tarefas** · REQ-56, D-63, REQ-59/D-64, REQ-68/D-70, REQ-79/D-79, REQ-95/D-87, REQ-107, REQ-138, REQ-157/D-146 · SPEC v1.54 · CONTRATO v1.67 (sem alteração)
- **Origem** Seção "Verificação" do devlog [176](176-T-161-fim-do-combate-remove-duracoes-por-ataque.md): 17 falhas sem relação com a T-161.

## Objetivo
Descobrir a causa de cada falha, corrigir sem mudar o formato salvo nem o comportamento previsto na spec e deixar os testes afetados verdes.

## Decisões (do autor, 2026-12-06)
1. **Grupo 1 (16 falhas, saves v2–v6 no mapper):** o erro está na fixture do teste. A T-124 (`497bac5`) criou as chaves `aiSimulationMaxRuns`, `aiSimulationMaxRounds`, `aiTargetMaxKnockoutsPer100Rounds` e `aiTargetMaxRoundsToComplete`, e o `8329cab` fez o mapper tratá-las como pós-v6 (`AI_SIMULATION_LIMITS` em `optionalNumericConfigLimits`). O helper `removePostV6Config` não recebeu essas chaves, então os saves "legados" montados nos testes ainda as levavam, e o schema estrito v2–v6 recusava (`ZodError unrecognized_keys`). Correção: incluir `AI_SIMULATION_LIMITS` no helper. Alternativa recusada: exportar a lista do mapper, que mexe em produção e deixa o teste depender da implementação que ele confere.
2. **Grupo 2 (1 falha, REQ-56/D-63, "o ator é o membro da vez, não o host"):** regressão no código. A T-88 (`c7f6c69`, devlog 107) quis recusar ação HTTP "na vez de um ajudante", mas escreveu `!party.turn.memberId.equals(party.hostMemberId)`. Isso recusava também a vez de um 2º humano (`zoneActionUnavailable`), o que contraria D-63. Correção: recusar só quando o membro da vez é `aiHelper`. Em produção nada muda (D-28: um humano por grupo). Na simulação (D-163) todos os membros são ajudantes, então o bloqueio continua igual.

## Passos e comandos
```
npx vitest run src/infra/database/drizzle/mappers src/domain/campaign/application/use-cases/take-party-action/index.test.ts
git log --oneline -S aiSimulationMaxRuns
git log --oneline -S "party.turn.memberId.equals(party.hostMemberId)" -- src/domain/campaign/application/use-cases/take-party-action/index.ts
```
Para o grupo 2, um `console.log` temporário no teste mostrou a recusa `{ reason: 'zoneActionUnavailable' }` (removido com `git checkout`).

## Arquivos
- Alterado: `test/factories/remove-post-v6-config.ts` (+`AI_SIMULATION_LIMITS`).
- Alterado: `src/domain/campaign/application/use-cases/take-party-action/index.ts` (guarda de `executeHumanAction`: membro da vez `aiHelper`).
- Nenhum teste alterado (o `index.test.ts` só teve o fim de linha normalizado pelo Prettier depois do `git checkout`; sem diferença de conteúdo).

## Como verificar
```
npx vitest related --run test/factories/remove-post-v6-config.ts src/domain/campaign/application/use-cases/take-party-action/index.ts
```
Esperado: 19 arquivos e 340 testes verdes.

## Problemas
- `git checkout` e `git stash` reescreveram arquivos com CRLF (autocrlf), e o `format:check` acusou. Resolvido com `npx prettier --write` nos 3 arquivos.

## Checks
- `vitest related`: 19 arquivos, 340 testes, 0 falhas.
- `npm run typecheck`: sem erros.
- `node .claude/hooks/domain-guard.mjs --all`: OK.
- `npm run format:check`: todos os arquivos no estilo do Prettier.
- `npm run lint`: não rodado (os 119 erros preexistentes ficam fora do escopo; nenhum arquivo tocado está entre eles).

## Ponte com o frontend
Nenhuma. Contrato, README e ROADMAP sem alteração.

## Commit sugerido
`fix/legacy save fixtures and ai turn guard`
