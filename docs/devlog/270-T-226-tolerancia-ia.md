# T-226 — Tolerância na decisão e no laboratório

2026-12-23 · Concluída · SPEC-BACKEND v1.109 · CONTRATO v1.138 · Horas _____

## Objetivo e decisões

FEAT-45, REQ-285, REQ-286 e D-223. Ações imediatas e sequências usam a ordem e a tolerância da campanha. A margem de Number.EPSILON compensa arredondamento na borda positiva. Zero mantém a comparação exata. O laboratório usa 5 por padrão e aceita inteiros de 0 a 50. A fotografia existente inclui a chave. Saves sem ela recebem 0, sem migração ou consumo de RNG.

## TDD e arquivos

Antes da implementação falharam os dois empates de REQ-285 e o GET de REQ-286 (chave ausente). Ajustadas as fixtures antigas para omitir a chave. O teste de descanso cobre a decisão anterior com 0 e a nova com 5.

- src/domain/campaign/enterprise/ai-turn/{index.ts,sequence.ts,sequence.test.ts,amplify.test.ts}
- src/domain/lab/enterprise/value-objects/game-config/defaults.ts
- src/infra/database/drizzle/mappers/{drizzle-party-mapper.ts,drizzle-party-mapper.test.ts}
- test/factories/remove-post-v6-config.ts
- src/infra/http/controllers/create-party/ai-player-priorities.controller.e2e-spec.ts
- docs/devlog/README.md e esta entrada

## Roteiro de verificação e resultados

Com PostgreSQL de teste disponível, o Vitest inicia a API em processo.

```bash
cd /d/Github/Misadventure_Backend_V3
npm test
npm run typecheck
npm run test:e2e -- ai-player-priorities lab-config drizzle-game-config-repository
```

1. Com 5%, 0,98 e 0,95 empatam com 1 e a conclusão da dimensão decide. Com 0,949 vence a segurança. Com 0% qualquer diferença decide.
2. GET confirma 5 e limites 0–50. PATCH 0 e 50 persistem. 2,5 retorna notInteger, -1 e 51 retornam outOfRange, todos com 400 LAB_CONFIG_INVALID e valor preservado em 50.
3. Criar campanha com 50 e restaurar padrões. GET volta a 5, campanha permanece em 50 e leitura sem a chave resulta em 0.

Unitários 2910 passaram e 1 ignorado. Typecheck e ESLint dos arquivos alterados sem erros. E2E 31 passaram, incluindo REQ-286, e 2 falharam em REQ-182 (saúde permaneceu em 1 e a vez não seguiu a ordem esperada dos cinco ajudantes). Reproduzidos com tolerância zero e com os cinco arquivos de produção e teste E2E carregados diretamente de 939d7e4 via plugin Vitest temporário, removido após diagnóstico. Pendência anterior à T-226.

## Ponte e retomada

Contrato permanece acordado. T-227 aguarda autorização para comparar simulações com 0 e 5, registrar a entrega e coordenar a validação com o frontend.

Commit sugerido `feat/apply ai priority tolerance per campaign (t-226)`
