# 328 — T-270 (FEAT-57) — Migalha de Sorte

2026-12-29 · SPEC-BACKEND 1.157 · CONTRATO 1.189 · Horas `null` · implementação pendente

A retirada central do cenário 4 requer uma ativação executável. O efeito de busca já tem formato de conteúdo. REQ-341 a REQ-343 e D-248 propõem como resolver a primeira correspondência, a ausência e a mão cheia. O exemplo usa uma carta com o mesmo formato da Migalha de Sorte em conteúdo de teste isolado.

Conferência documental em docs/SPEC-BACKEND.md, docs/devlog/README.md e nesta entrada. Não houve alteração de código, catálogo ou contrato, nem execução de testes. A T-270 continua aberta. Antes da implementação, aprovar o comportamento e acordar a nova recusa.

## Revisão 2026-12-30 — implementação e fechamento da T-270

aguardando revisão · SPEC-BACKEND 1.158 · CONTRATO 1.191 · ROADMAP 1.163

O código foi escrito em 2026-12-29 e ficou sem commit. Nesta revisão ele foi conferido, completado com testes e fechado. O autor aprovou a regra: primeira carta compatível, sem escolha; sem correspondência o item não é gasto; sete cartas na mão não são teto.

**Como funciona**
- `activatable-effects`: `resolveEffect` reconhece só o formato de REQ-342 e grava o índice da carta em `TResolvedActivation`. `isExecutableActivation` não mudou, porque combate e passivas também o usam.
- `effect-activation`: retira a carta pelo índice e a põe no fim da mão, ou no fim do descarte se houver `handLimit` atingido.
- `take-party-action` e `party-presenter` carregam também as cartas do descarte do membro da vez. Nada novo é exposto.
- Ajudantes de IA não usam a busca (D-248).

**Testes:** eventos em ordem e RNG intacto em `entities/party/activate.test.ts`; ordem, sinergia, ausência, limite, outras variações e fase de evento em `activatable-effects/index.test.ts`; HTTP com reabertura em `index.effects.controller.e2e-spec.ts`.

**Como verificar:** com a API no ar, `node test/prepare-feat-59.cjs --discard` cria um grupo com [Força, Sorte, Destreza] no descarte e duas Migalhas de Sorte. Usar uma deixa [Força, Destreza]; a segunda tentativa recebe 409 `attributeNotInDiscard`.

**Problemas:** o build foi compilado em pasta temporária, porque `nest build` apaga `dist`, em uso pelo servidor. `npm run lint` e `npm run format:check` acusam arquivos antigos, fora desta etapa.

**Ponte com o frontend:** levar CONTRATO 1.191 e ROADMAP 1.163; validar o cenário 4 da FEAT-57 e o cenário 5 da FEAT-59.

**Commit:** `feat/search attribute in discard pile (t-270)`
