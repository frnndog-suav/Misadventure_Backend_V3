# 333 — FEAT-60 — Planejamento do lote 2 das especializações

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.162 · CONTRATO 1.199 · ROADMAP 1.171 · README B.39 · só documentação

## Objetivo

Definir os efeitos do Necromante, do Elementalista, do Exorcista, do Mestre das Sombras e do Celestial (REQ-354 a REQ-361, T-279 a T-283).

## Levantamento

O lote se chamava "Só ligar", mas o motor não cobria os textos:

- `onEngageEnemyType` só age para quem inicia o combate e vale contra todos os inimigos.
- `fleeTargetModifier` e `elementalAdvantageOverride` só são lidos dos status, nunca de um passivo.
- `onElementAbilityUsed` dispara mesmo quando a habilidade erra ou não causa dano.

## Decisões

- O autor aprovou os cinco textos e números e a ampliação do motor, com dois gatilhos novos (D-253).
- O bônus por tipo do alvo fica fora da ficha (D-254).
- Fuga e vantagem elemental passam a ser lidas também de passivos (D-255).

## Ponto de atenção

Três equipamentos da `123-123-123` já trazem `fleeTargetModifier` passivo, hoje sem ação, em `content/123-123-123/equipment.json` (perto das linhas 2400, 5473 e 5608). O texto diz que o valor de fuga **aumenta** (+3, +3 e +2), o que dificulta a fuga, mas a marca é `buff`. Com a T-280, passam a valer como escritos. Se a intenção era facilitar, falta o autor pedir a troca do sinal e do texto.

## Verificação

Conferência documental. Nenhum código, conteúdo ou teste mudou.

## Ponte com o frontend

Aditivo do lote 2 `proposto (BE)`. O código espera o `acordado`; o conteúdo espera o aviso de que o cliente aceita os gatilhos novos.

Commit: `docs/plan feat-60 lot 2 specialization effects`
