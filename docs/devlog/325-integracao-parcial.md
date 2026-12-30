# 325 — FEAT-39 e FEAT-56 a FEAT-59 — Retorno parcial da integração

2026-12-29 · aguardando revisão · SPEC-BACKEND v1.156 · CONTRATO v1.188 · ROADMAP v1.161

## Resultado na API real

A verificação utilizou os clientes e validadores do frontend sem MSW, sem abrir as telas no navegador. A API respondeu com a versão 1.188. Nenhuma divergência confirmada. O contrato continua em `implementado (BE)` até o retorno completo. Sem mudança de requisitos, formatos ou documentos compartilhados.

| Área | Conferido | Ainda falta |
|---|---|---|
| FEAT-39 | Os oito cenários dos dois aditivos passaram na API. O mínimo de dois essenciais voltou de 12 para 10. | Conferir classe inativa, travas e textos na interface. |
| FEAT-56 | Cenários 2, 3, 4 e 6. Guerreiro e Ladino mantiveram usos independentes. | 1 com atributo igual, 5 com Técnica ainda sem uso após atacar e 7 na vez de outro participante. O 409 observado no 5 também podia decorrer do uso anterior. |
| FEAT-57 | Cenários 1, 2, 3 e 5. | 4 com efeito real que retire a carta central. |
| FEAT-58 | Mercado, cura e repetição com a mesma chave. | Recuperação sem cura e visita ao ferreiro na interface. |
| FEAT-59 | Cenários 1 a 4 e 6 com habilidade de jogador. Presença Opressora nas cinco cartas. | 5 com revelação e exibição do efeito na carta. |

## Verificação complementar do backend

Na raiz do backend, com banco de testes disponível, executar no Git Bash:

```bash
node node_modules/vitest/vitest.mjs run class-technique/index.test.ts entities/party/combat-recruitment.test.ts entities/party/index.test.ts entities/party/visit-blacksmith.test.ts take-party-action/combat-transitions.test.ts -t 'REQ-331|REQ-336|FEAT-59 5'
CONTENT_DIR=test/fixtures/content node node_modules/vitest/vitest.mjs run --config vitest.config.e2e.ts index.class-technique.controller.e2e-spec.ts index.deck.controller.e2e-spec.ts -t 'REQ-332/REQ-333|REQ-335' --no-file-parallelism
```

Passaram 8 unitários e 2 E2E selecionados. Cobrem uso por classe, combate do ajudante, recusa após o ataque sem consumo, avisos com e sem cura, ferreiro, revelação e ordem do descarte. O E2E de descarte remove uma posição diretamente no save de teste. Não exercita um efeito de carta. A cobertura automatizada não confirma a apresentação no navegador.

## Retomada

As campanhas da primeira rodada avançaram. Para repetir os estados iniciais, com API e banco locais disponíveis, executar na raiz do backend:

```bash
node test/prepare-feat-59.cjs
```

O preparador cria quatro grupos novos e imprime seus identificadores. Não restaura nem apaga os antigos. Conferir os atributos das duas classes antes de usar o grupo como evidência do cenário 1. O preparador pode selecionar Ladino como alternativa. Para o cenário 5, atacar antes de usar a Técnica e conferir a causa da recusa, mantendo o mesmo turno de combate.

Priorizar a verificação do frontend no navegador com a API real. Registrar separadamente cenários sem campanha reproduzível e eventuais diferenças entre esperado e recebido. Aguardar o retorno antes de fechar as funcionalidades.

Arquivos alterados em docs/devlog — README.md e 325-integracao-parcial.md.
