# 133 — T-123: simulação de campanhas só de IA no domínio

- **ID** — T-123 · **Data** — 2026-11-30 · **Status** — concluída · **Spec** — v1.23 · **Contrato** — v1.29 (sem mudança)

## Objetivo
Rodar no domínio as campanhas só de IA da FEAT-24 (REQ-197 a REQ-199, D-160, D-161): preparação sem humano, avanço vez a vez até a primeira conclusão ou o teto de rodadas, contagem de nocautes por eventos e cálculo do relatório. Sem HTTP (T-124).

## Decisões
- Teto e metas entram como `settings` do caso de uso; as chaves da configuração e a validação das faixas ficam para a T-124 (escolha do autor, 2026-11-30).
- D-163 na spec: `Party.createAiSimulation` (sem humano, `hostMemberId` = id do grupo); flag `successorEnabled` no `TakePartyActionUseCase`; evento interno `MemberKnockedOut` em `respawn`; IDs por execução; repositório que recusa uso; falha da IA vira exceção (500); arredondamento em inteiros.
- `findStarterCards` e a lista de classes dos ajudantes saíram de `create-party` para `list-helper-classes.ts`, usados pelos dois casos de uso.

## Arquivos
Novos: `src/domain/campaign/enterprise/ai-simulation/` (cálculo puro + testes), `src/domain/campaign/application/use-cases/simulate-ai-campaigns/` (caso de uso + testes), `src/domain/campaign/application/use-cases/list-helper-classes.ts`.
Alterados: `entities/party/index.ts` (`assemble`, `createAiSimulation`, `MemberKnockedOut`), `events/party-events/index.ts`, `take-party-action/index.ts` (`successorEnabled`), `create-party/index.ts`, `party/knockout.test.ts` (testes do evento), `party/activate.test.ts` (lista de eventos ganhou `MemberKnockedOut`). Spec v1.23 (D-163; T-121 e T-123 `[x]`).

## Como verificar
PowerShell: `npx vitest run src/domain/campaign/enterprise/ai-simulation src/domain/campaign/application/use-cases/simulate-ai-campaigns src/domain/campaign/enterprise/entities/party/knockout.test.ts`.

## Problemas
- No Git Bash (`cd /d/...`) o vitest falha em todo arquivo (`reading 'config'` / "failed to find the current suite"); no PowerShell roda normal. Provável duplicação de módulos pelo caminho com `/d/`.
- Falha pré-existente, fora do escopo: `take-party-action/index.test.ts` › "REQ-56 (D-63): o ator é o membro da vez, não o host" (falha também sem as mudanças desta tarefa).
- Lint com 75 erros pré-existentes (`test/prepare-feat-*.cjs`, `ai-turn/index.ts`); nenhum nos arquivos desta tarefa.
- `npm run format` reformatou 6 arquivos alheios; desfeitos.

## Checks
Unitários 1924/1925 (só a falha pré-existente), typecheck, build, format:check e domain-guard verdes. Revisão do spec-reviewer: aprovada, sem bloqueantes.

## Ponte com o frontend
Nada a levar: sem mudança de contrato. A FEAT-24 segue na T-124.

## Commit sugerido
`feat/ai campaign simulation in domain (t-123)`
