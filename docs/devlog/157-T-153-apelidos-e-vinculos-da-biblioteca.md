# 157 — T-153: apelidos e vínculos da biblioteca

- **ID** — T-153 (FEAT-37) · **Data** — 2026-12-03 · **Status** — concluída · **Spec** — v1.49 · **Contrato** — v1.51 · **Horas** — a preencher

## Objetivo

Entregar os apelidos persistentes e a expansão dos vínculos de arte conforme REQ-214, REQ-215 e D-180, a partir do devlog 156.

## Decisões

- O catálogo converte a ausência de `nickname` para `null` na leitura. A atualização entra na fila de gravação do catálogo e só altera a memória após substituir o arquivo. O registro de um hash existente devolve seus metadados, inclusive quando dois registros para o mesmo hash concorrem.
- O PATCH valida o apelido depois de aparar as pontas e conta pontos de código Unicode. O upload devolve o apelido do catálogo e o import avulso inicia hashes novos com `null`. A representação `AssetFile` conserva os campos da FEAT-35.
- A expansão lê as cartas atuais de todas as coleções pelo mesmo `loadAllCards` usado na verificação de referências. Agrupa publicadas e rascunhos por asset e ordena os pares por ID. A listagem simples usa só o catálogo de imagens.

## Arquivos

- Domínio em `src/domain/catalog/`. Portas `asset-catalog` e `asset-usage`, tipos do asset e de problemas de conteúdo, casos `update-asset-nickname`, `list-assets`, `upload-asset` e parser de `AssetFile`.
- Infra em `src/infra/assets/`, `src/infra/content/content-messages.ts` e `src/infra/http/`. Catálogo em arquivo, leitura dos vínculos, mensagens, controllers, presenter e registro no módulo do editor.
- Fakes do catálogo e de referências em `test/`. Unitários do catálogo em arquivo, referências e casos de uso afetados. E2E de `list-assets`, `create-asset` e laboratório desligado.

## Como verificar

O bloco de unitários dispensa serviços. Para o bloco E2E, disponibilize antes o PostgreSQL configurado em `.env.test` ou `.env`. O runner sobe o NestJS em processo, usa um schema de teste e uma cópia temporária do conteúdo.

```bash
cd /d/Github/Misadventure_Backend_V3
npm test -- src/infra/assets src/domain/catalog/application/use-cases/{list-assets,upload-asset,import-collection,export-collection,delete-asset,create-avatar,replace-avatar,_shared/req-208.test.ts}
```

```bash
cd /d/Github/Misadventure_Backend_V3
npm run test:e2e -- list-assets create-asset delete-asset import-collection export-collection replace-card create-avatar delete-avatar replace-avatar
```

O teste reabre o catálogo gravado e recupera o apelido. No E2E, PATCH com 80 emojis cercados por espaços devolve `200`, e com 81 devolve `400 CONTENT_INVALID` em `nickname`. Reenviar e importar o mesmo hash preservam o apelido. Criar, editar, excluir e importar cartas atualiza `linkedCards` na próxima consulta. Limpar o apelido conserva os vínculos. Consulta sem expansão omite o campo, e `include` vazio, desconhecido ou repetido devolve `400 CONTENT_INVALID` em `include`.

## Checks

- Antes da implementação, os dois unitários novos e os cinco cenários da suíte HTTP de listagem falharam nos critérios de apelido ou expansão.
- Após a implementação, 120 unitários afetados e 61 E2E passaram. Typecheck, build, ESLint dos arquivos alterados e `git diff --check` passaram.
- Na suíte unitária completa, 2.103 testes passaram e 22 falharam. As mesmas 22 falhas foram reproduzidas em uma cópia do `HEAD` anterior à etapa. Elas abrangem leitura de saves legados, a ação do membro da vez e expectativas sobre as coleções da fixture.
- O Windows recusou o cache do binário nativo do SWC por permissões. As execuções do Vitest usaram configuração temporária com transpile TypeScript e metadata de decorators, preservando o setup E2E e a resolução de aliases.

## Ponte com o frontend

O CONTRATO v1.51 permanece acordado. A verificação com a API real e a entrega para a T-178 seguem na T-155. O próximo ponto de retomada do backend é a T-154, com REQ-216 a REQ-218 e D-181, após autorização do autor.

## Commit sugerido

`feat/add asset nicknames and linked cards (t-153)`
