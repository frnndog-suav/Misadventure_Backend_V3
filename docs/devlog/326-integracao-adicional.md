# 326 — Campanhas adicionais de integração

2026-12-29 · SPEC-BACKEND 1.156 · CONTRATO 1.189 · Horas `null`

## Reprodução

Com API e banco locais disponíveis, na raiz do backend, `node test/prepare-feat-59.cjs --extra` cria seis grupos novos e mostra seus IDs. Sem o argumento, mantém os quatro cenários anteriores. As duas opções foram executadas, os estados conferidos pela API e o lint do preparador passou. Os grupos descartáveis desta rodada foram removidos, mantendo seis novos em estado inicial.

O preparador altera apenas os grupos que acabou de criar. Os casos de revelação e descarte são estados posteriores simulados, sem publicar rascunhos nem acrescentar regras.

## Resultado integrado

API local v1.188, Chromium, MSW desligado. Os dois aditivos da FEAT-39, FEAT-56 e FEAT-58 completaram os cenários de contrato entre esta rodada e a anterior. Sem mudança de formato ou comportamento da API. A versão 1.189 registra apenas a validação.

- FEAT-56. Ladino e Patrulheiro começaram com a Técnica de Destreza disponível. Usar a do Ladino desativou apenas o botão dele. Em outro grupo, o primeiro ataque manteve o turno com mais um ataque, sem uso anterior da Técnica. A API recusou a Técnica com 409 techniqueUnavailable e manteve o estado dos membros. Na vez do ajudante, aceitar o convite e usar a Técnica no turno de combate do humano consumiu o uso sem trocar o turno.
- FEAT-58. Ao abrir as sessões, o navegador mostrou “Ajudante 1 usou Recuperar.” com healed false e “Ajudante 1 entrou no ferreiro.” no conserto. A rodada anterior verificou mercado, cura e reenvio.
- FEAT-57, cenário 4. O carrossel exibiu Força e Destreza nessa ordem após a retirada simulada de Resistência do meio. Falta um efeito real que retire só a carta central.
- FEAT-59, cenário 5. Com abilities já revelado no save de teste, a carta mostrou Presença Opressora e a explicação do bloqueio. A ativação em jogo permanece pendente. Laudo em Branco e Golpe de Sondagem estão em rascunho. Nenhum conteúdo publicado foi alterado.
