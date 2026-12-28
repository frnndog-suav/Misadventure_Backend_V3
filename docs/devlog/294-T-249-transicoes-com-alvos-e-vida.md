# 294 — T-249 — Transições com alvos e vida

2026-12-28 · Aguardando revisão · SPEC-BACKEND v1.139 · CONTRATO v1.169 · ROADMAP v1.138

## Objetivo

Quarta tarefa da FEAT-50: `targetIds`, `text` e `cardId` nas transições de uso, e a nova `combatHealthChanged` (REQ-313, REQ-314, D-234).

## Decisões

- D-238 (a), decidida pelo autor: o desfecho da Carta de Combate e o renascimento do nocauteado não geram `combatHealthChanged`. É uma exceção à frase literal do contrato v1.169.
- D-238 (b): efeito de zona ou de dimensão com gatilho sai com `actorId: null`.
- D-238 (c) e (d): o gatilho do inimigo tem o inimigo como autor; Pico pago como custo tem como autor quem pagou.
- `healthReporter` compara a vida antes e depois e só emite se ela mudou. As funções que a IA também usa (`prepareEnemyAbility`, `reactToEnemyAbilityUse`) recebem o registro como parâmetro opcional, então as estimativas da IA não emitem nada.
- `reactToElementDamage` saiu de `damageEnemy`: `combatDamageResolved.targetHealth` é a vida logo após o golpe, e o gatilho do inimigo vem depois. O consumo do RNG não muda.

## Arquivos

- Criados: `take-party-action/combat-transitions.test.ts` (domínio), `take-party-action/index.combat-transitions.controller.e2e-spec.ts` (infra) e esta entrada.
- Domínio: `src/domain/campaign/enterprise/combat/index.ts` e `src/domain/campaign/enterprise/entities/party/index.ts`.
- Testes ajustados: `combat-recruitment.test.ts` (casos em grupo) e `enemy-phases.test.ts` (duas listas esperadas que contradiziam o REQ-314, com autorização do autor).
- Documentos: SPEC-BACKEND, índice do devlog e `tempo.html`.

## Como verificar

Com o Docker Desktop aberto e `docker compose up -d postgres`:

```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run combat-transitions.test combat-recruitment enemy-phases
CONTENT_DIR=test/fixtures/content npm run test:e2e -- combat-transitions
```

Esperado: 92 e 3 testes passando.

## Problemas

- O `.env` local usa `CONTENT_DIR=content`. Sem `CONTENT_DIR=test/fixtures/content`, 31 e2e da campanha falham por falta das cartas de teste.
- Rodar unitários e e2e ao mesmo tempo estourou o limite de 5 s em 3 e2e. Sozinhos, passam.
- O Vitest falhou algumas vezes ao carregar, com `Cannot read properties of undefined (reading 'config')` e nenhum teste executado. Repetir a partir de `cd / && cd /d/Github/Misadventure_Backend_V3` resolveu; a causa não foi confirmada.
- Recibos só são gravados em grupo com ajudante, então o e2e do recibo antigo usa um ajudante caído.

## Checks

- Unitários: a suíte inteira, 239 arquivos, 3197 passando e 1 pulado.
- E2E da campanha e do banco (37 arquivos): 357 passando. A suíte e2e inteira não foi rodada.
- Tipos, guarda do domínio, formatação e build: ok. `npm run lint`: 118 erros nos 5 scripts de apoio já conhecidos, nenhum em `src/`.
- "Mesma semente, mesmo resultado" foi conferido pela regressão das suítes e pela leitura do diff, sem comparação direta com o código anterior.
- Revisão do `spec-reviewer`: aprovada. Os casos que ele sugeriu entraram depois da revisão.
- Sem teste no servidor local.

## Ponte com o frontend

O contrato não foi alterado. Falta o autor aprovar o texto da D-238 no contrato (v1.170) e levá-lo ao frontend. A validação na API real (T-365) espera a T-253.

## Commit sugerido

`feat/combat transitions with targets and health (t-249)`
