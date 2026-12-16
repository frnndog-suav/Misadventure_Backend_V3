# 199 — T-195: Nocaute encerra buffs e desfecho vazio no combate

- **ID:** T-195 (aditivo FEAT-13 / FEAT-20) · **Data:** 2026-12-16 · **Status:** concluída
- **Spec:** 1.76 · **Contrato:** 1.94 (`implementado (BE)`)

## Objetivo
REQ-241 (todo nocaute remove os status `buff`) e REQ-242 (desfechos vazios no `combatEvent`), README B.26 AA1/AA2, D-197.

## Decisões
- A remoção fica em `Party.respawn`, junto do `untilKnockout`, depois de ler `peakProtected` (D-197a/b). Todas as origens passam por ali.
- Schema próprio `combatOutcome` (`text: string`, `steps` opcional, `superRefine` com erro em `.text` quando há passos e o texto está vazio). `randomEvent` e etapa de missão usam o `eventOutcome` de antes.
- `combatExecutionFields`: `steps` ausente com `text: ""` é executável; só com texto continua legado.
- 9 testes do REQ-194 em `random-event.test.ts` esperavam o buff depois da derrota. Foram alinhados ao REQ-241 (a regra mudou no README B.26).

## Arquivos
- `src/domain/campaign/enterprise/entities/party/index.ts` (+ `knockout.test.ts`)
- `src/domain/catalog/enterprise/catalog-integrity/index.ts` (+ `index.test.ts`)
- `src/infra/content/card-schemas.ts` (+ `zod-card-input-parser.test.ts`)
- `src/domain/campaign/application/use-cases/take-party-action/random-event.test.ts`
- `src/infra/http/controllers/create-card/outcomes.controller.e2e-spec.ts` (novo)
- `content/123-123-123/combatEvent.json`

## Como verificar
`npx vitest run src/domain/campaign/enterprise/entities/party/knockout.test.ts src/infra/content/zod-card-input-parser.test.ts`; `npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/create-card/outcomes`.

## Problemas
- Pré-existentes, sem relação com a tarefa: 6 unitários em `src/infra/content` (REQ-206, REQ-10/100, REQ-41, REQ-49) e 17 e2e (create-card REQ-98/101, import REQ-217/218, take-party-action REQ-50 a 57, 124/125, 183 a 191). As mesmas falhas aparecem com as mudanças guardadas no `git stash`.
- `npm run lint` geral acusa `test/prepare-feat-*.cjs` (pré-existente); os arquivos tocados estão limpos.
- `content/123-123-123/combatEvent.json` (coleção do autor): a pedido do autor, removido o passo `removeBuffs` das 33 coisas ruins e a frase "Remova seus efeitos positivos." do texto; 21 ficaram `{ "text": "", "steps": [] }`, 12 mantêm os outros passos. `validate:content` limpo.

## Checks
Unitários: 2495 passam, 6 falham (as pré-existentes). E2E afetados: os 5 novos passam, 17 falham (as pré-existentes). `tsc`, `format:check`, `domain-guard` e `validate:content` limpos.

## Ponte com o frontend
CONTRATO v1.94 levado ao frontend para validação.

## Commit sugerido
`feat/knockout clears buffs and optional combat outcomes (t-195)`
