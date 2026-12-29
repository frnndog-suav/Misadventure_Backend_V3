# 317 — T-259 e T-260 — Prévia do Reforço em grupo e id do Ferreiro Arcano

2026-12-29 · aguardando revisão · SPEC-BACKEND v1.149 · CONTRATO v1.185 · ROADMAP v1.158 · Horas 0 (auto, 18:43–19:30)

## Objetivo

Receber o aceite do frontend (CONTRATO v1.185, ROADMAP v1.158) e corrigir os dois defeitos achados no devlog 316.

## Contrato

Os documentos recebidos só mudam as situações para `acordado` e trazem dois esclarecimentos. Os dois foram conferidos no código e aceitos:

- **FEAT-56:** `available` só é `true` quando a Técnica seria aceita. A disponibilidade já sai do mesmo cálculo da ação (D-240 a). Ao planejar a FEAT-56, cobrir também a sessão encerrada: hoje `techniqueStateBlock` não olha `idle`, e `available` pode sair `true` sem sessão.
- **FEAT-59:** o efeito fica fora de `enemies[].statuses` e não é removível. As passivas de inimigo já são calculadas na hora, sem gravar status.

## Correções

- **T-259 (REQ-327).** Em grupo, o turno do humano é projetado como decisão pendente de tipo `turn`, e a prévia recusava qualquer decisão. Agora só recusa as de outro tipo (`combatDecisionPending`). Com `turn`, confere `combatId` e `turnId` (`combatDecisionExpired`), como o ataque.
- **T-260 (D-242).** O id da regra passou de `arcaneSmith` para `arcane-smith`, o do conteúdo. Um teste compara a constante com `content/base/class.json`. Sete saves usam o id antigo, todos "T-73 — ferreiro-arcano", de validação da FEAT-17: deixam de ter o encantamento extra, como previsto na D-242. Não foram alterados.

## Arquivos

- Criado: esta entrada.
- Alterados: `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-BACKEND.md`, `docs/devlog/README.md`, `docs/devlog/tempo.html`, `src/domain/campaign/application/use-cases/take-party-action/index.ts`, `src/domain/campaign/enterprise/blacksmith/index.ts` e o teste, `src/infra/content/default-class-content.test.ts`, `src/infra/http/controllers/take-party-action/index.combat-transitions.controller.e2e-spec.ts`, `test/prepare-feat-17.cjs`.

## Como verificar

Com a API no ar e o grupo "Batatinha" no mesmo turno:

```bash
curl -s -X POST http://localhost:3333/parties/b7b50ed5-d735-40eb-b347-0f5ee1073452/combat/attack-boost-preview -H "Content-Type: application/json" -d '{"combatId":"c5d9a86d-e3ef-499d-8977-4e4c6f2b099a","turnId":"c5d9a86d-e3ef-499d-8977-4e4c6f2b099a:turn:4:0","boostCopyIds":["hand-3"]}'
```

Resposta obtida: `200` com `bonusPercent: 20`, `attack: 6`, `boostedAttack: 7`. Antes, `409` `combatDecisionPending`. Com `"turnId":"old"`: `409` `combatDecisionExpired` (coberto pelo e2e).

## Problemas

- O Vitest falhou duas vezes no Git Bash com "failed to find the runner"; no PowerShell, a partir de `D:\`, rodou.

## Checks

- Unitários afetados: 484 passando (20 arquivos). E2E afetados: 47 passando (combate, transições, ferreiro, oficina e encantamento de habilidade).
- Tipos, build e guarda do domínio: sem erros.
- Lint: sem erros nos arquivos alterados. O comando completo acusa 118 erros antigos em `docs/devlog/fixtures` e `test/prepare-*.cjs`.
- Formatação: 5 arquivos antigos fora do padrão, nenhum desta etapa.
- Revisão do diff contra a spec e o contrato feita por quem implementou, sem revisor separado.

## Ponte com o frontend

CONTRATO e ROADMAP sem mudança de versão aqui. `/health` continua em 1.181: nenhuma FEAT nova foi implementada.

## Commits

`docs/accept feat-56 to feat-59 contract`, `fix/attack boost preview in groups (t-259)` e `fix/arcane smith specialization id (t-260)`
