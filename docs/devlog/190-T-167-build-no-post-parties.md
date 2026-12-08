# 190 — Build no POST /parties

- **Data** 2026-12-08 · **T-167** · **REQ-232**, **D-185 d**, **D-192** · README §4.4, §28.1 · spec 1.67 · CONTRATO v1.77 (FEAT-39 `acordado`) · status: aprovado pelo spec-reviewer

## Objetivo
`POST /parties` aceita `build`: aprovada pela mesma conferência do `build-check`, vira o deck do humano (no lugar do `starterDeck`); reprovada → `400 PARTY_INVALID` com `{ field: 'build', reason }` por motivo, ou `field/reason` da forma; nada é gravado. Sem `build`, igual a antes. Ajudantes de IA seguem com o pré-pronto.

## Decisões (D-192)
- A conferência fica em `Party.create` (ordem dos problemas: …, `avatarId`, `build`, `aiHelperCount`), reusando `parseBuild` e `checkStartingBuild`.
- Forma inválida impede a conferência das regras.
- `createStartingPlayer` ganhou `starterDeck` opcional (padrão: o da classe).

## Passos e comandos
Sem dependências novas. Red primeiro (9 testes), depois:
- `npx vitest related --run src/domain/campaign/enterprise/entities/party/index.ts src/domain/campaign/enterprise/starting-player/index.ts src/domain/campaign/application/use-cases/create-party/index.ts`
- `CONTENT_DIR=test/fixtures/content npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/create-party`

## Arquivos
- Domínio: `entities/party/index.ts` (`TPartyIssue`, `build`/`buildCards`, `checkBuild`), `starting-player/index.ts` (`starterDeck`), `use-cases/create-party/index.ts`.
- Testes: 8 unitários (`create-party/index.test.ts`) e 4 e2e (`index.controller.e2e-spec.ts`).

## Como verificar
`curl -s -X POST http://localhost:3333/parties -H 'Content-Type: application/json' -d '{"name":"Os Teimosos","characterName":"Lia","playerClass":"warrior","build":[{"cardId":"fixture.strength-basic","copies":20},{"cardId":"fixture.endurance-basic","copies":20}]}'` → 400 `PARTY_INVALID` `[{"field":"build","reason":"deckTooSmall"}]`.

## Problemas
- O e2e só usa a fixture se `CONTENT_DIR` não estiver definido no ambiente; com ele definido para `content/`, 5 testes antigos do arquivo falham (preexistente).
- `REQ-31` (e2e) já falhava antes: o `Party` ganhou `paymentRestrictions` na T-163 e o teste não foi atualizado (fora do escopo).

## Checks
Tipos, guarda e prettier OK; revisão do spec-reviewer: aprovado (JSDoc de `checkPlayerClass` reposicionado); ESLint limpo nos arquivos tocados. Unitários relacionados 1380/1380; e2e de create-party 45/46 (só o REQ-31 preexistente).

## Ponte com o frontend
Nenhum aviso: contrato já `acordado`; o lado BE da FEAT-39 fecha na T-169.

## Commit sugerido
`feat/build in post parties (t-167)`
