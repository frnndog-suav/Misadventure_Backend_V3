# 129 — Negociação da IA, HTTP e retomada

- **ID** — T-120 · **Data** — 2026-11-29 · **Status** — concluída.
- **Referências** — CONTRATO v1.24, REQ-192, REQ-194 e REQ-195, devlog 128. Revisão de partida `0a26551`.
- **Horas** — a preencher pelo autor.

## Implementação

- A intenção humana abre a oferta a partir da revisão consultada. A IA convidada avalia a transferência simulada e responde na mesma requisição. A projeção atual mostra as origens negociáveis e o estado de equipamentos nos dois inventários. O catálogo ganha o efeito de zona passivo `forbidTrade`.
- A IA prioriza completar o requisito integral com as cópias faltantes. Para as demais propostas, avalia treinamento do mentor, opções de build e ouro, com veto à perda de cura disponível ou de capacidade de pagar um reparo de equipamento em uso. As propostas reutilizam os valores de venda para lotes comerciais. Uma proposta de conclusão que pede itens tenta primeiro oferecer uma moeda, quando viável. Os empates conservam a ordem dos membros e dos IDs das cartas.
- A oferta ao humano grava o dono da vez, a rodada, a pausa e a tentativa no save v11. A retomada reutiliza a trava do save e o checkpoint da ação. O recibo da resposta identifica a oferta consumida pelo ID em `tradeResolved`, inclusive quando o avanço abre outra oferta. A reabertura de sessão usa a projeção de sessão e omite o resultado da ação. Saves e recibos anteriores podem omitir os novos campos.

## Arquivos

- `enterprise/ai-turn/trade.ts`, `enterprise/trade/index.ts`, `enterprise/entities/party/index.ts` e `enterprise/ai-turn/public-events.ts` implementam avaliação, elegibilidade e eventos.
- `enterprise/party-action/index.ts`, `enterprise/available-actions/index.ts` e `application/use-cases/take-party-action/index.ts` integram as intenções, recusas e a política no avanço.
- `party-presenter/index.ts`, `party-advance.service.ts`, `drizzle-party-mapper.ts` e `schema/parties.ts` integram projeção, checkpoint e compatibilidade dos recibos. A persistência usa o JSON existente.
- Os tipos, regras e schemas do catálogo reconhecem o efeito de proibição. Os testes de domínio, mapper e HTTP cobrem os critérios da etapa.

## Verificação

A primeira execução do teste novo do parser falhou com `unknownAction` antes da implementação. O Vitest padrão falhou ao carregar o binding do SWC por permissões do cache. A configuração temporária que usa o transformador do Vite preservou a resolução de aliases. Na suíte unitária completa, 1.908 testes passaram e o teste de movimentação do REQ-56 falhou como na revisão de partida, conforme devlog 128. Passaram os testes de oferta com zero PA, projeção e leitura legada, política determinística sem consumo de RNG, aceite e recusa em memória após recarregar a oferta e rejeição de uma segunda resposta. Typecheck, formatação e `git diff --check` passaram. O lint dos arquivos TypeScript alterados apontou o parâmetro preexistente `_cost` em `ai-turn/index.ts`.

Os 24 E2E do avanço automático passaram com PostgreSQL. A primeira execução da suíte completa apontou seis testes afetados pela nova projeção e pela possibilidade de negociar nos saves dos cenários anteriores. O teste de criação passou a esperar os dois campos nulos. Nos testes de missões e de evento, o anfitrião inelegível isola a decisão exercitada. Os 40 E2E desses três arquivos passaram após o ajuste.

```bash
cd /d/Github/Misadventure_Backend_V3
npm run test:e2e -- src/infra/http/controllers/take-party-action/ai-advance.controller.e2e-spec.ts
```

No cenário concorrente, uma única chave consumiu a oferta. A execução interrompida devolveu `ACTION_ADVANCE_PENDING` à outra chave. Após a retomada, a outra chave recebeu `staleTrade` e o reenvio da vencedora devolveu seu recibo integral. O resultado da primeira oferta permaneceu no recibo quando o avanço parou para uma segunda oferta.

A rodada E2E final teve 389 aprovações e três falhas de catálogo, também reproduzidas com os arquivos TypeScript da revisão `0a26551`: criação de item com efeito estruturado, leitura de consumível e leitura de dimensão. O runner usou configuração temporária com transpilação TypeScript e metadados de decorators para contornar o cache do SWC. O typecheck e `git diff --check` passaram após os ajustes.

## Retomada

A T-121 é a próxima tarefa e depende de autorização do autor. Ela prepara as campanhas e os cenários contra a API real e coordena a validação com o frontend.

## Commit sugerido

`feat/integrate ai trades and resume decisions (t-120)`
