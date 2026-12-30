# 342 — FEAT-60 — Lote 5: zonas e ações

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.176 (REQ-380 a REQ-386, T-296 a T-300) · CONTRATO 1.210 · ROADMAP 1.181 · README B.39 · CONTEUDO-CLASSES 1.7

**Sem validação do frontend** (D-259): a validação dos lotes 3 a 9 é uma só, no fim.

## Objetivo

Efeitos de Rastreador, Metamorfo, Xamã, Guardião, Trovador e Explorador, com os textos e números aprovados pelo autor em 2026-12-30.

## O que foi feito

| Tarefa | Resultado | Commit |
|---|---|---|
| — | Planejamento nos documentos | `docs/plan feat-60 lot 5 specialization effects` |
| T-296 | Condição de zona nos passivos | `feat/apply zone conditions to passives (t-296 feat-60)` |
| T-297 e T-298 | Momentos de zona, efeitos ao entrar e duração `untilCombatOrTurnEnd` | `feat/resolve zone moments and entry effects (t-297 t-298 feat-60)` |
| T-299 | Regras por fonte, catálogo de efeitos v1.7, guia de cartas e conteúdo pendente | `feat/add lot 5 effect rules and pending content (t-299 feat-60)` |
| T-300 | E2E dos cenários, 18 campanhas no preparador, `client.http` e contrato 1.210 | `feat/deliver feat-60 lot 5 (t-300 feat-60)` |

A T-297 e a T-298 saíram num commit só: usam a mesma função e os mesmos arquivos.

## Decisões

- A condição de zona usa um formato que a coleção já tinha, sem ação (D-264). Por isso 16 equipamentos da `123-123-123` passam a valer como está escrito neles.
- Entrar na zona é terminar um Movimentar nela (D-265).
- Definições que o texto aprovado não trazia: o bônus do Rastreador é um status visível desde o Movimentar e se renova sem somar; o Vigor do Trovador vai só para quem está de pé.

## Campanhas de teste

`node test/prepare-feat-60.cjs lote-5` cria 18 campanhas. O preparador troca as zonas do mapa para pôr a do cenário ao lado da cidade. A zona que fere quem entra e a arma Espiritual ainda não existem na coleção: o E2E usa as de teste, e os ids reais entram com o lote 9.

## Checks

- Unitários do contexto: 237 arquivos, 3.482 testes verdes. Regressão da simulação da IA: 4 verdes, 1 pulado.
- E2e do tema: 56 arquivos, 510 testes verdes.
- Tipos, build, guarda do domínio e ESLint dos arquivos do lote: limpos.
- Sem revisão independente e **sem validação do frontend** (D-259).
