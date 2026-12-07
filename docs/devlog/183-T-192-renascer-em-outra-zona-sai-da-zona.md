# 183 — Renascer em outra zona conta como sair da zona

- **Data** 2026-12-07 · **T-192 (FE)** · **REQ-194** · README §20.2 item 1, B.25 (Z1) · CONTRATO v1.67 (sem alteração)
- **Origem** AVISO DE BACKEND — FEAT-37, devlog 271 do FE. Corrige o comportamento registrado no devlog 182 (o renascimento em outra zona mantinha `untilLeaveZone`).

## Objetivo
No nocaute com respawn em outra zona, encerrar também os status `untilLeaveZone` (antes só `whileInThisZone`). Renascer na mesma zona não muda nada.

## Passos
1. `docs/README.md` substituído pela revisão 2026-12-07 (B.25). Diferença conferida: cabeçalho, §20.2 item 1 e o quadro B.25.
2. `src/domain/campaign/enterprise/entities/party/index.ts`: o filtro do nocaute com `respawnZoneId !== player.zoneId` remove `whileInThisZone` e `untilLeaveZone`.
3. `random-event.test.ts`, bloco REQ-194 «de zona e de partida»: o caso «comportamento atual» virou «a derrota solo com renascimento em outra zona conta como sair da zona»: `untilLeaveZone` sai; `infinite` e `untilPartyEnd` ficam. O caso da mesma zona (as três ficam) não mudou.

## Como verificar
`npx vitest related --run src/domain/campaign/enterprise/entities/party/index.ts` → 79 arquivos, 1237 testes passando. `node .claude/hooks/domain-guard.mjs --all` → OK. `npm run typecheck` e ESLint limpos.

## Ponte com o frontend
Sem mudança de contrato. `untilLeaveZone`, `infinite` e `untilPartyEnd` estão provados no domínio e liberados para a autoria no modal.

## Commit sugerido
`fix/t-192 respawn in another zone ends until-leave-zone statuses`
