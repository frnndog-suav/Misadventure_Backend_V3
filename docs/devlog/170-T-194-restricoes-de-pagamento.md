# T-194 (FE) — Restrições de pagamento no backend

- **Data** — 2026-12-04
- **Status** — implementado (BE), aguarda validação do frontend
- **Referências** — REQ-195 do frontend, SPEC-BACKEND v1.53, CONTRATO v1.62, devlog 169. Revisão inicial `6eedeaa`.
- **Horas** — a preencher pelo autor

## Implementação

- O catálogo e a validação de conteúdo aceitam `restrictPayment`. O domínio reúne os bloqueios das fontes ativas e os apresenta em `PlayerState.paymentRestrictions`.
- Preparar informa a instrução geral e as escolhas manuais por índice. O pagamento simula a alocação sobre cópias distintas e filtra as cartas com qualquer atributo bloqueado. Eventos e missões mantêm o ledger e filtram as candidatas da parte em aberto.
- As recusas do pagamento reavaliam a intenção com as regras anteriores para preservar a precedência. O backend cobra deslocamento na origem e conserva os destinos no mapa quando PA está bloqueado. O status `whileInThisZone` acompanha a zona do membro no save v11 e expira na saída, no deslocamento forçado e na troca de dimensão.

## Arquivos

- Modelo e validação em `src/domain/catalog/enterprise/{value-objects/effect,effect-rules,catalog-integrity}` e `src/infra/content/effect-schemas.ts`.
- Projeção e execução em `src/domain/campaign/enterprise/{payment-restrictions,effect-payment,activatable-effects,available-actions,combat,random-event,blacksmith,zone-quests,entities/party,player-status}`, nos casos de uso da campanha e no `PartyPresenter`.
- Leitura e gravação do status no `DrizzlePartyMapper`. Testes focados no domínio, na projeção, no mapper, no mentor e no E2E de efeitos da FEAT-11.
- Spec e catálogo de efeitos atualizados com os critérios acordados.

## Verificação

- Typecheck e ESLint dos arquivos TypeScript alterados aprovados. A validação de conteúdo passou com três coleções e 71 cartas.
- A suíte unitária executou 2164 testes no primeiro passe completo após as correções, com 2142 aprovações e 22 falhas preexistentes, reproduzidas em `6eedeaa`. As falhas são de fixtures de conteúdo (5), saves legados nos mappers (16) e autoria da vez (1). O teste adicional de Vigor e de atributos acumulados passou na bateria focada de restrições.
- Os testes focados verificaram índices 0 e 2 em Preparar, duas cópias distintas, indisponibilidade com uma única cópia, carta mista, classificação dos dois tipos de requisito, sorteio, descarte integral, ouro do mentor, Vigor, recusa do movimento com zero PA e expiração após deslocamento forçado. Os testes de reabertura pelo mapper verificaram projeção, motivos distintos de recusa com 3 e 0 PA e igualdade do save após a intenção recusada.

## Verificação HTTP e retomada

- Supertest com NestJS no runner e schema isolado no PostgreSQL local. Passaram 54 de 55 testes na bateria de efeitos, eventos, missões, combate e saúde. O E2E legado de REQ-107 falhou ao ler a fixture v6, cujas quatro chaves de configuração de simulação da IA são recusadas pelo schema legado. O mesmo erro já ocorria nos testes de mapper da revisão inicial.
- Com 3 PA, o POST de saída retornou `paymentRestricted`. Com 0 PA, retornou `noActionPoints`. Ambos preservaram os destinos e a linha completa do save. Após reabrir o save e sair por uma rota ofertada pela projeção, o bloqueio local expirou e o permanente continuou ativo.
- O `GET /health` confirmou o contrato v1.62 no runner. Para validar no frontend, disponibilizar o backend v1.62 e levar a cópia integral de `docs/CONTRATO.md`. Executar os cenários da seção “Restrições de pagamento” com MSW desligado e trazer os resultados por cenário.
