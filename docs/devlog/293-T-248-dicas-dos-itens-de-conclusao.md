# 293 — T-248 — Dicas dos itens de conclusão

2026-12-28 · Aguardando revisão · SPEC-BACKEND v1.138 · CONTRATO v1.169 · ROADMAP v1.138

## Objetivo

Terceira tarefa da FEAT-50: `completion.requirement[].hint` na Carta de Dimensão e em `objectives.current.steps[0].items[]` (REQ-312).

## Decisões

- D-237 (a): a dica com texto é guardada como veio. Os espaços das pontas contam nos 200 caracteres.
- D-237 (b): só com espaços vira `null` antes da conferência de tamanho, então 201 espaços são aceitos como `null`.
- D-237 (c): o motivo interno `hintTooLong` é novo, porque `textTooLong` tem a mensagem de 160 caracteres e o relatório do boot não recebe o caminho.
- O schema normaliza e a integridade confere o tamanho. Assim a regra vale ao salvar, publicar, importar e no boot.

## Arquivos

- Criados: `src/infra/content/dimension-hint.test.ts`, `src/infra/http/controllers/replace-card/dimension-hint.controller.e2e-spec.ts` e esta entrada.
- Domínio: `value-objects/card/index.ts` (tipo) e `catalog-integrity/index.ts` (limite), em `src/domain/catalog/enterprise/`.
- Infra: `src/infra/content/card-schemas.ts`, `src/infra/content/content-messages.ts` e `src/infra/http/presenters/party-presenter/index.ts`.
- Testes ajustados ao campo novo: `party-presenter/objectives.test.ts` e `start-session/dimension-completion.controller.e2e-spec.ts` (este também foi reformatado pelo Prettier).
- Documentos: SPEC-BACKEND, índice do devlog e `tempo.html`.

## Como verificar

Com o Docker Desktop aberto e `docker compose up -d postgres`:

```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run dimension-hint.test objectives.test
CONTENT_DIR=test/fixtures/content npm run test:e2e -- dimension-hint
```

Esperado: 13 e 4 testes passando.

## Problemas

- Sem `CONTENT_DIR=test/fixtures/content`, os e2e de `ai-advance` e outros falham por falta das cartas de teste.
- A dimensão da fixture cita um combate legado (`howling-wolves`), que não pode ser regravado como publicado. O e2e novo troca `eventDecks`.
- `npm run format` regravou `content/base/class.json` e `test/fixtures/content/fixture/combatEvent.json` só com outro fim de linha. O Git não mostra diferença de conteúdo.

## Checks

- Unitários afetados: 159 arquivos, 2432 passando e 1 pulado.
- E2E afetados (25 arquivos): 171 passando e 3 falhando, todos em `create-card` e `get-card`. São as falhas antigas da entrada 292 (expectativas sem `completionItem` e `completion`). Depois entrou mais 1 caso no e2e novo, que passa. A suíte e2e inteira não foi rodada.
- Tipos, guarda do domínio, formatação e build: ok. `npm run lint`: 118 erros nos 5 scripts de apoio já conhecidos, nenhum em `src/`.
- `npm run validate:content`: 8 coleções e 779 cartas válidas, sem regravar arquivos.
- Servidor local: a exportação da coleção `123-123-123` traz `hint: null` nas três exigências, e a dica com 201 caracteres foi recusada com 400, sem mudar o arquivo.
- Revisão do `spec-reviewer`: aprovada. O caso que ele sugeriu (importar com 201 caracteres) entrou.

## Ponte com o frontend

Nada a levar agora: o contrato não mudou. As dicas reais são da T-252, e a validação na API real (T-365) espera a T-253.

## Commit sugerido

`feat/completion item hints (t-248)`
