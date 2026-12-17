# T-203 — Equipamentos e mão

2026-12-17 · concluída · SPEC 1.88 · CONTRATO 1.105 · horas a preencher

## Objetivo e decisões

O autor aprovou a troca de coleção e delegou a seleção. Dos 72 slugs de 00_DADOS-equipamentos-lote.xlsx, 12 ganharam Amplificar (REQ-250 a REQ-255, D-200 e D-201). Em seis, gastar o atributo pode desligar um bônus (AC2, REQ-102). Os 72 continuam em rascunho. A Espada de Papelão recebe Perfuração com Sanidade como escolha de balanceamento. A descrição da planilha sobre ignorar toda a Defesa com Sanidade ou Carisma não foi implementada.

| Equipamento | Amplificar | Bônus |
| --- | --- | --- |
| Adaga Serrilhada de Latão | Descarte até 2 cartas de Destreza para ganhar +4 de Poder por carta neste uso. | Enquanto equipado, +4 de Precisão se tiver pelo menos 3 cartas de Destreza na mão. |
| Alabarda da Guarda Real | Descarte até 2 cartas de Força para ganhar +6 de Poder por carta neste uso. | — |
| Alaúde de Cordas Prateadas | Descarte até 2 cartas de Carisma para ganhar +5 de Poder por carta neste uso. | Enquanto equipado, +4 de Celeridade se tiver pelo menos 3 cartas de Carisma na mão. |
| Arco Longo de Teixo | Descarte até 2 cartas de Destreza para ganhar +5 de Poder por carta neste uso. | Enquanto equipado, +4 de Ataque se tiver pelo menos 3 cartas de Destreza na mão. |
| Besta Lançadora de Galinhas Explosivas | Descarte até 2 cartas de Sorte para ganhar +8 de Poder por carta neste uso. | — |
| Cajado Retorcido de Raiz-Morta | Descarte até 2 cartas de Sabedoria para ganhar +6 de Poder por carta neste uso. | Enquanto equipado, +4 de Precisão se tiver pelo menos 3 cartas de Sabedoria na mão. |
| Canhão Portátil de Confete Arcano | Descarte até 2 cartas de Inteligência para ganhar +8 de Poder por carta neste uso. | — |
| Coroa de Ossos do Abismo | Descarte até 2 cartas de Espírito para ganhar +7 de Poder por carta neste uso. | — |
| Espada de Papelão do Herói Imaginário | Descarte até 2 cartas de Sanidade para ganhar +10 de Poder por carta neste uso. | Enquanto equipado, +10 de Perfuração se tiver pelo menos 3 cartas de Sanidade na mão. |
| Marreta de Guerra da Forja | Descarte até 2 cartas de Força para ganhar +7 de Poder por carta neste uso. | Enquanto equipado, +4 de Ataque se tiver pelo menos 3 cartas de Força na mão. |
| Montante do Matador de Titãs | Descarte até 3 cartas de Força para ganhar +6 de Poder por carta neste uso. | — |
| Teclado Mecânico Barulhento do Bardo | Descarte até 2 cartas de Carisma para ganhar +6 de Poder por carta neste uso. | — |

## Arquivos e problema resolvido

content/123-123-123/equipment.json, docs/SPEC-BACKEND.md e índice e entrada do devlog. Em src/domain/campaign/enterprise, effective-modifiers/index.ts ignorava whileAttributeInHand. O teste em effective-modifiers/index.test.ts obteve 10 em vez de 12 antes da correção. entities/party, effect-payment e random-event passam o catálogo em seus index.ts para contar cópias na mão atual, sem persistir bônus. Revisão de dependências e determinismo sem novas dependências externas, relógio ou aleatoriedade.

## Verificação

```bash
cd /d/Github/Misadventure_Backend_V3
npm run validate:content
npm test -- src/domain/campaign src/domain/catalog src/infra/content
npm run typecheck
npx eslint $(git diff --name-only -- src)
```

8 coleções e 523 cartas válidas. 165 arquivos e 2322 testes verdes. Typecheck e ESLint limpos. Parser do editor aceitou os 72 registros. Comparação com HEAD removendo apenas as adições confirmou o restante intacto.

Roteiro em catálogo de teste com o Arco Longo de Teixo ativo e Pico suficiente. Com três Destreza, conferir +4 de Ataque antes do Pico. Amplificar uma vez consome uma cópia e leva o Poder de 25 a 30. Com duas cartas restantes o bônus desaparece. Quatro cartas não duplicam o bônus.

## Ponte e pendências

Sem alteração de contrato. FEAT-42 aguarda validação do frontend conforme T-202. Rascunhos não participam da campanha publicada.

Commit sugerido `feat/amplify equipment and apply hand bonuses (t-203)`
