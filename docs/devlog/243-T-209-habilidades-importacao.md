# 243 — T-209 — Habilidades na exportação e importação (FEAT-43)

Data 2026-12-19 · Concluída · REQ-265 · Spec v1.93 · CONTRATO v1.110 · Horas a preencher

## Objetivo e decisões

Retomada do 242. Exportar as habilidades citadas pelas cartas e pelos ferreiros, sem repetir, por id. Aceitar arquivos antigos sem abilities. A prévia acumula as habilidades das unidades aceitas. O import valida com a lista candidata e, antes de gravar, verifica os usos externos como no PUT. A gravação restaura a lista anterior se falhar a escrita da pasta.

LibraryAbility não inclui status. Para entradas novas adotamos o critério da migração da FEAT-43, publicada se usada por carta publicada, rascunho nos demais casos. Entradas existentes mantêm o status e, se iguais, também updatedAt. Relógio e parser por portas.

## Arquivos

- Em src/domain/catalog/application, repositories/content-store/index.ts, use-cases/_shared/ability-usage.ts, index.ts e index.test.ts de export-collection e import-collection, import-collection/preview.ts e o novo import-collection/abilities.ts. Em enterprise, value-objects/content/index.ts.
- Em src/infra, content/file-content-store.ts, http/content-editor.module.ts, http/presenters/collection-export-presenter/index.ts e E2E de controllers/export-collection/index.controller e controllers/import-collection/batch. Também test/fakes/in-memory-content-store.ts e o índice do devlog.

## Verificação e resultados

PostgreSQL confirmado pelo autor. O runner inicia a aplicação em processo.

~~~bash
cd /d/Github/Misadventure_Backend_V3
npm test -- --pool=vmForks
npm run test:e2e -- --pool=vmForks --no-file-parallelism import-collection export-collection
npm run typecheck
~~~

Falha inicial no unitário de exportação e nos dois E2E novos. SWC exigiu execução fora do sandbox. Ajustados o acesso a error.details.usedBy no teste e a comparação do catálogo antes e depois da prévia, pois test/fixtures/content/assets.json já contém uma imagem.

Passaram 2785 unitários em 217 arquivos e 33 E2E em 4 arquivos. Typecheck, ESLint dos arquivos alterados e git diff --check sem erros. Prettier aplicado. Suíte E2E completa não executada.

Roteiro automatizado REQ-265 em batch.e2e-spec.ts. Importar equipamento publicado com single-cut retorna 201 e exportar traz a habilidade. Outra coleção com holder enemy recebe 409, ou 400 com single-one.sword em usedBy ao substituir. A habilidade permanece intacta e o id da coleção continua livre. Troca compatível de poder para 9 aparece na leitura seguinte. No lote, duas entradas iguais passam e a divergente falha em collections.2.abilities.0.id na prévia e na gravação.

Contrato acordado sem alteração. Próxima tarefa T-210, verificação e entrega para o frontend, aguardando autorização.

Commit sugerido — `feat/import and export collection abilities (t-209)`
