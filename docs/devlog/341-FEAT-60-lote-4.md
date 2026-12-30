# 341 — FEAT-60 — Lote 4: habilidades e janela de escolha

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.174 (REQ-371 a REQ-379, T-290 a T-295) · CONTRATO 1.208 · ROADMAP 1.179 · README B.39 · CONTEUDO-CLASSES 1.6

**Sem validação do frontend** (D-259): a validação dos lotes 3 a 9 é uma só, no fim.

## Objetivo

Efeitos do Arqueiro, do Punho Elemental, do Dracônico, do Trevoso, do Invocador, do Ocultista e do Elemental, com os textos e números aprovados pelo autor em 2026-12-30.

## O que foi feito

| Tarefa | Resultado | Commit |
|---|---|---|
| — | Planejamento nos documentos | `docs/plan feat-60 lot 4 specialization effects` |
| T-290 | Condição `whileUsingAbility`, desconto de Vigor e menos cargas | `feat/add ability based specialization bonuses (t-290 feat-60)` |
| T-291 | `gainBaseHealth` como passivo da especialização | `feat/add specialization base health (t-291 feat-60)` |
| T-292 | `enemyDebuffBoost` nos status aplicados em inimigos | `feat/add stronger enemy debuffs (t-292 feat-60)` |
| T-293 | Janela de escolha única e efeito ativável do Elemental; o ajudante responde na hora | `feat/add effect choice window and elemental (t-293 feat-60)` |
| T-294 | Regras por fonte, catálogo de efeitos v1.6, guia de cartas e conteúdo pendente | `feat/add lot 4 effect rules and pending content (t-294 feat-60)` |
| T-295 | E2E dos cenários, 15 campanhas no preparador, `client.http` e contrato 1.208 | `feat/deliver feat-60 lot 4 (t-295 feat-60)` |

## Decisões

- Um gatilho só junta forma, elemento, etiqueta e vida da habilidade usada (D-261).
- Uma janela de escolha única, separada de `triggeredEffectChoice` (D-262).
- A especialização pode ter um efeito ativável, sem custo e com `limit` (D-263).
- **Encantamento não é especialização:** as regras de efeito tratavam os dois como iguais. Agora o encantamento tem tipo próprio e recusa o que é só de especialização.
- **Ajudante Elemental:** a nota do efeito é a do melhor golpe pronto com o bônus de vantagem. Se nenhum elemento tem vantagem, ele não usa.

Definições que o texto aprovado não trazia, escritas no contrato: a Canalizada conta pela forma de liberação; o desconto não atinge o custo do Amplificar; a vida do Trevoso é a de depois do custo; recusar a janela do Elemental não gasta o uso; o Ocultista só aumenta reduções fixas, não percentuais.

## Campanhas de teste

`node test/prepare-feat-60.cjs lote-4` cria 15 campanhas. Seis armas delas ainda não existem na coleção (Projétil, garra elemental, Dracônica com dano, Obscura, Canalizada e maldição). O E2E usa uma arma de teste; os ids reais entram no preparador com o lote 9.

## Checks

- Unitários do contexto: 246 arquivos, 3.526 testes verdes. Regressão da simulação da IA: 4 verdes, 1 pulado.
- E2e do tema: 56 arquivos, 525 testes. Na rodada completa, 3 falharam: `POST /parties` sem o campo novo na resposta esperada (corrigido) e dois arquivos editados durante a rodada. Os três passaram ao repetir.
- Tipos, build, guarda do domínio e ESLint dos arquivos do lote: limpos.
- Sem revisão independente e **sem validação do frontend** (D-259).
