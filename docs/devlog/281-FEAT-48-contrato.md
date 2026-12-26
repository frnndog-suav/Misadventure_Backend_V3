# 281 — FEAT-48 — Contrato do modo de jogo e tempo da partida

2026-12-26 · Concluída · SPEC-BACKEND v1.125 (sem mudança) · CONTRATO v1.159 · ROADMAP v1.126

## Objetivo

Revisar a proposta do frontend para a FEAT-48 (CONTRATO v1.158, README B.32) e responder. Só documentos, sem código.

## Decisões

- Seção `acordado`, sem mudança de formato. Aprovada pelo autor em 2026-12-26.
- Corrigido o texto: `PartySummary` ganha dois campos, não quatro.
- Esclarecimentos gravados no fim da seção FEAT-48 do contrato: ordem dos erros, limite de 60 s, marca ao abrir a sessão, tempo antigo nos recibos, recibos anteriores, nomes do catálogo e cenário 3.

Para o planejamento (ainda sem REQ nem D):

- `DrizzlePartiesRepository.save` sobe a `revision` a cada mudança de estado. O tempo e o `acknowledge` precisam de gravação própria, fora desse caminho.
- `findAll` não lê o histórico legado dos recibos, como faz `findById`. `completedDimensionCount` precisa dele para bater com `objectives.completedDimensions`.
- JSON malformado em `/parties/*` responde `PARTY_INVALID` no filtro de erros. `/parties/*/play-time` precisa de entrada própria.

## Arquivos

Alterados: `docs/README.md` (cópia do frontend, B.32), `docs/CONTRATO.md`, `docs/ROADMAP.md` e o índice do devlog.

## Como verificar

`git diff docs/CONTRATO.md docs/ROADMAP.md docs/README.md`

## Checks

Testes não rodados: nenhum código mudou.

## Ponte com o frontend

Levar CONTRATO v1.159 e ROADMAP v1.126. Libera T-343 a T-347 com MSW. Aqui, o próximo passo é planejar a FEAT-48 na SPEC-BACKEND.

## Commit sugerido

`docs/feat-48 contract agreed (contract v1.159)`
