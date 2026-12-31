# Misadventures — Roadmap de desenvolvimento

> **Versão:** 1.192 · **Data:** 2026-12-30
>
> **Arquivo compartilhado:** a mesma cópia vive no repositório do frontend e no do backend; o autor copia o arquivo inteiro quando ele muda. Base: README Parte III (III.2 e III.4). As regras estão em [`README.md`](README.md); o que trafega entre os lados, em [`CONTRATO.md`](CONTRATO.md).

## 1. Como a entrega é organizada

- **Três momentos** (README III.4): (1) jogo funcional para **um jogador**; (2) **ajudantes de IA** no grupo; (3) jogo **online** com tempo real. Antes deles, o **momento 0** monta a fundação dos dois projetos.
- **Uma FEAT por vez, nos dois lados.** Toda implementação resolve uma feature ou um bug específico. Uma FEAT só está completa quando foi resolvida nos dois lados (ou no único lado que precisa de alteração) e o cenário do contrato foi **validado** com o backend real (README III.2).
- **O laboratório cresce junto.** Cada FEAT acrescenta ao laboratório (README II.6) os valores do Apêndice A que ela usa, em vez de o laboratório vir inteiro no fim.
- **Ordem sugerida pelo autor, com dois ajustes** (README III.4 permite): o laboratório começa cedo (FEAT-03); recrutar, combate em grupo e negociação vão para o momento 2, porque precisam de mais de um jogador.
- **Planejar uma FEAT** = transformá-la em requisitos (REQ), tarefas (T) e uma seção do contrato, em cada lado, antes de qualquer código.

## 2. Ponte entre os repositórios

O autor faz o controle e leva as informações de um projeto para o outro (README III.2). Para isso funcionar sem perder nada:

**Arquivos compartilhados** (cópias idênticas nos dois repositórios): `docs/README.md`, `docs/ROADMAP.md`, `docs/CONTRATO.md`. Quem altera um deles incrementa a versão, registra no histórico do arquivo e avisa o autor para copiar.

**Fluxo de uma FEAT:**

```mermaid
flowchart LR
    A[Planejar FEAT<br/>REQ + T em cada lado] --> B[Contrato da FEAT<br/>proposto]
    B -->|autor leva| C[Outro lado confirma<br/>acordado]
    C --> D[FE implementa<br/>com MSW]
    C --> E[BE implementa<br/>e testa]
    D --> F[FE roda o cenário<br/>contra o BE real]
    E -->|autor sobe o backend| F
    F --> G[validado:<br/>FEAT concluída]
```

**Situação de cada seção do contrato:** `proposto (FE)` / `proposto (BE)` → `acordado` → `implementado (BE)` → `validado` (CONTRATO §0).

**Avisos:** sempre que um lado depender do outro, o trabalho para e o autor recebe um aviso com o que levar, o que rodar lá e o que trazer de volta. O frontend usa o **Aviso de backend**, com: motivo, arquivos e versões a levar, o que rodar no outro lado, o que trazer de volta e o que pode seguir enquanto isso. O backend usa o equivalente (**Aviso de frontend**) e uma forma de receber o contrato (confirmar, pedir mudança, marcar `implementado (BE)`).

**Conflitos:** só um lado altera o contrato por vez. Se os dois mexerem na mesma seção, vale a versão maior e o autor decide o que juntar.

## 3. Features

Situação por lado: `a fazer` · `em andamento` · `aguardando outro lado` · `pronto` (lado entregue) · `validado` · `—` (lado sem alteração).

### Momento 0 — Fundação

| FEAT | Título | README | FE | BE |
|---|---|---|---|---|
| FEAT-00 | Fundação: instruções de trabalho, specs, devlog, roadmap e contrato (só documentos) | III.1, III.2, III.4 | pronto | pronto |
| FEAT-01 | Esqueleto técnico. FE: ferramentas, guarda, pastas, MSW. BE: NestJS, Docker Compose (banco + backend), Drizzle, testes. Fecha com um endpoint mínimo que valida a ponte de ponta a ponta. | II.2, II.3 | pronto | pronto |
| FEAT-02 | Base visual: guia visual PSX, tokens, carta com categoria (ícone, imagem e label), termo do jogo com destaque e tooltip | II.4, II.5 | pronto | — |
| FEAT-03 | Esqueleto do laboratório: tela só no dev; BE com os valores ajustáveis numa configuração lida pelas regras | II.6, Apêndice A | validado | validado |

### Momento 1 — Um jogador

| FEAT | Título | README | FE | BE |
|---|---|---|---|---|
| FEAT-04 | Catálogo de cartas e coleções: modelo das cartas, conteúdo de teste, exibição de cada tipo de carta | 3.4, 4.3, 5, 14.1, 18.1, 27 | validado | validado |
| FEAT-05 | Campanha solo: criar grupo de 1, saves, continuar, salvamento automático, encerrar sessão, abandonar a partida | 28.1 | validado | validado |
| FEAT-31 | Editor de conteúdo no laboratório (só dev): coleções e cartas dos 6 tipos, rascunho e publicação, validar coleção como dimensão, exportar e importar; o BE grava em arquivos JSON. Cresce com cada FEAT que trouxer conteúdo novo | 27, II.6, 3.5, Apêndice B (T1) | validado | validado |
| FEAT-06 | Preparação da partida: classe e deck pré-pronto, valores iniciais, montagem do mapa, ordem e cidade inicial | 10.1, 3.5, 4.4, 8, 9 | validado | validado |
| FEAT-07 | Mapa e Movimentar | 3.5, 12.2 | validado | validado |
| FEAT-08 | A vez: pontos de ação, ações de zona disponíveis, encerrar a vez, rodadas | 11.1, 11.2, 12 | validado | validado |
| FEAT-09 | Deck de atributos: mão, Recuperar, Ajustar deck, build e trava | 4, 8.2, 12.5 | validado | validado |
| FEAT-10 | Inventário, equipar e bolsa: inventário e empilhamento, Preparar (trocar equipamentos), modificadores com equipamentos, bolsa de ouro; doação do laboratório para montar o estado | 5, 6.1, 6.2, 9.1, 12.2 | validado | validado |
| FEAT-32 | Cofre e Vasculhar: Usar cofre (slots, slots de decks, ouro, Descartar), limbo, deck de recompensas na Carta de Dimensão, Vasculhar | 3.4, 6.4, 6.5, 12.6 | validado | validado |
| FEAT-11 | Efeitos e status: exibição de efeitos, buffs e debuffs; catálogo de variações de efeitos validado pelo autor (BE/design) | 13, III.3 | validado | validado |
| FEAT-12 | Eventos aleatórios: fases, pagamento por partes, desistência, reposição, fuga | 14, 15 | validado | validado |
| FEAT-13 | Combate 1 jogador × 1 ou mais inimigos: inimigos e IA deles, habilidades, elementos, cálculo de dano | 16, 17, 18, 19.1 a 19.4, 19.6 | validado | validado |
| FEAT-14 | Nocaute, spawn, respawn e Salvar ponto de respawn (inclui o nocaute no jogo solo) | 20, 12.2 | validado | validado |
| FEAT-15 | Missões de zona, provação e mentor; especializações e multiclasse | 21, 8.3, 8.4 | validado | validado |
| FEAT-16 | Mercado: estoque, venda, boosters, singles, serviços | 24 | validado | validado |
| FEAT-17 | Ferreiro e Oficina do Artífice | 25 | validado | validado |
| FEAT-18 | Montarias e Estábulo | 26 | validado | validado |
| FEAT-19 | Conclusão da dimensão, chefe final, passagem para a próxima, save congelado | 3.2, 28.1 | validado | validado |
| FEAT-33 | Coleções estendidas e reprint: várias coleções vigentes para compra no mercado (README 27) | 27, 24 | validado | validado |
| FEAT-30 | Acabamento visual da campanha solo com um personagem | II.1, II.4, II.5 | validado | — |

O Momento 1 fecha com uma campanha solo jogável no navegador. Após o acabamento visual, entregar ao autor uma revisão identificada e um roteiro com a API real, da criação do save à conclusão da dimensão.

### Momento 2 — Ajudantes de IA

