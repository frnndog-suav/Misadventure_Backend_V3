# 298 — T-253 — Entrega da FEAT-50

2026-12-28 · Backend concluído · SPEC-BACKEND v1.139 · CONTRATO v1.170 · ROADMAP v1.139 · Horas a preencher

## Objetivo e decisões

Preparar a T-365 após a T-364 e a T-252. REQ-308 a REQ-316, D-232 a D-236. O contrato v1.169 e o roadmap v1.138 foram a base da entrega. Sem mudança de regra, formato ou migração. O contrato passa a implementado (BE) e o roadmap registra o backend pronto. A validação depende do frontend.

## Arquivos

- `test/prepare-feat-50.cjs` e `test/prepare-feat-50.d.cts` preparam a cópia e os grupos. As requisições usam curl com JSON pela entrada padrão e chave nova por ação. O banco só recebe ajustes de preparação nos grupos recém-criados, antes da sessão.
- `src/infra/http/controllers/take-party-action/feat-50.e2e-spec.ts` executa o roteiro em schema isolado, com laboratório e cópia temporária. `list-avatars/defaults.e2e-spec.ts` cobre o outro ramo do cenário 10 com a galeria real.
- `src/infra/http/contract-version.ts`, `controllers/health/index.controller.e2e-spec.ts` e `client.http` registram a versão 1.170 e os pedidos de conferência.
- `docs/CONTRATO.md`, `docs/ROADMAP.md`, esta entrada e `docs/devlog/README.md`.

## Reprodução no backend

Com PostgreSQL disponível, o runner inicia a aplicação em processo e aplica as migrações no schema temporário. É preciso ter curl no PATH.

```bash
cd /d/Github/Misadventure_Backend_V3
npm test
CONTENT_DIR=test/fixtures/content npm run test:e2e
CONTENT_DIR=test/fixtures/content npm run test:e2e -- feat-50.e2e-spec.ts list-avatars/defaults health/index.controller.e2e-spec.ts index.combat-transitions index.combat.controller.e2e-spec.ts dimension-hint create-ability/index.controller.e2e-spec.ts create-card/index.controller.e2e-spec.ts get-lab-config/index.controller.e2e-spec.ts
npm run typecheck
git diff --check
```

Para reproduzir a entrega ao frontend, o autor inicia a API em outro terminal com a porta 3333 livre. O banco é o do .env local. Usar a cópia para o Editor.

```bash
cd /d/Github/Misadventure_Backend_V3
root="$(node test/prepare-feat-50.cjs content)" && CONTENT_DIR="$root" LAB_ENABLED=true PORT=3333 npm run start:dev
```

Após a confirmação do autor de que o Nest iniciou, o backend confere a versão e prepara os grupos. Repetir cria novos grupos. O preparador interrompe antes da criação se a API não tiver a arma de teste ou se o limite atual diferir de 40.

```bash
cd /d/Github/Misadventure_Backend_V3
curl -fsS http://localhost:3333/health
node test/prepare-feat-50.cjs campaigns
```

## Roteiro e resultados esperados

1. Abrir T-253 1. Lia é J. Os dois lobos têm Vigor, habilidade e fase aos 30%. Ambos começam com revealedInfo vazio.
2. Sondagem em E1. Conferir texto e alvo da ativação, depois a revelação de modifiers só em E1. Reabrir pelo GET.
3. t253-scan acrescenta abilities e vigor a ambos e conserva modifiers em E1.
4. Encerrar o turno de combate. A mordida de E1 aponta J e conserva as revelações.
5. Usar t253-hit em E2 e E1, encerrar o turno do mapa e abrir outro evento. A mesma carta começa sem revelações. A primeira tentativa usava chefes e esgotava o baralho após a vitória. Foram usados lobos comuns com fases e dois exemplares da carta.
6. T-253 6 tem 1 de Vigor. t253-hit custa 3 e fica indisponível com “Faltam 2 de Vigor.”.
7. T-253 7 já derrotou E2 e ganhou ataque extra. Sondagem só aceita E1. E2 aparece com “Este inimigo já foi derrotado.”. Após atacar E1 uma vez, resta um ataque e um único bloqueio do efeito, sem alvo, por fim da preparação.
8. T-253 8 usa t253-heal com 10/20 de vida. A cura nominal de 15 emite +10 e vida final 20.
9. Editar fixture.test-dimension. A pista “Dizem que as raízes mais velhas guardam promessas.” aparece na leitura, exportação e objetivos de grupo novo. Sem hint, os três retornam null.
10. A galeria de teste devolve avatarId nulo para os ajudantes. Com CONTENT_DIR=content, conferir a classe de cada ajudante pela tabela da FEAT-50 e a presença na galeria.
11. GET /lab/config e combate novo com 40 ciclos. T-253 11 simula um save anterior com limite persistido de 20.
12. Conferir 400 CONTENT_INVALID, campo, mensagem e preservação da carta. Inclui lista vazia, repetição, informação e alvo desconhecidos, duração, alvo sem escolha, titular incompatível e dica com 201 caracteres. Para informação desconhecida, o campo observado é effects.0.activation.0.info.0. Para alvo desconhecido é effects.0.activation.0.target. A tabela v1.169 agrupa os dois na linha de target. O E2E de REQ-315 já distingue os dois campos.

