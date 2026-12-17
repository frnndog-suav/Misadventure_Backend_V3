# 205 — T-198: operação Realinhar (FEAT-41)

2026-12-17 · Aguardando revisão · Spec 1.81 · Contrato 1.98 (FEAT-41 `implementado (BE)`) · 0,25 h

## Objetivo
Segunda e última tarefa do lado backend da FEAT-41. O lote do Ir ao Ferreiro ganha a operação `realign`: troca o modificador principal da cópia (uma vez por cópia). REQ-245, REQ-246, REQ-247, REQ-248.

## Decisões
- **Mesma mecânica do refino/encantar (D-132):** conferência inteira sem rolar, supondo sucesso das anteriores; execução em ordem; `skipped` quando uma falha anterior torna a operação impossível. Implementado como `case 'realign'` em `plan()`.
- **Ordem das recusas (CONTRATO FEAT-41):** `realignNotAvailable` (Oficina, antes do alvo) → `equipmentNotFound` → `equipmentBroken` → `notRealignable` → `refinementMaterialsMissing` → `alreadyRealigned` → `modifierIndexInvalid` → `materialsMissing` → `notEnoughGold`.
- **D20 sem bônus do Artífice**; limiar 0 não rola. Falha perde materiais e ouro e deixa o estado igual.
- **Projeção:** `realign` em `TServiceEquipment`; `null` na Oficina, não refinável, < 2 modificadores, sem materiais de refino ou já realinhado. Quebrado não zera.
- **Save:** resultado `realign` no schema do `lastBlacksmithVisit` (save v11, sem migração do Drizzle).

## Arquivos
- `src/domain/campaign/enterprise/party-action/index.ts` (tipo e parser, REQ-247)
- `src/domain/campaign/enterprise/blacksmith/index.ts` (plano, resultado, motivos, projeção)
- `src/infra/database/drizzle/mappers/drizzle-party-mapper.ts` (schema do resultado)
- Testes: `blacksmith/index.test.ts`, `party-action/visit-blacksmith.test.ts`, `controllers/take-party-action/index.realign.controller.e2e-spec.ts` (novo)
- Docs: SPEC 1.81, CONTRATO 1.98, ROADMAP 1.64.

## Como verificar
```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run src/domain/campaign/enterprise/blacksmith src/domain/campaign/enterprise/party-action
npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/take-party-action/index.realign
```
(Postgres de pé; `docker compose ps`.)

## Checks (2026-12-17)
| Check | Resultado |
|---|---|
| Guarda do domínio | OK |
| Tipos | OK |
| Build | OK |
| Unitários | 2524 passam; 6 falhas de conteúdo/pasta temporária que já falhavam antes (`src/infra/content`) |
| E2e | realign 6/6; blacksmith e workshop passam; `index.controller` 8 falhas já existentes (conteúdo `base.harbor-town`), idênticas sem as mudanças |
| Lint | só erros antigos, nenhum nos arquivos tocados |

## Problemas
- Com a flag `--pool=forks` o vitest dos e2e não acha o runner; sem ela funciona. Nos unitários o padrão falhou uma vez ("reading 'config'") e `--pool=forks` resolveu; depois o padrão voltou a funcionar.
- `npm run format` reformatou `content/123-123-123/equipment.json` (fora da tarefa); desfeito com `git checkout`.
- Testes do parser foram escritos depois do parser (já verdes de saída). Cenários validados nos e2e, não por `curl` (servidor é do autor).
- spec-reviewer não foi acionado; revisão feita pelo diff.

## Ponte com o frontend
AVISO DE FRONTEND — FEAT-41 emitido: levar CONTRATO v1.98 e ROADMAP v1.64; frontend valida contra o backend real.

Commit sugerido: `feat/feat-41 realign operation`
