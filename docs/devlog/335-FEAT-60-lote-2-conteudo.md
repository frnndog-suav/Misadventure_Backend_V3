# 335 — FEAT-60 — Conteúdo e validação do lote 2

2026-12-30 · aguardando revisão · T-282 · SPEC-BACKEND 1.165 · CONTRATO 1.201 · ROADMAP 1.172 · Horas `null`

O frontend confirmou a T-437 (159864e), com 112 testes e dois cenários no Chromium. A aceitação dos gatilhos liberou o conteúdo.

## Mudanças

- REQ-360. A validação compartilhada pelo Editor e pela importação aceita os dois gatilhos em especialização, equipamento e montaria. O bônus por alvo admite apenas modificadores fixos de Ataque, Precisão e Perfuração sem custo, enquanto a fonte estiver ativa. A reação ao dano de habilidade aceita limite. Fuga e vantagem elemental passivas exigem as mesmas fontes.
- REQ-346. Em content/base/class.json foram preenchidos somente os efeitos vazios e as descrições nulas de Necromante, Exorcista, Elementalista, Mestre das Sombras e Celestial. EFEITOS-CATALOGO 1.4 e PROMPT-GERACAO-DE-CARTAS acompanham o contrato.

## Conferência

Cinco testes falharam antes da implementação e passaram depois. No lote, 491 testes unitários em sete arquivos, 18 E2E de FEAT-60 e importação em banco isolado, tipos e lint de src passaram. O teste de catálogo conserva o caso sem efeitos com Ilusionista. Sem suíte completa.

Para reproduzir, conferir as cinco descrições na base e tentar salvar ou importar um item com qualquer um dos gatilhos novos. Esperado CONTENT_INVALID no gatilho. A entrega HTTP e as campanhas ficam na T-283.
