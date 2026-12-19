# 241 — T-207 — Especializações nas restrições (FEAT-43)

Data 2026-12-19 · Concluída · REQ-263 · Spec v1.93 · CONTRATO v1.110 · Horas a preencher

## Objetivo e decisões

Aplicar README §17.3 e REQ-263. Sem restrições, o acesso é livre. Para equipar, basta possuir uma classe ou especialização listada. Para usar a habilidade, uma delas precisa estar ativa. A verificação usa o deckLockMet calculado pelo agregado. Conteúdo antigo recebe uma lista vazia (D-207).

## Arquivos

- campaign/enterprise — combat/abilities.ts, effective-modifiers/index.ts e index.test.ts, entities/party/index.ts e prepare.test.ts.
- catalog/application/use-cases — _shared/class-validation.ts, create-card, publish-card, replace-card e import-collection (index.ts e classes.test.ts na importação).
- catalog/enterprise — ability-references/index.ts, catalog-integrity/index.ts e index.test.ts, value-objects/card/index.ts.
- infra/content — card-schemas.ts, content-messages.ts e load-content.test.ts.
- infra/http/controllers/create-card/specialization.controller.e2e-spec.ts — editor, equipamento e opções de aventura.

## Retomada e verificações

Retomada sobre 26c52a7 com implementação e testes locais. A primeira execução teve 2780 aprovações e uma falha em REQ-10. Atualizada a expectativa de leitura de equipamento sem o campo. Resultado final dos unitários com vmForks — 2782 aprovações em 217 arquivos. Typecheck, build, ESLint e Prettier nos arquivos TypeScript alterados passaram. Diff do domínio revisado quanto a dependências e determinismo.

~~~bash
cd /d/Github/Misadventure_Backend_V3
npm test -- --pool=vmForks
npm run typecheck && npm run build
~~~

## Roteiro e resultados

Com PostgreSQL disponível, executar o cenário Especialização em schema isolado.

~~~bash
cd /d/Github/Misadventure_Backend_V3
npm run test:e2e -- --pool=vmForks specialization.controller publish-card/ replace-card/ import-collection/index.controller index.prepare.controller
~~~

Esperado — Guerreiro sem Cavaleiro recebe 409 classRestricted. Cavaleiro com trava pendente equipa sem receber knight-rest em usableAbilities. Com a trava cumprida a habilidade aparece. O teste prepara os dois estados diretamente no save isolado. No editor, classe inválida deve retornar 400 CONTENT_INVALID.

O primeiro boot revelou que a classe de teste precisava de quatro opções. Após ajustar a fixture, o editor recusou Cavaleiro válido com 400. O teste de importação reproduziu a falha. A validação passou a receber as classes do editor e, na importação, as do arquivo junto às das outras coleções. Passaram os 49 E2E selecionados em 9 arquivos, incluindo os três cenários de REQ-263. A suíte E2E completa não foi executada.

Ponte — FEAT-43 acordada. Sem mudança contratual. Próxima tarefa prevista — T-208, aguardando autorização.
