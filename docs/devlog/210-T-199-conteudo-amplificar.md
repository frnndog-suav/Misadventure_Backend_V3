# 210 — T-199: conteúdo com Amplificar (FEAT-42)

2026-12-17 · concluída · Spec 1.84 · Contrato 1.104 (FEAT-42 `acordado`) · Horas ___

## Objetivo

Aceitar `amplify` nas habilidades executáveis (REQ-250): tipo, schema, regras de integridade com textos em pt-BR, editor, importação (avulsa e em lote) e `fixture.rune-axe`. Sem comportamento de combate (T-200 em diante).

## Decisões

Spec D-204: `amplify` opcional no tipo (o Zod sempre o preenche com `null`); Zod confere só a forma e a integridade confere faixas e regras; cinco motivos novos (`amplifyNotAllowed`, `amplifyCostKindInvalid`, `amplifyGainRequired`, `amplifyPowerRequired`, `amplifyEffectInvalid`), o resto reaproveita `empty` e `outOfRange`.

## Arquivos

- Alterados: `src/domain/catalog/enterprise/value-objects/card/index.ts` (`TAbilityAmplify`, constantes), `catalog-integrity/index.ts` (`checkAbilityAmplify`), `src/infra/content/card-schemas.ts`, `content-messages.ts`, `test/fixtures/content/fixture/equipment.json` (`fixture.rune-axe`).
- Testes: novo `catalog-integrity/amplify.test.ts` (26); e2e em `import-collection/batch.e2e-spec.ts` (criar, editar, publicar, importar, lote e prévia) e `get-card/index.controller.e2e-spec.ts` (GET da `A`).
- Ajustes por causa da leitura passar a devolver `amplify: null` e da carta nova na fixture: `zod-card-input-parser.test.ts`, `load-content.test.ts` (31 cartas), `list-collection-cards/index.controller.e2e-spec.ts`.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- src/domain/catalog/enterprise/catalog-integrity/amplify.test.ts
CONTENT_DIR=test/fixtures/content npm run test:e2e -- src/infra/http/controllers/get-card src/infra/http/controllers/import-collection/batch.e2e-spec.ts -t REQ-250
npm run validate:content -- test/fixtures/content/fixture/equipment.json
```

Esperado: 26 testes verdes; os dois e2e `REQ-250` verdes; "Conteúdo válido ... 31 carta(s)".

## Problemas

- `npm run format` regravou com LF vários arquivos que o git guarda com CRLF: aparecem como `M`, mas `git diff --ignore-cr-at-eol` não mostra mudança neles.
- Falhas de e2e que já existiam antes da tarefa (conferido com `git stash`): `catalog-published-only` (REQ-41), `create-card` REQ-98/REQ-101 (campo `completionItem`), `import-collection/batch` REQ-217/218 (coleção é uma unidade), `get-card` REQ-101 e REQ-28. Sem `CONTENT_DIR=test/fixtures/content`, o `.env` aponta outra pasta e quase todo o `get-card` dá 404.
- `npm run lint` acusa 119 erros `no-undef` em scripts de `test/*.cjs` e afins, anteriores à tarefa.

## Checks

`npm test`: 196 arquivos, 2.576 testes verdes. `typecheck` e `domain-guard` limpos. `validate:content` limpo.

## Ponte com o frontend

Nenhuma ainda: a FEAT-42 só fecha o lado backend na T-202.

Commit sugerido `feat/amplify ability content (feat-42 t-199)`
