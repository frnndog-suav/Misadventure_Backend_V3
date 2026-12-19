# 244 — T-210 — Verificação e entrega da FEAT-43

2026-12-19 · concluída no BE · Spec 1.93 · Contrato 1.111 · Horas a preencher

## Objetivo e arquivos

Retomada do 243. REQ-259 a REQ-266. O preparador test/prepare-feat-43.cjs cria cópias temporárias. test/verify-feat-43.cjs chama curl.exe e ajusta a trava apenas na campanha nova pelo PostgreSQL. Registro neste arquivo e no índice.

## Verificação

Com PostgreSQL disponível, no Git Bash do autor

~~~bash
cd /d/Github/Misadventure_Backend_V3
export CONTENT_DIR="$(node test/prepare-feat-43.cjs content)"
LAB_ENABLED=true npm run start:dev
~~~

Em outro terminal, com a API na porta 3333 e sem edição concorrente da configuração

~~~bash
cd /d/Github/Misadventure_Backend_V3
node test/verify-feat-43.cjs
~~~

API real 1.106. Seis habilidades. Paginação, filtros, criação, recusa de rascunho e de inimigo, publicação, catálogo, edição viva na espada e no ferreiro, remoção em uso e livre conferidos. A API rejeita armor em fitSlot e equipmentRestriction.slots.0 com 400. O enum do contrato usa torso, que passa no filtro e produz 400 com usedBy no PUT conforme esperado.

Guerreiro sem especialização recebeu classRestricted. Cavaleiro equipou e só viu knight-rest com a trava cumprida. Ferreiro ofereceu apenas flame-cut, recusou heal e sword-only e persistiu fixture.flame-cut ativa. Cada execução cria duas campanhas. A configuração temporária de ouro e limiar foi restaurada (10 e 13). ESLint passou. Segunda execução do migrador em cópia sem trabalho. Relatório original com 198 habilidades, 17 arquivos, 25 renomeações, zero legados e zero divisões.

## Migração e entrega

A porta 3334 recusou conexão. O runner E2E abriu a aplicação Nest em porta temporária com PostgreSQL isolado por schema e curl por HTTP. O teste de migração só executa com T210_CONTENT e usa o histórico anterior a f6eb78a.

~~~bash
cd /d/Github/Misadventure_Backend_V3
export T210_CONTENT="$(node test/prepare-feat-43.cjs migration)"
node dist/infra/content/migrate-abilities.cli.js "$T210_CONTENT"
npm run test:e2e -- --pool=vmForks --no-file-parallelism list-editor-abilities/migration health/index.controller --reporter=verbose
npm run typecheck
git diff --check
~~~

SWC exigiu execução fora do sandbox. Dois E2E passaram, incluindo src/infra/http/controllers/list-editor-abilities/migration.e2e-spec.ts. As duas páginas trouxeram os 198 ids do arquivo. Conferidas 72 referências em equipamentos, 112 em eventos de combate e 2 na dimensão de 123-123-123. A adaga-serrilhada-de-latao trouxe golpe-rapido com os dados anteriores à migração. Typecheck, ESLint dos arquivos de código da etapa e diff sem erros. Suíte completa não executada.

Atualizados docs/CONTRATO.md 1.111 (exemplos com torso), docs/ROADMAP.md 1.77, src/infra/http/contract-version.ts e controllers/health/index.controller.e2e-spec.ts. Verificador repetido com sucesso em http://localhost:3333 com /health 1.111. Campanhas finais 0846c4b2-bd4e-4d60-88e3-57a11a37aa78 (Cavaleiro) e 5ca0abae-9844-44c0-893a-aae7f81df61e (ferreiro). Entrega implementado (BE), aguardando retorno do frontend para validar. A porta 3333 está com a fixture, a validação da coleção migrada no frontend requer trocar o conteúdo.
