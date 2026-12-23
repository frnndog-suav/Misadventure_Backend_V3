# T-233 a T-236 — Fases por vida e ataque anunciado implementados (FEAT-47)

2026-12-23 · Concluída · SPEC-BACKEND v1.118 · CONTRATO v1.148 · Horas 0.25 (auto, 12:24–12:45)

## Objetivo e decisões

Implementar REQ-290 a REQ-292 depois do acordo da FEAT-47. O aviso do frontend pediu T-233 a T-236 em sequência, por isso há uma entrada só. T-236 fica `[ ]` até a validação do frontend.

- **Um ponto só para fase e cancelamento.** `settleEnemy` roda em toda mudança de vida ou de status do inimigo (`enemyWithModifiers`, `applyEnemyEffect`). As transições saem da comparação entre dois estados (`reportEnemyChanges`), logo depois do dano. Prós: vale para qualquer origem de dano. Contra: um caminho novo que mude a vida do inimigo precisa chamar `reportEnemyChanges`, ou a fase muda sem transição.
- **Um plano por uso de habilidade.** `planEnemyAbility` decide entre usar, anunciar e cancelar, e serve ao combate e à estimativa dos ajudantes (REQ-279).
- As demais estão em D-227 (i) a (n), com os contras.

## Arquivos

