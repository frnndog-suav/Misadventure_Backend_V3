# 292 — T-247 — Opções indisponíveis no combate

2026-12-28 · Aguardando revisão · SPEC-BACKEND v1.137 · CONTRATO v1.169 · ROADMAP v1.138

## Objetivo

Segunda tarefa da FEAT-50: `CombatState.unavailableOptions`, com o motivo pronto em pt-BR (REQ-310, REQ-311).

## Decisões

- D-233: `evaluateAbilities` e `evaluateEffects` devolvem, para cada item, a opção ou o motivo. `abilities`, `effects` e `unavailableOptions` saem delas. A ativação e a Preparar usam as mesmas funções.
- O custo que falta é achado pagando os custos do primeiro em diante, em simulação e sem as restrições. Se todos cabem, só a restrição impede ("Pagamento proibido por um efeito.").
- D-233 (d): custos sem frase própria no REQ-311 (usar a própria carta, descartar a mão, mover cartas de atributo) usam "Não atinge o mínimo do custo.".
- Com ataque extra, depois do primeiro ataque a preparação acaba, mas o ataque continua disponível. Nesse caso ele só gera entrada para inimigo derrotado.

## Arquivos

- Criados: `src/domain/campaign/enterprise/combat/unavailable.ts` (frases e custo que falta), `src/domain/campaign/application/use-cases/take-party-action/unavailable-options.test.ts` e esta entrada.
- Código: `src/domain/campaign/enterprise/entities/party/index.ts`.
- Testes: `combat-recruitment.test.ts` (grupo) e `take-party-action/index.combat.controller.e2e-spec.ts` (cenários 6 e 7).
- Documentos: SPEC-BACKEND, índice do devlog e `tempo.html`.

## Como verificar

Com o Docker Desktop aberto e `docker compose up -d postgres`:

```bash
cd /d/Github/Misadventure_Backend_V3
npx vitest run src/domain/campaign/application/use-cases/take-party-action/unavailable-options.test.ts src/domain/campaign/enterprise/entities/party/combat-recruitment.test.ts
CONTENT_DIR=test/fixtures/content npx vitest run --config vitest.config.e2e.ts src/infra/http/controllers/take-party-action/index.combat.controller.e2e-spec.ts
```

## Problemas

- Duas instâncias do Vitest ao mesmo tempo falharam com "failed to find the runner" ou "reading 'config'", sem rodar testes. Uma por vez, passaram.

## Checks

- Unitários: suíte inteira com 3155 passando e 1 pulado. Depois dela entraram mais 2 casos em `unavailable-options.test.ts` (34 passando), sem mudança no código.
- E2E: suíte inteira com 739 passando, 1 pulado e 8 falhando em 7 arquivos do catálogo e do Editor (`create-card`, `delete-asset`, `delete-collection`, `get-card`, `get-editor-collection`, `list-collections`, `list-editor-collections`). As diferenças são expectativas sem `completionItem` e `completion` e conteúdo a mais nas fixtures (`123teste`, `xxx-123`, imagens, um equipamento), fora desta tarefa. Os de combate passam.
- Tipos e guarda do domínio: ok. Build conferido com `tsc` em pasta temporária, porque `dist/` está em uso pelo servidor do autor.
- `npm run lint` e `npm run format:check` acusam só arquivos que esta tarefa não tocou (118 erros em 5 scripts de apoio; 3 arquivos sem formatação).
- Revisão do `spec-reviewer`: aprovada. Os casos que ele sugeriu entraram (ataque extra, especialização e montaria anulada).

## Ponte com o frontend

Nada a levar agora: o contrato não mudou. A validação na API real (T-365) espera a T-253.

## Commit sugerido

`feat/unavailable combat options with reasons (t-247)`