| FEAT | Título | README | FE | BE |
|---|---|---|---|---|
| FEAT-20 | Ajudantes de IA na criação do grupo, jogando suas vezes na ordem (BE: IA de jogador heurística com sorteio de classes) | II.7, 28.1, 11.2 | validado | validado |
| FEAT-21 | Acompanhar as vezes dos ajudantes de IA (P-02 aprovada) | 11.4 | validado | validado |
| FEAT-22 | Recrutar ajudantes e combate em grupo | 19.5 | validado | validado |
| FEAT-23 | Negociação ([CONTRATO v1.27](CONTRATO.md#feat-23--negociação--validado)) | 23 | validado | validado |
| FEAT-24 | Métricas da IA no laboratório ([CONTRATO v1.33](CONTRATO.md#feat-24--métricas-da-ia-no-laboratório--validado)) | II.6, II.7 | validado | validado |
| FEAT-34 | HUD: composição dos modificadores e avatar escolhido numa galeria ([CONTRATO v1.38](CONTRATO.md#feat-34--hud-composição-dos-modificadores-e-avatar--validado)) | 7.1, 7.4, 28.1 | validado | validado |
| FEAT-35 | Imagens do conteúdo: servidor de imagens local (nginx + volume), upload no laboratório, arte das cartas e avatares com URL pronta, export/import com imagens (prioridade total, decisão do autor em 2026-12-01) | 27, II.4, II.6 | validado | validado |
| FEAT-36 | Mesa de coleções no editor: lista de cartas do editor com a carta completa e filtros por raridade, sem arte, subtipo e restrição de classe (decisão do autor em 2026-12-02) | 27, II.6 | validado | validado |
| FEAT-37 | Revisão do laboratório e do editor aprovada pelo autor durante a pausa. Backend verificado na T-155 e Editor validado na T-178 contra a API real (CONTRATO v1.53). | 27, II.6 | validado | validado |
| FEAT-38 | Cartas de atributo: face e detalhe, arte exclusiva no Editor, oferta ilimitada de básicas padrão na build e controle de posse nas demais. T-182 validada contra a API real (CONTRATO v1.58). | 4.3, 4.4, 24.3 | validado | validado |
| FEAT-39 | Novo jogo em etapas e personalização do jogador: textos e afinidades das classes, capa de coleção, build na criação do grupo, avatares e fundos do mapa enviados pelo jogador, preferências (revisão do autor de 2026-12-07; [CONTRATO v1.80](CONTRATO.md#feat-39--novo-jogo-em-etapas-e-personalização-do-jogador--validado)) | 4.3, 4.4, 8, 27, 28.1 | validado | validado |
| FEAT-40 | Miniaturas de imagens geradas no upload (revisão do autor de 2026-12-07; [CONTRATO v1.82](CONTRATO.md#feat-40--miniaturas-de-imagens--validado)) | 27, II.6 | validado | validado |
| FEAT-41 | Realinhar equipamento no ferreiro: escolher o modificador principal da cópia (revisão do autor de 2026-12-17, B.27; [CONTRATO v1.100](CONTRATO.md#feat-41--realinhar-equipamento--validado)) | 25.2, 25.6, 5.1 | validado | validado |
| FEAT-42 | Amplificar habilidades com custo opcional por unidade e efeitos que dependem da mão. O autor aprovou os 12 equipamentos da T-203 em rascunho. Faces conferidas no frontend na T-276 (B.28, [CONTRATO v1.106](CONTRATO.md#feat-42--amplificar-habilidades--validado)) | 17.1, 17.2, 13 | validado | validado |
| FEAT-43 | Lista global de habilidades (aba no editor, tabela paginada, página de edição, dropdown com "Ver" e "Editar"), slot de habilidade no encantamento, restrição de habilidade a equipamentos e especializações nas restrições de classe; migração das habilidades de todas as coleções no backend (B.29, [CONTRATO v1.116](CONTRATO.md#feat-43--lista-global-de-habilidades-slot-de-habilidade-e-especializações-nas-restrições--validado)) | 17, 17.3, 17.5, 25.3, 5.1 | validado | validado |
| FEAT-44 | IA de jogador mais forte: dano esperado, ameaça e risco de nocaute, repertório completo, uso da informação onisciente, meta por turno, rota sem limite, sequências curtas e cooperação. Só backend, sem contrato (SPEC-BACKEND v1.106) | II.7, 19.6 | — | pronto |
| FEAT-45 | Faixa de tolerância nas prioridades da IA, ajustável no laboratório (B.30 a, aprovada; [CONTRATO v1.140](CONTRATO.md#feat-45--tolerância-nas-prioridades-da-ia-de-jogador--validado)) | II.7, II.6 | validado | validado |
| FEAT-46 | Critérios extras de alvo e de habilidade dos inimigos; a tabela 19.6 continua padrão (B.30 b, aprovada; [CONTRATO v1.144](CONTRATO.md#feat-46--critérios-extras-de-alvo-e-de-habilidade-dos-inimigos--validado)) | 19.6, 18.1, II.6 | validado | validado |
| FEAT-47 | Chefes e inimigos com fases por vida e ataque anunciado (B.30 c, aprovada; [CONTRATO v1.148](CONTRATO.md#feat-47--chefes-com-fases-e-ataque-anunciado--validado)) | 19.6, 18.1, 3.2 | validado | validado |
| FEAT-48 | Modo de jogo antes do início, tela da campanha (novo jogo ou continuar) e tempo da partida por dimensão, temporário (pedido do autor de 2026-12-26, B.32; [CONTRATO v1.161](CONTRATO.md#feat-48--modo-de-jogo-continuar-campanha-e-tempo-da-partida--validado)) | 1.4, 28.1 | validado | validado |
| FEAT-49 | Ordenação global e páginas menores na campanha ([CONTRATO v1.165](CONTRATO.md#feat-49--ordenação-e-paginação-da-campanha--validado)) | 1.4 | validado | validado |
| FEAT-50 | Combate por turnos visíveis, informações ocultas do inimigo, dicas dos objetivos, avatar dos ajudantes e limite de 40 ciclos (pedido do autor de 2026-12-28, B.33; [CONTRATO v1.171](CONTRATO.md#feat-50--combate-por-turnos-visíveis-informações-ocultas-e-dicas--validado)) | 13.3, 18.1, 19.1 | validado | validado |
| FEAT-51 | Recuperar sem mexer nas cartas e dicas diretas dos objetivos (pedido do autor de 2026-12-28, B.34; CONTRATO v1.177) | 12.5, 3.2 | validado | validado |
| FEAT-52 | Reforço de ataque com cartas da mão (B.34; CONTRATO v1.175) | 19.3 | validado | validado |
| FEAT-53 | Técnica de classe (B.34; CONTRATO v1.179) | 8.9 | validado | validado |
| FEAT-54 | Calibragem dos inimigos, só conteúdo (B.34; CONTRATO v1.181) | 18.1, 28.1 | não se aplica | validado |
| FEAT-56 | Técnica de classe no combate, um uso por classe (B.38; CONTRATO v1.187) | 8.9 | validado | validado |
| FEAT-57 | Consultar as cartas do próprio descarte, em ordem, e buscar um atributo nele (CONTRATO v1.192) | 6.5 | validado | validado |
| FEAT-58 | Avisos de mercado, ferreiro e recuperação na vez dos outros (B.35; CONTRATO v1.187) | 11.4 | validado | validado |
| FEAT-59 | Inimigos que impedem o Reforço (B.38; CONTRATO v1.193) | 13.3, 17.5, 19.3 | validado | validado |
| FEAT-60 | Efeitos das 48 especializações, em lotes, e revisão da coleção `123-123-123` (B.39; lotes 0 e 1 validados no CONTRATO v1.198; lote 2 validado na v1.203; lotes 3 a 6, 8 e 9 validados na v1.219; lote 7 validado na v1.220) | 5.1, 8.8, 13, 25.3 | validado | validado |

#### Pausa obrigatória para teste do autor

1. Finalizar e validar todas as funcionalidades previstas para um humano com ajudantes de IA, incluindo a revisão visual dos fluxos com IA. A versão jogável é entregue no navegador; o executável (FEAT-29) está adiado.
2. Assim que só restar o escopo de multiplayer entre humanos, entregar ao autor a versão jogável e o roteiro para testar uma campanha com IA, da criação do save à conclusão da dimensão. Registrar a revisão e interromper o desenvolvimento nos dois repositórios.
3. Depois do teste do autor e da resolução de eventuais ajustes da versão com IA, pedir autorização explícita para iniciar o Momento 3. Até recebê-la, manter bloqueadas as tarefas de multiplayer online, inclusive código preparatório, protótipos, dependências e infraestrutura dedicados. A confirmação do teste e a conclusão das FEATs anteriores não liberam essa etapa.

### Momento 3 — Online, bloqueado até autorização explícita do autor

| FEAT | Título | README | FE | BE |
|---|---|---|---|---|
| FEAT-25 | Autenticação por usuário e papel de admin (detalhes decididos pelo autor na hora, F29) | II.1 | bloqueado | bloqueado |
| FEAT-26 | Tempo real com Socket.IO: grupo com vários humanos, início de sessão, host | II.2, 28.1, 11.4 | bloqueado | bloqueado |
| FEAT-27 | Relógios da vez e jogador ausente | 11.3 | bloqueado | bloqueado |
| FEAT-28 | Desconexão e IA que assume o personagem | 28.1 | bloqueado | bloqueado |

**FEAT-30 e revisão visual com IA:** o acabamento solo inclui layout de PC, componentes e estados, tratamento PSX, artes e ícones do autor, animações simples e transições de interface. A revisão visual dos fluxos com IA ocorre no Momento 2, antes da pausa. As adaptações específicas para vários humanos entram no Momento 3.

### Adiado por decisão do autor

| FEAT | Título | README | FE | BE |
|---|---|---|---|---|
| FEAT-29 | Executável Tauri (cliente do servidor remoto) | II.2, B.22 | adiado | — |
| FEAT-55 | Modelos 3D pontuais: importação, catálogo e prévia no editor (SPEC-FRONTEND D-198, [guia](GUIA-MODELOS-3D.md)) | II.2, II.5, B.36 | adiado | adiado |

**FEAT-29 (decisão do autor, 2026-11-30):** fora do Momento 2 e da pausa obrigatória. Nenhum dos lados instala, configura ou prepara o Tauri até o autor decidir retomá-la. A decisão F28 (servidor remoto obrigatório) continua valendo para quando for retomada.

**FEAT-55 (decisão do autor, 2026-12-29):** registrada para o futuro. Antes de começar, retomar os detalhes técnicos com o autor e fechar o contrato. A primeira entrega vai até o editor; objetos 3D na partida ficam para a primeira mecânica que usar um modelo.

**FEAT-31 (decisão do autor, 2026-11-15):** vem logo depois da FEAT-05, para o autor criar conteúdo de teste desde a FEAT-06. Como o laboratório, o editor cresce junto: cada FEAT que trouxer conteúdo novo (FEAT-06 classes com deck pré-pronto, Carta de Dimensão e forma das setas das zonas; FEAT-11 efeitos estruturados, FEAT-15 missões, FEAT-16 boosters e estoque, FEAT-17 encantamentos, FEAT-18 montarias, FEAT-19 campos de conclusão da Carta de Dimensão) acrescenta os campos dela ao editor.

### Depois do jogo funcional

- **Manual de regras para jogadores** (README III.4, Etapa 2): só quando todas as regras estiverem fechadas e validadas.

## 4. Pendências de decisão

| ID | Pendência | Decidir antes de | Proposta |
|---|---|---|---|
| P-01 | Validação dos dados recebidos no frontend: Zod (lib nova) ou validadores à mão | FE T-03 (FEAT-01) | a definir com o autor |
| P-02 | Como o jogador vê as vezes dos outros jogadores antes do tempo real | FEAT-21 | **Aprovada em 2026-11-27.** O backend devolve a lista ordenada de `domainEvent` por HTTP. O frontend apresenta a sequência após a resposta. A FEAT-26 define a entrega contínua e pode reaproveitar os tipos de acontecimento e a apresentação. |
| P-03 | Ajudantes de IA amplificam? | FEAT-42 `acordado` | **Aprovada em 2026-12-17.** Na primeira versão, não: o backend usa sempre 0 unidades nas vezes deles. |
| P-04 | Efeitos por unidade com duração (ex.: queimadura por 2 turnos) | FEAT-42 `acordado` | **Aprovada em 2026-12-17.** Cada unidade aplica os efeitos uma vez, com as regras normais de acúmulo do README 13. |
| P-05 | Reduções de custo (Mago, "habilidades de Fogo custam 10% menos") atingem o Amplificar? | FEAT-42 `acordado` | **Aprovada em 2026-12-17.** Não: só o custo normal. |
| P-06 | Canalizada e Contínua | FEAT-42 `acordado` | **Aprovada em 2026-12-17.** Canalizada: Amplificar só no uso que completa as cargas. Contínua: na ativação. |

## 5. Histórico

| Versão | Data | Mudança |
|---|---|---|
| 0.1 | 2026-11-13 | Versão inicial (FEAT-00 do frontend). |
| 0.2 | 2026-11-13 | FEAT-00 do backend `pronto`: agentes, skills, spec, devlog e Aviso de frontend; contrato v0.2 (§1 e §2 `acordado`). |
| 0.3 | 2026-11-14 | FEAT-01: lado FE das ferramentas pronto (T-01 a T-03); contrato da FEAT-01 proposto pelo FE (CONTRATO v0.3, `GET /health`); FE `aguardando outro lado`. |
| 0.4 | 2026-11-14 | FEAT-01: contrato `acordado` (CONTRATO v0.4, mudanças pedidas pelo BE aceitas pelo FE); FE `em andamento`. |
| 0.5 | 2026-11-14 | FEAT-01: lado BE `pronto` (T-01 a T-03); CONTRATO v0.5 marca a FEAT-01 `implementado (BE)`. |
| 0.6 | 2026-11-14 | FEAT-01: lado FE `pronto` (T-04, consumo do `GET /health` com MSW); falta a validação contra o backend real. FEAT-02: lado FE `pronto`. Mescla das duas versões 0.5 (BE e FE), editadas em paralelo. |
| 0.7 | 2026-11-14 | FEAT-03: contrato proposto pelo BE (CONTRATO v0.6); BE `aguardando outro lado`. |
| 0.8 | 2026-11-14 | FEAT-03: contrato `acordado` pelo FE (CONTRATO v0.7); FE `a fazer` (falta planejar os REQs e as tarefas na spec); o BE pode implementar. |
| 0.9 | 2026-11-14 | FEAT-03: BE sai de `aguardando outro lado` para `a fazer` (tarefas já planejadas na SPEC-BACKEND v0.6). |
| 0.10 | 2026-11-14 | FEAT-03: lado BE `pronto` (T-04 a T-06); CONTRATO v0.8 marca a FEAT-03 `implementado (BE)`. |
| 0.11 | 2026-11-14 | FEAT-03 `validado` (CONTRATO v0.9): lado FE pronto com MSW (T-08 a T-10, SPEC-FRONTEND v0.15) e cenários do contrato passando contra o backend real. FEAT concluída. |
| 0.12 | 2026-11-14 | FEAT-04: planejada no BE (SPEC-BACKEND v0.10, T-07 a T-09); contrato proposto pelo BE (CONTRATO v0.10); BE `aguardando outro lado`. |
| 0.13 | 2026-11-14 | FEAT-04: contrato `acordado` pelo FE (CONTRATO v0.11); planejada no FE (SPEC-FRONTEND v0.18, T-11 a T-15); FE `a fazer`; BE sai de `aguardando outro lado` para `a fazer`. |
| 0.14 | 2026-11-14 | FEAT-04: lado BE `pronto` (T-07 a T-09, SPEC-BACKEND v0.14); CONTRATO v0.12 marca a FEAT-04 `implementado (BE)`. |
| 0.15 | 2026-11-14 | FEAT-05: planejada no BE (SPEC-BACKEND v0.15, T-10 a T-13); contrato proposto pelo BE (CONTRATO v0.13); BE `aguardando outro lado` (a T-10, só core, não depende do contrato). |
| 0.16 | 2026-11-14 | FEAT-05: contrato `acordado` pelo FE (CONTRATO v0.14); planejada no FE (SPEC-FRONTEND v0.23); FE `em andamento`; BE sai de `aguardando outro lado` para `a fazer`. |
| 0.17 | 2026-11-14 | FEAT-04: lado FE `pronto` com MSW (SPEC-FRONTEND v0.24, T-11 a T-15); falta validar contra o backend real (`/retorno-backend`). |
| 0.18 | 2026-11-14 | FEAT-04 `validado` nas duas colunas (CONTRATO v0.15): cenários e e2e da área `lab` contra o backend real. |
| 0.19 | 2026-11-15 | FEAT-05: lado BE `pronto` (T-10 a T-13, SPEC-BACKEND v0.19); CONTRATO v0.16 marca a FEAT-05 `implementado (BE)`. |
| 0.20 | 2026-11-15 | FEAT-05: lado FE `pronto` com MSW (SPEC-FRONTEND v0.28, T-16 a T-19). Os 7 cenários já passaram com curl contra o backend real; falta conferir as telas contra ele (`/retorno-backend`). |
| 0.21 | 2026-11-15 | FEAT-05 `validado` nas duas colunas (CONTRATO v0.17): cenários com `curl` e as telas da campanha contra o backend real. |
| 0.22 | 2026-11-15 | FEAT-30 (acabamento visual da interface, só FE) criada pelo autor: vem depois de todas as FEATs funcionais e antes da FEAT-29. |
| 0.23 | 2026-11-15 | FEAT-31 (editor de conteúdo no laboratório, só dev) criada pelo autor, logo depois da FEAT-05; planejada no FE (SPEC-FRONTEND v0.29, T-20 a T-27); contrato a propor. |
| 0.24 | 2026-11-15 | FEAT-06: planejada no BE (SPEC-BACKEND v0.20, T-14 a T-18); contrato proposto pelo BE (CONTRATO v0.19), que também altera tipos e cenários das FEAT-03, 04, 05 e 31 e põe no editor as classes e a Carta de Dimensão (decisão do autor); BE `aguardando outro lado`. Nota da FEAT-31: a FEAT-06 acrescenta classes, Carta de Dimensão e forma das setas; a FEAT-19 só acrescenta os campos de conclusão. Mescla com a v0.23 do FE, editada em paralelo. |
| 0.25 | 2026-11-16 | Status corrigidos (aviso do FE): FEAT-06 BE `a fazer` (contrato `acordado` na CONTRATO v0.21; tarefas depois das da FEAT-31, SPEC-BACKEND D-45); FEAT-31 FE `em andamento` (T-20 a T-23 feitas). FEAT-31 BE planejada (SPEC-BACKEND v0.21, T-19 a T-21), `a fazer`. |
| 0.26 | 2026-11-16 | FEAT-31: lado BE `pronto` (T-19 a T-21, SPEC-BACKEND v0.24); CONTRATO v0.23 marca a FEAT-31 `implementado (BE)`. Próximo no BE: FEAT-06 (T-14). |
| 0.27 | 2026-11-16 | FEAT-31: lado FE `aguardando outro lado` (SPEC-FRONTEND v0.37, T-20 a T-27 feitas com MSW); falta validar contra o backend real (`/retorno-backend`). |
| 0.28 | 2026-11-16 | FEAT-31 `validado` nas duas colunas (CONTRATO v0.24): cenários com chamadas HTTP e as telas do editor contra o backend real. |
| 0.29 | 2026-11-16 | FEAT-06: lado FE `aguardando outro lado` (SPEC-FRONTEND v0.45, T-28 a T-34 feitas com MSW); falta validar contra o backend real (`/retorno-backend`) quando o BE estiver `pronto`. |
| 0.30 | 2026-11-17 | FEAT-06: lado BE `pronto` (T-14 a T-18, SPEC-BACKEND v0.29); CONTRATO v0.25 marca a FEAT-06 `implementado (BE)`. Falta o FE validar contra o backend real. |
| 0.31 | 2026-11-17 | FEAT-06 `validado` nas duas colunas (CONTRATO v0.26): cenários com chamadas HTTP e as telas contra o backend real. |
| 0.32 | 2026-11-17 | FEAT-07: lado FE `aguardando outro lado` (pronto com MSW; contrato v0.28); lado BE `em andamento` (T-22 feita, falta a T-23). Mescla com a cópia v0.31 do FE. |
| 0.33 | 2026-11-17 | FEAT-07: lado BE `pronto` (T-22 e T-23, SPEC-BACKEND v0.32); CONTRATO v0.29 marca a FEAT-07 `implementado (BE)`. Falta o FE validar contra o backend real. |
| 0.34 | 2026-11-17 | FEAT-07 `validado` nas duas colunas (CONTRATO v0.30): cenários com chamadas HTTP e a tela do grupo contra o backend real. |
| 0.35 | 2026-11-17 | FEAT-08: lado BE `aguardando outro lado` (spec v0.33 planejada; CONTRATO v0.31 com a seção FEAT-08 `proposto (BE)`). Falta o FE confirmar o contrato. |
| 0.36 | 2026-11-17 | FEAT-08: contrato `acordado` pelo FE (CONTRATO v0.32); FE `a fazer` (falta planejar REQs e tarefas na spec); BE sai de `aguardando outro lado` para `a fazer`. |
| 0.37 | 2026-11-17 | FEAT-08: BE `pronto` (T-24 e T-25; CONTRATO v0.33 `implementado (BE)`). Falta o FE implementar e validar contra o backend real. |
| 0.38 | 2026-11-17 | FEAT-08: FE `pronto` com MSW (T-38 a T-40, spec v0.53). Falta validar contra o backend real (`/retorno-backend`). |
| 0.39 | 2026-11-17 | FEAT-08 `validado` nas duas colunas (CONTRATO v0.34): cenários com chamadas HTTP e a tela do grupo contra o backend real. |
| 0.40 | 2026-11-17 | FEAT-09: lado BE `aguardando outro lado` (spec v0.36 planejada; CONTRATO v0.35 com a seção FEAT-09 `proposto (BE)`). Falta o FE confirmar o contrato. |
| 0.41 | 2026-11-17 | FEAT-09: contrato `acordado` pelo FE (CONTRATO v0.36); FE `a fazer` (falta planejar REQs e tarefas na spec); BE sai de `aguardando outro lado` para `a fazer`. |
| 0.42 | 2026-11-17 | FEAT-09: lado BE `pronto` (spec v0.38, T-26 e T-27; CONTRATO v0.37 `implementado (BE)`). Falta o FE implementar e validar contra o backend real. |
| 0.43 | 2026-11-17 | FEAT-09: FE `pronto` com MSW (T-41 a T-44, spec v0.58). Falta validar contra o backend real (`/retorno-backend`). |
| 0.44 | 2026-11-17 | FEAT-09 `validado` nas duas colunas (CONTRATO v0.38): cenários com chamadas HTTP e a tela do grupo contra o backend real. |
| 0.45 | 2026-11-17 | FEAT-10 dividida (decisão do autor): a FEAT-10 fica com inventário, equipar (Preparar parte a), bolsa e a doação do laboratório; a FEAT-32 nova (logo depois da FEAT-10) fica com Usar cofre, limbo, deck de recompensas e Vasculhar. Decisões para a FEAT-32: deck de recompensas na Carta de Dimensão; Vasculhar numa etapa só. |
| 0.46 | 2026-11-17 | FEAT-10: lado BE `aguardando outro lado` (spec v0.39 planejada; CONTRATO v0.39 com a seção FEAT-10 `proposto (BE)`). Falta o FE confirmar o contrato. |
| 0.47 | 2026-11-17 | FEAT-10: contrato `acordado` pelo FE (CONTRATO v0.40); FE `a fazer` (falta planejar REQs e tarefas na spec); BE sai de `aguardando outro lado` para `a fazer`. |
| 0.48 | 2026-11-17 | FEAT-10: BE `pronto` (CONTRATO v0.41, `implementado (BE)`); falta o FE implementar e validar contra o backend real. |
| 0.49 | 2026-11-18 | FEAT-10: FE `pronto` com MSW (T-45 a T-48); falta validar contra o backend real (`/retorno-backend`). |
| 0.50 | 2026-11-18 | FEAT-10 `validado` nas duas colunas (CONTRATO v0.42): cenários com chamadas HTTP e a tela contra o backend real; 3 recusas sem carta na `base` ficam com os e2e do backend. |
| 0.51 | 2026-11-18 | FEAT-32: coluna BE `pronto` (CONTRATO v0.47, `implementado (BE)`); FE `em andamento` (T-49 a T-53 a fazer). |
| 0.52 | 2026-11-18 | FEAT-32: coluna FE `pronto` (T-49 a T-53 concluídas com MSW); falta validar contra o backend real (`/retorno-backend`). |
| 0.53 | 2026-11-18 | FEAT-32 `validado` nas duas colunas (CONTRATO v0.48): cenários com chamadas HTTP e as telas contra o backend real, com conteúdo temporário desfeito no fim. |
| 0.54 | 2026-11-19 | FEAT-11: coluna BE `pronto` (CONTRATO v0.52, `implementado (BE)`). Falta a validação do frontend contra o backend real. |
| 0.55 | 2026-11-20 | FEAT-11: coluna FE `pronto` com MSW. A T-56 completa a ativação e a exibição de status na partida. A T-57 valida os cenários com o backend real. |
| 0.56 | 2026-11-20 | FEAT-11 `validado` nas duas colunas (CONTRATO v0.53): cenários HTTP e telas contra o backend real, com MSW desligado. |
| 0.57 | 2026-11-20 | FEAT-12: proposta BE no CONTRATO v0.54. FE fecha os critérios e revisa o contrato antes de implementar cliente, fixtures e telas. |
| 0.58 | 2026-11-20 | FEAT-12: aceite do frontend à v0.55 registrado no CONTRATO v0.56 (`acordado`). FE pode implementar cliente, fixtures e telas com MSW. A validação integrada depende de `implementado (BE)`, URL do backend de teste e dados dos cenários. |
| 0.59 | 2026-11-20 | FEAT-12: BE `pronto` (CONTRATO v0.58, `implementado (BE)`). Validação do frontend contra o backend real pendente. |
| 0.60 | 2026-11-20 | FEAT-12 validada na T-62 (CONTRATO v0.59), com MSW desligado. Prazos multiplayer seguem a FEAT-26. |
| 0.61 | 2026-11-20 | FEAT-13 em andamento no backend. T-44 com proposta de contrato BE v0.60 em revisão. |
| 0.62 | 2026-11-20 | FEAT-13 com CONTRATO v0.62 acordado e T-44 concluída. Próxima tarefa BE: T-45, após autorização do autor. |
| 0.63 | 2026-11-20 | FEAT-13 com BE pronto após a T-49 (CONTRATO v0.65). Validação integrada pendente. |
| 0.64 | 2026-11-21 | FEAT-13 validada nos dois lados após a T-67 (CONTRATO v0.66). |
| 0.65 | 2026-11-22 | FEAT-14 validada nos dois lados após a revalidação solo da T-54 (CONTRATO v0.74). |
| 0.66 | 2026-11-22 | FEAT-15 solo passou com MSW no frontend (devlog 091) e tem planejamento no backend (devlog 066). A validação integrada aguarda a implementação do backend e os dados de teste. |
| 0.67 | 2026-11-23 | FEAT-15 pronta no backend (CONTRATO v0.77, T-60, devlog 072). Validação integrada solo com MSW desligado em andamento. |
| 0.68 | 2026-11-23 | FEAT-15 `validado` nos dois lados (CONTRATO v0.78): 13 campanhas da T-60, laboratório e editor contra o backend real, com MSW desligado (devlog FE 093). |
| 0.69 | 2026-11-23 | FEAT-16: planejada no BE (SPEC-BACKEND v0.73, T-61 a T-66); contrato proposto pelo BE (CONTRATO v0.79); BE `aguardando outro lado`. |
| 0.70 | 2026-11-23 | FEAT-16: contrato `acordado` pelo FE (CONTRATO v0.80); FE `a fazer` (falta planejar REQs e tarefas na spec); BE sai de `aguardando outro lado` para `a fazer`. |
| 0.71 | 2026-11-23 | FEAT-16: BE `pronto` (`implementado (BE)` no CONTRATO v0.81, T-61 a T-66); falta a validação integrada do FE. |
| 0.72 | 2026-11-23 | Correção da linha da FEAT-16 na tabela do momento 1: a v0.71 trazia as colunas trocadas (FE `pronto`, BE `a fazer`). O certo é FE `a fazer` (REQs e tarefas ainda não planejados) e BE `pronto`. |
| 0.73 | 2026-11-24 | FEAT-16: FE `aguardando outro lado` (T-70 a T-73 prontas com MSW); falta a validação contra o backend real (T-74). |
| 0.74 | 2026-11-24 | FEAT-16 `validado` nas duas colunas (CONTRATO v0.82): T-74 com as 11 campanhas da T-66 contra o backend real, MSW desligado. |
| 0.75 | 2026-11-24 | FEAT-17: planejada no BE (SPEC-BACKEND v0.81, T-67 a T-73); contrato proposto pelo BE (CONTRATO v0.83); BE `aguardando outro lado`. |
| 0.76 | 2026-11-24 | FEAT-17: FE pede mudanças na seção (CONTRATO v0.84, `proposto (FE)`); FE `aguardando outro lado` (REQs e tarefas só depois do acordo). |
| 0.77 | 2026-11-24 | FEAT-17: contrato `acordado` pelo BE (CONTRATO v0.85, pedidos do FE aceitos); FE `a fazer` (falta planejar REQs e tarefas na spec); BE sai de `aguardando outro lado` para `a fazer` (T-67 liberada). |
| 0.78 | 2026-11-24 | FEAT-17: FE `aguardando outro lado` (T-75 a T-78 prontas com MSW); falta o BE e a validação contra o backend real (T-79). |
| 0.79 | 2026-11-24 | FEAT-17: BE `pronto` (`implementado (BE)` no CONTRATO v0.86, T-67 a T-73); falta a validação integrada do FE (T-79). |
| 0.80 | 2026-11-24 | FEAT-17 `validado` nos dois lados (T-79, CONTRATO v0.87). |
| 0.81 | 2026-11-24 | FEAT-18: planejada no BE (SPEC-BACKEND v0.92, T-74 a T-80; README Apêndice B.20, U1 e U2); contrato proposto pelo BE (CONTRATO v0.88); BE `aguardando outro lado`. |
| 0.82 | 2026-11-24 | FEAT-18: FE pede mudanças na seção (CONTRATO v0.89, `proposto (FE)`: montaria como origem de efeitos e habilidades, destinos da montaria, espaço no descarte da recompensa). |
| 0.83 | 2026-11-24 | FEAT-18: contrato `acordado` pelo BE (CONTRATO v0.90); FE `a fazer` (planejar REQs e tarefas); BE `a fazer` (a spec absorve os pedidos da v0.89 antes da T-74). |
| 0.84 | 2026-11-25 | FEAT-18: BE `pronto` (`implementado (BE)` no CONTRATO v0.93, T-74 a T-80); falta a validação integrada do FE. |
| 0.85 | 2026-11-25 | FEAT-18 `validado` nos dois lados (T-87, CONTRATO v0.94). |
| 0.86 | 2026-11-25 | FEAT-19: planejada no FE (SPEC-FRONTEND v1.08, REQ-90 a REQ-96, T-89 a T-95); contrato proposto pelo FE (CONTRATO v0.95); FE `aguardando outro lado`. FEAT-33 nova (coleções estendidas e reprint, decisão do autor), tirada da FEAT-19. |
| 0.87 | 2026-11-25 | FEAT-19: contrato `acordado` pelo BE (CONTRATO v0.96; README B.21 aplicada); FE `a fazer` (T-89 liberada); BE `a fazer` (falta planejar REQs e tarefas na SPEC-BACKEND). |
| 0.88 | 2026-11-26 | FEAT-19 `validado` nos dois lados (T-86 e T-95, CONTRATO v1.00). |
| 0.89 | 2026-11-26 | FEAT-33 aprovada no FE (SPEC-FRONTEND v1.09, REQ-97 a REQ-101, D-66 e T-96 a T-99); CONTRATO v1.01 `proposto (FE)`; FE `aguardando outro lado`. |
| 0.90 | 2026-11-26 | FEAT-33 com contrato `acordado` (CONTRATO v1.02). T-96 liberada com MSW. |
| 0.91 | 2026-11-26 | FEAT-33 implementada no backend (CONTRATO v1.03) e campanhas disponíveis para validação integrada na T-99. |
| 0.92 | 2026-11-26 | FEAT-33 validada nos dois lados após a T-99 (devlog frontend 130, CONTRATO v1.04). |
| 0.93 | 2026-11-26 | FEAT-20 aprovada no FE (SPEC-FRONTEND v1.10, REQ-102 a REQ-106 e T-100 a T-104), CONTRATO v1.05 `proposto (FE)`. FE `aguardando outro lado`. |
| 0.94 | 2026-11-26 | FEAT-20 revisada pelo backend (CONTRATO v1.06, proposto (BE), devlog BE 106). T-100 aguarda aceite. |
| 0.95 | 2026-11-26 | FEAT-20 revisada no CONTRATO v1.07, `proposto (BE)`. Resposta completa da ação no reenvio idempotente e ampliação do cenário 4. O aceite do frontend libera a T-100 com MSW. |
| 0.96 | 2026-11-26 | FEAT-20 `acordado` no CONTRATO v1.08. T-100 liberada com MSW. |
| 0.97 | 2026-11-27 | FEAT-20 com BE `pronto` e CONTRATO v1.09 `implementado (BE)`. T-91 concluída (devlog 110), com a validação integrada da T-104 pendente. |
| 0.98 | 2026-11-27 | FEAT-20 `validado` nos dois lados após a T-104 (CONTRATO v1.10, devlogs FE 136 e BE 110). |
| 0.99 | 2026-11-27 | P-02 aprovada e FEAT-21 planejada no FE, aguardando acordo do CONTRATO v1.11. |
| 1.00 | 2026-11-27 | FEAT-21 com BE `pronto` e CONTRATO v1.14 `implementado (BE)`. Dados e medições no devlog 113 para a T-108. |
| 1.01 | 2026-11-27 | FEAT-21 `validado` nos dois lados após os seis cenários da T-108 (CONTRATO v1.15, devlog FE 145). |
| 1.02 | 2026-11-27 | FEAT-22 aprovada no FE. SPEC-FRONTEND v1.12 e CONTRATO v1.16 `proposto (FE)`, aguardando revisão do backend. |
| 1.03 | 2026-11-27 | FEAT-22 proposto (BE) no CONTRATO v1.17, aguardando revisão do FE. T-109 aguarda acordo. |
| 1.04 | 2026-11-27 | FEAT-22 revisada no CONTRATO v1.18 após aceite da regra de Reflexão pelo FE. Elenco solo e precedência HTTP aguardam confirmação final do FE. T-109 com MSW começa após o acordo. |
| 1.05 | 2026-11-27 | FEAT-22 acordada no CONTRATO v1.19. T-109 liberada com MSW. Validação integrada na T-112 com a API real e MSW desligado. |
| 1.06 | 2026-11-27 | FEAT-22 pronta no frontend com MSW após a T-111. O acordo do CONTRATO v1.19 consta na revisão `3fc6833` do backend. A T-112 aguarda a revisão da API que implemente os cenários 1 a 7 e o pacote de validação. |
| 1.07 | 2026-11-27 | Pausa obrigatória para teste do autor antes do Momento 3. FEAT-30 e FEAT-29 no Momento 2 para o jogo com IA. FEAT-25 a FEAT-28 bloqueadas até autorização explícita. |
| 1.08 | 2026-11-27 | FEAT-30 antecipada para fechar o Momento 1 com teste da campanha solo no navegador. Revisão visual com IA e FEAT-29 no Momento 2. |
| 1.09 | 2026-11-27 | FEAT-22 pronta no backend após as verificações da T-117 e registrada como `implementado (BE)` no CONTRATO v1.20. A conclusão aguarda a validação integrada da T-112. |
| 1.10 | 2026-11-27 | FEAT-22 encerrada nos dois lados após a validação integrada dos sete cenários da T-112. CONTRATO v1.21. |
| 1.11 | 2026-11-28 | FEAT-30 validada no frontend após os dois desfechos da campanha solo no Chrome com API real e MSW desligado (T-116, devlog FE 152). |
| 1.12 | 2026-11-29 | FEAT-23 planejada no backend (SPEC-BACKEND v1.19, T-118 a T-121). CONTRATO v1.22 proposto pelo BE, aguardando revisão do FE. |
| 1.13 | 2026-11-29 | T-118: proposta revisada da FEAT-23 no CONTRATO v1.23 com os cinco ajustes pedidos pelo FE. Aguarda acordo para implementação. |
| 1.14 | 2026-11-29 | T-118 concluída. FEAT-23 acordada no CONTRATO v1.24. Implementação a fazer nos dois lados. |
| 1.15 | 2026-11-29 | FEAT-23 pronta no backend e registrada como `implementado (BE)` no CONTRATO v1.25 após os testes da T-121. Aguarda validação integrada. |
| 1.16 | 2026-11-29 | Errata da FEAT-23 acordada e registrada no CONTRATO v1.26. Validação integrada aguarda o ajuste do schema de zona e os cenários restantes da T-120 do frontend. |
| 1.17 | 2026-11-29 | FEAT-23 `validado` nos dois lados após a matriz da T-120 (CONTRATO v1.27, devlog FE 158). |
| 1.18 | 2026-11-29 | FEAT-24 planejada no backend (SPEC-BACKEND v1.21, T-122 a T-125). CONTRATO v1.28 proposto pelo BE, aguardando revisão do FE. |
| 1.19 | 2026-11-29 | FEAT-24 acordada no CONTRATO v1.29. Implementação a fazer nos dois lados. |
| 1.20 | 2026-11-30 | FEAT-24: teto de `aiSimulationMaxRounds` em 300, acordado no CONTRATO v1.31. |
| 1.21 | 2026-11-30 | FEAT-24: lado backend `pronto` (CONTRATO v1.32 `implementado (BE)`); aguarda a validação do frontend. |
| 1.22 | 2026-11-30 | FEAT-24 `validado` nos dois lados (T-123 do FE contra a API real, CONTRATO v1.33). |
| 1.23 | 2026-11-30 | FEAT-29 (Tauri) adiada por decisão do autor (README B.22): sai do Momento 2 e da pausa, que entrega a versão jogável no navegador. Revisão visual com IA planejada no FE (SPEC-FRONTEND v1.19). |
| 1.24 | 2026-11-30 | Pausa obrigatória do Momento 2 iniciada: campanha com IA validada no navegador nos dois desfechos (T-128 do FE, backend `8329cab`, CONTRATO v1.33). Desenvolvimento interrompido nos dois repositórios até o teste do autor e a autorização explícita do Momento 3. |
| 1.25 | 2026-12-01 | FEAT-34 (HUD: composição dos modificadores e avatar) criada no Momento 2, ajuste do teste do autor na pausa; contrato proposto pelo FE (CONTRATO v1.34). |
| 1.26 | 2026-12-01 | FEAT-34 `acordado` (CONTRATO v1.36): ajustes do BE na v1.35 aceitos pelo FE. T-142 do FE liberada com MSW; BE implementa. |
| 1.27 | 2026-12-01 | FEAT-34 FE `aguardando outro lado`: T-142 pronta com MSW; falta validar contra o backend real (T-143). |
| 1.28 | 2026-12-01 | FEAT-34: BE `pronto` (CONTRATO v1.37, `implementado (BE)`). |
| 1.29 | 2026-12-01 | FEAT-34 `validado` nos dois lados (T-143 contra a API real, MSW desligado; CONTRATO v1.38). |
| 1.30 | 2026-12-01 | FEAT-35 (imagens do conteúdo) criada no Momento 2 com prioridade total, por decisão do autor durante a pausa; planejada no BE (SPEC-BACKEND v1.37, T-144 a T-150). Contrato a propor pelo BE. |
| 1.31 | 2026-12-01 | FEAT-35: FE pede mudanças na seção (CONTRATO v1.40, `proposto (FE)`: limite e erro `IMPORT_TOO_LARGE` no import; glossário §2.19); FE `aguardando outro lado`. |
| 1.32 | 2026-12-01 | FEAT-35 `acordado` (CONTRATO v1.41: limite de 50 MB no import). FE e BE `a fazer`; T-145 do BE liberada. |
| 1.33 | 2026-12-02 | FEAT-35: FE `aguardando outro lado` (T-146 a T-151 prontas com MSW); a T-152 (validação com API real) fica bloqueada até o BE concluir a T-150 (`implementado (BE)`). BE `a fazer` (só a T-144 concluída). |
| 1.34 | 2026-12-02 | FEAT-35: lado BE `pronto` (SPEC-BACKEND v1.45, T-144 a T-150; CONTRATO v1.42 `implementado (BE)`). Falta o FE validar contra o backend real (T-152 do FE). |
| 1.35 | 2026-12-02 | FEAT-35 `validado` nos dois lados (T-152 contra a API real; CONTRATO v1.44). |
| 1.36 | 2026-12-02 | FEAT-36 (mesa de coleções no editor) criada no Momento 2 por decisão do autor; planejada no FE (SPEC-FRONTEND v1.58, T-156 a T-164). Contrato a propor pelo FE. |
| 1.37 | 2026-12-02 | FEAT-36 `acordado` (CONTRATO v1.46, esclarecimentos do BE sem mudança de formato). FE: T-158 liberada com MSW. BE `a fazer` (falta planejar REQs e tarefas na SPEC-BACKEND). |
| 1.38 | 2026-12-03 | FEAT-36: lado FE pronto com MSW (T-156 a T-163); FE `aguardando outro lado`. T-164 (validação com API real) bloqueada até o BE entregar. |
| 1.39 | 2026-12-03 | FEAT-36: lado BE `pronto` (SPEC-BACKEND v1.48, T-151 e T-152; CONTRATO v1.47 `implementado (BE)`). Liberada a T-164 do FE (validação com a API real). |
| 1.40 | 2026-12-03 | FEAT-36 `validado` nos dois lados (T-164 contra a API real, MSW desligado; CONTRATO v1.48). |
| 1.41 | 2026-12-03 | FEAT-37 planejada durante a pausa do Momento 2 (SPEC-FRONTEND v1.69). T-171 a T-175 podem começar com o contrato vigente. T-176 prepara o acordo necessário para T-177 e a validação real de T-178. |
| 1.42 | 2026-12-03 | T-176 revisou a proposta BE v1.49. CONTRATO v1.50 `proposto (FE)` aguarda confirmação do backend. T-177 segue bloqueada. |
| 1.43 | 2026-12-03 | FEAT-37 `acordado` (CONTRATO v1.51). T-176 concluída, T-177 liberada para implementação e validação contra a API real após a entrega do backend. Próxima etapa do BE: planejar a FEAT-37 na SPEC-BACKEND. |
| 1.44 | 2026-12-03 | FEAT-37 com backend `pronto` (T-155, CONTRATO v1.52). Dados e roteiro de validação da T-178 no devlog 159 do backend. |
| 1.45 | 2026-12-03 | FEAT-37 `validado` nos dois lados (T-178 contra a API real, MSW desligado; CONTRATO v1.53). |
| 1.46 | 2026-12-03 | FEAT-38 planejada no Momento 2. T-179 cobre visual local. CONTRATO v1.54 propõe a integração de Editor, aquisição e build para as demais tarefas. |
| 1.47 | 2026-12-03 | FEAT-38 com revisão aprovada pelo autor no CONTRATO v1.55. T-179 disponível com fixtures locais. T-180 e T-181 aguardam confirmação do backend. |
| 1.48 | 2026-12-03 | FEAT-38 `acordado` (CONTRATO v1.56). T-180 e T-181 liberadas. T-182 aguarda entrega do backend. Próxima etapa do BE: planejar a FEAT-38 na SPEC-BACKEND. |
| 1.49 | 2026-12-03 | FEAT-38 com backend `pronto` (T-160, CONTRATO v1.57). Dados e roteiro da T-182 no devlog 166 do backend. |
| 1.50 | 2026-12-03 | FEAT-38 `validado` nos dois lados (T-182, CONTRATO v1.58). Os oito saves e os cenários do Editor passaram contra a API real. |
| 1.51 | 2026-12-07 | FEAT-39 e FEAT-40 criadas no Momento 2 a partir da revisão do autor de 2026-12-07 (CONTRATO v1.76 `proposto (FE)`, spec FE v1.83). |
| 1.52 | 2026-12-07 | FEAT-39 e FEAT-40 `acordado` (CONTRATO v1.77, ajustes do BE aprovados pelo autor; `sharp` autorizado). BE `a fazer` (planejar na SPEC-BACKEND). |
| 1.53 | 2026-12-08 | FEAT-39 BE `pronto` (`implementado (BE)`, CONTRATO v1.78); falta o frontend validar contra o backend real. |
| 1.54 | 2026-12-08 | FEAT-39 `validado` (CONTRATO v1.80): cenários contra o backend real. |
| 1.55 | 2026-12-08 | FEAT-40 BE `pronto` (`implementado (BE)`, CONTRATO v1.81); falta o frontend validar contra o backend real. |
| 1.56 | 2026-12-08 | FEAT-40 `validado` (CONTRATO v1.82): cenário contra o backend real. |
| 1.57 | 2026-12-09 | Aditivo FEAT-06 / FEAT-31 proposto pelo FE (CONTRATO v1.83): lados das setas de conexão gravados em `ZoneCard.arrowSides`. BE `a fazer`. |
| 1.58 | 2026-12-09 | Aditivo FEAT-06 / FEAT-31 de lados das setas `acordado` (CONTRATO v1.84, mensagens do BE). FE e BE `a fazer`. |
| 1.60 | 2026-12-09 | Aditivo FEAT-06 / FEAT-31 de lados das setas: BE `pronto` (CONTRATO v1.85 `implementado (BE)`, T-172). |
| 1.61 | 2026-12-09 | Aditivo FEAT-06 / FEAT-31 de lados das setas `validado` (CONTRATO v1.86). |
| 1.62 | 2026-12-17 | FEAT-41 (Realinhar) criada a partir da revisão B.27 do README. Contrato `proposto (FE)` (CONTRATO v1.96); FE `aguardando outro lado`, BE `a fazer`. |
| 1.63 | 2026-12-17 | FEAT-41 `acordado` (CONTRATO v1.97). FE e BE `a fazer`. |
| 1.64 | 2026-12-17 | FEAT-41 BE `pronto` (`implementado (BE)`, CONTRATO v1.98); falta o frontend validar contra o backend real. |
| 1.65 | 2026-12-17 | FEAT-41 `validado` nos dois lados (T-268 contra a API real, MSW desligado; CONTRATO v1.100). |
| 1.66 | 2026-12-17 | FEAT-42 planejada (README B.28; CONTRATO v1.101 `proposto`; SPEC-FRONTEND v2.69: REQ-269 a REQ-271, T-271 a T-276). Pendências P-03 a P-06. |
| 1.67 | 2026-12-17 | FEAT-42: P-03 a P-06 aprovadas pelo autor (README B.28, AC3 a AC6; CONTRATO v1.102, ainda `proposto`). |
| 1.68 | 2026-12-17 | FEAT-42: backend pede três ajustes (CONTRATO v1.103 `proposto (BE)`); BE `aguardando outro lado`. |
| 1.69 | 2026-12-17 | FEAT-42 `acordado` (CONTRATO v1.104): ajustes do BE aceitos pelo FE. FE e BE `a fazer`; T-271 liberada. |
| 1.70 | 2026-12-17 | FEAT-42 `implementado (BE)` (CONTRATO v1.105): BE `pronto`; aguarda a validação do frontend. A revisão dos equipamentos publicados (T-203) espera a lista do autor. |
| 1.71 | 2026-12-17 | FEAT-42 validada nos dois lados (T-275, CONTRATO v1.106). Revisão de conteúdo T-276 e T-203 pendente. |
| 1.72 | 2026-12-17 | FEAT-42 — Autor aprovou a seleção e o balanceamento da T-203. Os 72 equipamentos do lote seguem em rascunho. Aguarda confirmação da T-276 no frontend. |
| 1.73 | 2026-12-17 | FEAT-42 — T-276 concluída no Chromium com os 12 equipamentos aprovados na T-203. Os 72 permanecem em rascunho. |
| 1.74 | 2026-12-19 | FEAT-43 nova (README B.29): lista global de habilidades, slot de habilidade, restrição de equipamento e especializações; contrato v1.107 `proposto (FE)`; spec v2.83 (REQ-273 a REQ-278, T-281 a T-287). |
| 1.75 | 2026-12-19 | FEAT-43: backend pede ajustes (CONTRATO v1.108 `proposto (BE)`: migração em todas as coleções, montarias, missões e chefe final); BE `aguardando outro lado`. |
| 1.76 | 2026-12-19 | FEAT-43 `acordado` (CONTRATO v1.109): ajustes do BE aceitos pelo FE. FE e BE `a fazer`; T-281 liberada. |
| 1.77 | 2026-12-19 | FEAT-43 pronta no backend (T-210, CONTRATO v1.111). Aguarda validação do frontend. |
| 1.78 | 2026-12-20 | FEAT-43 pronta no frontend com MSW (T-288, CONTRATO v1.115). Aditivo validado na T-289. Validação integrada e conferência do relatório de migração pendentes na T-287. |
| 1.79 | 2026-12-20 | FEAT-43 validada na T-287 (CONTRATO v1.116). Conferidas 206 referências em 186 cartas. |
| 1.80 | 2026-12-21 | Aditivo FEAT-05 (saves paginados, filtrados e ordenados) proposto pelo FE (CONTRATO v1.117, SPEC-FRONTEND v2.89, T-292 a T-296). `GET /parties` passa a devolver `PartyPage`. BE `a fazer`; a FEAT-05 continua `validado`. |
| 1.81 | 2026-12-21 | Aditivo FEAT-05 de saves paginados `acordado` (CONTRATO v1.118, esclarecimento do BE sobre parâmetro repetido). FE: T-292 a T-295 liberadas com MSW. BE `a fazer` (planejar na SPEC-BACKEND). |
| 1.82 | 2026-12-21 | Aditivo FEAT-05 de saves paginados: lado FE pronto com MSW (T-292 a T-295, SPEC-FRONTEND v2.93); falta validar contra o backend real (T-296, `/retorno-backend`). A FEAT-05 continua `validado`. |
| 1.83 | 2026-12-21 | Aditivo FEAT-05 de saves paginados `validado` nos dois lados (T-296 contra a API real, MSW desligado; CONTRATO v1.120). |
| 1.84 | 2026-12-21 | Aditivo FEAT-39 (pontos fortes e fracos da classe) proposto pelo FE (CONTRATO v1.121, SPEC-FRONTEND v2.95, D-157, T-297 a T-302). BE `a fazer`; a FEAT-39 continua `validado`. |
| 1.85 | 2026-12-21 | Aditivo FEAT-39 de pontos fortes e fracos `acordado` (CONTRATO v1.122, esclarecimentos do BE sem mudança de formato). FE: T-298 e T-300 liberadas com MSW. BE `a fazer` (planejar na SPEC-BACKEND). |
| 1.86 | 2026-12-21 | Aditivo FEAT-39 de pontos fortes e fracos: BE `pronto` (`implementado (BE)`, CONTRATO v1.123, T-213); falta o frontend validar contra o backend real. A FEAT-39 segue `validado` no restante. |
| 1.87 | 2026-12-21 | Aditivo FEAT-39 de pontos fortes e fracos da classe `validado` (CONTRATO v1.124). T-302 concluída sem divergências contra a API real. D-157 encerrada no frontend. |
| 1.88 | 2026-12-21 | Aditivo FEAT-39 "Conteúdo padrão das classes" proposto pelo FE (CONTRATO v1.125, SPEC-FRONTEND v2.105, D-160, T-307 e T-308): a coleção `base` traz os textos das 12 classes e as 48 especializações do arquivo compartilhado novo `CONTEUDO-CLASSES.md` v1.0. BE `a fazer`; a FEAT-39 continua `validado` no restante. |
| 1.89 | 2026-12-21 | Aditivo FEAT-39 "Conteúdo padrão das classes" `acordado` (CONTRATO v1.126). FE: T-307 liberada com MSW. BE `a fazer` (planejar na SPEC-BACKEND). |
| 1.90 | 2026-12-21 | Aditivo FEAT-39 "Conteúdo padrão das classes": BE `pronto` (`implementado (BE)`, CONTRATO v1.127, T-216); falta o frontend validar contra o backend real (T-308). |
| 1.91 | 2026-12-21 | Aditivo FEAT-39 "Conteúdo padrão das classes" `validado` nos dois lados (T-308 contra a API real, MSW desligado; CONTRATO v1.128). |
| 1.92 | 2026-12-22 | Aditivo FEAT-11 "Efeitos ativáveis das cartas da mão" `proposto (FE)` (CONTRATO v1.129, T-315, REQ-297). FE `aguardando outro lado`: a implementação espera o aceite do BE. |
| 1.93 | 2026-12-22 | Aditivo FEAT-11 "Efeitos ativáveis das cartas da mão" `acordado` (CONTRATO v1.130). FE: T-315 liberada com MSW. BE `a fazer` (planejar na SPEC-BACKEND). |
| 1.94 | 2026-12-22 | Aditivo FEAT-11 "Efeitos ativáveis das cartas da mão": BE `pronto` (`implementado (BE)`, CONTRATO v1.131, T-217); falta o frontend validar contra o backend real. |
| 1.95 | 2026-12-22 | Aditivo FEAT-11 "Efeitos ativáveis das cartas da mão" `validado` nos dois lados (CONTRATO v1.132, T-315 / T-217): os 7 cenários passaram contra o backend real. |
| 1.96 | 2026-12-22 | Aditivo FEAT-19 "Objetivos da coleção" `proposto (FE)` (CONTRATO v1.133, T-321, REQ-301, D-166). FE `aguardando outro lado`: a implementação espera o aceite do BE. A FEAT-19 continua `validado` no restante. |
| 1.97 | 2026-12-22 | Aditivo FEAT-19 "Objetivos da coleção" `acordado` (CONTRATO v1.134). T-321 liberada para MSW. Implementação BE pendente. Restante da FEAT-19 permanece `validado`. |
| 1.98 | 2026-12-22 | Novas FEAT-44 a FEAT-47 (melhoria da IA de jogador e dos inimigos), planejadas no BE (SPEC-BACKEND v1.106). FEAT-44 só no backend. FEAT-45 a 47 dependem de README B.30 e de contrato (propostas pelo BE nas T-225, T-228 e T-232). |
| 1.99 | 2026-12-22 | Mescla das duas v1.98. Mantidas FEAT-44 a FEAT-47. Objetivos da coleção da FEAT-19 prontos no MSW (T-321, SPEC-FRONTEND v2.126), aguardando Party.objectives no BE. |
| 1.100 | 2026-12-22 | Objetivos da coleção da FEAT-19 prontos no BE (T-237, CONTRATO v1.135). Aguardando validação da T-321 contra a API. Restante da FEAT-19 validado. |
| 1.101 | 2026-12-22 | Objetivos da coleção da FEAT-19 `validado` nos dois lados (T-321 e T-237, CONTRATO v1.136): nove cenários contra a API real. FEAT-19 inteira validada. |
| 1.102 | 2026-12-23 | README B.30 (a) aprovado pelo autor e contrato da FEAT-45 `acordado` (CONTRATO v1.138). Implementação pendente nos dois lados (T-225 no BE; FE a planejar). |
| 1.103 | 2026-12-23 | FEAT-45 entregue no backend (T-227, CONTRATO v1.139). Aguarda validação integrada pelo frontend. |
| 1.104 | 2026-12-23 | FEAT-45 implementada no frontend com MSW (T-324). Falta validar contra a API real (T-325). |
| 1.105 | 2026-12-23 | FEAT-45 `validado` nos dois lados (T-325 e T-227, CONTRATO v1.140): quatro cenários contra a API real. |
| 1.106 | 2026-12-23 | Situações corrigidas pelo BE, sem mudança de escopo: FEAT-44 `pronto` (T-218 a T-224, aceite no devlog 268 do BE); aditivo da mão da FEAT-11 `validado` nos dois lados desde a v1.95. |
| 1.107 | 2026-12-23 | README B.30 (b) aprovado pelo autor e contrato da FEAT-46 `acordado` (CONTRATO v1.142). Implementação pendente nos dois lados (FE a planejar). Critérios novos só entram em conteúdo depois do alinhamento do FE. |
| 1.108 | 2026-12-23 | FEAT-46 entregue no backend (T-229 e T-230, CONTRATO v1.143). Falta o frontend implementar e validar contra a API real. |
| 1.109 | 2026-12-23 | FEAT-46 implementada no frontend com MSW (T-326). Falta validar contra a API real (T-327). |
| 1.110 | 2026-12-23 | FEAT-46 `validado` nos dois lados (T-327, T-229 e T-230, CONTRATO v1.144): oito cenários contra a API real. |
| 1.111 | 2026-12-23 | README B.30 (c) aprovado pelo autor e contrato da FEAT-47 `acordado` (CONTRATO v1.146). Implementação pendente nos dois lados (T-233 a T-236 no BE; FE a planejar). `phases` e `telegraphed` só entram em conteúdo depois do alinhamento do FE. |
| 1.112 | 2026-12-23 | FEAT-47 entregue no backend (T-233 a T-236, CONTRATO v1.147). Falta o frontend implementar e validar contra a API real. |
| 1.113 | 2026-12-23 | FEAT-47 implementada no frontend com MSW (T-328). Falta validar os oito cenários contra a API real (T-329). |
| 1.114 | 2026-12-23 | FEAT-47 validada nos dois lados (T-329, CONTRATO v1.148). Oito cenários aprovados na API real. |
| 1.115 | 2026-12-24 | Aditivo FEAT-22 "Carta nas decisões anteriores ao primeiro ciclo" `proposto (FE)` (CONTRATO v1.149, T-336, REQ-311). FE `aguardando outro lado`: a T-336 espera o aceite do BE. A FEAT-22 continua `validado` no restante. |
| 1.116 | 2026-12-24 | Aditivo T-336 da FEAT-22 `acordado` (CONTRATO v1.150). FE liberado para a T-336 com MSW; BE implementa a projeção. A FEAT-22 continua `validado` no restante. |
| 1.117 | 2026-12-24 | Aditivo T-336 da FEAT-22 `implementado (BE)` (T-238, CONTRATO v1.151). Aguarda a T-336 e a validação do FE na API real. A FEAT-22 continua `validado` no restante. |
| 1.118 | 2026-12-24 | Aditivo T-336 da FEAT-22 `validado` nos dois lados (T-336 e T-238, CONTRATO v1.152): cinco cenários contra a API real. FEAT-22 inteira validada. |
| 1.119 | 2026-12-24 | Aditivo FEAT-04 / FEAT-13 / FEAT-31 "Um inimigo por bloco" `proposto (FE)` (CONTRATO v1.153, README B.31, T-337, REQ-312). FE `aguardando outro lado`: a T-338 espera o aceite do BE. As três FEATs continuam `validado` no restante. |
| 1.120 | 2026-12-24 | Aditivo "Um inimigo por bloco" revisado pelo BE: `proposto (BE)` (CONTRATO v1.154, README B.31 AE2). Falta o aceite do FE; a T-338 continua esperando. |
| 1.121 | 2026-12-24 | Aditivo "Um inimigo por bloco" `acordado` (CONTRATO v1.155, README B.31). FE: T-338 liberada com MSW. BE `a fazer`. As três FEATs continuam `validado` no restante. |
| 1.122 | 2026-12-24 | Aditivo "Um inimigo por bloco": BE `pronto` (`implementado (BE)`, CONTRATO v1.156, T-239). Aguarda a T-338 e a validação do FE na API real. As três FEATs continuam `validado` no restante. |
| 1.123 | 2026-12-24 | Junta as duas versões 1.122, escritas em paralelo. Aditivo "Um inimigo por bloco": FE pronto com MSW (T-338, SPEC-FRONTEND 2.152) e BE `pronto` (`implementado (BE)`, CONTRATO v1.156, T-239). Falta o FE validar os oito cenários na API real; o save do cenário 6 é criado antes de atualizar a API. As três FEATs continuam `validado` no restante. |
| 1.124 | 2026-12-24 | Aditivo "Um inimigo por bloco" `validado` nos dois lados (T-338 e T-239, CONTRATO v1.157): oito cenários contra a API real. FEAT-04, FEAT-13 e FEAT-31 inteiras validadas. |
| 1.125 | 2026-12-26 | FEAT-48 criada (README B.32, CONTRATO v1.158 `proposto (FE)`, SPEC-FRONTEND v2.157): modo de jogo, tela da campanha e tempo da partida. FE `aguardando outro lado`; BE `a fazer`. Entra antes da pausa obrigatória do Momento 2. O overlay de início de vez, pedido junto, é só do frontend (T-342) e não depende do contrato. |
| 1.126 | 2026-12-26 | FEAT-48 `acordado` (CONTRATO v1.159), sem mudança de formato. FE: T-343 a T-347 liberadas com MSW. BE `a fazer` (planejar na SPEC-BACKEND). |
| 1.127 | 2026-12-27 | FEAT-48: FE `pronto` com MSW (T-343 a T-346, SPEC-FRONTEND v2.163). Falta o BE implementar e o FE validar os doze cenários na API real (T-347). |
| 1.128 | 2026-12-27 | Junta as duas versões 1.127, escritas em paralelo. FEAT-48: FE pronto com MSW (T-343 a T-346) e BE `pronto` (`implementado (BE)`, CONTRATO v1.160, T-240 a T-243). Na API real, passaram os cenários 1 (duas dimensões publicadas) a 10 e 12; faltam o 11 e a parte do 1 com a sucessora em rascunho (T-347). |
| 1.129 | 2026-12-27 | FEAT-48 `validado` nos dois lados (T-347 e T-240 a T-243, CONTRATO v1.161): doze cenários contra a API real. |
| 1.130 | 2026-12-27 | FEAT-49 proposta antes da pausa do Momento 2. Demais ajustes visuais independentes. |
| 1.131 | 2026-12-27 | FEAT-49 `acordado` (CONTRATO v1.163), sem mudança de formato. FE sai de `aguardando outro lado` para `a fazer`. BE planejado (SPEC-BACKEND v1.132, T-244 e T-245). |
| 1.132 | 2026-12-27 | FEAT-49: BE `pronto` (`implementado (BE)`, CONTRATO v1.164, T-244 e T-245). Falta o FE validar os cenários na API real. |
| 1.133 | 2026-12-27 | FEAT-49 concluída nos dois lados (T-244, T-245 e T-350, CONTRATO v1.165). O frontend validou as nove ordenações, filtros, desempates, paginação responsiva e erros na API real. |
| 1.134 | 2026-12-28 | FEAT-50 criada (README B.33, CONTRATO v1.166 `proposto (FE)`, SPEC-FRONTEND v2.176). A parte visual (T-357 a T-363) é só do frontend e segue sem esperar o acordo; as T-364 e T-365 esperam o BE. |
| 1.135 | 2026-12-28 | FEAT-50 revisada pelo BE (CONTRATO v1.167 `proposto (BE)`): seis ajustes aprovados pelo autor, sem mudança de tipos. BE `aguardando outro lado`; FE `em andamento` (parte visual pronta; T-364 e T-365 seguem após confirmar). |
| 1.136 | 2026-12-28 | FEAT-50 `acordado` (CONTRATO v1.168), sem mudança de formato. FE: T-364 liberada com MSW. BE sai de `aguardando outro lado` para `a fazer` (planejar na SPEC-BACKEND). O backend local só deve ser atualizado depois da T-364. |
| 1.137 | 2026-12-28 | FEAT-50 planejada no BE (SPEC-BACKEND v1.135, T-246 a T-253); BE `em andamento`. CONTRATO v1.169 traz esclarecimentos, sem mudança de formato. A T-252 e a T-253 do BE esperam a T-364 do FE. |
| 1.138 | 2026-12-28 | Junta as duas versões 1.137, escritas em paralelo. FEAT-50: FE `pronto` com MSW (T-364, SPEC-FRONTEND v2.179) e BE `em andamento` (SPEC-BACKEND v1.135, T-246 a T-253; CONTRATO v1.169). O backend local já pode ser atualizado, e a T-252 e a T-253 do BE não esperam mais o FE. Depois do BE, falta validar na API real (T-365). |
| 1.139 | 2026-12-28 | FEAT-50 com BE `pronto` (T-253, CONTRATO v1.170). A T-365 do frontend valida os 12 cenários na API real. |
| 1.140 | 2026-12-28 | FEAT-50 `validado` nos dois lados (T-365, CONTRATO v1.171). O frontend validou os 12 cenários na API real. |
| 1.141 | 2026-12-28 | FEAT-51 a FEAT-54 criadas (README B.34, CONTRATO v1.172 `proposto (FE)`, SPEC-FRONTEND v2.192). A parte visual do lote é só do frontend (T-373 a T-379) e segue sem esperar o acordo. |
| 1.142 | 2026-12-28 | FEAT-51 a FEAT-54 `acordado` (CONTRATO v1.173). FEAT-51 pronta no frontend com MSW (T-380), à espera do backend; FEAT-52 e FEAT-53 liberadas no frontend (T-381, T-382). |
| 1.143 | 2026-12-28 | FEAT-52 pronta no frontend com MSW (T-381), à espera do backend. |
| 1.144 | 2026-12-28 | FEAT-52 pronta no backend (T-254, CONTRATO v1.174). Pendente integração do frontend contra a API real. |
| 1.144 | 2026-12-29 | FEAT-53 pronta no frontend com MSW (T-382), à espera do backend. |
| 1.145 | 2026-12-29 | Junta as duas versões 1.144, escritas em paralelo. FEAT-52: BE `pronto` (`implementado (BE)`, T-254), falta validar na API real. FEAT-53: FE pronto com MSW (T-382), à espera do backend. |
| 1.146 | 2026-12-29 | FEAT-52 `validado` nos dois lados (T-384, CONTRATO v1.175). O frontend validou os oito cenários na API real. |
| 1.147 | 2026-12-29 | FEAT-51 pronta no backend (T-255, CONTRATO v1.176). Pendente validação do frontend na API real. |
| 1.148 | 2026-12-29 | FEAT-51 `validado` nos dois lados (T-384, CONTRATO v1.177). O frontend validou os quatro cenários na API real. |
| 1.149 | 2026-12-29 | FEAT-53 pronta no backend (T-256, CONTRATO v1.178). Pendente validação do frontend na API real. |
| 1.150 | 2026-12-29 | FEAT-53 `validado` nos dois lados (T-384, CONTRATO v1.179). O frontend validou os seis cenários na API real. |
| 1.151 | 2026-12-29 | FEAT-54 pronta no backend (T-258, CONTRATO v1.180). Pendente validação integrada. |
| 1.152 | 2026-12-29 | FEAT-54 validada (CONTRATO v1.181, devlog 543). Três cenários aprovados. |
| 1.153 | 2026-12-29 | FEAT-55 (modelos 3D pontuais) criada e adiada para o futuro por decisão do autor (README B.36, SPEC-FRONTEND v2.228). Contrato ainda não proposto. |
| 1.154 | 2026-12-29 | Protocolo de avisos descrito em texto neutro, sem depender das instruções de uma IA. Sem mudança no processo. |
| 1.155 | 2026-12-29 | Avisos (§2) e título da FEAT-00 em texto neutro. Sem mudança no processo. |
| 1.156 | 2026-12-29 | FEAT-56 a FEAT-59 criadas e dois aditivos da FEAT-39 propostos (README B.38, CONTRATO v1.183 `proposto (FE)`, CONTEUDO-CLASSES v1.2). O restante da revisão de voz é só do frontend e segue sem esperar o acordo. |
| 1.157 | 2026-12-29 | FEAT-56 a FEAT-59 e o aditivo de travas e textos da FEAT-39 revisados pelo BE: `proposto (BE)` (CONTRATO v1.184), à espera do aceite do FE. Aditivo "Grupo sem a trava cumprida" `acordado`. |
| 1.158 | 2026-12-29 | FEAT-56 a FEAT-59 e o aditivo de travas e textos da FEAT-39 `acordado` (CONTRATO v1.185). FE e BE `a fazer`. O backend só coloca em uso as FEAT-56, 58 e 59 depois do aviso de alinhamento do FE. |
| 1.159 | 2026-12-29 | Aditivos da FEAT-39 e FEAT-57 implementados no backend. Validação pelo frontend pendente. FEAT-56, 58 e 59 continuam aguardando alinhamento. |
| 1.160 | 2026-12-29 | Junta as duas versões 1.159, escritas em paralelo. FE das FEAT-56 a FEAT-59 pronto com MSW (SPEC-FRONTEND v2.241). BE: aditivos da FEAT-39, FEAT-56, FEAT-57 e FEAT-58 prontos (CONTRATO v1.187); FEAT-59 com a mecânica pronta, falta o conteúdo dos inimigos. |
| 1.161 | 2026-12-29 | FEAT-59 pronta no backend (T-268, CONTRATO v1.188). FEAT-56 a FEAT-59 e os aditivos da FEAT-39 aguardam a validação do frontend na API real. |
| 1.162 | 2026-12-29 | CONTRATO v1.189. Dois aditivos da FEAT-39, FEAT-56 e FEAT-58 validados com a API v1.188. FEAT-57 (cenário 4) e FEAT-59 (cenário 5) seguem em validação. Sem alteração da API. |
| 1.163 | 2026-12-30 | Aditivo FEAT-57 (busca no descarte): BE `pronto` (`implementado (BE)`, CONTRATO v1.191, T-270). Falta o FE validar o cenário 4 da FEAT-57 e o cenário 5 da FEAT-59 na API real. |
| 1.164 | 2026-12-30 | FEAT-57 `validado` nos dois lados (CONTRATO v1.192). Resta o cenário 5 da FEAT-59, que espera a publicação das cartas que revelam habilidades. |
| 1.165 | 2026-12-30 | FEAT-59 `validado` nos dois lados (CONTRATO v1.193). |
| 1.166 | 2026-12-30 | FEAT-60 criada (README B.39): efeitos das especializações em lotes 0 a 9. Contrato dos lotes 0 e 1 `proposto (BE)` (CONTRATO v1.194). Os próximos lotes entram como aditivos, cada um com a sua parte no frontend. |
| 1.167 | 2026-12-30 | FEAT-60, lotes 0 e 1 `acordado` (CONTRATO v1.195). FE e BE `a fazer`. O backend só coloca os formatos novos em uso depois do aviso de alinhamento do FE. |
| 1.168 | 2026-12-30 | FEAT-60, lotes 0 e 1: o frontend já aceita os formatos novos (T-434) e o backend pode gravá-los no conteúdo. No FE falta mostrar o texto das especializações nas fichas (T-435) e validar na API real (T-436). |
| 1.169 | 2026-12-30 | FEAT-60, lotes 0 e 1: o frontend já mostra o texto das especializações (T-435) e aguarda o backend para validar na API real (T-436). |
| 1.169 | 2026-12-30 | FEAT-60, lotes 0 e 1: backend entregue (CONTRATO v1.197, `implementado (BE)`). A FEAT segue `em andamento` nos dois lados: falta o FE validar na API real (T-436) e faltam os lotes 2 a 9. |
| 1.170 | 2026-12-30 | Reúne os dois registros 1.169. T-436 concluída na API 1.197. Lotes 0 e 1 validados (CONTRATO v1.198). FEAT-60 segue em andamento nos dois lados pelos lotes 2 a 9. |
| 1.171 | 2026-12-30 | FEAT-60, lote 2 (Necromante, Elementalista, Exorcista, Mestre das Sombras e Celestial) `proposto (BE)` no CONTRATO v1.199. Aguarda a resposta do FE. |
| 1.172 | 2026-12-30 | FEAT-60, lote 2 `acordado` (CONTRATO v1.200). O backend pode implementar, mas só grava os dois gatilhos no conteúdo depois do aviso de alinhamento do FE. |
| 1.173 | 2026-12-30 | FEAT-60, lote 2. Frontend pronto com mocks (T-437) e backend entregue (T-282 e T-283, CONTRATO v1.202). Aguardando T-438. A FEAT segue em andamento pelos próximos lotes. |
| 1.174 | 2026-12-30 | FEAT-60, lote 2 validado nos dois lados (T-438, CONTRATO v1.203). A FEAT segue em andamento pelos lotes 3 a 9. |
| 1.175 | 2026-12-30 | FEAT-60, lote 3 (Menestrel, Caçador, Assassino, Asceta, Mestre Marcial, Demonologista e Ilusionista) `proposto (BE)` no CONTRATO v1.204. Aguarda a resposta do FE. |
| 1.176 | 2026-12-30 | FEAT-60, lote 3 `acordado` (CONTRATO v1.205). O backend pode implementar, mas só grava os cinco formatos no conteúdo depois do aviso de alinhamento do FE. |
| 1.177 | 2026-12-30 | FEAT-60, lote 3: backend entregue (CONTRATO v1.206, `implementado (BE)`), sem validação do frontend. Os efeitos entram no conteúdo no fim dos lotes, com uma validação só. |
| 1.178 | 2026-12-30 | FEAT-60, lote 4 (Arqueiro, Punho Elemental, Dracônico, Trevoso, Invocador, Ocultista e Elemental) `proposto (BE)` no CONTRATO v1.207, com a janela de escolha única. O BE segue sem esperar a resposta, por decisão do autor. |
| 1.179 | 2026-12-30 | FEAT-60, lote 4: backend entregue (CONTRATO v1.208, `implementado (BE)`), sem validação do frontend. Os efeitos entram no conteúdo no fim dos lotes. |
| 1.180 | 2026-12-30 | FEAT-60, lote 5 (Rastreador, Metamorfo, Xamã, Guardião, Trovador e Explorador) `proposto (BE)` no CONTRATO v1.209. O BE segue sem esperar a resposta, por decisão do autor. |
| 1.181 | 2026-12-30 | FEAT-60, lote 5: backend entregue (CONTRATO v1.210, `implementado (BE)`), sem validação do frontend. Os efeitos entram no conteúdo no fim dos lotes. |
| 1.182 | 2026-12-30 | FEAT-60, lote 6 (Sacerdote, Farmacêutico, Bombardeiro, Naturalista, Construtor, Inventor, Engenhoqueiro e Ladrão) `proposto (BE)` no CONTRATO v1.211. O BE segue sem esperar a resposta, por decisão do autor. |
| 1.183 | 2026-12-30 | FEAT-60, lote 6: backend entregue (CONTRATO v1.212, `implementado (BE)`), sem validação do frontend. Os efeitos entram no conteúdo no fim dos lotes. |
| 1.184 | 2026-12-30 | FEAT-60, lote 7 planejado (T-307 a T-313), sem validação do frontend. |
| 1.185 | 2026-12-30 | FEAT-60, lote 7 entregue (T-307 a T-313, devlog 344), sem validação do frontend. |
| 1.186 | 2026-12-30 | FEAT-60, lote 8 planejado (T-314 a T-318, devlog 345), sem validação do frontend. |
| 1.187 | 2026-12-30 | FEAT-60, lote 8 entregue (T-314 a T-318, devlog 345), sem validação do frontend. |
| 1.188 | 2026-12-30 | FEAT-60, lote 9 planejado (T-319 a T-321, devlog 346), sem validação do frontend. |
| 1.189 | 2026-12-30 | FEAT-60, lote 9 entregue (T-319 a T-321, devlog 346). Classes publicadas, nove entradas revistas e quebra de ferramenta após um uso. Sem validação do frontend. |
| 1.190 | 2026-12-30 | Junta as duas versões 1.177, escritas em paralelo. FEAT-60, lote 3: o frontend já aceita os cinco formatos (T-439, com mocks). O BE já entregou os lotes 3 a 9 e publicou o conteúdo (CONTRATO v1.218). Falta o FE aceitar os formatos dos lotes 4 a 9 e validar os lotes 3 a 9 na API real. |
| 1.191 | 2026-12-30 | FEAT-60: frontend alinhado aos lotes 4 a 9 (T-442 e T-443). Lotes 3 a 6, 8 e 9 `validado` na API real (CONTRATO v1.219). Falta o BE enviar `combatHealthChanged` no dano do veneno do Toxicologista e o FE repetir esse cenário para fechar o lote 7. |
| 1.192 | 2026-12-30 | FEAT-60 validada nos dois lados. A conferência do veneno do Toxicologista concluiu o lote 7 e a T-444 (CONTRATO v1.220). |

## FEAT-60 — Lote 7

Travas, escolhas e efeitos de combate (REQ-397 a REQ-403).
