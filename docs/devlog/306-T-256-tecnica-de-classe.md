# 306 — T-256 — FEAT-53 — Técnica de classe

2026-12-29 · concluída no backend · SPEC-BACKEND v1.143 · CONTRATO v1.178 · ROADMAP v1.149 · 0,25 h (01:24–01:40)

## Objetivo

Implementar a Técnica de classe (README 8.9, B.34 AH2 e AH5) conforme o acordo da entrada 300. REQ-320 a REQ-323.

## Decisões (D-240)

- Um só cálculo decide a disponibilidade na projeção e na ação. Por isso, em combate, na vez de outro ou com escolha pendente, a recusa é `techniqueUnavailable`.
- `availableActions` não muda. Quem libera a Técnica é `classTechniques[].available`.
- `techniques` sai só em `GET /catalog/classes`, não no editor nem na exportação.
- O save ganha campos opcionais no jogador, sem migração. Saves antigos usam o primeiro atributo essencial.
- Correção necessária: descartar e depois comprar podia repetir um `copyId` da mão. A numeração agora parte do maior número em uso.

## Arquivos

- Novos: `src/domain/campaign/enterprise/class-technique/` (cálculo, aplicação e testes), `src/infra/http/controllers/take-party-action/index.class-technique.controller.e2e-spec.ts` e `test/prepare-feat-53.cjs` (grupos de validação).
- Domínio: `entities/party`, `entities/party-member`, `party-action`, `random-event`, `events/party-events`, `combat/unavailable.ts`, casos de uso `create-party` e `take-party-action`, e as três chaves em `game-config/defaults.ts`.
- Infra: `drizzle-party-mapper.ts`, `party-presenter`, `list-classes`, `http.module.ts` e `contract-version.ts` (1.178).
- Testes existentes ajustados ao novo campo do jogador: `party`, `create-party`, `list-classes`, `health` e os de `take-party-action` que montam saves antigos.

## Verificação

Unitários: na suíte inteira, 3238 passaram, 1 foi ignorado e 1 falhou, por comparar o jogador inicial sem o campo novo. Teste corrigido; a repetição de `party`, `class-technique` e mappers passou (276). E2E: os 12 da FEAT-53 passaram, dentro dos 118 dos arquivos de `take-party-action` afetados. Tipos, guarda do domínio e ESLint de `src` sem erros.

```bash
cd /d/Github/Misadventure_Backend_V3
npm test
CONTENT_DIR=test/fixtures/content npm run test:e2e -- take-party-action/index.class-technique
```

Na API real (health 1.178), em grupos descartáveis já excluídos: uso com 2 cartas, volta na vez seguinte, uso durante o encontro depois de pagar 1 carta (só essa foi reposta no fim) e recusa em combate.

## Problemas encontrados

- Falhas de e2e que não vêm desta tarefa, não corrigidas: `get-card`, `delete-asset`, `delete-collection`, `list-collections`, `list-editor-collections`, `get-editor-collection` e `feat-50`. Os testes não acompanham campos de outras FEATs, coleções e imagens gravadas em `test/fixtures/content` ou a versão do contrato.
- `npm run lint` e `npm run format:check` completos acusam arquivos fora de formato anteriores à tarefa.
- O Vitest às vezes não inicia ("failed to find the runner") e nenhum teste roda. Repetir resolve. `--pool=vmForks` evita o problema, mas nos e2e mistura o `CONTENT_DIR` entre arquivos.

## Ponte com o frontend

Grupos na API real, com Lia guerreira, Pico 10 e sessão iniciada:

| Grupo | Id | Uso |
|---|---|---|
| FEAT-53 ready | `54635ec6-d514-4831-92a6-496dc598c5cc` | cenários 3 e 6 |
| FEAT-53 encounter | `13cce847-2d79-482f-b957-f8ff26952bc7` | cenário 4 |
| FEAT-53 combat | `b9fdc612-6fcc-4526-aed2-c22467e351c3` | cenário 5, em combate |
| FEAT-53 noVigor | `946bdb26-7cb4-47ce-81bc-1dc3eaf2d690` | cenário 5, sem Vigor |
| FEAT-53 shortHand | `184c5158-933f-45af-8975-8fc65c0aa2da` | cenário 5, mão curta |
| FEAT-53 locked | `6e41c44b-0627-42d8-94b4-66caef71b72c` | cenário 5, trava não cumprida |
| FEAT-53 noBasic | `7627e6c8-e8bc-4be9-b9a2-9b039ace17cc` | cenário 5, sem básica no deck |

Para recriar os grupos: `node test/prepare-feat-53.cjs base.goblin-ambush`, com a API e o PostgreSQL no ar.

## Retomada

Em 2026-12-29, o frontend confirmou os seis cenários na API real (1.178). Copiados `docs/CONTRATO.md` v1.179 e `docs/ROADMAP.md` v1.150 com a FEAT-53 validada nos dois lados. Atualizados `src/infra/http/contract-version.ts` e `src/infra/http/controllers/health/index.controller.e2e-spec.ts` (REQ-01, D-06).

Os dois documentos conferem com as cópias do frontend. `npm run test:e2e -- src/infra/http/controllers/health/index.controller.e2e-spec.ts` passou com PostgreSQL (1/1) fora do sandbox após erro de cache nativo do SWC. Na API real, `GET http://localhost:3333/health` retornou HTTP 200 com `{"status":"ok","contractVersion":"1.179"}`. FEAT-53 encerrada. A FEAT-54 aguarda autorização.

Commit sugerido: `feat/add class technique (feat-53 t-256)`
