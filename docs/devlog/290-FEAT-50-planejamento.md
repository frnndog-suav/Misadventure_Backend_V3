# 290 — FEAT-50 — Planejamento do combate por turnos visíveis

2026-12-28 · Aguardando revisão · SPEC-BACKEND v1.135 · CONTRATO v1.169 · ROADMAP v1.137

## Objetivo

Planejar o lado do backend da FEAT-50 (CONTRATO v1.168, README B.33) e esclarecer o contrato antes do código. Só documentos.

## Decisões

- REQ-308 a REQ-316, D-232 a D-236 e T-246 a T-253, aprovados pelo autor.
- D-232: o save sem `maxCombatCycles` gravado lê 20, porque o padrão novo (40) contrariaria a AG1.
- D-233: opções disponíveis e indisponíveis saem da mesma avaliação. Habilidade de classe não cumprida aparece com o motivo.
- D-234: a vida é comparada antes e depois de cada custo e efeito; `targetHealth` do golpe deixa de incluir a cura de um gatilho.
- D-235: a IA não dá valor a revelar, porque já decide com os dados completos.
- D-236: avatar usado por ajudante conta como em uso no Editor.
- Contrato v1.169: esclarecimentos sobre `targetIds`, saldo por efeito, `targetHealth` e revelação repetida, sem mudança de tipos.

## Arquivos

- Criado: esta entrada.
- Alterados: `docs/SPEC-BACKEND.md`, `docs/CONTRATO.md`, `docs/ROADMAP.md`, índice do devlog e `tempo.html`.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
git diff docs/SPEC-BACKEND.md docs/CONTRATO.md docs/ROADMAP.md
```

## Checks

Testes não rodados: nenhum código mudou. `CONTRACT_VERSION` continua 1.164, a versão implementada.

## Ponte com o frontend

Levar CONTRATO v1.169 e ROADMAP v1.137. O backend local só sobe com o código da FEAT-50 depois da T-364 do frontend. Aqui, a próxima é a T-246, com autorização do autor.

## Commit sugerido

`docs/plan feat-50 visible combat turns (contract v1.169)`
