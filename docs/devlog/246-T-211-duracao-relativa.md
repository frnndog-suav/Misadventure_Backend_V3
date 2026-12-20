# 246 — T-211 — Duração relativa de habilidade (FEAT-43)

2026-12-20 · concluída no backend · Spec 1.94 · Contrato 1.114 · Horas a preencher

## Objetivo e decisões

Implementar REQ-267 conforme o aditivo acordado na v1.113. Apenas efeitos de habilidade admitem whileAbilityActive com cardId nulo. O status recebe uma cópia da duração com a origem resolvida. O uso da Contínua continua indexado por ator e carta. Nenhuma migração de save ou SQL.

## Arquivos

- docs/SPEC-BACKEND.md, docs/CONTRATO.md, índice e entrada do devlog.
- Catálogo em value-objects/effect, _shared/editor-ability, create-ability, replace-ability, publish-ability e import-collection. Infra em content/card-schemas.ts e http/contract-version.ts.
- Campanha em combat/abilities.ts, combat/index.ts e entities/party/index.ts. Testes em take-party-action/random-event.test.ts e controllers create-ability, import-collection/batch, health e take-party-action/index.effects.

## Verificação e problemas

Na raiz, com PostgreSQL disponível e Nest iniciado pelo runner em schema isolado.

~~~bash
cd /d/Github/Misadventure_Backend_V3
npm test
CONTENT_DIR=test/fixtures/content npm run test:e2e -- ability abilities import-collection health/ take-party-action/
npm run typecheck
git diff --name-only -- '*.ts' | xargs npx eslint
git diff --check
~~~

Antes da correção, o status manteve null, o editor e os dois modos de importação recusaram null e o PUT aceitou carta inexistente. SWC precisou de execução fora do sandbox. Na regressão ampliada, o .env selecionava content. Com a fixture explícita restou a contagem antiga do REQ-100. A T-199 acrescentou fixture.rune-axe, agora verificada entre as 31 cartas.

Passaram 2.787 unitários, 288 E2E, TypeScript e ESLint dos arquivos alterados. O E2E de migração da T-210 depende de T210_CONTENT e foi ignorado. Roteiro do aditivo:

1. POST de buff de ataque +2 com cardId nulo retorna 201, PUT e publicação 200. GET, carta resolvida e exportação mantêm null. Importação avulsa e em lote aceitas. Inimigo também aceito.
2. No caso de uso, ativar a Contínua e o buff. O status aponta para a arma, remaining nulo, +2 por dois ciclos. Outra arma sem Contínua perde o bônus na primeira troca. No domínio, dois inimigos da mesma carta mantêm controles separados.
3. PUT com nao-existe retorna 400 CONTENT_INVALID em effects.0.duration.cardId.

## Retomada

Em 2026-12-20, o frontend confirmou EditorAbilitySummary sem efeitos. Correção textual em docs/CONTRATO.md v1.115 e atualização desta entrada. Diff conferido, sem alteração funcional ou novos testes. Entregar o contrato inteiro para T-289 (REQ-279, D-153). Aguardar validação integrada da FEAT-43.
