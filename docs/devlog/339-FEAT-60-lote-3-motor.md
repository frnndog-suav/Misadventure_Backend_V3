# 339 — FEAT-60 — Lote 3 no motor e no Editor

2026-12-30 · em andamento · SPEC-BACKEND 1.170 (T-284 a T-289) · CONTRATO 1.205 · ROADMAP 1.176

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
