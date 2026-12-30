# 343 — FEAT-60 — Lote 6: recursos e serviços

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.178 (REQ-387 a REQ-396, T-301 a T-306) · CONTRATO 1.212 · ROADMAP 1.183 · README B.39 · CONTEUDO-CLASSES 1.8

**Sem validação do frontend** (D-259): a validação dos lotes 3 a 9 é uma só, no fim.

## Objetivo

Efeitos de Sacerdote, Farmacêutico, Bombardeiro, Naturalista, Construtor, Inventor, Engenhoqueiro e Ladrão, com os textos e números aprovados pelo autor em 2026-12-30.

## O que foi feito

| Tarefa | Resultado | Commit |
|---|---|---|
| — | Planejamento nos documentos | `docs/plan feat-60 lot 6 specialization effects` |
| T-301 | Cura e consumíveis aumentados na fonte | `feat/boost healing and consumable effects (t-301 feat-60)` |
| T-302 | Consumível do Farmacêutico em aliado | `feat/use consumables on allies (t-302 feat-60)` |
| T-303 | Construtor, Inventor e Ladrão | `feat/add builder inventor and thief effects (t-303 feat-60)` |
| T-304 | Vasculhar sem ponto de ação e carta extra | `feat/add free and extra scavenge effects (t-304 feat-60)` |
| T-305 | Regras por fonte, catálogo, guia de cartas e conteúdo pendente | `feat/add lot 6 effect rules and pending content (t-305 feat-60)` |
| T-306 | E2E dos cenários, 20 campanhas no preparador, `client.http` e contrato 1.212 | `feat/deliver feat-60 lot 6 (t-306 feat-60)` |

## Decisões

- O efeito é aumentado antes de resolver (D-266), o limite por vez mora na vez (D-267) e quatro formatos são só de especialização (D-268).
- Definições que o texto aprovado não trazia: o que conta como cura (AM19); a carta extra é a do topo do deck da zona (AM20); os 50% do Farmacêutico valem para cura, Vigor e modificadores; o desconto do Ladrão vale em toda compra do mercado, com serviços e Estábulo; armadura ou escudo são os slots cabeça, torso, pernas, pés e escudo.

## Campanhas de teste

`node test/prepare-feat-60.cjs lote-6` cria 20 campanhas. O item que causa dano ainda não existe na coleção: o E2E usa o de teste, e o id real entra com o lote 9.

## Problemas

- Um ajudante da IA ferido recusa o convite de combate: o preparador fere o aliado depois do início.
- O teste do efeito ativável com pagamento de mão não esperava `allyTargetIds`: corrigido na entrega.
- O cenário 9 do lote 3 passou de 5 segundos em duas rodadas com a máquina ocupada (cria várias campanhas): o arquivo ganhou limite de 20 segundos.

## Checks

- Unitários do contexto: 226 arquivos, 3.459 testes verdes. Regressão da simulação da IA: verde.
- E2e do tema: 56 arquivos, 520 testes verdes.
- Tipos, build, guarda do domínio e ESLint dos arquivos do lote: limpos.
- Sem revisão independente e **sem validação do frontend** (D-259).
