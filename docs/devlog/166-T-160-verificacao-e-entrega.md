# 166 — T-160 — Verificação real e entrega para a T-182

- **ID** — T-160 · **FEAT** — FEAT-38 · **Data** — 2026-12-03 · **Status** — concluída · **Spec** — v1.52 · **Contrato** — v1.57 §3.38 · **Horas** — a preencher

## Ambiente

- API em `http://localhost:3333`, laboratório habilitado. `GET /lab/config` devolveu `200`. `GET /health` devolveu `200` com `contractVersion: "1.53"` no primeiro passe e `"1.57"` na repetição final da bateria.
- Cópia de teste em `%TEMP%/t160-HVzl3N`. O manifesto `%TEMP%/t160-HVzl3N.json` contém o estado inicial e os IDs de cada save e membro. O preparador fica em [scenarios.mjs](fixtures/t-160/scenarios.mjs).
- PNG `b78a28269a30bb868511ae366143b5b3e44ca9cdcdf49567b1e2702681f806c1.png` servido em `http://localhost:8080/assets`. Os bytes HTTP conferiram com o arquivo que a API escreveu na cópia descartável.

## Verificações

- REQ-219. Básicas padrão sem vínculo e exclusivas básica, sinérgica e aprimorada com vínculo classificadas no catálogo, Editor e exportação. As três formas exclusivas recusaram publicação sem arte em `artAssetId` e publicaram com a imagem válida.
- REQ-220. A publicação da classe de teste recusou a exclusiva em `starterDeck.0.cardId`. Saves novos de guerreiro receberam o pré-pronto sem estoque. Guardar uma composição padrão e desmontar o pré-pronto manteve o cofre sem unidades.
- REQ-221 e REQ-222. `adjustDeck` e `editBuild` expuseram oferta ilimitada das padrões, sete exclusivas e teto quatro para sinérgica e aprimorada. O pedido de sete passou e moveu as unidades. O de oito e o da quinta cópia acima do teto retornaram `409` e preservaram o estado consultado.
- REQ-223. `prepare` e `useVault` entregaram sete exclusivas comuns e uma sinérgica incomum. Os totais conferiram no estoque persistido. Com apenas uma básica padrão e uma sinérgica legada sem arte na coleção, os dois pedidos retornaram `boosterEmpty` e preservaram o booster fechado.
- REQ-224. Após reiniciar a API, a básica vinculada sem `attributeArt` manteve o ID, a classificação exclusiva e a imagem. A sinérgica legada publicada sem arte retornou `exclusive`, com vínculo e URL nulos, no catálogo, Editor e exportação. Reabrir e regravar a referência sintética no formato anterior à FEAT preservou build com a sinérgica, deck guardado, mão, descarte e estoque padrão.
- 46 E2E em quatro suítes passaram com PostgreSQL e uma configuração temporária do Vitest com emissão de metadados pelo TypeScript. O runner padrão falhou ao carregar o binding nativo do SWC. A configuração temporária foi removida.

## Dados para a T-182

Use `VITE_API_URL=http://localhost:3333` com MSW desligado. Os saves foram restaurados ao fim da bateria, com Lia como membro ativo e 3 PA.

| Cenário | Save | Membro |
|---|---|---|
| Pré-pronto e decks guardados | `5e0604db-0915-4635-be4c-649d312d6658` | `2e22bd6e-3e4e-4e56-be04-b0cc43970ac0` |
| Build pela pasta | `0ed12b34-6b3f-40dc-8098-2ce6066fb456` | `e7caf13a-307c-447b-93f4-2543472063f4` |
| Build pelo cofre | `8f7ca779-43fc-448d-ac90-0637e3aae187` | `0d0ffc35-c6ab-43a0-9765-2c3a3c6ceb4a` |
| Booster no inventário | `ccd444d1-fe8e-401e-92db-7b72001dc6d0` | `adb126de-c3ec-4c0d-9b0a-f293ade30579` |
| Booster no cofre | `206c20a1-9674-4c0c-b817-dd9d84977692` | `19e7d92d-fca3-4e01-9a06-6dfe63819c9b` |
| Booster vazio no inventário | `4e4e6d01-4179-4451-886a-e8708b929c60` | `693614c8-4fdf-49d9-a40a-d17394017c99` |
| Booster vazio no cofre | `165b3233-f84e-4f3d-9f8d-cb0236dd93fc` | `2bbae8b5-ee31-4f27-9dcb-c1f76954711b` |
| Save legado | `cb1aae5d-243a-4427-a246-8f2edcd9bba4` | `363c38e2-1db3-40a6-b19c-de0393a1e80d` |

