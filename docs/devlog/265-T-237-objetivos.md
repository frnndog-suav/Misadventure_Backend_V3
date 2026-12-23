# 265 — T-237 — Objetivos da coleção

2026-12-22 · implementação concluída · SPEC-BACKEND v1.107 · CONTRATO v1.135 · horas a preencher

## Objetivo e decisões

FEAT-19, REQ-293 e REQ-294. O presenter calcula os passos com os itens atuais de cada membro. O agregado registra a conclusão direta ou por chefe no save v12, sem migração. O repositório recupera os resumos dos recibos do grupo para saves com resumo e sem histórico. A chave é dimensão e data. Lacunas antigas sem recibo não são inferidas. O resumo congelado mantém current nulo até a preparação da sucessora, inclusive na projeção idle.

## Arquivos

- docs/SPEC-BACKEND.md, docs/CONTRATO.md, docs/ROADMAP.md (v1.99 combina as duas v1.98 e v1.100 registra a entrega), docs/devlog/README.md e esta entrada.
- Entidade party e take-party-action/random-event.test.ts.
- DrizzlePartyMapper e teste, drizzle-parties-repository.ts, schema/parties.ts.
- PartyPresenter e objectives.test.ts, contract-version.ts (v1.135), E2E de create-party, health e start-session/dimension-completion.

## Passos e resultados

Na raiz do backend, npm test -- objectives.test.ts drizzle-party-mapper.test.ts confirmou três falhas iniciais. A suíte revelou 26 falhas de compatibilidade, corrigidas omitindo o histórico vazio na gravação. npm test -- objectives.test.ts reproduziu o caso idle antes da correção. npm test passou em 2.893 testes de 223 arquivos. npm run typecheck, ESLint nos arquivos alterados e git diff --check passaram.

## Integração

A primeira execução de npm run test:e2e usou o catálogo local em parte da suíte (54 falhas). A revisão automática recusou repetir no banco dos saves. Em banco temporário exclusivo, CONTENT_DIR=test/fixtures/content npm run test:e2e teve 638 aprovados, 16 falhas e um ignorado. Comparação nos arquivos com falha usando 0d248e4. O teste de criação esperava a projeção sem paymentRestrictions. Atualizada essa expectativa preexistente. Reexecução em outro banco temporário com CONTENT_DIR=test/fixtures/content npm run test:e2e -- create-party/index.controller start-session/dimension-completion health/index.controller grant-to-member/index.controller get-party/index.controller passou em 33/33. Restam 15 falhas da execução ampla em catálogo, editor, prioridades, combate e missões. Sem alteração dessas áreas.

GET /health nas portas 3000 e 3333 retornou ok e contrato 1.135. GET /parties/nope retornou 404 PARTY_NOT_FOUND. Conferidos por GET e consulta de leitura ao PostgreSQL os 65 saves com resumo, todos com a conclusão correspondente sem duplicação. Costa Velha retornou steps vazio. O catálogo ativo não contém as dimensões da fixture. Preparada cópia temporária com node test/prepare-feat-19.cjs content base, aceita por loadContent.

## Retomada

Disponibilizar a fixture na API para T-321 e validar os nove cenários do aditivo. Com 2 e 1 fragmentos separados, o chefe fica oculto. Com 3 juntos, revelar a zona. Reabrir e conferir o histórico sem duplicação. Aguardar o retorno do frontend antes de marcar validado.

## Validação da API com a fixture após 6fabe02

2026-12-22 · horas a preencher. GET /health em http://localhost:3000 confirmou 1.135. Catálogo com fixture.shard × 3 na Mina Velha, sem chefe. Criados seis grupos T-237 com POST /parties e abertura de sessão. Apenas nos três novos grupos de conclusão, ajustada a zona para fixture.old-mine no PostgreSQL. Doações pela rota de laboratório. GET confirmou as quantidades, faltas e passos após cada preparação.

| Grupo | ID | Resultado |
| --- | --- | --- |
| Inicio | 04ef19ab-3295-474c-bf74-32ba73a8b7a7 | 0 de 3 |
| Parcial | 9428b9b2-9486-4a0c-b032-25d238f26c84 | 1 de 3 |
| Divididos | d68c00df-9000-4655-a5fa-6fb412f13e6d | 2 e 1, só coleta |
| Congelar | e8632c59-c7c6-40b6-be46-3f4323a09a34 | ação liberada |
| Passagem | 63d0030f-d19d-44be-9c3d-14c561087db0 | ação liberada |
| Historico | f92d6ee5-a5df-41c2-9180-58a87922d8b7 | conclusão executada, frozen, current nulo e uma conclusão preservada no GET |

Retorno FE pendente. Concluir Congelar antes de publicar fixture-next.next-dimension, depois retomar e testar Passagem. O perfil base não tem chefe. Manter PostgreSQL e backend disponíveis. Único arquivo alterado nesta verificação, esta entrada.
