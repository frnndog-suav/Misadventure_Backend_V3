# 348 — Operações e isolamento do ambiente descartável

2026-12-30 · D-260 · aguardando revisão

O controlador fica no frontend. O backend fornece o código do HEAD local, o lockfile, as migrações e a leitura do catálogo do Editor. Nenhuma alteração no servidor principal. O aceite do devlog 340 permanece registrado.

Só um pedido direto e explícito do autor, por voz ou chat, autoriza a operação solicitada no ambiente descartável. Conversa sobre configuração, documentos, scripts, testes e recados indiretos não autorizam operar. A única automação é a coleta de sobras de uma sessão já parada após reinício, sem tocar em sessão ativa.
  - **Ligar ou iniciar** (`on`) apenas avisa se houver sessão ativa. Caso contrário, verifica a porta e refaz as duas builds do zero, mesmo logo após atualizar com os mesmos commits. Usa o HEAD local de cada projeto, inclusive sem push, sem alterações de código não commitadas. O laboratório e o Editor entram nessa build. A release permanece sem eles.
  - **Atualizar** (`update`) descarta a sessão e gera apenas as distribuições novas em `test-env/dist/frontend` e `test-env/dist/backend` do frontend. Termina desligado, sem copiar o catálogo ou iniciar serviços. **Reiniciar** (`restart`) desliga e liga do zero.
  - **Dados**. Cada nova sessão começa com PostgreSQL próprio em memória e zero saves. O Editor principal persiste o catálogo no disco. A leitura de `content/123-123-123` é atual, inclusive edições salvas após o commit. A cópia inclui as classes e atributos necessários, habilidades referenciadas, avatares e imagens. Só a cópia recebe edições. Não há conexão ao banco principal nem montagem das pastas locais.
  - **Isolamento**. Apenas o nginx publica `127.0.0.1:8090`. Jogo, `/api` e `/imagens` compartilham essa origem. Porta ocupada interrompe a criação sem trocar de porta nem parar o ocupante. O endereço só é informado após conferir porta, página, JavaScript, Editor, API, catálogo único, imagens e zero saves.
  - **Desligar** (`off`) remove os recursos exclusivos da sessão. O controle serializa pedidos, confere identificadores e recusa colisões. Ao reiniciar o PC os serviços não retomam. O banco em memória se perde e a coleta `sweep` remove as sobras da sessão parada quando o Docker estiver disponível. A coleta preserva distribuições concluídas por `update`.

## Conferência

Simulações do ciclo e da cópia, sem executar operações reais. O validador do backend aceitou uma cópia temporária com 1 coleção, 635 cartas, 12 classes e 183 habilidades. Na cópia, os IDs dos atributos e as referências dos decks iniciais usam o prefixo da coleção para dispensar a coleção base. A origem local de referência usa 5173 para o jogo, 3333 para a API, 5432 para o PostgreSQL e 8080 para imagens. As portas não foram sondadas em execução. Não houve reinício do computador.