1. **Editor e catálogo.** Abra `fixture.strength-basic`, `fixture.endurance-basic`, `fixture.strength-exclusive`, `fixture.t160-synergy`, `fixture.t160-enhanced` e `t160-empty.legacy-synergy`. Esperar arte padrão nas duas primeiras, o PNG nas três vinculadas e arte genérica na sinérgica legada. Simule URL indisponível na exclusiva vinculada e confira a arte genérica com a classificação preservada. O rascunho `fixture.t160-draft` permite testar a recusa de publicação por `artAssetId`. A classe `mage` é o rascunho incompatível e `warrior` é a publicada válida.
2. **Pré-pronto e decks.** O save começa com 30 Resistências e 30 Forças padrão no slot guardado e sem estoque dessas cartas. Guarde uma composição de 60 Forças padrão e desmonte o slot inicial. Esperar apenas a nova composição e estoque padrão vazio.
3. **Build.** Em cada save há sete `fixture.strength-exclusive`, cinco `fixture.t160-synergy` e cinco `fixture.t160-enhanced` na fonte da operação. Tente primeiro 30 Resistências, 22 Forças padrão e oito exclusivas. Esperar `notOwned`, sem alteração de estoque, build, PA ou `savedAt`. Tente cinco sinérgicas e espere `copyLimitExceeded`. Por fim, use 30 Resistências, 23 Forças padrão e sete exclusivas. Esperar build de 60, sete unidades transferidas e oferta da exclusiva ainda em sete.
4. **Boosters.** Abra `t160-booster.pack` nas duas fontes. Esperar sete `t160-booster.exclusive` e uma `t160-booster.synergy`, contabilizadas na pasta ou no cofre. Repita com `t160-empty.pack` e espere `boosterEmpty` com estoque intacto.
5. **Legado.** A build contém 31 Resistências, 28 Forças padrão e uma `t160-empty.legacy-synergy`. O deck guardado tem 60 Forças padrão, a pasta tem duas Forças e o cofre três Resistências. A pilha contém Força e Resistência, a mão tem Força e o descarte tem Resistência. Confira a preservação após encerrar e reabrir a sessão.

## Restauração e fechamento

Com PostgreSQL disponível e os saves de teste sem interação na interface, restaure o estado inicial dos oito saves a partir do manifesto. O comando reporta falhas pelo código de saída e termina sem saída quando conclui.

```bash
cd /d/Github/Misadventure_Backend_V3
DATABASE_URL='postgresql://docker:docker@localhost:5432/misadventures' \
T160_CONTENT="$(cygpath -m "$TEMP")/t160-HVzl3N" \
node docs/devlog/fixtures/t-160/scenarios.mjs restore
```

Para reproduzir do zero, inicie a API com outra cópia descartável de `test/fixtures/content` e nginx montado em seus `assets`. Use o mesmo bloco com o novo `T160_CONTENT` e o modo `setup` para gerar conteúdo, IDs e manifesto. Reinicie a API com essa cópia para carregar as cartas legadas do disco e execute o modo `verify`. Esse modo restaura os saves antes e depois da bateria.

Arquivos da entrega: preparador e roteiro, índice do devlog, SPEC-BACKEND, CONTRATO, ROADMAP, constante de versão do contrato e E2E do health.

## Retorno da T-182

Em 2026-12-03, o frontend confirmou no devlog 229 a aprovação dos cenários do CONTRATO v1.57 §3.38 nos oito saves deste roteiro. A rodada usou a API real em `http://localhost:3333`, com MSW desligado e `GET /health` retornando `contractVersion: "1.57"`. No Editor, o bloqueio da URL do PNG exibiu a arte genérica na básica exclusiva e preservou a classificação e o vínculo.

A FEAT-38 foi fechada sem pendências de validação. O CONTRATO v1.58 e o ROADMAP v1.50 registram o fechamento documental. Para repetir a bateria, restaure os saves de teste conforme o roteiro acima.