## Verificações

- 3.218 unitários aprovados e um ignorado. O SWC recusou o cache no sandbox e a suíte foi executada com o cache do usuário.
- Primeira execução E2E com conteúdo real do .env teve 56 falhas. Com as fixtures, 752 passaram, um foi ignorado e sete falharam. Os sete casos constam da entrada 275 em delete-asset, delete-collection, get-card (dois), get-editor-collection, list-collections e list-editor-collections. Permanecem fora da tarefa.
- Bateria final com nove arquivos e 46 E2E aprovados, incluindo os 12 cenários via curl. Typecheck, ESLint e Prettier dos arquivos da tarefa passaram.

## Ponte com o frontend

Após a confirmação do autor, GET /health em http://localhost:3333 retornou ok e 1.170. O modo campaigns criou os cinco grupos. GET confirmou a dica nos cinco, o segundo lobo derrotado no grupo 7 e limite 20 só no grupo 11. O roteiro via curl foi executado no runner para preservar os saves da entrega.

| Cenários | Nome | ID |
|---|---|---|
| 1 a 5 | T-253 1 a478d3 | bcc3342d-be6f-4d75-8f94-a99a5c9e67bc |
| 6 | T-253 6 f4c470 | dc1b65aa-866b-4c4c-8242-9c280f218f26 |
| 7 | T-253 7 621e6d | 287163bc-b500-446e-bd0b-2b73eff6dad8 |
| 8 | T-253 8 91c2e9 | 24aaf0c0-722f-44fb-aa4b-7e378e28a4d7 |
| 11 | T-253 11 d9480e | 637b7e8f-7d3c-4f90-a424-981c1be238a1 |

Levar CONTRATO v1.170 e ROADMAP v1.139 completos. Manter PostgreSQL e API com a cópia até o retorno da T-365. Para o segundo ramo do cenário 10, combinar com o autor a troca para content após os testes da cópia. Pendente a revisão do campo de erro do cenário 12. Sem validação do frontend nesta etapa.

## Retorno parcial da T-365 (2026-12-28)

O frontend informou 11 de 12 cenários aprovados com MSW desligado. No 10, três ajudantes com avatar nulo na galeria de teste. Falta criar grupo novo com a galeria real (REQ-309). Os grupos 1, 7, 8 e 11 avançaram.

No 12, todas as recusas ao salvar e quatro na importação (info vazia ou desconhecida, duração e dica longa). Publicação não exercitada porque o rascunho inválido não pode ser salvo. O BE aceita separar `effects.0.activation.0.info.N` e `effects.0.activation.0.target` com “Formato inválido.” na tabela do FE, conforme o preparador e o E2E de create-card (REQ-315). Sem mudança de código. Aguardar o retorno da galeria e o contrato corrigido. FEAT-50 permanece implementado (BE).

Após a troca para content pelo autor, GET /health em localhost:3333 retornou ok e 1.170. GET /catalog/avatars trouxe os 12 IDs da tabela com origin gallery. A URL da imagem do alquimista em localhost:8080 recusou conexão. O cenário 10 verifica os IDs no grupo novo e no catálogo. A exibição das imagens depende do serviço de assets.

## Commit sugerido

`feat/deliver feat-50 with scenario preparer (t-253)`
