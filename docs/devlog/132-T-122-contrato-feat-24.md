# 132 — T-122: contrato da FEAT-24 (métricas da IA no laboratório)

- **ID** — T-122 · **Data** — 2026-11-29 (contrato); registro escrito em 2026-11-30 · **Status** — concluída · **Spec** — v1.22 · **Contrato** — v1.28 (`proposto (BE)`) → v1.29 (`acordado`)

## Objetivo
Propor pelo backend a seção FEAT-24 do `docs/CONTRATO.md` (REQ-196 a REQ-200) e deixá-la `acordado` antes de qualquer código (Constituição 8). Tarefa só de documentos.

## Decisões (SPEC-BACKEND, FEAT-24)
- Métricas por **simulação no laboratório**, nocautes por **100 rodadas-membro** e execução **síncrona com tetos** (D-159 a D-162; escolhas do autor de 2026-11-29).
- `aiSimulationMaxRuns` (20, 1–100), `aiSimulationMaxRounds` (200, 1–1000), `aiTargetMaxKnockoutsPer100Rounds` (10, 0–100), `aiTargetMaxRoundsToComplete` (60, 1–1000): chaves novas de `LabConfig`; só valem para a simulação, campanhas não as fotografam.
- `POST /lab/ai-simulations` com `AiSimulationRequest` (`dimensionCardId`, `aiCount`, `runs`, `seed`) → `AiSimulationReport` (`runs[]`, `summary`, `targets`). A execução i usa `seed + i`. Nada é gravado; laboratório desligado → `404 NOT_FOUND`.
- Código novo `AI_SIMULATION_INVALID` com `details.fields` (`invalidBody`, `unknownKey`, `required`, `notString`, `notInteger`, `outOfRange`). Dimensão inexistente → `CARD_NOT_FOUND`; falha de preparação → `DIMENSION_INVALID`.
- Arredondamento: meio para cima, 2 casas. O frontend não recalcula.
- v1.29: sem mudança de formato; a T-125 passa a medir o tempo de resposta com os padrões e com os máximos (100 execuções × 1000 rodadas, 6 IAs) contra os timeouts do cliente e da infraestrutura.

## Passos e comandos
Nenhum comando de instalação. Edição de `docs/CONTRATO.md` (seção FEAT-24, tipos, cenários, código de erro em §4), `docs/ROADMAP.md` e `docs/SPEC-BACKEND.md` (T-122 `[x]`, histórico 1.22). Commits: `576a26b docs/propose feat-24 contract`, `f079c0b docs/agree feat-24 contract`, `41e26ad docs/sync contract v1.29 and roadmap`, `8382e25 docs/feat-24 frontend ready with msw`.

## Arquivos
Alterados: `docs/CONTRATO.md`, `docs/ROADMAP.md`, `docs/SPEC-BACKEND.md`. Nenhum arquivo de código.

## Como verificar
`grep -n "FEAT-24 — Métricas" docs/CONTRATO.md` mostra a seção com o status `acordado`; `grep -n "T-122" docs/SPEC-BACKEND.md` mostra `[x]`.

## Problemas
A entrada de devlog não foi criada na época do fechamento; foi registrada depois, ao reinvocar `/tarefa T-122`.

## Checks
Só documentos: nenhum teste, build ou lint a rodar.

## Ponte com o frontend
CONTRATO v1.28 levado para revisão e v1.29 devolvido como `acordado`. O frontend já sinalizou a FEAT-24 pronta com MSW (commit `8382e25`). Nada novo a levar agora; a validação com API real vem na T-125.

## Commit sugerido
`docs/record t-122 devlog`
