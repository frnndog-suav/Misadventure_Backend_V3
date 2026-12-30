# 341 — FEAT-60 — Lote 4: habilidades e janela de escolha

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.173 (REQ-371 a REQ-379, T-290 a T-295) · CONTRATO 1.207 · ROADMAP 1.178 · README B.39 · CONTEUDO-CLASSES 1.6

**Sem validação do frontend** (D-259): a validação dos lotes 3 a 9 é uma só, no fim.

## Objetivo

Efeitos do Arqueiro, do Punho Elemental, do Dracônico, do Trevoso, do Invocador, do Ocultista e do Elemental, com os textos e números aprovados pelo autor em 2026-12-30.

## Decisões

- Um gatilho só junta forma, elemento, etiqueta e vida da habilidade usada (D-261).
- Uma janela de escolha única, separada de `triggeredEffectChoice` (D-262).
- A especialização pode ter um efeito ativável, sem custo e com `limit` (D-263).

Definições que o texto aprovado não trazia, escritas no contrato: a Canalizada conta pela forma de liberação; o desconto não atinge o custo do Amplificar; a vida do Trevoso é a de depois do custo; recusar a janela do Elemental não gasta o uso; o Ocultista só aumenta reduções fixas, não percentuais.

## O que foi feito

| Tarefa | Resultado | Commit |
|---|---|---|
| — | Planejamento nos documentos | `docs/plan feat-60 lot 4 specialization effects` |
