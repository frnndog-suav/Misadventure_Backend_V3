# 302 — T-254 — Grupos para validar a FEAT-52

2026-12-29 · aguardando frontend · SPEC-BACKEND v1.141 · CONTRATO v1.174 · ROADMAP v1.145 · Horas a preencher

## Preparação

REQ-317 a REQ-319, D-239. Sincronizado docs/ROADMAP.md v1.145 do frontend. Atualizados este registro e docs/devlog/README.md. Sem alteração de código permanente.

Uma adaptação temporária de boostSetup do E2E de combate gerou sete saves com um inimigo de 1 PV e defesa zero. O teste passou. As linhas anteriores aos ataques foram inseridas no schema local feat52_1229 com migrações próprias. O catálogo temporário em node_modules/.feat52-1229 pode ser perdido ao reinstalar dependências.

## Como verificar

Com a API de validação ativa, consultar GET /health e GET /lab/config em http://localhost:3333. Confirmados contrato 1.174 e padrões do Reforço. GET /parties/{id} confirmou Guerreiro host no turno e mãos A a G. POST /parties/{id}/combat/attack-boost-preview manteve as revisões.

- A 9871bf18-6ecc-401b-a777-a57f779061d8 — três principais e uma secundária, 20/60/60%. Sorte recusada com 409 boostCardNotEligible.
- B 0c59ce7f-08f4-46f9-8dba-dde7ef846f2b — 110/195/245% sem teto.
- C e5ba6d1b-dac1-4941-85a5-f885ff968c05 — 300% com teto.
- D b6b2ceb8-9e45-46b6-bb48-ad46b86348f9 — 6 para 7 com Sabedoria.
- E dddca02c-cbe2-4f0c-86d6-0699bb1e168d — precisão 100, prévia 10.
- F 13830189-da08-498e-bfb0-00c1d2ba1838 — precisão 0, prévia 10.
- G b4bb48fc-1745-4f25-80fe-c141c83df5f0 — trava não cumprida, lista vazia.

## Retomada

Aguardar os oito resultados de T-381. Preservar A até o cenário 8. Ataques reais de A, E e F reservados ao frontend. Manter API e PostgreSQL ligados.
