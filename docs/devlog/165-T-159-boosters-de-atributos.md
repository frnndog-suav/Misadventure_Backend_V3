# 165 — T-159 — Boosters de atributos

- **ID** — T-159 · **FEAT** — FEAT-38 · **Data** — 2026-12-03 · **Status** — concluída · **Spec** — v1.51 · **Contrato** — v1.56 §3.38 · **Horas** — a preencher

## Entrega

- REQ-223 e REQ-224. `boosterCandidatesOf` filtra básicas padrão e exclusivas sem vínculo de arte antes do sorteio semeado de `prepare` e `useVault`. A classificação reutiliza a inferência de cartas legadas. O catálogo valida a existência dos assets vinculados no carregamento de conteúdo.
- Os dois fluxos já movimentam uma unidade por entrada sorteada e registram cada ocorrência em `lastBoosterOpening.cards`. Os testes conferem sete ocorrências do mesmo ID comum e uma sinérgica incomum, com os totais na pasta ou no cofre. Sem elegíveis, a recusa preserva o booster, o jogador, os PA e o RNG, sem emitir eventos.

## Arquivos e verificações

- Campanha. `enterprise/booster/index.ts` aplica o filtro. `enterprise/entities/party/open-booster.test.ts` cobre sucesso e recusa nos dois fluxos. `enterprise/booster/index.test.ts`, `enterprise/entities/party/mount-space.test.ts` e `application/use-cases/take-party-action/open-booster.test.ts` atualizam as cartas usadas como elegíveis.
- Os quatro cenários novos falharam antes do filtro. Depois, os 52 testes das cinco suítes de booster e espaço da montaria passaram. Na suíte unitária completa, 2.130 passaram e ocorreram as mesmas 22 falhas preexistentes registradas na T-158.
- Typecheck, ESLint dos arquivos alterados e `git diff --check` passaram. O Vitest usou uma configuração temporária com alias para `src/` devido à falha de carregamento do binding nativo do SWC.

## Roteiro de verificação

1. Em saves equivalentes, colocar um booster no inventário para `prepare` e outro no cofre para `useVault`. Usar uma coleção com básica padrão comum, básica exclusiva comum e sinérgica incomum com arte válida. Fixar peso 1000 para comum e zero para as demais raridades.
2. Abrir o booster em cada fluxo. Esperar `200` com sete entradas da exclusiva comum, seguidas pela sinérgica incomum no slot garantido. Conferir o acréscimo de sete e uma unidade, respectivamente, na pasta ou no cofre.
3. Repetir com uma coleção que tenha apenas uma básica padrão e uma exclusiva legada sem arte. Esperar `409 ACTION_NOT_ALLOWED` com `boosterEmpty` e `operationIndex: 0` no cofre. Conferir que o booster continua fechado no estoque de origem.

## Retomada

A T-160 verifica os cenários da FEAT-38 contra a API real com laboratório habilitado e prepara a entrega para a T-182 do frontend. Os E2E dependentes do PostgreSQL e a verificação da resposta HTTP ficaram pendentes nesta etapa.
