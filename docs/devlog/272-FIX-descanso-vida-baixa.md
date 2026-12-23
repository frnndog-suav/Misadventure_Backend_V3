# 272 — FIX — Ajudante de IA descansa com vida baixa (REQ-182, REQ-282)

2026-12-23 · aguardando revisão · SPEC-BACKEND v1.110 · CONTRATO v1.140 (sem mudança)

## Objetivo

Corrigir as duas falhas e2e de REQ-182 registradas como pendência no devlog 270. Trabalho fora das tarefas, aprovado pelo autor.

## Causa

Comparando cópias isoladas (`git archive`) dos commits, os testes passam em `52c3e8f` (T-220) e falham em `0d248e4` (T-221). Desde a T-221, `prioritize` (`ai-turn/goal.ts`) só mantém a nota `avoidKnockout` quando a meta é `recover`, e essa meta só valia com risco acima de 0,5 na próxima luta prevista. Com 1 de vida e um evento previsto como inofensivo, o ajudante abria o evento em vez de descansar.

- "recupera saúde em segurança": o único PA ia para `startEvent` e a vida ficava em 1.
- "mede cinco vezes consecutivas": o primeiro ajudante abria um combate e a vez parava à espera da resposta do anfitrião ao convite.

## Decisão

REQ-282: a meta `recover` também vale com vida abaixo da metade da máxima. Exatamente metade não conta. A ordem de prioridades do save continua mandando.

Alternativas recusadas:
- Contar no risco a perda de vida do desfecho ruim (ex.: "Perca 1 de vida"). Não resolve sozinha: falha com as fixtures, onde o evento é inofensivo. Essa perda continua fora da previsão.
- Mudar só os testes. Manteria o defeito.

## Arquivos

- `src/domain/campaign/enterprise/ai-turn/index.ts`: o risco passado a `prioritize` é o maior entre o da luta e a fração de vida que falta.
- `src/domain/campaign/enterprise/ai-turn/goal.test.ts`: 3 casos (10 de 22 descansa; 11 de 22 abre o evento; 10 de 22 com as prioridades invertidas abre o evento).
- `docs/SPEC-BACKEND.md` (REQ-282, v1.110), este registro, o índice e `tempo.html`.

## Como verificar

Com o PostgreSQL no ar:

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- enterprise/ai-turn simulate-ai-campaigns run-ai-simulation ai-simulation take-party-action
CONTENT_DIR=test/fixtures/content npm run test:e2e -- ai-player-priorities ai-helpers ai-advance create-party/index.controller run-ai-simulation
```

## Checks

- Teste novo falhou antes da correção (`startEvent` em vez de `recover`) e passou depois.
- Unitários: 453 passaram, 1 ignorado (medição opcional). Inclui a regressão da simulação (REQ-277).
- E2E `ai-player-priorities`: 12 de 12, com `content` e com `test/fixtures/content`.
- E2E dos outros 4 arquivos de IA e criação de grupo, com as fixtures: 69 de 69, igual ao `HEAD` anterior.
- Medição de REQ-283 em processo: 49,3 s com a correção e 47,8 s sem ela, na mesma máquina. Limite: 68,2 s. Não foi repetida por HTTP.
- Typecheck, ESLint e Prettier de `ai-turn` e domain-guard sem erros. A suíte inteira não foi executada.

## Problemas

O `.env` local tem `CONTENT_DIR=content`, que prevalece sobre o padrão de `test/setup-e2e.ts` (`??=`). Sem definir `CONTENT_DIR=test/fixtures/content`, vários e2e que esperam `fixture.*` falham (17 nesta sessão) sem defeito no código. O setup não foi alterado.

## Ponte com o frontend

Nenhuma. Contrato, save e regra do jogo intactos.

## Commit sugerido

`fix/ai helper rests below half health (req-182)`
