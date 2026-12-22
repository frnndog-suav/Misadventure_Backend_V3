# 255 — T-216 — Conteúdo padrão das classes da `base`

2026-12-21 · aguardando revisão · Spec 1.102 · Contrato 1.127 · Horas no registro de tempo

## Objetivo

Aditivo FEAT-39 "Conteúdo padrão das classes" (REQ-275, D-219). As 12 classes de `content/base/class.json` estavam sem `description` e sem `specializations`; a etapa Classe do Novo jogo ficava vazia.

## Decisões

- D-219 a: o conteúdo é um arquivo versionado, então instalação nova e banco existente são o mesmo caso. Sem rotina no boot, sem migração do Drizzle, sem código novo em `src/`.
- D-219 b: o preenchimento só tocou `description` ausente/`null` e `specializations` vazias. Nenhuma classe tinha esses campos, então os 24 campos (12 + 12) foram preenchidos.
- Fonte única dos textos: `docs/CONTEUDO-CLASSES.md` v1.0 (`effects: []`, `flavorText: null`; `strengths`/`weaknesses` intactos).
- Desvio da spec: o teste "regra de preenchimento" não existe, porque a regra é um script único e não código do produto. O e2e do catálogo ficou coberto por `loadContent('content')` válido.

## Passos

1. Contrato: `/contrato` marcou o aditivo `acordado` (v1.126). Arquivos novos copiados de `C:\Users\meu-o\.claude\uploads\...` para `docs/` (CONTRATO, ROADMAP, README, CONTEUDO-CLASSES).
2. Spec: REQ-275, D-219, T-216 (v1.101).
3. Teste primeiro: `src/infra/content/default-class-content.test.ts` (3 testes). Falhou por falta de `description`/especializações.
4. Script descartável no scratchpad leu o markdown e preencheu `content/base/class.json`; depois `npx prettier --write content/base/class.json`. O diff tem só inserções (468 linhas).
5. `src/infra/http/contract-version.ts` e o e2e do health: 1.124 → 1.127 (estava defasado).

## Arquivos

`content/base/class.json`, `src/infra/content/default-class-content.test.ts`, `src/infra/http/contract-version.ts`, `src/infra/http/controllers/health/index.controller.e2e-spec.ts`, `docs/CONTRATO.md` (1.127), `docs/ROADMAP.md` (1.90), `docs/SPEC-BACKEND.md` (1.102), `docs/README.md`, `docs/CONTEUDO-CLASSES.md`.

## Como verificar

```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run src/infra/content/default-class-content.test.ts
npm run validate:content -- content
curl -s http://localhost:3333/catalog/classes
```

Resultado: 3 testes verdes; "Conteúdo válido (content): 8 coleção(ões), 779 carta(s)"; `src/infra/content` + `src/domain/catalog`: 100 arquivos, 1180 testes verdes; typecheck limpo; e2e do health verde. O servidor precisa ser reiniciado pelo autor para o `curl` mostrar o conteúdo novo (o catálogo é lido no boot).

## Problemas

- Uma rodada do vitest com 100 arquivos falhou ao mesmo tempo que eu rodava `git stash`; repetida sem interferência, passou.
- `npm run lint` (119 erros) e `format:check` de `content/base/class.json` já falhavam antes da tarefa (conferido com `git stash`). O JSON segue o formato de `formatContentJson`, não o do Prettier.

## Ponte com o frontend

CONTRATO v1.127 `implementado (BE)`; ROADMAP v1.90. O frontend valida na T-308.

## Commit sugerido

`feat/add default class content (t-216)`