- Domínio: `combat/index.ts`, `ai-turn/risk.ts`, `entities/party/index.ts` (campanha); `card`, `content` e `library-ability` (catálogo).
- Infra: `card-schemas.ts`, `content-messages.ts`, `drizzle-party-mapper.ts` (save v13, sem migração do Drizzle), `contract-version.ts` (1.147).
- Testes novos: `combat/enemy-phases.test.ts`, `create-card/enemy-phases.controller.e2e-spec.ts` (cenários 1 a 3), `take-party-action/index.enemy-phases.controller.e2e-spec.ts` (cenários 4 a 8). Ampliados: `combat-recruitment`, `library-ability`, `zod-card-input-parser` e os dois testes do mapper. As expectativas de versão do save foram de 12 para 13.
- Preparador: `test/prepare-feat-47.cjs` (e `.d.cts`). Os e2e dos cenários 4 a 8 usam o mesmo conteúdo, estado inicial e ações.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npm test
CONTENT_DIR=test/fixtures/content npm run test:e2e -- enemy-phases health drizzle-parties-repository
```

## Problemas

- O custo pago na execução era calculado sobre a cópia do inimigo com o anúncio e o trazia de volta. O teste do cenário 6 pegou; as opções da execução agora partem do inimigo sem anúncio.
- O ajudante com o Cajado de Ensaio atordoava o chefe no cenário 8. No preparador, só o humano recebe a arma.

## Checks

- Unitários: 3002 passaram, 1 ignorado.
- E2E completo com `CONTENT_DIR=test/fixtures/content`: 666 passaram, 1 ignorado, 11 falharam. Dez são as já registradas na entrada 275 (mesmos arquivos e mesma contagem) e não foram corrigidas. A outra era a D-31, que esperava o save v12: corrigida e repetida com sucesso.
- Typecheck, guarda do domínio, build, ESLint e Prettier dos arquivos alterados sem erros. O conteúdo do preparador passou no `validate:content`.
- `campaigns` do preparador e os cenários por `curl` **não foram executados** contra um servidor no ar: o que está de pé é o container com a versão 1.143. A revisão foi do próprio agente, sem o `spec-reviewer`.

## Ponte e retomada

Levar CONTRATO v1.147 e ROADMAP v1.112 ao frontend. Não gravar `phases` nem `telegraphed: true` em conteúdo real até o frontend estar alinhado. O autor roda o preparador e traz a saída com os ids; só então sai a mensagem de validação. A T-236 fecha com o `validado`.

Commit sugerido `feat/add enemy phases and announced attacks (t-233 to t-236)`

## Retomada da T-236 em 2026-12-23 · Horas a preencher

Validação integrada do BE concluída, aguardando FE. Esta atualização substitui a pendência do preparador acima. D-227 e contrato v1.147 mantidos.

- REQ-291, cenário 8. Duas execuções deram 21/22. Um ajudante lento podia agir depois da fuga do humano e também fugir antes de o chefe executar. Reprodução com celeridade 1 em `src/infra/http/controllers/take-party-action/index.enemy-phases.controller.e2e-spec.ts`. Em `test/prepare-feat-47.cjs`, a preparação fixa a ordem chefe (99), ajudante (50), humano (8). Sem alteração de regra ou conteúdo real.
- Unitários 3002 passaram e 1 ignorado. Após o ajuste, 22/22 E2E em duas execuções. Typecheck, ESLint e Prettier dos arquivos de código e git diff --check passaram. A suíte E2E completa não foi repetida.
- API local na porta 3347 com PostgreSQL e conteúdo temporário. GET /health retornou ok e 1.147. REQ-292, cenários 1–3, leitura e exportação com e sem fases, 12 recusas sem mudar a carta, anúncio verdadeiro, ausente com leitura falsa e recusa de both. REQ-290 e REQ-291, cenários 4–8 via HTTP, 70/69, fases 1 e 2 seguidas de cura, anúncio persistido no GET e vigor 10→7, silenced, turnSkipped e noTarget seguido de ataque no ajudante. Cenário 8 repetido após ajuste.

Com a API temporária ativa, para repetir os E2E e criar novas campanhas de teste no banco local:

```bash
cd /d/Github/Misadventure_Backend_V3
CONTENT_DIR=test/fixtures/content npm run test:e2e -- enemy-phases health drizzle-parties-repository
FEAT47_API_URL=http://localhost:3347 node test/prepare-feat-47.cjs campaigns
```

Ponte FEAT-47, CONTRATO v1.147 e ROADMAP v1.112. Seis campanhas separadas para o FE, conferidas por GET. Usar os IDs do aviso, pois os nomes se repetem. Manter API e banco até o retorno dos oito cenários. Só então avaliar o fechamento da T-236.

Commit sugerido `test/stabilize announced attack cancellation after escape (t-236)`

## 2026-12-23 — Preparação da T-329 · Horas a preencher

Atualizados `docs/ROADMAP.md` v1.113 conforme aviso da T-328 e esta entrada. CONTRATO v1.147 mantido. Com PostgreSQL e API temporária ativos, repetido o comando de campanhas acima. GET /health retornou ok e 1.147. GET /parties/{id} confirmou os seis combates em fase 0, com anúncio pendente apenas em alvo-fugiu.

- `limite-exato` — `24ba89ea-0a87-4bd0-b1b4-a0b25b46e9d2`
- `duas-fases` — `4089c016-2bd4-4ae1-88fe-6e10b670ba46`
- `anuncio` — `faf6e02e-b68e-4dd7-ac32-6c6e4af6f130`
- `silencio` — `6d11f7e3-e33d-45da-95de-eb8540f612f4`
- `perde-turno` — `da366fab-18c0-4ad7-b8fb-5c5aafde8206`
- `alvo-fugiu` — `4333f2ec-3599-4deb-9c6d-94055d5c867e`

## Fechamento da T-236 em 2026-12-23

O frontend confirmou 8/8 cenários da T-329 sem divergências na API localhost:3347, CONTRATO v1.147, com MSW desligado.

- REQ-292 (1–3) — Leitura e exportação preservaram as fases e a ausência da chave. As 17 variações inválidas retornaram 400 CONTENT_INVALID com caminhos e mensagens corretos e preservaram a carta. telegraphed aceitou true, assumiu false por omissão e foi recusado para both.
- REQ-290 (4–5) — Fase 0 com 70 de vida e fase 1 com 69 após o dano, com modificadores corretos. Um golpe ativou as fases 1 e 2 em ordem. A cura até 75 manteve a fase 2.
- REQ-291 (6–8) — GET preservou o anúncio. A execução atingiu o alvo original, reduziu o Vigor de 10 para 7 e limpou o anúncio. silenced e turnSkipped preservaram o Vigor. Após fuga, noTarget impediu o redirecionamento da habilidade e o ataque básico atingiu o ajudante.

O frontend removeu as coleções e habilidades temporárias. Sincronizados docs/CONTRATO.md v1.148 e docs/ROADMAP.md v1.114 com o frontend. docs/README.md já estava igual. Atualizados docs/SPEC-BACKEND.md, docs/devlog/README.md e esta entrada. Sem pendências da FEAT-47. Horas do fechamento a preencher.
