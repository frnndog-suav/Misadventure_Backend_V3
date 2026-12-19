# 242 — T-208 — Slot de habilidade no ferreiro (FEAT-43)

Data 2026-12-19 · Concluída · REQ-264 · Spec v1.93 · CONTRATO v1.110 · Horas a preencher

## Objetivo e decisões

Retomada do 241. Oferta e aplicação conferem o tipo do slot, o titular e as restrições de equipamento (D-211). A substituição também confere o tipo salvo. A configuração de efeito já cobre custo e limiar. Por D-209(a), a cópia aplicada guarda a referência por abilityId sem copiar a habilidade. A leitura do catálogo associa a lista ao equipamento por uma propriedade não enumerável, fora do JSON. Efeitos antigos mantêm suas habilidades.

## Arquivos

- Em src/domain/catalog/enterprise, value-objects/card/index.ts e ability-references/index.ts.
- Em src/domain/campaign/enterprise, blacksmith/index.ts, blacksmith/index.test.ts e equipment-state/index.ts.
- Criado src/infra/http/controllers/take-party-action/ability-enchantment.controller.e2e-spec.ts. Atualizado o índice do devlog.

## Verificação e resultados

Com PostgreSQL disponível, o runner inicia a aplicação em processo.

~~~bash
cd /d/Github/Misadventure_Backend_V3
npm test -- --pool=vmForks
npm run test:e2e -- --pool=vmForks index.blacksmith.controller ability-enchantment.controller index.workshop.controller specialization.controller
npm run typecheck
~~~

O unitário inicial aceitou indevidamente habilidade de inimigo. O E2E inicial falhou no boot. Na regressão, preservada a identidade das cartas sem abilityIds e separado o E2E em arquivo próprio para isolar CONTENT_DIR. SWC exigiu execução fora do sandbox.

Passaram 2783 unitários em 217 arquivos e 26 E2E em 6 arquivos. Typecheck e ESLint sem erros, Prettier aplicado aos seis arquivos TypeScript. Domínio sem novas dependências externas, com rolagens controladas pelo helper rolls. Suíte E2E completa não executada.

No slot ability sem etiqueta Espada, só pony-rest aparece. Pedir heal ou sword-rest resulta em 409 com enchantSlotUnavailable ou enchantmentNotOffered, respectivamente. Com limiar zero, pony-rest retorna 200 e aparece em usableAbilities após GET. No unitário, D20 12 falha e 13 aplica por 100 ouro. A releitura usa o poder atualizado.

Ponte — contrato acordado sem alteração. Próxima tarefa prevista T-209 (REQ-265), aguardando autorização.

Commit sugerido — `feat/add blacksmith ability slots (t-208)`
