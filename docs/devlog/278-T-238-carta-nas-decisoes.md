# T-238 — Carta nas decisões anteriores ao primeiro ciclo (FEAT-22, aditivo T-336)

2026-12-24 · Concluída · SPEC-BACKEND v1.121 · CONTRATO v1.152 · Horas 0.75 (auto, 12:24–12:35 e 12:36–14:13)

## Objetivo e decisões

Enviar `card` em `pendingCombatDecision` (`roster`, `invite`, `order`), para o frontend mostrar a carta antes de `combat` existir (REQ-295). O aditivo veio do frontend (CONTRATO v1.149, ROADMAP v1.115) e foi aceito sem mudanças.

- **Projeção no getter `Party.pendingCombatDecision`, sem gravar nada novo.** `combatRecruitment.card` já é obrigatória no save. Prós: saves pendentes funcionam sem migração e não há cópia que possa divergir. Contra: os outros consumidores do getter também recebem a carta, sem usá-la.
- **`card` é obrigatória no tipo do domínio e opcional no contrato**, porque recibos gravados antes do aditivo são devolvidos como estavam.

## Arquivos

- Domínio: `src/domain/campaign/enterprise/entities/party/index.ts` (getter).
- Infra: `src/infra/http/contract-version.ts` (1.151).
- Testes: `combat-recruitment.test.ts`, `ai-advance.controller.e2e-spec.ts`, `drizzle-party-mapper.test.ts` (esperava o convite sem `card`) e o e2e de `health`.
- Docs: CONTRATO v1.150 (`acordado`) e v1.151, ROADMAP v1.116 e v1.117, SPEC v1.119 e v1.120.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run combat-recruitment drizzle-party-mapper
CONTENT_DIR=test/fixtures/content npm run test:e2e -- ai-advance health
```

## Problemas

- No e2e do elenco, a carta de teste sem `steps` nos desfechos não é executável e o evento era recusado com `eventDeckEmpty`. Resolvido na preparação do teste, com `steps: []`.
- `npm run format` alterou três arquivos alheios (`content/base/class.json`, `test/fixtures/content/fixture/combatEvent.json`, `dimension-completion.controller.e2e-spec.ts`). Foram restaurados e continuam fora do padrão do Prettier.

## Checks

- Unitários: 3004 passaram, 1 ignorado.
- E2E dos 44 arquivos de campanha, com `CONTENT_DIR=test/fixtures/content`: 394 passaram, 2 falharam, ambos em `index.combat.controller.e2e-spec.ts` (REQ-182/D-156, poção e montaria). As duas falham igual com o `party/index.ts` do commit anterior e não foram corrigidas.
- Typecheck, build e guarda do domínio sem erros. ESLint e Prettier limpos nos arquivos alterados; `npm run lint` acusa 118 erros antigos em cinco scripts `.cjs`/`.mjs`.
- Revisão feita pelo próprio agente, sem o `spec-reviewer`. Os cenários não foram executados por `curl` contra um servidor no ar.

## Ponte e retomada

Levar CONTRATO v1.151 e ROADMAP v1.117 ao frontend. A validação na API real usa `test/prepare-feat-22.cjs`, cuja carta de evento é "Lobos Uivantes" e cujo chefe é "Guardião".

Commit sugerido `feat/send combat card in pending recruitment decisions (t-238)`

## Revisão 2026-12-24 — validação do frontend

O frontend informou que os cinco cenários da T-336 passaram contra a API real (health 1.151), com MSW desligado. No desempate, com a ordem padrão o combate terminou na própria resposta; a igualdade com `combat.card` foi conferida pela outra ordem.

Copiados do frontend `docs/CONTRATO.md` v1.152 e `docs/ROADMAP.md` v1.118 (só situação, versão e histórico). Atualizados `docs/SPEC-BACKEND.md` v1.121, o índice e esta entrada. `CONTRACT_VERSION` continua 1.151, a versão implementada, porque formato e código não mudaram. Testes não foram rodados de novo. Sem pendências do aditivo.

Commit sugerido `docs/close combat card addendum after integrated validation (t-238)`
