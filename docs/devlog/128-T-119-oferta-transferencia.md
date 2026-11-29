# 128 — Oferta e transferência no domínio

- **ID** — T-119 · **Data** — 2026-11-29 · **Status** — concluída.
- **Referências** — SPEC-BACKEND v1.20 (REQ-192 e REQ-193), CONTRATO v1.24 e ROADMAP v1.14. Revisão de partida `1d3faa6`.
- **Horas** — a preencher pelo autor.

## Objetivo e decisões

O agregado abre uma oferta gratuita na vez do iniciador, mesmo com zero PA, e bloqueia as ações normais enquanto a escolha está pendente. Só o convidado pode aceitar ou recusar e só o iniciador pode cancelar. A revisão vincula os índices da intenção ao estado corrente. O chamador fornece o ID da oferta, o instante e a permissão efetiva da zona. O domínio consulta a permissão na abertura e novamente no aceite. A integração com a origem dessa permissão nos dados de jogo fica para a T-120.

A simulação valida a posse dos dois lados antes da capacidade. Remove as saídas em relação aos índices originais, preserva a ordem de chegada em cada espaço e usa o saldo final de ouro. A capacidade efetiva considera as expansões da pasta e da bolsa. A entrada vai primeiro para o espaço principal, depois para o extra. Itens de conclusão entram na área própria. O equipamento mantém refino, encantamentos, reparos e quebra. Aceite aplica os dois estados em conjunto. Falha de revalidação mantém a oferta, os bens, PA, revisão e RNG.

## Arquivos

- `enterprise/trade/index.ts` contém forma, simulação e recusas de domínio.
- `enterprise/entities/party/index.ts` contém oferta corrente, elegibilidade, bloqueio de ações e resolução. `enterprise/entities/party/trade.test.ts` cobre REQ-192 e REQ-193.
- `enterprise/inventory/index.ts` e `enterprise/mount/index.ts` reutilizam a alocação existente e transportam o estado da cópia de equipamento.
- A SPEC-BACKEND registra a conclusão da T-119. O índice e o registro de tempo do devlog registram a sessão.

## Verificação

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- src/domain/campaign/enterprise
npm run typecheck
git diff --check
```

Os testes esperam que dois inventários cheios possam trocar equipamentos pelas vagas liberadas, que a pasta principal cheia envie a carta à pasta extra e que um saldo de ouro no limite seja aceito. Se o saldo exceder o limite em uma unidade na revalidação, o aceite deve retornar `purseFull` com o membro afetado e manter a oferta pendente.

O cache do binding nativo do SWC impediu a inicialização da configuração padrão neste ambiente. A configuração temporária do Vitest usou a transformação do Vite e o mesmo resolvedor de aliases. Os testes inéditos falharam antes da implementação. Os 730 testes de domínio passaram, incluindo os sete da T-119. Na suíte completa, 1.901 passaram e um teste de movimentação do REQ-56 falhou. A mesma falha foi reproduzida ao carregar os arquivos de domínio da revisão de partida. Typecheck, lint e formatação dos arquivos TypeScript alterados e `git diff --check` passaram. O lint global apontou 75 erros em arquivos fora do patch.

## Retomada

A T-120 do backend aguarda autorização. Ela integra política da IA, HTTP, projeções, persistência, eventos e retomada. A T-121 prepara os cenários contra a API real e coordena a validação com o frontend.

## Commit sugerido

`feat/implement domain trade offers and transfers (t-119)`
