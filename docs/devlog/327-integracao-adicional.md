# 327 — FEAT-59 e FEAT-57 — Ativação e limites da validação

2026-12-29 · SPEC-BACKEND 1.156 · CONTRATO 1.189 · Horas `null`

## Revelação no combate

Em index.combat-transitions.controller.e2e-spec.ts, o cenário de REQ-338/339 começa com o inimigo protegido e sem informação revelada. Após a recusa do ataque reforçado, a habilidade Sondagem revela habilidades e Vigor. A resposta e o GET seguinte mantêm a passiva e a lista vazia de alvos de Reforço. A transição aponta o inimigo correto.

Na raiz do backend, com o banco de teste disponível:

```bash
CONTENT_DIR=test/fixtures/content node node_modules/vitest/vitest.mjs run --config vitest.config.e2e.ts index.combat-transitions.controller.e2e-spec.ts
```

Passaram os 10 testes do arquivo. O cenário usou a API da aplicação no processo de teste e um catálogo isolado. A exibição no navegador foi observada separadamente no devlog 326. A rodada combinada no navegador e a checagem de tipos não foram executadas por restrição de execução. Lint sem resultado confirmado. Sem mudança no servidor, nas cartas publicadas ou nos saves da API local.

## Descarte

O catálogo de efeitos prevê searchAttribute com origem discardPile e returnDiscardToDeckTop, ambos com execução a definir. O validador reconhece os formatos, mas o fluxo de ativação de aventura não os executa. O embaralhamento que retira cartas do início da pilha não reproduz uma retirada central.

Proposta para decisão do autor, sem mudar a regra vigente. Começar pela busca de um atributo no descarte sem embaralhar. Com Força, Sorte e Destreza nessa ordem, Migalha de Sorte deve levar Sorte à mão e preservar Força e Destreza no descarte. Antes de implementar, definir escolha entre cópias, falta de correspondência e limite da mão. As duas funcionalidades seguem em validação.
