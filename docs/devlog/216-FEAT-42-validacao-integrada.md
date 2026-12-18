# 216 — FEAT-42 — Validação integrada de Amplificar

2026-12-17 · concluída · Spec 1.88 · Contrato 1.106 · Horas ___

## Retorno do frontend

A T-275 (devlog 397 do frontend) encerra a pendência do registro 215. O autor confirmou os cenários de REQ-250 a REQ-256 contra a API 1.105, sem MSW e sem divergências. A versão 1.106 registra a validação e mantém o formato da API.

## Resultados observados no frontend

- Machado Rúnico com Poder 5, +4 por unidade, limite 3 e duas unidades pagáveis com hand-1 e hand-2. Quatro unidades deram 409 amplifyUnitsExceeded e três deram 409 notEnoughAmplifyCost. Os dois pagamentos inválidos deram 409 paymentInvalid. Com −1, 400 notNonNegativeInteger em amplify.units. Arma sem Amplificar deu 409 notAmplifiable. Cada recusa preservou a campanha integral.
- No Chromium, ambos os ataques deram 200 e Vigor 8. Com duas unidades, Poder 13, dano 24, vida inimiga 176, uma carta na mão e duas descartadas. Sem Amplificar, Poder 5, dano 15, vida 185, três na mão e zero descartadas. O histórico indicou 2×. O Poder foi calculado pelo catálogo e pelas unidades confirmadas.
- Editor com coleções inéditas. Amplificar em inimigo e maxUnits 6 deram 400 CONTENT_INVALID nos campos esperados. Prévia em lote com 200 e dois itens rejected.

## Sincronização e verificação

Copiados integralmente docs/CONTRATO.md v1.106 e docs/ROADMAP.md v1.71 do frontend. SHA-256 idêntico nos dois pares. Atualizados este registro, docs/devlog/README.md e docs/devlog/tempo.html. Para conferir em Git Bash a partir da raiz do backend, executar `git diff --check` e `sha256sum {.,../Misadventure_Frontend_V3}/docs/{CONTRATO,ROADMAP}.md`. Sem erros de espaços. Sem nova execução dos testes nesta etapa documental.

## Pendência

A revisão de conteúdo pelo autor segue pendente na T-203 (registro 214) e na T-276 do frontend. Nenhuma revisão iniciada nesta etapa.
