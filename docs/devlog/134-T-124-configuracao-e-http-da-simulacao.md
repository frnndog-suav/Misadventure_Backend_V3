# 134 — T-124: configuração e HTTP da simulação de IA

- **ID** — T-124 · **Data** — 2026-11-30 · **Status** — concluída · **Spec** — v1.24 · **Contrato** — v1.29 (sem mudança)

## Objetivo
Expor a simulação da T-123 (REQ-196, REQ-197, REQ-200): quatro chaves novas no `LabConfig`, validação do pedido e `POST /lab/ai-simulations`.

## Decisões
- D-164: `RunAiSimulationUseCase` (domínio) recebe o corpo cru, lê a configuração vigente, valida com `parseAiSimulationRequest` e chama `SimulateAiCampaignsUseCase` com o teto e as metas. Validar no controller foi recusado (regra na infra).
- As chaves entram em `GAME_CONFIG_DEFAULTS`/`LIMITS` (`AI_SIMULATION_DEFAULTS`/`LIMITS`). O mapper do Drizzle já itera os padrões, então não há migração (D-162 conferida).
- O presenter devolve o relatório do domínio como está, porque o formato já é o do contrato.

## Arquivos
Novos: `enterprise/ai-simulation/parse-request.ts` (+ teste), `use-cases/run-ai-simulation/` (+ teste), `_errors/ai-simulation-invalid-error.ts`, `infra/http/controllers/run-ai-simulation/` (controller + e2e), `infra/http/presenters/ai-simulation-presenter/`.
Alterados: `game-config/defaults.ts` e `index.test.ts`, `infra/http/errors/domain-error-status.ts` (`AI_SIMULATION_INVALID` → 400), `infra/http/lab.module.ts`, `infra/http/lab.module.e2e-spec.ts` (rota com o laboratório desligado). Spec v1.24.

## Como verificar
Postgres no ar e, no PowerShell, `npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/run-ai-simulation src/infra/http/lab.module.e2e-spec.ts`. Com o backend no ar: `curl -X POST http://localhost:3333/lab/ai-simulations -H "Content-Type: application/json" -d '{"dimensionCardId":"fixture.test-dimension","aiCount":2,"runs":3,"seed":42}'`.

## Problemas
Nenhum novo. O vitest segue rodando só pelo PowerShell (ver devlog 133).

## Checks
Unitários 88/88 nos arquivos tocados. e2e 35/35 (simulação, laboratório desligado e config: get, update e reset). Typecheck, ESLint nos arquivos novos e domain-guard verdes.

## Ponte com o frontend
Sem mudança de contrato. A T-125 registra `implementado (BE)` e leva os dados reais ao frontend.

## Commit sugerido
`feat/lab ai simulation endpoint (t-124)`
