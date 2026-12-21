# 254 — T-215 — Integridade dos uploads da galeria

2026-12-21 · concluída · Spec 1.100 · Contrato 1.124 · Horas a preencher

## Diagnóstico e decisão

REQ-274 e D-218 d. A consulta de player_uploads por seq e a busca por ID e asset_id em parties, party_action_receipts, player_preferences e game_config encontraram cinco registros e referências apenas em parties.

| seq | Tipo e origem | Referências e ação |
| --- | --- | --- |
| 1 | Avatar de teste, PNG vermelho 1×1 | Um save. Restaurado o arquivo ausente. |
| 2 | Fundo com o mesmo PNG | Sem referência direta. Preservado fora da limpeza de avatares. |
| 3 | Avatar de teste red-4x2.png do contrato | Um save. Preservado. |
| 4 | Fundo com o mesmo PNG 4×2 | Sem referência direta. Preservado fora da limpeza de avatares. |
| 5 | Avatar WebP 237×260 também presente nas fixtures | Sem referência. Finalidade do envio incerta. Preservado. |

Nenhuma alteração no banco. O upload-bb0587df-3409-41cd-9b1b-2eec3b6af75a apontava para um arquivo ausente em content/assets/. Conferi o SHA-256 da cópia de test/fixtures/content/assets/, restaurei b1ff9c8ea3a780bad09b346c423d2d0e46815926879b18e841d928376a946640.png (69 bytes), sua entrada em content/assets.json e a miniatura em content/assets/thumbs/ com sharp conforme REQ-236. Sem alteração em avatars.json.

## Verificação

Com PostgreSQL, assets e API disponíveis, na raiz do backend em Git Bash

```bash
cd /d/Github/Misadventure_Backend_V3
node dist/infra/content/validate-content.cli.js
curl -fsS http://localhost:3333/catalog/avatars
curl -fsS http://localhost:3333/player/map-backgrounds
```

Validadas 8 coleções e 779 cartas. O primeiro PNG passou de 404 para 200 image/png. Os cinco registros devolveram originais e miniaturas com HTTP 200 e decodificação por sharp. Os três hashes dos originais da galeria conferem. Caso de borda, o fundo que compartilha o PNG também voltou a carregar.

## Ponte e pendências

Após o reinício confirmado pelo autor, GET /catalog/avatars retornou 200 com os 12 padrões na ordem esperada e os três uploads. As 30 respostas de imagem e miniatura da galeria e as quatro dos fundos enviados retornaram 200, com tipo correto, bytes idênticos ao disco e decodificação por sharp. Os hashes dos 15 originais da galeria conferem.

Em 2026-12-21, o frontend confirmou no devlog 438 a revalidação em Chromium com API real e MSW desligado. Os três uploads e miniaturas retornaram 200. O PNG vermelho 1×1 foi selecionado sem erro e o grupo foi criado com o mesmo avatarId (201). Grupo Galeria T305 e três novos uploads preservados.

T-305 / REQ-287 — Evidência complementar da T-214. Teste temporário com Vitest e Nest em processo, sem banco, com dependências externas simuladas. Extrair content de 3a347d4 por git archive em diretório temporário e iniciar ContentModule. Resultado esperado e observado, exatamente 12 IDs na ordem da REQ-273. Pelo ReplaceAvatarUseCase do Editor, alterar o nome de alquimista para Alquimista T305 e usar a imagem de artifice. Fechar o módulo e criar outra instância na mesma pasta. A lista completa manteve a edição e os outros 11 registros em ordem, sem duplicação mesmo com imagem compartilhada.

Dois testes aprovados (verificação temporária e default-avatars.test.ts). Removido o teste temporário. Alterados apenas este registro e o índice do devlog. Cabe ao frontend registrar a evidência e concluir a T-305.

## Commit sugerido

`fix/restore missing uploaded avatar and thumbnail (t-215)`
