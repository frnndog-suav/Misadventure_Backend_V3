# 140 — T-128: Composição dos modificadores no domínio

- **ID** — T-128 · **Data** — 2026-12-01 · **Status** — aguardando revisão · **Contrato** — v1.36 (sem mudança) · **Spec** — v1.31 → v1.32

## Objetivo
Planejar a FEAT-34 (spec v1.31: REQ-201 a REQ-205, D-166, T-128 a T-132, aprovada pelo autor em 2026-12-01) e implementar a T-128: as parcelas de `modifierBreakdown` (REQ-204) saem do mesmo cálculo de `effectiveModifiers` (REQ-205, D-166 c).

## Decisões
- D-166 (c): função interna `compose()` em `src/domain/campaign/enterprise/effective-modifiers/index.ts` acumula fixos (centésimos) e percentuais por origem; `effectiveModifiers` usa só os totais (sem montar parcelas, caminho quente da simulação) e `modifierBreakdown` usa as origens com rótulo.
- Equipamentos ordenados por `EQUIPMENT_SLOTS` só na composição; o valor final não depende da ordem (somas inteiras).
- Parcela interna "Poder" (`combat.power`, REQ-102) existe só na resolução do ataque; `modifierBreakdown` descarta `power` (revisão do spec-reviewer), porque o rótulo não está no CONTRATO.
- D-166 (b) rótulo da base por `hasPlayerClass`; (d) `statusSourceName` resolve o nome da carta de origem, sem nome → `sourceCardId`.

## Arquivos
- `docs/SPEC-BACKEND.md` (v1.31 planejamento; v1.32 T-128 `[x]`, nota em D-166 c).
- `src/domain/campaign/enterprise/effective-modifiers/index.ts` (refatorado; `modifierBreakdown`, `TModifierComponent`, `TModifierBreakdownInput`).
- `src/domain/campaign/enterprise/effective-modifiers/modifier-breakdown.test.ts` (novo, 13 testes).

## Como verificar
```
npx vitest run src/domain/campaign/enterprise/effective-modifiers src/infra/http/ai-simulation-regression.test.ts
npx vitest related --run src/domain/campaign/enterprise/effective-modifiers/index.ts
npm run typecheck
node .claude/hooks/domain-guard.mjs --all
```

## Checks (2026-12-01)
- effective-modifiers + regressão da simulação: 31 passando (relatórios congelados idênticos).
- `vitest related`: 1052 passando, 17 falhando — **as mesmas 17 já falham sem esta mudança** (conferido com `git stash`): 15 em `drizzle-party-mapper.test.ts` e 1 em `drizzle-party-mapper.mount.test.ts` (ZodError: chaves `aiSimulation*`/`aiTarget*` não reconhecidas no `config` de saves antigos) e 1 em `take-party-action/index.test.ts` (REQ-56, zona esperada `fixture.old-mine`).
- typecheck, domain-guard, eslint dos arquivos tocados, format:check e build: OK. `npm run lint` geral tem 75 erros anteriores (ex.: `structuredClone` `no-undef`), nenhum nos arquivos tocados.
- spec-reviewer: aprovado sem bloqueantes.

## Ponte com o frontend
Nenhuma nesta etapa (contrato v1.36 já `acordado`; `modifierBreakdown` só aparece no HTTP na T-131).

## Commit sugerido
`feat/modifier breakdown in domain`
