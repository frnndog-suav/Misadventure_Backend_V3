# T-228 — Critérios extras dos inimigos e proposta da FEAT-46

2026-12-23 · Concluída · SPEC-BACKEND v1.112 · CONTRATO v1.141 · Horas 0 (auto, 11:11–11:16)

## Objetivo e decisões

O autor aprovou README B.30 (b) e a proposta de contrato da FEAT-46 (REQ-287 a REQ-289). A tabela da 19.6 segue como padrão. Decisões do autor, com os contras, em D-226:

- `knockoutChance` estima só o ataque básico. O alvo vem antes da habilidade, e `finisher` depende dele; estimar com a habilidade criaria um círculo.
- `highestThreat` mede o ataque básico do jogador contra o inimigo que escolhe.
- `healer` exige habilidade pronta, sem conferir o custo, para não denunciar a mão.
- Fora do escopo: `abilityPriority` da carta continua aceitando lista vazia (o inimigo nunca usa habilidade) ou repetida.

## Passos e arquivos

Atualizados docs/README.md (revisão, 19.6 e B.30 b), docs/CONTRATO.md (§2, §3 e §5), docs/SPEC-BACKEND.md (FEAT-46, D-226, histórico), docs/devlog/README.md e docs/devlog/tempo.html. Sem código. `src/infra/http/contract-version.ts` fica em 1.139: guarda a versão implementada, e a proposta não muda isso.

## Verificação

```bash
cd /d/Github/Misadventure_Backend_V3
git diff --check
```

Sem erros de espaços. Mensagens e motivos conferidos contra `content-messages.ts` e a validação de `enemyAbilityPriorities`. Testes de execução ficam para T-229 e T-230.

## Ponte e retomada

Levar README e CONTRATO v1.141 ao frontend. T-228 continua `[ ]` até a seção voltar `acordado`. Depois, T-229 com autorização. O ROADMAP (linha da FEAT-46, ainda "a aprovar") é atualizado no acordo, como na T-225.

Commit sugerido `docs/propose feat-46 enemy targeting criteria (t-228)`

## Revisão 2026-12-23

O frontend devolveu a FEAT-46 `acordado` (CONTRATO v1.142, ROADMAP v1.107), sem mudança de formato nem de cenários. T-228 concluída.
