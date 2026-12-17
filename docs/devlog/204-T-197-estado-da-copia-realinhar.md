# 204 — T-197: estado da cópia e bônus do refino (FEAT-41)

2026-12-17 · Aguardando revisão · Spec 1.80 · Contrato 1.97 (FEAT-41 `acordado`) · 1,75 h

## Objetivo
Primeira tarefa da FEAT-41 (Realinhar). O modificador principal passa a ser da cópia: `EquipmentState.primaryModifierIndex` e `realigned`. O refino soma no principal da cópia sobre o |valor base|. O laboratório ganha as chaves do Realinhar. REQ-243, REQ-244, REQ-249, D-198, D-199.

## Decisões
- **Campos opcionais também no domínio (D-198):** em `TEquipmentState` os dois campos são opcionais e só existem fora do padrão (`realignFields` em `equipment-state/index.ts`). `DEFAULT_EQUIPMENT_STATE` não muda.
  - Vantagem: saves e testes anteriores ficam intactos, e o cofre continua empilhando só as cópias padrão via `copySlot`/`isDefaultEquipmentState`.
  - Desvantagem: o código lê "ausente" como `0`/`false`. A alternativa, campos obrigatórios, obrigaria a mexer em dezenas de testes e factories.
  - O presenter sempre preenche os dois campos.
- **Fórmula (D-199):** `value + |value| × N × refineBonusPercent / 100` no índice da cópia. Índice fora da carta ou negativo usa o 0. Equipamento já salvo com principal negativo passa a ter a penalidade reduzida (README B.27, AB2).
- **Save:** campos `.optional()` no `equipmentStateSchema` do mapper. Sem nova versão e sem migração do Drizzle.
- **Laboratório:** `realignGold` e `realignThreshold` entram em `BLACKSMITH_DEFAULTS`/`BLACKSMITH_LIMITS`. Como são chaves numéricas opcionais no mapper, os snapshots antigos recebem os padrões.

## Arquivos
- Domínio: `src/domain/campaign/enterprise/equipment-state/index.ts`, `src/domain/lab/enterprise/value-objects/game-config/defaults.ts`.
- Infra: `src/infra/database/drizzle/mappers/drizzle-party-mapper.ts`, `src/infra/http/presenters/party-presenter/index.ts`.
- Testes novos (REQ-243/244/249): `equipment-state/index.test.ts`, `effective-modifiers/index.test.ts`, `entities/party/equipment-state.test.ts` (cofre e equipar/desequipar), `drizzle-party-mapper.test.ts`, `lab-config-presenter/blacksmith-config.test.ts`, `party-presenter/equipment-state.test.ts`.
- Expectativas atualizadas para o padrão do CONTRATO v1.97 (com os dois campos): `party-presenter/equipment-state.test.ts` e e2e `take-party-action/index.{blacksmith,workshop,prepare,mount-space}.controller.e2e-spec.ts`.

## Como verificar
```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- src/domain/campaign/enterprise/equipment-state src/domain/campaign/enterprise/effective-modifiers src/domain/campaign/enterprise/entities/party/equipment-state.test.ts src/infra/database/drizzle/mappers src/infra/http/presenters
npm run test:e2e -- src/infra/http/controllers/take-party-action/index.blacksmith src/infra/http/controllers/take-party-action/index.workshop src/infra/http/controllers/take-party-action/index.prepare src/infra/http/controllers/take-party-action/index.mount src/infra/http/controllers/update-lab-config src/infra/http/controllers/reset-lab-config src/infra/database
```

## Checks (2026-12-17)
| Check | Resultado |
|---|---|
| Guarda do domínio | OK |
| Tipos | OK |
| Formatação | OK |
| Build | OK |
| Lint | 119 erros, iguais aos de antes da mudança; nenhum nos arquivos tocados |
| Unitários | 2511 passam; 6 falhas de conteúdo e pasta temporária que já falhavam antes |
| E2e afetados | 79/79 em 14 arquivos |

## Problemas
- A implementação veio antes dos testes. Para conferir o "red", desfiz a implementação por um instante: 7 dos testes novos falharam pelo motivo certo.
- `npm run format` reformatou `content/123-123-123/equipment.json`, que não é da tarefa. Desfeito com `git checkout`.
- O spec-reviewer aprovou com ressalvas. Aplicado: índice negativo cai para 0. Ficam para depois: testes de transferência, negociação, recompensa e inventário da montaria (os caminhos usam `copySlot`/`withWornState`), snapshot antigo de config e `modifierBreakdown` realinhado.

## Ponte com o frontend
Nenhum aviso agora. A FEAT-41 fecha o lado backend na T-198.

Commit sugerido: `feat/feat-41 copy primary modifier and realign config`
