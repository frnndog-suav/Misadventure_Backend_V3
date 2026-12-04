# T-185 — Destino de missão no Editor (FEAT-15 e FEAT-31)

- Data: 2026-12-04
- Status: verificação do backend concluída
- SPEC-BACKEND v1.52 · CONTRATO v1.58 · REQ-188 do frontend
- Horas: a preencher pelo autor

## Objetivo e decisão

Responder à pendência do devlog 233 do frontend. A FEAT-15 exige que o destino exista na coleção ao criar o rascunho da missão, inclusive quando o destino é um rascunho. Para uma missão apontar à própria zona inédita, o fluxo vigente é gravar a zona, criar a missão e gravar o vínculo. Antecipar a criação da missão exige acordo de alteração de contrato conforme ROADMAP §2.

## Verificação HTTP

O primeiro processo que respondeu em 3333 anunciava `1.44` e retornou os mesmos resultados. A segunda instância em 3333 encontrou `EADDRINUSE`. O autor iniciou o checkout atual em 3334 com `PORT=3334 LAB_ENABLED=true npm run start:dev`. Nessa instância, `GET /health` retornou 200 com `contractVersion: "1.57"`. A revisão documental v1.58 registra a validação da FEAT-38.

Use `POST /lab/content/collections/base/cards` com um slug inédito, `type: "zoneQuest"`, título, resumo, `rewards: []` e uma etapa `randomEvent` com texto, `eventCardId: "base.abandoned-cart"` e `location: { type: "zoneTitle", title }`. Varie apenas o título de destino:

| Destino | Resultado observado |
| --- | --- |
| Título inédito na coleção | 400 `CONTENT_INVALID`, campo `stages.0.location.title`, “Não há uma zona com esse título na coleção.” |
| `Caldeira de Cinzas` | 201, `status: "draft"`, `card.id: "base.t-185-check-1796384499720"` |

O DELETE do rascunho retornou 204 e o GET seguinte retornou 404.

## Arquivos e ponte com o frontend

Entradas alteradas apenas no devlog e no índice. Devolver os resultados à T-185. A validação do Editor contra a API real no Chromium, com MSW desligado, fica com o frontend.

Commit sugerido: `docs/record quest destination checks (t-185)`.
