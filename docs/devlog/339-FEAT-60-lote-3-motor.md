# 339 — FEAT-60 — Lote 3 no motor e no Editor

2026-12-30 · aguardando revisão · SPEC-BACKEND 1.171 (T-284 a T-289) · CONTRATO 1.206 · ROADMAP 1.177

**Sem validação do frontend** (D-259): a validação dos lotes 3 a 9 é uma só, no fim.

## Objetivo

Fazer o motor executar os sete efeitos do lote 3 (REQ-362 a REQ-370).

## O que foi feito

| Tarefa | Resultado | Commit |
|---|---|---|
| T-284 | Condições de mão e de inventário nos passivos; Menestrel pela aura que já existia | `feat/add hand and inventory conditions to passives (t-284 feat-60)` |
| T-285 | Condições `whileTargetHealthPercent` e `whileFirstStrike`; registro de quem já atacou e já agiu | `feat/add target health and first strike conditions (t-285 feat-60)` |
| T-286 | `extraAttack` passivo, condição `whileSlotEmpty` e gatilho `onLifeCostPaid`; a IA simula todos os golpes | `feat/add passive extra attack and life cost trigger (t-286 feat-60)` |
| T-287 | `enemyAuraFlat`: redução em todos os inimigos, refeita quando o dono cai, foge ou volta | `feat/add enemy modifier reduction aura (t-287 feat-60)` |
| T-288 | Regras por fonte no Editor e na importação, catálogo de efeitos v1.5 e guia de cartas; conteúdo pronto e fora de `content/` | `feat/add lot 3 effect rules and pending content (t-288 feat-60)` |
| T-289 | E2E dos dez cenários, campanhas do lote no preparador, `client.http` e contrato 1.206 | `feat/deliver feat-60 lot 3 (t-289 feat-60)` |

## Decisões

- **Mão e inventário só condicionam modificadores e auras.** Em outras ativações, como a fuga, o conteúdo continua aceito e sem ação, como diz o contrato.
- **Montaria:** conta a mão e o inventário do jogador, nunca o inventário dela. `whileAttributeInHand` continua sem ação na montaria.
- **Primeiro ataque:** o combate guarda uma lista só (`struck`), com os jogadores que já atacaram e os inimigos que já agiram. É opcional no `jsonb`; sem ela, o combate conta como primeiro ataque já feito (D-257).
- **Área é um ataque só:** todos os alvos que ainda não agiram recebem o bônus do Assassino.
- **"Maior ameaça"** (README B.30 b) conta a vida do inimigo, mas não o primeiro ataque: ele escolhe o alvo quando age.
- **Slot vazio** olha o que está equipado, não o que funciona: arma quebrada ou sem o Pico ainda ocupa o slot.
- **Ataques do turno** são fixados quando o turno começa. Mudança de condição no meio do turno vale a partir do próximo.
- **Custo com vida** gera um aviso por uso, mesmo que a habilidade, o efeito dela e o Amplificar cobrem vida juntos.
- **Simulação da IA** conta os ataques básicos que faltam no turno, ou os do próximo turno.
- **Redução nos inimigos** fica gravada no combate (`enemyAura`, opcional no `jsonb`) e entra na conta de `effectiveModifiers`, sem virar status. É refeita ao fim de cada passo do combate, com quem está de pé.
- **Conteúdo pendente** (D-259): os efeitos e textos das sete ficam em `test/fixtures/feat-60-pending.json`. Um teste confere que são válidos e que as sete seguem vazias em `content/base/class.json`. No fim dos lotes, eles passam para o conteúdo e o arquivo some.

## Campanhas de teste

`node test/prepare-feat-60.cjs lote-3` cria 24 campanhas. Só funciona depois que os efeitos entrarem no conteúdo e a API for reiniciada.

- **Demonologista:** a única habilidade de fábrica paga com vida em combate, a da Agulha da Árvore-Mãe, pede Pico 45 e um aliado e tem recarga. Por isso são três saves, com 0, 2 e 3 usos feitos. Com a arma, o Ataque vai de 36 a 39, de 42 a 44, e fica em 44. A sequência 6, 9, 11 e 14 do contrato está nos testes unitários.

## Achados no conteúdo, para o lote 9

- Só uma habilidade de jogador custa vida em combate. Hoje o Demonologista quase não tem como usar o próprio efeito.

## Checks

- Unitários do contexto: 226 arquivos, 3.352 testes verdes. Regressão da simulação da IA: 4 verdes, 1 pulado.
- E2e do tema: 23 arquivos, 226 testes verdes.
- Tipos, build, guarda do domínio e ESLint dos arquivos do lote: limpos. O lint do projeto inteiro ainda acusa erros em scripts antigos, fora do lote.
- Sem revisão independente e **sem validação do frontend** (D-259).
