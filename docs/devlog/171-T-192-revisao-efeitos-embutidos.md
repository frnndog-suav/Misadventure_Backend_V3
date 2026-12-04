# 171 — Revisão dos efeitos embutidos

- **Etapa** — T-192 (FE), FEAT-37, REQ-194 da SPEC-FRONTEND. Na SPEC-BACKEND, REQ-194 trata de negociação da IA.
- **Data** — 2026-12-04. Revisão concluída. Horas a preencher, duração `null`.
- **Referências** — Devlog 245 do frontend e CONTRATO v1.63, §2.16, FEATs 11, 12, 13 e complemento FEAT-11 / FEAT-37.

## Resultado da revisão

| Origem, alvo e fase | Ativação e duração | Cenário existente |
| --- | --- | --- |
| Habilidade da montaria, próprio jogador, Preparar fora de combate | `heal + immediate + mark: null` cura uma vez no uso autorizado. O teto é a vida máxima. A via de aventura exige alvo `self` e configuração elegível para fora de combate. Efeito direto com custo que falha é omitido. | `mount.test.ts`, REQ-157, linha 190. Vida 18 → 19, sem gasto de PA ou avanço do RNG. |
| Desfecho de evento aleatório, participante, êxito ou revés | `heal + immediate + mark: null` cura uma vez quando o passo é alcançado. Pausa para recompensa preserva o cursor. Se o participante estiver caído, a cura comum restaura zero PV. | `random-event.test.ts`, REQ-114/115, linha 1006, cura antes e depois das recompensas no êxito. REQ-126/127, linha 2230, revés após pagamento fatal com e sem pausa. |
| Desfecho de combate, participante processado, vitória ou derrota | O catálogo aceita `heal` com as durações de desfecho admitidas. O executor remove a ativação em solo e em grupo. Um passo só de cura termina sem alterar PV ou criar status. Num passo misto, seguem as ativações restantes e a duração delas, quando aplicável. | Filtro explícito em `Party.applyEventOutcomeEffect`. O teste de derrota na linha 887 de `random-event.test.ts` cobre a execução do revés antes do respawn. O cenário HTTP REQ-182/D-156 cobre recompensa pendente. Não foi localizado cenário que isole a supressão de cura em vitória ou derrota. |
| Habilidade de montaria em combate, alvo próprio, uso ativo | `heal + immediate` cura no uso da habilidade. | `mount.test.ts`, REQ-157, linha 276, e cenário HTTP REQ-182/D-156 de cura ou dano de montaria. |

`checkEventOutcomeEffect` é comum aos desfechos aleatórios e de combate. Aceita `restrictPayment`, `gainGold`, `loseGold`, `heal`, `loseLife`, `restoreVigor`, `gainPeak`, `modifierFlat`, `modifierPercent`, `drawCards`, `removeDebuffs` e `removeBuffs`. Rejeita variantes fora da lista e durações fora de `immediate`, `untilEndOfTurn`, `untilStartOfNextTurn`, `forOwnTurns`, `untilEndOfRound`, `forRounds`, `untilLeaveZone`, `whileInThisZone`, `infinite`, `untilPartyEnd`, `untilEventPhaseEnd` e `untilEventEnd`. Marca em efeito imediato, ausência de marca em efeito com duração e `restrictPayment` imediato também são rejeitados. Remoção de status direcionada a outro alvo passa pelo filtro de forma quando válida, mas é ignorada pelo executor de desfecho.

Em evento aleatório, uma duração admitida com marca pode registrar status. A cura continua pontual, no passo. `untilEventPhaseEnd` fica vinculada à fase executada e, assim como `untilEventEnd`, é removida na conclusão do encontro. O fechamento de desfecho de combate solo não faz essa limpeza de evento aleatório. A expiração dessas durações em desfecho de combate com outros efeitos permanece sem comprovação para autoria. Na vitória em grupo com ajudantes, Pico, Vigor e ouro ganhos são calculados em separado e retirados da execução por passo.

Em habilidade contínua, a duração configurada na habilidade substitui a do efeito. O registro de status com marca precisa ser cruzado com o consumidor da ativação e da expiração. O contexto de combate tem executores distintos para beneficiário jogador e oponente. O complemento FEAT-11 / FEAT-37 confirma `restrictPayment` em fontes executáveis nos termos do aditivo, incluindo `whileInThisZone` e expiração ao sair da zona, com evidência no devlog 170. Essa validação se restringe à ativação e aos contextos cobertos pelo aditivo.

## Verificação e ponte

- **Arquivos** — Esta entrada e o índice do devlog. Revisão de leitura do código, dos testes e do contrato.
- **Checks** — 327 testes passaram em quatro arquivos, cobrindo montaria, evento aleatório, regras de efeitos e schemas. O runner padrão parou antes dos testes por falha de cache do binding nativo do SWC no Windows. A bateria focada usou configuração temporária do Vitest com aliases do projeto e transformação padrão, removida após a execução. Nenhum E2E ou teste do frontend foi executado.
- **Ponte** — A autoria guiada com MSW pode usar cura imediata no uso da montaria e no desfecho de evento aleatório. Cura em desfecho de combate deve ficar fora das opções executáveis. As demais combinações sem evidência do consumidor ou da expiração permanecem pendentes. Para conferir os três casos em partida, usar jogador ferido acima de zero PV e abaixo do teto e isolar o passo de cura da variação de Pico e do respawn.
- **Commit sugerido** — `docs/review embedded effect execution (t-192)`.

## Entrega dos saves para validação no frontend

- **Data e horas** — 2026-12-04. Horas a preencher, duração `null`.
- **Ambiente** — API em `http://localhost:3333`, com o laboratório habilitado e PostgreSQL local. `GET /health` retornou 200 com `contractVersion: "1.62"`.
- **Dados** — A coleção descartável `content/t192-healing/` foi publicada pelo editor para esta rodada. A montaria `t192-healing.ponei` tem uma habilidade de cura imediata para si mesma, fora de combate. O evento `t192-healing.fonte` tem um passo de cura imediata em cada desfecho. Os três saves começam em 15/22 PV.

| Cenário | ID do save | Ação e resultado verificado via HTTP |
| --- | --- | --- |
| Montaria | `4db80e65-e0d8-4d1f-b1f7-288cfde466ad` | Em Preparar, usar Descanso do Pônei. 15 → 17 PV, 3 PA preservados. |
| Êxito | `44296dc7-7812-4865-b72a-751adf320928` | Resolver a Fonte da T-192 com o mínimo de 1 Vigor atendido. 15 → 18 PV, desfecho `success`. |
| Revés | `4e01475f-5968-4dea-8d1f-ef690e1d8c47` | Desistir na Fonte da T-192. 15 → 16 PV, desfecho `setback` com causa `gaveUp`. |

- **Verificações** — Os três POSTs passaram com HTTP 200. Após restaurar os estados iniciais dos saves descartáveis no PostgreSQL, os três GETs confirmaram 15/22 PV, a habilidade disponível na montaria e o encontro revelado nos dois saves de evento.
- **Pendência** — Validar os três cenários na interface com MSW desligado e trazer o resultado da T-192. Manter o backend e o PostgreSQL disponíveis até o retorno.
