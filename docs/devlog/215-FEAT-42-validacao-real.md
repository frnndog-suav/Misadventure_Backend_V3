# 215 — FEAT-42 — Preparação da T-275 do frontend

2026-12-17 · preparação concluída · Spec 1.88 · Contrato 1.105 · Horas ___

## Objetivo e procedimento

Disponibilizar quatro combates para o frontend sem MSW. Repetir o procedimento do registro 213 com o conteúdo temporário. O preparador ajusta actionPointsPerTurn para 1 e cria novas campanhas a cada execução. Usar os IDs impressos pelo preparador.

## Verificações na API real

- localhost:3333, /health ok, contrato 1.105. Machado com cleave, Poder 5, +4 por unidade. Vigor 10, inimigo com 200 de vida, limite 3 e 2 pagáveis (hand-1 e hand-2).
- Em opcao-e-recusas, 4 e 3 unidades, Destreza e duas cartas para uma unidade deram os quatro 409 previstos. Com -1, 400 em amplify.units. Em sem-amplify, 409 notAmplifiable. GET das duas campanhas idêntico antes e depois.
- Editor, POST /lab/content/import com CollectionExport v1 de uma carta e IDs inéditos. Copiar cleave para o primeiro inimigo de fixture.howling-wolves ou definir maxUnits 6 em fixture.rune-axe. Ambos deram 400 CONTENT_INVALID no campo esperado. A prévia em lote com ID fixture devolveu 200 com item rejeitado por CONTENT_ID_TAKEN.
- Amplificado e sem-amplificar preservados para o frontend. Resultados esperados no registro 213.

## Arquivos e pendência

Somente esta entrada e o índice do devlog. Aguardar o retorno da T-275 antes de marcar a FEAT como validada.
