# 220 — T-277 — Retorno do Editor

2026-12-17 · revalidação pendente · SPEC 1.88 · CONTRATO 1.106 · horas a preencher

O frontend aprovou os alvos (devlog 399). Em content/123-123-123/equipment.json, a comparação estrutural com HEAD confirmou apenas o prefixo “Amplificar: ” nos 12 amplify.text. REQ-250 preservado. O frontend avalia o destaque de powerPerUnit e mantém neutros os efeitos imediatos com mark nula.

REQ-01 e D-06 — src/infra/http/contract-version.ts e controllers/health/index.controller.e2e-spec.ts sob a mesma pasta passaram para 1.106 conforme §1.5. O teste reproduziu 1.105 antes da correção. Em src/infra/content/catalog-published-only.e2e-spec.ts, a presença de 123teste deslocava as coleções. A verificação das contagens agora busca por ID.

## Verificação

```bash
cd /d/Github/Misadventure_Backend_V3
npm run validate:content
npm run test:e2e -- src/infra/http/controllers/health src/infra/content/catalog-published-only
git diff --check
```

8 coleções e 523 cartas válidas, 4 E2E aprovados, diff sem erros. Na Adaga, conferir o tooltip de Amplificar em Golpe Rápido e +4 de Poder por carta. Caso de borda do REQ-41 — o Lingote de Latão é draft em item.json, portanto o catálogo público deve responder 404 CARD_NOT_FOUND e o Editor deve consultar GET /lab/content/cards/123-123-123.lingote-de-latao.

Após o reinício pelo autor, http://localhost:3333 respondeu 200 em GET /health com status ok e contractVersion 1.106. GET /lab/content/cards/{id} retornou 200 e os 12 blocos amplify coincidiram integralmente com o arquivo, por ID de habilidade. Para 123-123-123.lingote-de-latao, o catálogo público retornou 404 CARD_NOT_FOUND e o Lab retornou 200 com status draft. Pendente revalidação visual no Editor com MSW desligado.
