# 158 — T-154: prévia e gravação de lotes

- **ID** — T-154 (FEAT-37) · **Data** — 2026-12-03 · **Status** — concluída · **Spec** — v1.49 · **Contrato** — v1.51 · **Horas** — a preencher

## Objetivo

Entregar as duas rotas de importação em lote do CONTRATO §3, a partir do devlog 157, conforme REQ-216 a REQ-218 e D-181.

## Decisões

- O parser HTTP aplica 50 MiB ao import avulso e às duas rotas do lote. A validação verifica o envelope e conta as posições dos arrays `cards` antes de avaliar as unidades. O laboratório desligado responde 404 antes de ler o corpo do lote.
- As duas rotas usam a avaliação dos casos de criação de carta e importação avulsa. A prévia sobrepõe cartas, coleções, classes e IDs de imagens aceitos em memória. A gravação consulta o estado efetivamente gravado a cada posição. O presenter acrescenta os textos em pt-BR aos caminhos absolutos.
- O interceptor põe o lote e as demais mutações do editor, de imagens e de avatares na mesma fila HTTP. A gravação do lote inclui cartas novas como rascunho e usa a inclusão atômica da pasta de cada coleção. Se houver falha recuperável, desfaz metadados e arquivos de imagem tocados pela unidade, preservando os aceites anteriores e reutilizando hashes existentes. Se a reversão falhar, encerra a requisição com erro interno.
- O fluxo avulso continua com os modos de `replace` vigentes e a resposta 201.

## Arquivos

- Domínio em `src/domain/catalog/application/`: visão de leitura de conteúdo, avaliação de cartas e coleções, envelope, prévia em memória e gravação por unidade.
- HTTP em `src/infra/http/`: controller de lote, registro no módulo, fila de mutações, limite de corpo e tradução de erros. `src/infra/main.ts` e `test/lab-app.ts` passam a configuração do laboratório ao parser.
- Testes em `import-collection/batch.test.ts`, `import-collection/batch.e2e-spec.ts` e `editor-mutation.interceptor.test.ts`.

## Como verificar

Os unitários dispensam serviços. O comando E2E padrão carrega o setup comum do repositório e requer o PostgreSQL configurado em `.env.test` ou `.env`. O E2E de lote monta o módulo real do editor com armazenamento em uma cópia temporária da fixture e substitui o repositório de partidas por um fake.

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- import-collection create-card editor-mutation
```

```bash
cd /d/Github/Misadventure_Backend_V3
npm run test:e2e -- import-collection create-card lab-off
```

A prévia de cartas retorna 200 com uma posição por entrada e deixa o arquivo intacto. Liberar um ID ocupado e ocupar outro entre a prévia e a gravação inverte os resultados correspondentes. Um corpo de exatamente 50 MiB é admitido, e um byte a mais retorna 413. Um lote de coleções com 501 posições retorna 400 mesmo quando as posições ou as coleções são inválidas. Na falha injetada, o E2E confirma que a imagem inédita já havia sido escrita e registrada. O resultado é `CONTENT_WRITE_FAILED` com `fields: []`, a imagem exclusiva some, a imagem compartilhada e os aceites anteriores permanecem, o dependente é recusado e a unidade independente seguinte entra.

## Checks

- Antes da implementação, a suíte HTTP acusou 404 nas rotas ausentes e rejeição pelo limite padrão de corpo. O unitário do envelope ainda não podia importar o parser.
- A bateria focada passou com 76 testes, incluindo 9 E2E HTTP isolados. Typecheck, build, ESLint dos arquivos TypeScript alterados e `git diff --check` passaram.
- A suíte ampla teve 2.115 testes aprovados, incluídos os E2E isolados, e 22 falhas. Uma cópia do HEAD anterior teve 2.103 testes aprovados e as mesmas 22 falhas, relacionadas a saves legados, à ação do membro da vez e à fixture de conteúdo.
- O carregamento do SWC nativo foi bloqueado pelas permissões de cache no Windows. Os testes executados usaram configuração temporária do Vitest com transpile TypeScript, metadados de decorators e resolução de aliases. O PostgreSQL não foi usado nesta etapa. A bateria E2E do aplicativo completo com banco não foi executada.

## Ponte com o frontend

A etapa termina na T-154. O CONTRATO v1.51 segue acordado. O ponto de retomada é a T-155, que cobre a verificação contra o backend real e a entrega para a T-178 do frontend.

## Commit sugerido

`feat/add batch content import (t-154)`

