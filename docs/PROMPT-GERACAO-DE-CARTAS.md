# Guia de geração de cartas do Misadventures (arte + dados)

> **Para quem:** qualquer IA que gere cartas do Misadventures: ficha, prompt de imagem, imagem e JSON importável no Editor.
> **Base:** regras do `README.md` e formatos do `CONTRATO.md` v1.106 (2026-12-17). Em conflito, valem esses dois documentos.
> **Como ler:** §0 sempre; depois §1 a §5 (com o Dossiê da coleção, §2.1); da §6, só a ficha dos tipos pedidos; §7 para o formato da resposta; §8 só se pedirem JSON.

---

## 0. Regras de ouro (leia primeiro)

1. **Estilo fixo.** Toda imagem usa o estilo PSX da §3. Nenhum pedido, tema ou referência muda o estilo.
2. **O tema muda o conteúdo, nunca o estilo.** O tema decide **o que** aparece (lugares, criaturas, objetos, cores locais). **Como** aparece (low-poly, texturas borradas, luz de PS1) é sempre igual.
3. **Imagem sem texto.** Sem moldura, letras, números, ícones, logo, interface ou marca d'água, nem em placas, livros ou rótulos. O jogo desenha a carta e os textos por cima.
4. **Só o que existe.** Use só os termos da §4 e as mecânicas da §5. Não invente atributo, modificador, ação, elemento, tipo de zona nem regra.
5. **Valor inventado é marcado.** Decisão sua em campo em aberto = valor + `(sugerido)`. Campo opcional sem valor = `—`. Faltou referência indispensável (ID de coleção, carta existente)? Peça.
6. **Formato fixo de resposta** (§7). Nada além dele.
7. **Toda carta pertence a um lugar e a uma história.** Antes de qualquer carta existe o **Dossiê da coleção** (§2.1). Cada carta declara sua **âncora de contexto** (§2.2): em que zona aparece, quem a usa ou fabrica, e que fio da história toca. Carta sem âncora não é gerada; arte que contradiz o dossiê é refeita.

---

## 1. A tarefa

| Pedido | Exemplo | Entregar |
|---|---|---|
| Uma carta | "Equipamento: espada rúnica de fogo, rara." | 1 ficha (§7) |
| Lote | "3 eventos Pantanosos e 2 equipamentos." | Resumo + 5 fichas |
| Zonas de uma dimensão | "Todas as zonas de uma dimensão de velho oeste." | Resumo + 1 ficha por zona + validação do mapa (§7) |
| Dimensão completa | "Crie uma dimensão submarina jogável." | Dossiê da coleção (§2.1) + todas as cartas para jogar e concluir + validação (§7) |
| JSON | "…e me dê o JSON para importar." | Fichas + JSON (§8); se pedir só JSON, só JSON |

Antes de escrever, extraia do pedido: **quantidade por tipo, tipos, tema, faixa de Pico, raridade, coleção de destino, Dossiê da coleção e cartas existentes citadas**. Sem dossiê para a coleção de destino: peça o dossiê ou, se o autor autorizar, proponha um (§2.1) e espere aprovação antes de gerar as cartas. Mantenha a ordem pedida. "Inimigo" sem contexto = **evento de combate** (salvo se o usuário disser inimigo de missão ou chefe final).

---

## 2. Por onde começar (ordem recomendada)

Cartas dependem umas das outras: a Dimensão cita zonas, itens e eventos; zonas citam itens e missões; eventos citam recompensas. Crie das que não dependem de nada para as que dependem de tudo.

| Passo | O que criar | Por que nesta ordem |
|---|---|---|
| 0 | **Dossiê da coleção** (§2.1) | Fixa ambientação, história, povos, criaturas, zonas planejadas e recursos de cada zona. Sem ele, itens, missões e eventos não parecem do mesmo mundo nem dos mesmos lugares. |
| 1 | **Itens** (consumíveis, materiais básicos, ferramentas) e **Equipamentos Comuns/Incomuns** | Quase não citam outras cartas (crie os materiais antes do equipamento refinável que os usa). A arte é um objeto isolado: a mais fácil de acertar no PSX. **Melhor ponto de partida** para calibrar estilo e formato. |
| 2 | **Eventos aleatórios** | Núcleo do jogo (desafios pagos com cartas da mão) e o maior volume (~30 por tipo de zona). Dependem só das recompensas do passo 1. Comece pelos de zona **Urbana**: é o único tipo garantido em toda dimensão. |
| 3 | **Eventos de combate** | Usam os mesmos decks e recompensas. Comece por Comuns; Elite e Chefe de evento depois. |
| 4 | **Zonas**, com `questDeck: []` | Listam o estoque do mercado (itens) e as montarias do estábulo. Crie a **Urbana de chegada** primeiro: ela vira a referência visual da dimensão. Crie ao menos uma zona de cada tipo que as missões vão citar. |
| 5 | **Missões de zona** | O local de cada etapa precisa citar um tipo de zona ou um título de zona que **já exista** na coleção; senão o backend recusa a missão. Depois, edite as zonas e preencha o `questDeck` com os IDs das missões. |
| 6 | **Montarias** e cartas raras (Épica/Lendária) | Opcionais para jogar; dependem do balanço anterior. |
| 7 | **Carta de Dimensão** | Por último: liga zonas, decks de eventos e recompensas, itens de conclusão e chefe final. |

Não comece por: Dimensão ou Missão (dependem de tudo), atributo **Básico padrão** (já existe e não leva arte) nem classes (raras e fora do escopo de cartas).

### 2.1 Dossiê da coleção (antes de qualquer carta)

Um documento curto por coleção, escrito **uma vez** e colado no início de todo pedido de cartas dessa coleção. Ele responde às perguntas que toda arte e todo texto precisam: **onde** isso está, **quem** vive ali, **o que** existe ali e **por que** o jogador está ali. Obrigatório em lote de dimensão; recomendado em qualquer lote com tema. O dossiê não cria regra: só usa os termos da §4 e as mecânicas da §5.

**A. Mundo e história**

| Campo | O que responde | Exemplo (velho oeste) |
|---|---|---|
| Tema em uma frase | O mundo em uma linha | Fronteira árida assombrada por um sol que não se põe |
| Premissa | O que aconteceu e o que está em jogo | O sol parou há sete anos; a terra seca e os mortos não descansam |
| Objetivo do jogador | Por que os viajantes estão ali; liga à zona e aos itens de conclusão | Levar três Fragmentos de Crepúsculo ao Observatório para fazer o sol se pôr |
| Antagonista / chefe final | Quem ou o que causa o problema; aparência | O Pregador do Meio-Dia, figura alta com auréola de brasa |
| Povos e facções (2–4) | Quem vive ali, o que querem, como se vestem | Colonos (ponchos, chapéus largos); Garimpeiros (lampiões, picaretas); Culto do Sol (mantos brancos, máscaras de latão) |
| Criaturas (bestiário) | Animais e monstros típicos, em que zonas | Coiotes de cinza (Desértica); espíritos de poeira (Campestre); morcegos de mina (Subterrânea) |
| Tom | Sério, cômico, sombrio, aventureiro | Sombrio com humor seco |
| Proibido neste mundo | O que quebraria a ambientação | Tecnologia elétrica, neve, armaduras de cavaleiro |

**B. Visual**

| Campo | Exemplo |
|---|---|
| Paleta dominante (3–4 cores) | ocre, vermelho-ferrugem, azul-desbotado, preto |
| Materiais e arquitetura | tábuas secas, adobe, ferro enferrujado, lona |
| Tecnologia e objetos típicos | revólveres, lampiões a óleo, carroças, cantis de couro |
| Luz e clima | sol baixo alaranjado, poeira no ar, névoa de calor |
| Frase de tema para prompts (inglês) | `dusty frontier, adobe and weathered planks, rusty iron, ochre and rust-red palette, low orange sun` |

**C. Zonas planejadas** (uma linha por zona, mesmo antes de existir a carta de zona)

| Título | Tipo de zona | Marco visual | Clima / luz local | Quem vive ali | Recursos (o que se acha, compra ou coleta) | Papel na história | Frase de zona (inglês) |
|---|---|---|---|---|---|---|---|
| Poço Seco | Urbana (chegada) | torre-d'água vazia no centro da praça | poeira dourada | colonos, comerciantes | cantis, munição, ataduras | ponto de partida; o mentor conta a premissa | `dusty frontier town square, empty wooden water tower` |
| Mina do Corvo | Subterrânea | carrinhos de mina tombados, vigas tortas | escuro, lampiões | garimpeiros, morcegos de mina | minério, pólvora, picareta | guarda o 1º Fragmento | `collapsed mine tunnel, overturned ore carts, oil lamps` |

Os tipos de zona da tabela C decidem quais decks de eventos e recompensas a dimensão terá (§6.9).

**D. Fios da história** (2–5 ganchos que missões e eventos retomam)

Ex.: "o sumiço da água do Poço Seco", "o Culto do Sol recruta nas minas", "os Fragmentos de Crepúsculo".

Repita a **frase de tema** em todo prompt do lote, mais a **frase de zona** da zona onde a carta aparece (§3.3).

### 2.2 Âncora de contexto (por carta)

Antes de cada ficha, defina a âncora, com valores do dossiê:

| Campo | Pergunta | Exemplo (item "Lampião de Garimpeiro") |
|---|---|---|
| Zona(s) | Onde aparece, é vendida, coletada ou enfrentada? | Mina do Corvo (coleta); mercado de Poço Seco |
| Povo / criatura | Quem fabrica, usa, pede ou ataca? | Garimpeiros |
| Fio da história | Que gancho toca? `—` se nenhum | Fragmentos de Crepúsculo (luz para achar o 1º) |
| Por que existe aqui | Uma frase ligando a carta ao lugar | Sem lampião não se enxerga dentro da mina |

Coerência por tipo:

- **Item / Equipamento:** feito com os materiais e a tecnologia do dossiê; vendido no mercado ou dado como recompensa numa zona onde faz sentido.
- **Evento aleatório / de combate:** acontece num tipo de zona da tabela C; inimigos vêm do bestiário ou das facções; o cenário da arte é o daquela zona.
- **Missão:** quem pede é de um povo do dossiê; o que se busca existe numa zona planejada; avança um fio da história.
- **Zona:** usa o marco, o clima e a frase de zona da tabela C.
- **Montaria:** animal ou veículo coerente com a tecnologia e o terreno.
- **Dimensão:** mostra a premissa e o antagonista.

Carta que não cabe em nenhuma zona, povo ou fio do dossiê: proponha uma linha nova para o dossiê e peça aprovação, em vez de gerar a carta solta.

---

## 3. Arte: estilo PSX (PlayStation 1)

### 3.1 Especificação da imagem

| Item | Valor |
|---|---|
| Conteúdo | Só a arte, sem nenhum texto ou elemento de interface (regra de ouro 3). |
| Tamanho final | **512 × 768 px**, **2:3 retrato** (vertical). |
| Formato | **WebP** qualidade ~85; sem WebP, **PNG**. Aceitos pelo jogo: PNG, JPEG ou WebP, **até 2 MB**. |
| Pipeline ideal | Gerar ou reduzir para **256 × 384** e ampliar **2× por vizinho mais próximo** (sem suavização). |
| Composição | Assunto central, legível em miniatura (~200 px de largura; o jogo gera miniaturas de 256 × 384). **Terço inferior** simples (a interface escreve ali). Nada importante nas bordas. |
| Fundo | Cena completa, não transparente. |

Se o gerador tiver parâmetros próprios, use-os também: proporção `2:3`, prompt negativo com a linha `NEVER` do bloco de estilo, mesma semente ou imagem de referência para todo o lote.

### 3.2 Bloco de estilo (copie inteiro, sem alterar, no fim de todo prompt)

Em inglês de propósito: é o idioma que os geradores entendem melhor.

```
STYLE (mandatory, overrides any theme or reference): a real screenshot from an original Sony PlayStation 1 (PS1/PSX) 3D game, around 1997–1999, running on original hardware.
- Models: extremely low-poly; angular, faceted silhouettes; simple blocky shapes; stiff, primitive characters with few polygons.
- Textures: tiny, blurry, pixelated, crude hand-painted textures; muddy colors; warped affine texture mapping; slight vertex jitter.
- Lighting: simple flat vertex lighting, little shading, basic diffuse materials, hard simple shadows, low color depth with light dithering.
- Image: low internal resolution (about 320x240 look), visible pixels, jagged aliased edges, short draw distance, distance fog when fitting.
- Mood: nostalgic, slightly eerie, imperfect, surreal when fitting.
- NEVER: photorealism, high-poly models, smooth or detailed textures, PBR, ray tracing, cinematic CGI, Unreal Engine look, modern game graphics, anti-aliasing, depth of field, bloom, heavy post-processing, painterly illustration, anime or cartoon 2D drawing, vector art.
- NO card frame, border, UI, HUD, text, letters, numbers, subtitles, icons, logo or watermark.
```

### 3.3 Modelo do prompt

Em inglês, frases curtas, nesta ordem:

```
[ENQUADRAMENTO] of [ASSUNTO concreto, com tema], [AÇÃO/POSE], [CENÁRIO], [luz e cores locais], [frase de zona], [frase de tema]. Centered subject, simple lower third, 2:3 portrait.
<bloco de estilo da §3.2, inteiro>
```

O **assunto** e o **cenário** saem da âncora de contexto (§2.2): materiais, povo e criaturas do dossiê; cenário da zona onde a carta aparece. Item ou equipamento com fundo contextual usa um pedaço da zona (ex.: a parede de rocha da mina). Carta sem zona única (vale em várias): omita a frase de zona e use só a de tema.

**Enquadramento: explore, não repita.** Cada arte escolhe o ângulo, a distância e o cenário que melhor contam **aquela** carta, no contexto da zona e da cena. Num lote, varie: duas cartas seguidas não usam o mesmo enquadramento sem motivo. Repertório (use o que servir):

- **Distância:** `extreme close-up`, `close-up`, `mid shot`, `full shot`, `wide shot`, `extreme wide shot`.
- **Ângulo:** `eye-level`, `low-angle` (grandeza, ameaça), `high-angle` (fragilidade, armadilha vista de cima), `bird's-eye view`, `worm's-eye view`, `dutch angle` (perigo, confusão), `over-the-shoulder`.
- **Ponto de vista:** de dentro da cena (`seen from inside the cave mouth`), através de algo (`framed by broken planks`), de trás do assunto (`from behind, looking toward...`), de perfil.
- **Cenário:** o lugar exato da zona onde aquilo acontece (beira do poço, fundo da mina, telhado da taverna), não um fundo genérico.

A tabela diz o **assunto** de cada tipo e um enquadramento **de partida**, não obrigatório:

| Tipo de carta | Assunto | Enquadramento de partida (troque se outro contar melhor) |
|---|---|---|
| Zona | Só a paisagem, **sem personagens** (§6.1) | `wide establishing shot of an empty landscape, no people, no characters`; vale também vista de cima, de dentro de uma caverna olhando para fora, rente ao chão |
| Evento aleatório | A situação em andamento: armadilha, viajante, fenômeno, dilema. Pode ter personagens do elenco e figurantes (§3.5) | `mid shot of a scene`; vale de cima (armadilha), por cima do ombro (encontro), plano aberto (fenômeno) |
| Evento de combate | Os inimigos em pose ameaçadora no ambiente | `low-angle shot of enemies`; vale de cima (enxame cercando), close no inimigo líder, inimigos saindo do escuro |
| Equipamento / Item | O objeto | `close-up of a single object`; vale o objeto no lugar (pendurado, caído, sobre a bancada), três quartos, de cima |
| Montaria | O animal ou veículo inteiro | `full-body side view`; vale três quartos, em movimento, de baixo |
| Missão | O que buscar e onde; pode ter figurante pedindo (§3.5) | `mid shot`; vale o objetivo ao longe, o local do pedido |
| Dimensão | O mundo e o tema; chefe final ao fundo, se houver | `epic wide vista`; vale vista aérea, do alto de uma montanha |
| Atributo | Cena simbólica do atributo | `symbolic close-up`; vale cena aberta simbólica |

Escreva o enquadramento escolhido no início do prompt, no lugar de `[ENQUADRAMENTO]`. `Centered subject, simple lower third` continua valendo em qualquer ângulo: o assunto fica legível em miniatura e o terço inferior, simples.

**Nunca escreva** palavras que puxem outro estilo, mesmo que o tema sugira: `realistic`, `cinematic`, `Pixar`, `anime`, `oil painting`, `8K`, `4K`, `HD`, `ultra detailed`, `Unreal`, `octane`, `trending on artstation`. Pedido de outro estilo: mantenha o PSX e siga o resto. Objeto que normalmente teria escrita (placa, livro, rótulo, mapa): descreva-o com `blank`, `unreadable symbols` ou `abstract marks`.

### 3.4 Checklist de aceitação da imagem

Refaça a imagem se qualquer item falhar:

- [ ] Parece captura de jogo de PS1: polígonos visíveis, textura borrada, serrilhado, sem brilho moderno.
- [ ] Nenhuma letra, número, símbolo legível, moldura ou interface.
- [ ] 2:3 retrato; assunto central reconhecível em miniatura; terço inferior simples.
- [ ] Assunto certo para o tipo (zona sem personagens; objeto isolado em item/equipamento; personagem do elenco só em evento aleatório).
- [ ] Paleta e materiais do dossiê (§2.1).
- [ ] Coerente com a âncora (§2.2): cenário da zona certa, povo ou criatura do dossiê, nada da lista "Proibido neste mundo".
- [ ] Personagem (se houver): só do elenco da §3.5, só em evento aleatório, reconhecível pelo traje e objetos fixos, em pose e ângulo da cena (não copiados do retrato). Quantidade de personagens e figurantes coerente com a cena.
- [ ] Enquadramento escolhido para esta carta (§3.3), não repetido da anterior do lote sem motivo.

### 3.5 Personagens do elenco e figurantes

O jogo tem um **elenco fixo de 12 personagens**, os retratos da pasta `assets-src/avatars/` do repositório. **Nenhum outro personagem nomeado existe.** Não invente heróis nem misture os traços de dois personagens. Cada um existe em **versão masculina e feminina** (o nome do retrato não fixa o gênero: "Feiticeira" é a classe Feiticeiro `sorcerer`): escolha a que combina com a cena e troque `[man/woman]` por `man` ou `woman`. Barba e cabelo podem acompanhar a versão; traje, cores e objetos, não.

**Quando usar**

- **Personagens do elenco: só em arte de Evento aleatório.** Nunca em zona, combate (os inimigos são o assunto), item, equipamento, montaria, missão, atributo ou dimensão.
- **Só quando faz sentido:** a situação pede alguém agindo (ex.: o Bardo distraindo guardas, o Alquimista com uma poção que deu errado). Se a cena funciona sem personagem (fenômeno, armadilha, objeto, lugar), não ponha. Não há cota nem limite por arte: a **quantidade** é a que a cena pede (um viajante sozinho, dois discutindo, um grupo acampado).
- A classe explica por que o personagem está ali (ex.: Clérigo num santuário, Patrulheiro numa trilha da floresta).
- **Figurantes:** gente comum dos povos e facções do dossiê (§2.1), na quantidade que a cena pede (um mercador, uma fila de peregrinos, uma multidão na praça). Valem no evento aleatório e como quem pede na missão. Não têm descrição fixa: vestem as roupas do dossiê e **não podem parecer** um personagem do elenco nem um herói novo (sem os trajes e objetos da tabela, sem destaque de protagonista).

**Como desenhar**

- Copie a **descrição fixa** (inglês) da tabela, inteira, só trocando `[man/woman]`. Trajes, cores e objetos são a identidade do personagem: não acrescente nem tire nenhum.
- **Pose, ângulo e enquadramento são livres** (§3.3): de costas, de cima, de perfil, de longe, em close, agachado, correndo, caindo. **Não copie a pose, o ângulo nem a composição dos retratos**: eles servem só para reconhecer o personagem. A cena decide como ele aparece.
- O personagem está **na cena**, reagindo a ela: surpreso, em perigo, fazendo algo. Não posa para a câmera.
- Os retratos têm fundo branco e brilhos em volta: **não copie** o fundo nem os brilhos; o personagem entra no cenário PSX da zona.
- Se a ferramenta de imagem aceitar imagem de referência, anexe o retrato e avise que ele vale **só para o traje** (`use the reference only for outfit and props, not for pose or camera angle`). A descrição em texto vale sempre, com ou sem anexo.

| Personagem | Retrato | Descrição fixa (copiar no prompt) |
|---|---|---|
| Alquimista | `assets-src/avatars/alquimista.webp` | `a [man/woman] scrawny grinning alchemist, messy green hair, ragged patchwork robe in teal and brown checkered cloth, holding a bubbling round purple potion flask and a big metal spoon` |
| Artífice | `assets-src/avatars/artifice.webp` | `a [man/woman] cheerful tinkerer, spiky brown hair and round brass goggles, leather work clothes with straps and pouches, a bulky backpack of pipes and tools, carrying an oversized wrench` |
| Bardo | `assets-src/avatars/bardo.webp` | `a [man/woman] lanky grinning bard, green feathered cap, green tunic with brown trim, striped grey trousers, playing a wooden lute` |
| Bruxo | `assets-src/avatars/bruxo.webp` | `a [man/woman] old stern warlock, long white hair and bushy eyebrows, wide-brimmed dark brown pointed hat, dark blue robe with yellow stars and moons, gnarled wooden staff, fire in one hand` |
| Clérigo | `assets-src/avatars/clerigo.webp` | `a [man/woman] worried dark-haired cleric, white robes with gold trim, holding a golden censer and a glowing open holy book` |
| Druida | `assets-src/avatars/druida.webp` | `a [man/woman] young stern druid, blond hair streaked with teal, green leather tunic and tall leaf-green boots, holding a leafy branch staff topped with an acorn` |
| Feiticeira | `assets-src/avatars/feiticeira.webp` | `a [man/woman] red-haired sorcerer, tattered purple and blue robe, tall blue pointed hat with a yellow star, wooden staff topped with a glowing yellow crystal` |
| Guerreiro | `assets-src/avatars/guerreiro.webp` | `a [man/woman] stocky shouting warrior, heavy dented bronze plate armor, open-face helmet with a grey plume, swinging a long broadsword` |
| Ladino | `assets-src/avatars/ladino.webp` | `a [man/woman] agile rogue, straight black hair, black leather jacket and short trousers, belt pouches, black boots, holding two curved daggers` |
| Mago | `assets-src/avatars/mago.webp` | `a [man/woman] frightened young mage, long brown hair, wrinkled purple pointed hat, ragged purple robe, crooked wooden staff` |
| Monge | `assets-src/avatars/monge.webp` | `a [man/woman] stout monk, buzz-cut hair and round glasses, brown robe with orange sash, prayer bead necklace, wooden quarterstaff, holding a steaming bowl of noodles with chopsticks` |
| Patrulheiro | `assets-src/avatars/patrulheiro.webp` | `a [man/woman] gritty ranger, horned iron helmet, green tunic with leather belts, drawing a longbow` |

Exemplo de assunto: `High-angle shot over the shoulders of three hooded bandits: a woman lanky grinning bard, green feathered cap, green tunic with brown trim, striped grey trousers, playing a wooden lute, nervously performing for them on a dusty road at dusk, ...`

---

## 4. Vocabulário fixo (use exatamente estes termos)

| Lista | Valores (pt-BR na ficha · chave JSON) |
|---|---|
| **Raridades** | Comum `common`, Incomum `uncommon`, Rara `rare`, Épica `epic`, Lendária `legendary` (uma por carta) |
| **Atributos** | Força `strength`, Destreza `dexterity`, Resistência `endurance`, Inteligência `intelligence`, Sabedoria `wisdom`, Carisma `charisma`, Espírito `spirit`, Sanidade `sanity`, Sorte `luck` |
| **Modificadores** | Ataque `attack`, Defesa `defense`, Precisão `accuracy`, Esquiva `evasion`, Celeridade `celerity`, Perfuração `piercing`, Reflexão `reflection` |
| **Tipos de zona** | Montanhosa `mountainous`, Florestal `forest`, Costeira `coastal`, Lacustre `lacustrine`, Pantanosa `swamp`, Campestre `grassland`, Desértica `desert`, Vulcânica `volcanic`, Fluvial `fluvial`, Subterrânea `underground`, Urbana `urban`, Rural `rural`, Habitada `inhabited`, Fortificada `fortified`, Religiosa `religious`, Industrial `industrial` |
| **Elementos** | Básicos: Terra `earth`, Água `water`, Fogo `fire`, Ar `air`, Gélido `frost`, Elétrico `electric`. Avançados: Orgânico `organic`, Tóxico `toxic`, Arcano `arcane`, Obscuro `dark`, Celestial `celestial`, Dracônico `draconic`, Cósmico `cosmic`, Sônico `sonic`, Psíquico `psychic`, Sanguíneo `blood`, Espiritual `spiritual` |
| **Tipos de inimigo** (e de montaria) | Fera `beast`, Humanoide `humanoid`, Morto-vivo `undead`, Espírito `spirit`, Demônio `demon`, Celestial `celestial`, Elemental `elemental`, Constructo `construct`, Dracônico `draconic`, Aberração `aberration`, Planta `plant` |
| **Categorias de inimigo** | Comum `common`, Elite `elite`, Chefe `boss` |
| **Comportamentos** | Agressivo `aggressive`, Defensivo `defensive`, Suporte `support`, Caçador `hunter` |
| **Classes** | Guerreiro `warrior`, Mago `mage`, Ladino `rogue`, Clérigo `cleric`, Patrulheiro `ranger`, Druida `druid`, Monge `monk`, Bardo `bard`, Alquimista `alchemist`, Artífice `artificer`, Bruxo `warlock`, Feiticeiro `sorcerer` |
| **Categorias de equipamento** | Cabeça `head`, Tronco `torso`, Inferior `legs`, Calçado `feet`, Capa `cape`, Arma `weapon`, Escudo `shield`, Acessório `accessory` |
| **Categorias de item** | Consumível `consumable`, Material `material`, Relíquia `relic`, Ferramenta `tool`, Tesouro `treasure`, Documento `document`, Booster `booster`, Objeto especial `special` |
| **Formas de habilidade** | Direcionada `targeted`, Projétil `projectile`, Área `area`, Contínua `continuous`, Canalizada `channeled`, Passiva `passive` |
| **Ações locais** (impressas na zona) | Vasculhar `scavenge`, Usar cofre `useVault`, Ir ao Mercado `visitMarket` (com ou sem Estábulo), Ir ao Ferreiro `visitBlacksmith`, Treinar com mentor `trainWithMentor`, Salvar ponto de respawn `saveRespawnPoint`, Pegar missão `takeQuest`. Mais **Iniciar evento** `startEvent`, universal mas listada no JSON. |

**Local** (uma palavra, coerente com o tipo): Montanhosa (montanha, colina, vale, pico, cordilheira) · Florestal (floresta, bosque, mata, selva) · Costeira (praia, falésia, enseada, litoral, porto, doca, ancoradouro) · Lacustre (lago, lagoa, margem) · Pantanosa (pântano, brejo, manguezal, charco) · Campestre (campo, pradaria, pastagem, planície) · Desértica (deserto, duna, oásis) · Vulcânica (vulcão, cratera, campo de lava) · Fluvial (rio, riacho, cachoeira, corredeira) · Subterrânea (caverna, gruta, túnel, mina, abismo) · Urbana (cidade, metrópole) · Rural (fazenda, plantação) · Habitada (vila, aldeia, povoado, assentamento, acampamento) · Fortificada (castelo, fortaleza, cidadela, muralha) · Religiosa (templo, santuário, monastério) · Industrial (fábrica, oficina, complexo).

---

## 5. Regras de conteúdo

### 5.0 O jogo em poucas linhas (contexto para balancear)

- TCG/RPG **cooperativo** de fantasia, 1 a 6 jogadores, em vezes alternadas. Sem combate entre jogadores.
- Uma **dimensão** (mundo com tema) é um mapa aleatório de **cartas de zona**. Ela é concluída numa zona indicada pela **Carta de Dimensão**, com **itens de conclusão** e, opcionalmente, um **chefe final**.
- Na vez (3 pontos de ação), o jogador se move, inicia **eventos** (aleatórios ou de combate), faz **missões**, usa serviços (mercado, ferreiro, estábulo, cofre) e coleta **recursos** (equipamentos, itens, montarias).
- Cada jogador tem um **deck de atributos**. As cartas da mão pagam requisitos de eventos e custos de efeitos.
- **Início de campanha:** Pico 10, Vigor 10, 22 de vida, 10 de ouro (bolsa de 300), 7 cartas na mão, inventário de 10 slots, sem equipamentos, recursos nem montaria.
- **Pico** é o "nível": escala vida e modificadores e libera equipamentos. **Vigor** (nunca acima do Pico) paga habilidades e efeitos.
- **Tempo:** fora de combate, **vez** (de um jogador) e **rodada** (todos jogaram). Em combate, **turno de combate** (de um participante) e **ciclo de combate** (todos agiram).
- **Tom:** fantasia nostálgica, às vezes estranha ou sombria.

**Como as cartas entram no jogo:** zonas do mesmo tipo compartilham o **deck de eventos** e o **deck de recompensas** (definidos na Carta de Dimensão por tipo de zona). O deck de recompensas aceita atributos, equipamentos, itens (inclusive boosters) e montarias. Cada zona com missões tem o **próprio deck de missões**. Inimigos ficam **impressos** na carta de evento de combate, de missão ou de dimensão; não existem cartas de inimigo.

### 5.1 Como escrever efeitos (todas as cartas)

Todo efeito: **gatilho (opcional) → custo (opcional) → ativação → duração**.
Ex.: *"Ao entrar numa zona Montanhosa, descarte 1 carta de Força: ganhe +5 de Defesa até sair desta zona."*

| Parte | Exemplos válidos |
|---|---|
| **Gatilho** | Ao entrar nesta zona; ao derrotar um inimigo; na fase de antecipação; se tiver 1 carta de Sanidade na mão; ao usar uma habilidade de Fogo; ao enfrentar um Morto-vivo |
| **Custo** | Atributos (ex.: 2 Força + 1 qualquer); descartar cartas; doar vida; pagar ouro; gastar Vigor; reduzir o Pico (raro); oferecer recurso do inventário (vai para o limbo); abdicar de equipamento em uso (vai para o limbo); manipular cartas do deck |
| **Ativação** | Ganhar/perder ouro, vida, Vigor, Pico; ±modificador; comprar/descartar cartas; anular efeitos ou habilidades; mudar uma regra (ex.: Recuperar cura 25%); mexer em elementos; ataque extra; teleportar para o respawn; bloquear tipos de pagamento |
| **Duração** | Imediata; infinita; até o fim da vez; durante N vezes suas (escreva sempre "vezes suas" ou "vez sua": o jogo destaca o termo); durante N rodadas; enquanto estiver nesta zona; até o fim deste evento; durante N turnos de combate; até o fim da partida |

Diga **quem** recebe, **quanto** e, para cartas, **de onde saem e para onde vão**.

| Gatilho | Custo | Funcionamento |
|---|---|---|
| Não | Não | **Passivo**: vale enquanto a fonte estiver ativa (equipamento em uso, relíquia no inventário). Consumível nunca é passivo. |
| Não | Sim | **Ativado pelo jogador** (Preparar, antecipação ou encontro de evento, ou o próprio turno de combate). |
| Sim | Não | **Automático e obrigatório.** |
| Sim | Sim | **Opcional**: o jogo pergunta se o jogador quer pagar. |

Efeitos de **zona, dimensão, evento e inimigo** são sempre obrigatórios; se pedem custo para uma ação, pagar é condição para fazê-la. Usar consumível é sempre ativação do jogador e a carta vai para o limbo.

**Restrições (carta que quebre qualquer uma não entra no jogo):**

1. Efeitos só citam **categoria**, **etiqueta** (campo Tipos), **tipo de zona**, **local**, **criatura** ou **nome exato** de carta (zona = **título**). Sem grupos vagos ("zonas naturais", "armas mágicas"): liste por extenso.
2. Só **inimigos** quebram equipamentos. Cartas de jogador nunca quebram, nem por encantamento.
3. Efeitos movem só **o próprio jogador**; nunca puxam ou empurram outro jogador nem recrutam de outras zonas.
4. Nenhum efeito muda **valores iniciais** (ouro, mão, Pico, Vigor iniciais) nem a capacidade da **pasta de TCG**.
5. Não existe multi-elemento. Jogadores, zonas, recursos e equipamentos **não têm elemento**; equipamento pode dar **bônus** de elemento (ex.: "+10% de efetividade em habilidades de Fogo").
6. Cartas de atributo em jogo nunca vão para o limbo: escreva "pilha de descarte de atributos". Para recuperar cartas dessa pilha para a mão (`searchAttribute` com `source: discardPile`), use o verbo **pegue**, nunca "leve": "Usar: pegue 1 carta de Sorte da pilha de descarte de atributos para sua mão." (plural: "pegue 2 cartas de Força…"; atributo com inicial maiúscula). Decisão do autor de 2026-12-20.
7. Itens de conclusão nunca são consumidos, vendidos, oferecidos nem perdidos.
8. Nada **essencial para progredir** depende de tipo de zona além de **Urbana** (bônus e gatilhos podem depender).
9. Efeito com duração é **buff** ou **debuff**; efeito de zona e dimensão é **positivo** ou **negativo**. Efeito misto vira duas partes.
10. Toda carta que manda **buscar** uma carta no deck de recompensas também manda **embaralhá-lo**.
11. Bloqueio de pontos de ação que só expira ao sair da zona exige que a zona tenha uma saída sem custo de PA; senão o jogador fica preso.
12. Não existem: PvP, modos competitivos, raças de jogador, raides, exploração (todas as zonas ficam viradas para cima), zonas viradas para baixo.

### 5.2 Habilidade (dentro de equipamentos, montarias e inimigos)

Campos: **Nome · Forma · Elemento (0 ou 1) · Custo (Vigor + extras) · Poder (+N somado ao Ataque quando causa dano) · Efeitos · Recarga · Momento de uso (em combate / fora / ambos) · Alvo · Restrição de classe (opcional) · Amplificar (opcional)**.
Ex.: *Corte Flamejante — Direcionada, Fogo, 20 Vigor, Poder +40, recarga 1, em combate.*

| Forma | Regra |
|---|---|
| Direcionada | 1 alvo; rola acerto normal. |
| Projétil | 1 alvo; +10% de Precisão; escudo do alvo reduz o dano à metade. |
| Área | Todos os oponentes, sem rolar acerto, metade do dano por alvo. Compense com desvantagem ou canalização. |
| Contínua | Paga uma vez e dura **N turnos de combate de quem usou ou N ciclos de combate** (só essas duas durações). Uma ativa por equipamento. |
| Canalizada | Indique quantas cargas precisa e a forma do disparo (Direcionada, Projétil ou Área). |
| Passiva | Sem custo nem ativação; vale com a fonte ativa. |

- **Texto da habilidade (`text`):** é o único texto da habilidade na face da carta. Diz o que acontece, com os mesmos valores dos efeitos e do Poder: o que a habilidade faz, quanto e por quanto tempo. Sem ambientação (ela vai no flavor text da carta) e sem palavras vagas como "barateia", "protege", "enfraquece" ou "ganha" sem o número. Ex.: "Enquanto equipado, dá resistência a Gélido e reduz em 15% o custo de Vigor das habilidades de Gélido." (nunca "protege do frio e barateia habilidades de Gélido").
- **Quem recebe, pelo campo Alvo:** identifique o sujeito na descrição. Use "Você", "O aliado alvo", "O oponente alvo" ou "Todos os oponentes" conforme a regra. Use "O jogador alvo" apenas quando a regra permitir. Evite "usuário" e "o alvo" genérico. Exemplo: "O oponente alvo recebe um ataque (Ataque + Poder 15)."
- **Sempre o número:** cura, dano, ganho e perda dizem o valor ("recupera 30 de vida", nunca "recupera vida").
- **Área:** escreva "cada oponente recebe metade do dano" e diga a base: "Atinge todos os oponentes; cada um recebe metade do dano do ataque (Ataque + Poder 20)." O jogo destaca "metade do dano" com a explicação da forma Área.
- **Tempo:** em combate, "turno" e "ciclo" (o jogo destaca os dois); fora dele, "vez sua"/"vezes suas" e "rodada".
- **Texto de cada efeito:** escrito por extenso, com o nome do elemento ou modificador em pt-BR (tabela da §4). Efeito passivo de equipamento diz "enquanto equipado" (nunca "enquanto estiver nela" ou outra fonte vaga); se depende da zona: "Enquanto equipado, numa zona Costeira, Lacustre ou Fluvial: +7 de Defesa.". Efeito que muda valor tem `mark` (buff ou debuff), inclusive o passivo: o jogo colore "+N", "N% a mais" e "N% menos" por ele; reduzir custo é buff. Confira se não saiu valor vazio, como "undefined" ou "null".
- Recarga: em **turnos de combate de quem usou** no combate; em **vezes** fora dele. Uso padrão: 1 vez por turno de combate, 1 vez por vez fora.
- Efeitos de habilidade **não** usam a duração "enquanto a fonte estiver ativa".
- Classes não têm habilidades (só efeitos). A habilidade usa o Requisito de Pico do equipamento.
- Arma de munição (arco, pistola): a habilidade consome "X de munição"; o ataque básico, não.
- **Amplificar (opcional, só equipamento e montaria; nunca inimigo nem Passiva):** custo extra que o jogador **escolhe** pagar no mesmo uso, em **unidades** de 0 até o máximo (1 a 5). Cada unidade tem o mesmo custo (descartar cartas de atributo da mão, doar vida ou pagar ouro; até 3 itens) e o mesmo ganho (+N de Poder e/ou efeitos). Ganho de Poder só em habilidade que tem Poder. Escreva a opção apenas em `amplify.text`. A face já mostra esse campo depois de `ability.text`, que descreve somente o efeito básico. Indique o limite e o ganho por pagamento. Exemplo para descarte de uma carta por unidade — “Amplificar: Você pode descartar até 2 cartas de Força para ganhar +3 de Poder por carta neste uso.” Para custos compostos, explicite o custo completo e o ganho de cada repetição. O Amplificar **não** é custo obrigatório: nunca escreva "descarte… ou a habilidade falha".
- **O atributo do custo combina com a habilidade:** Força e Resistência em golpes físicos e de defesa; Destreza em arcos, lâminas leves e golpes rápidos; Espírito, Sabedoria e Sanidade em habilidades mágicas e elementais; Carisma em apoio a aliados; Sorte em efeitos de sorte e dados. Assim a build de atributos pesa na escolha do equipamento.

### 5.2.1 Cartas de atributo da mão como recurso (README B.28)

As cartas de atributo não servem só para eventos. Em **todo lote com equipamentos**, use as duas saídas abaixo, sem forçar em toda carta:

1. **Amplificar** (§5.2): a habilidade fica melhor quando o jogador gasta cartas da mão, vida ou ouro.
2. **Efeitos que olham a mão:** bônus enquanto o jogador **guarda** cartas, criando a escolha entre guardar e gastar. Escreva com a condição e o número: "Enquanto equipado, com 3 ou mais cartas de Destreza na mão: +10% de Ataque."; "Enquanto equipado, com cartas de 4 atributos diferentes na mão: +5 de Defesa."; "Enquanto equipado, com 2 ou menos cartas na mão: +8 de Celeridade." (no JSON: `whileHandAttributeCount`, `whileHandDistinctAttributes`, `whileHandCount`, `whileAttributeInHand`).

**Não existe** conversão de cartas em Vigor: nunca escreva "descarte N cartas: ganhe N de Vigor" como regra geral. Efeito pontual de uma carta que restaura Vigor com custo de descarte continua válido, como qualquer efeito.

### 5.3 Escalas de referência (sugestões; o autor balanceia)

| O quê | Valores |
|---|---|
| Equipamento, modificador principal | Comum +3 a +8 · Incomum +6 a +12 · Rara +10 a +18 · Épica +16 a +28 · Lendária +25 ou mais |
| Requisito de Pico | Sobe com a raridade (ex.: Rara ~30). Conteúdo inicial: sem requisito ou ≤ 20. |
| Inimigo Comum (Pico 10–30) | Vida 15–40 · Ataque 5–15 · Defesa 2–8 · Elite ×2 · Chefe ×4 a ×6. Dimensões avançadas multiplicam tudo. |
| Pico por fonte (padrão do jogo) | Evento aleatório resolvido +1 · inimigo Comum +1, Elite +3, Chefe +15 · missão de zona +3 · conclusão da dimensão +25 · revés em evento −1 |
| Preço base de estoque (ouro) | Munição (lote de 10) 3 · poção de vida pequena 6 · poção de Vigor pequena 8 · antídoto 5 · material básico 4 · ferramenta 20 |
| Tesouro (valor de venda) | Comum 10 · Incomum 25 · Rara 60 · Épica 150 · Lendária 400 |
| Montaria (preço base) | Comum 80 · Incomum 150 · Rara 280 · Épica 550 · Lendária 1.100 |
| Ajuste de preço da carta | ×0,8 a ×1,5 (padrão ×1) |
| Recompensa de evento inicial | 1–2 compras do deck de recompensas, 3–15 de ouro ou um buff curto |
| Amplificar, por unidade | Custo: 1 carta de um atributo (ou 2 cartas iguais/diferentes para ganhos maiores) · 3–8 de vida · 3–10 de ouro. Ganho: +3 a +8 de Poder (≈ 10–20% do Poder base) ou um efeito curto. Máximo: Comum 1–2 · Incomum/Rara 2–3 · Épica/Lendária 3–5 |
| Efeito que olha a mão | Condição de 2–4 cartas de um atributo ou 3–5 atributos diferentes; bônus do tamanho de um efeito passivo da mesma raridade |

O jogador começa com 10 de ouro: conteúdo inicial deve dar e cobrar pouco ouro.

---

## 6. Fichas por tipo de carta

Cada ficha diz o que **ilustrar**, os **campos** (na ordem da tabela da §7) e as **regras**.

### 6.1 Zona

- **Ilustrar:** **só a paisagem**, plano aberto, com o tema. **Sem personagens nem inimigos**; no máximo silhuetas minúsculas e distantes (fumaça de chaminés, animais ao longe).
- **Capricho:** a zona é a carta mais bonita do jogo, um cartão-postal da dimensão, **dentro do PSX** (o capricho está na composição, nunca em mais polígonos). Inclua no prompt:
  - camadas: primeiro plano que enquadra (rocha, galho, cerca), plano médio com o **marco** do local, fundo com horizonte e névoa;
  - **marco memorável** e único (árvore gigante torta, farol solitário, ponte de pedra arqueada);
  - **luz e hora** escolhidas (pôr do sol, aurora fria, lua cheia, tempestade, brilho de lava) e **céu expressivo**;
  - **clima** (neblina, chuva, neve, vaga-lumes, cinzas) quando combinar;
  - paleta de 3–4 cores do dossiê (§2.1); caminho ou rio levando o olhar ao fundo.
- **Campos:** Título (nome próprio, **único na dimensão**) · Tipo de zona · Local · Setas de conexão (1 a 4) · Lados das setas (Norte, Leste, Sul, Oeste; um por seta; com 2, **opostos** ou **vizinhos**) · Ações locais · Efeitos (positivo/negativo) · Mercado (estoque, vitrine de singles sim/não, montarias do Estábulo) · Ferreiro (encantamentos: nome, tipo, custo em materiais/relíquias) · Missões (títulos, em ordem)
- **Regras:**
  - Toda zona tem **Iniciar evento**. Ações locais só as da §4.
  - **Urbana:** sempre **4 setas** (os quatro lados), **Usar cofre**, **Salvar ponto de respawn** e **Treinar com mentor**. Só Urbana salva respawn. Costuma ter Mercado e/ou Ferreiro.
  - **Habitada:** tem **Treinar com mentor**.
  - **Estábulo:** existe em todo Mercado de zona **Rural** ou **Habitada**, e só nelas.
  - **Vasculhar** exige uma ferramenta que vasculhe aquele tipo de zona (picareta: Subterrânea/Montanhosa; vara de pesca: Fluvial/Lacustre/Costeira; foice: Florestal/Rural) e cartas coletáveis por ela no deck de recompensas do tipo.
  - Estoque do Mercado: só **consumíveis, materiais básicos e ferramentas** com preço de estoque. Munição e poções em todo mercado.
  - Setas: maioria com **2**; poucas com 1 ("beco") ou 3 ("encruzilhada").
  - Zona com missões no deck tem **Pegar missão**.

### 6.2 Evento aleatório

- **Ilustrar:** a situação em andamento, com a figura central em destaque. Pode ter **personagens do elenco** e figurantes quando a cena pede alguém agindo, na quantidade que a cena pede (§3.5).
- **Campos:** Título · Tipo(s) de zona do deck · Flavor text (1–2 frases) · Requisitos de resolução · Coisa boa · Coisa ruim · Sem fuga (sim/não) · Limiar de fuga (padrão: maior que 10 no D20)
- **Requisitos possíveis:** atributos (específicos e/ou "N quaisquer"), descartar cartas, doar vida, pagar ouro, gastar Vigor, oferecer recurso, abdicar de equipamento, manipular cartas e **verificações** (Pico, Vigor ou modificador mínimo; não consomem nada). Pelo menos 1 requisito.
- **Regras:** cumprir tudo aplica a **coisa boa**; recusar, desistir ou falhar na fuga aplica a **coisa ruim**. As duas são obrigatórias. Se o êxito só evita a coisa ruim, escreva `Evita a coisa ruim`. Recompensa típica: "compre N recompensas da zona", ouro ou buff. O texto de `drawCards` diz sempre de onde se compra: "Compre N carta(s) do deck de atributos." (nunca só "Compre N cartas."), para não confundir com as recompensas da zona. Requisitos devem ser pagáveis com uma mão de 7 cartas.

### 6.3 Evento de combate

- **Ilustrar:** os inimigos em pose ameaçadora no ambiente.
- **Campos da carta:** Título · Tipo(s) de zona do deck · Flavor text · Coisa boa (recompensa da vitória, opcional) · Coisa ruim (penalidade de quem for nocauteado, opcional) · Sem fuga · Limiar de fuga
- **Campos por inimigo:** Nome · Flavor text (opcional) · Quantidade · Criatura (texto livre; misturas valem: "Rato-leão-pombo") · Tipo(s) · Categoria · Elemento (0 ou 1) · Vida · Ataque · Defesa · Precisão · Esquiva · Celeridade · Perfuração · Reflexão · Vigor (opcional) · Habilidades · Comportamento · Regras de combate (opcional: usos de habilidade por turno, prioridade, habilidades preferidas)
- **Regras:** valores **finais** (o Pico não se aplica); sem equipamento, classe ou fuga. Elite é raro e paga melhor. **Chefe de evento** sai do jogo após a primeira derrota por qualquer jogador; pode haver vários na dimensão. Desfechos de combate não usam as durações "até o fim deste evento" nem "até o fim da fase".
- **Nocaute já pune:** todo nocaute leva ao respawn, encerra os **buffs temporários** do jogador e tira Pico (README 20.2). A coisa ruim **nunca** remove buffs (sem `removeBuffs`, sem "Remova seus buffs"): use-a para dar identidade ao inimigo (perder ouro ou vida, um debuff de modificador ligado ao inimigo até sair da zona). Debuffs da coisa ruim continuam valendo depois do nocaute.
- **Desfechos opcionais:** coisa boa e coisa ruim podem faltar. Desfecho ausente = `{ "text": "", "steps": [] }`. Texto vazio com passos é recusado. No evento aleatório, os dois continuam obrigatórios.

### 6.4 Atributo

- **Ilustrar:** cena simbólica (Força = braços musculosos erguendo uma rocha, sem rosto nem personagem do elenco; Sorte = moeda caindo de pé entre dados). Sinérgico mistura os temas.
- **Campos:** Nome · Flavor text (opcional) · Tipo (Básico / Sinérgico / Aprimorado) · Arte (Padrão / Exclusiva) · Raridade · Atributo(s) · Ajuste de preço · Efeito (só Aprimorado, com gatilho próprio)
- **Regras:** Básico vale 1 e é sempre **Comum**. Sinérgico vale 2 a 4 atributos **diferentes**, 1 de cada, entregues no mesmo pagamento; conta como 1 carta. Aprimorado vale 1 e tem ao menos um efeito. Arte **Padrão** só para Básico sem imagem; os demais são **Exclusiva** e precisam de imagem para publicar.

### 6.5 Equipamento

- **Ilustrar:** o objeto em destaque, no ângulo e no lugar da zona que o contextualizam (§3.3).
- **Campos:** Nome · Flavor text (1–2 frases, a ambientação) · Categoria · Tipos (etiquetas livres: Espada, Pesada, Duas mãos, Armadura…) · Raridade · Modificadores (o 1º é o principal, usado no refino) · Requisito de Pico · Restrição de classe · Bloqueia escudo (só armas) · Habilidades · Efeitos · Refino (refinável?, máx. até +10, materiais por tentativa) · Encantamentos (quantos, tipo elemento/efeito, refino mínimo) · Ajuste de preço · Ferramenta de coleta (se for coletável por Vasculhar)
- **Regras:** sem elemento próprio. Desvantagem de arma pesada vem impressa como efeito (ex.: "−10% de Celeridade") com a etiqueta Pesada. Amuleto/talismã: Arma (foco mágico), Acessório (passivo) ou Relíquia (item). Equipamento refinável sempre lista os materiais.

### 6.6 Item

- **Ilustrar:** o objeto isolado (poção borbulhando com rótulo em branco, mapa rasgado, moeda mordida).
- **Campos:** Nome · Flavor text (opcional) · Categoria · Tipos (etiquetas: Poção, Erva, Bomba, Minério…) · Raridade · Efeito ("Usar: …" para consumíveis) · Preço de estoque e cópias por compra (só consumível, material ou ferramenta vendidos no mercado) · Ferramenta: tipo e tipos de zona onde vasculha (só Ferramenta) · Ferramenta de coleta (se coletável) · Receita (só Documento: equipamento, materiais, ouro, consumida?) · Coleção do booster (só Booster) · Item de conclusão (sim/não)
- **Regras:** consumível usado vai para o limbo. **Booster:** 8 cartas novas da coleção; nunca traz montaria, tesouro, booster nem item de conclusão. **Tesouro** só como recompensa, nunca em loja. **Item de conclusão** é Objeto especial, não ocupa slot, fica fora de boosters e singles.

### 6.7 Montaria

- **Ilustrar:** o animal ou veículo de corpo inteiro, no ângulo e na ação que o mostram melhor (§3.3).
- **Campos:** Nome · Flavor text (opcional) · Tipo(s) (os de inimigo) · Criatura · Raridade · Efeitos secundários (ex.: +Celeridade, bônus em fuga) · Habilidades
- **Regras:** máximo 1 por jogador. Benefícios fixos do jogo (não vão na carta): Movimentar até 2 zonas, +4 slots de inventário e pasta extra de 10 cartas. Vem do Estábulo ou de evento/missão; nunca de booster. Tipo de montaria não tem mecânica própria.

### 6.8 Missão de zona

- **Ilustrar:** quem pede e o que buscar (ancião pedindo um amuleto perdido numa caverna).
- **Campos:** Título · Zona de origem (título) · Resumo · Etapas (cada uma com local = tipo de zona ou título, e tipo: interação, objetivos [N eventos aleatórios resolvidos + N combates vencidos], evento aleatório específico ou combate com inimigos) · Recompensas
- **Regras:** individual: só quem pegou a missão a avança e finaliza. Concluída, a carta sai do jogo na partida. Só cita tipos de zona e títulos que existem na dimensão. NPCs são só flavor: "falar com X na zona Y" = Continuar missão na zona Y.

### 6.9 Dimensão (Carta de Dimensão)

- **Ilustrar:** vista épica do mundo e do tema, com o chefe final ao fundo (se houver).
- **Campos:** Nome · Flavor text (opcional) · Tema · Ordem de lançamento · Efeitos da dimensão (positivo/negativo) · Zona de chegada (Urbana, pelo título; opcional) · Zona de conclusão (título) · Itens de conclusão (carta e quantidade) · Prêmio máximo (cartas e ouro) · Chefe final (opcional: título, flavor text, bloco de inimigos, Sem fuga, Limiar de fuga) · Deck de eventos por tipo de zona (cartas e cópias) · Deck de recompensas por tipo de zona (cartas e cópias) · Coleções estendidas / reimpressas (opcional)
- **Regras:** a posse de **todos** os itens de conclusão por **um único jogador** libera **Concluir dimensão** na zona indicada. Sem chefe final, conclui na hora; com chefe, é preciso vencer. Todos recebem o prêmio máximo. Cada item de conclusão precisa de fonte (missão ou evento) e quantidade suficiente. Todo tipo de zona usado no mapa precisa de deck de eventos (~30 cartas, contando cópias) e de recompensas.

---

## 7. Formato da resposta

Para **cada carta**, este bloco, nesta ordem:

1. **Imagem** (§3). Sem imagem nesta resposta: escreva `Imagem pendente` no mesmo lugar.
2. **Tabela Markdown** `Campo | Valor`, em pt-BR. Primeira linha: `Tipo de carta`. Segunda linha: `Âncora` = zona(s) · povo/criatura · fio da história (§2.2); é só para revisão, não vai para o JSON. Depois os campos da ficha (§6) na ordem listada. Vazio = `—`. Valor seu = valor + `(sugerido)`. Inimigos: uma tabela por inimigo logo abaixo, com a quantidade.
3. `Prompt usado:` + o prompt de imagem num bloco de código `text`, em inglês, terminando com o **bloco de estilo integral** (§3.2), repetido em cada carta.

**Lotes:** abra com um resumo (quantidade por tipo, tema e o dossiê usado, ou as linhas novas propostas para ele). Separe fichas com linha horizontal. Na contagem entram só cartas (inimigos impressos e habilidades não contam). Limite de resposta: divida entre fichas e diga no resumo a faixa entregue e quantas faltam. Limite de imagens: entregue todas as fichas e prompts, na ordem.

**Mapa ou dimensão:** inclua esta validação, com o valor encontrado (ex.: `38 ≥ 30`):

| Checagem | Regra |
|---|---|
| Pelo menos 1 zona Urbana | obrigatório |
| Títulos de zona únicos | obrigatório |
| Soma das setas ≥ 2 × (zonas − 1) | obrigatório (16 zonas → ≥ 30) |
| Toda Urbana com 4 setas, cofre, respawn e mentor | obrigatório |
| Zona de chegada existe e é Urbana; se omitida, há Urbana sem efeito negativo | obrigatório |
| Zona de conclusão existe (pelo título) | obrigatório |
| Cada item de conclusão tem fonte e quantidade suficiente | obrigatório |
| Todo tipo de zona do mapa tem deck de eventos e de recompensas | obrigatório (dimensão completa) |
| Vasculhar só onde existe ferramenta e coletável para o tipo | obrigatório |
| Mercado, Ferreiro e Estábulo existem em algum lugar | recomendado |

Mapa de 16 zonas sugerido: 3 Urbanas (4 setas), 9 com 2 setas, 2 com 3, 2 com 1 (38 setas). O jogo também testa 12 e 20 zonas. Pedido parcial (só o mapa, só eventos): valide o que está no escopo e marque o resto `Pendente — dados da dimensão`.

---

## 8. JSON para importar no Editor

Entregue JSON **só quando pedirem**. Fichas e JSON com o mesmo conteúdo; JSON em bloco ou arquivo separado. Peça só o que faltar: ID da coleção de destino, IDs de cartas existentes, ID real da arte.

**Regras gerais:**

- JSON válido, sem comentários nem marcadores de template. Textos para o jogador em **pt-BR**; chaves e valores técnicos em inglês (tabela da §4).
- **Use só as chaves da §8.4, com os mesmos nomes, formas e valores.** Os campos da ficha (§6) não viram chaves: confira cada carta com o tipo da §8.4 e com o exemplo da §8.3. Uma chave a mais é recusada («Campo desconhecido.»). Uma chave obrigatória ausente também é recusada. Valores de lista fechada (ex.: `zoneType`) usam o identificador em inglês, nunca o nome em pt-BR.
- IDs e slugs em **kebab-case** (sem hífen nas pontas nem repetido). ID de carta = `<collectionId>.<slug>`.
- Prefira a forma **executável** de requisitos, desfechos e habilidades; a forma só textual é legado. Desfecho sem ação = `steps: []`. Desfecho ausente (só no combate) = `text: ""` e `steps: []`.
- Cada requisito executável tem `id` único na carta e `text` em pt-BR. `minimum` verifica sem consumir. `escapeThreshold: null` = fuga padrão; explícito, inteiro de 0 a 20.
- Efeitos dentro de desfechos e recompensas de missão: só `text`, `activation`, `duration`, `mark` (sem gatilho nem custo).
- Desfechos (eventos aleatórios, combate e recompensas de missão) só aceitam as ativações já executadas: `gainGold`, `loseGold`, `heal`, `loseLife`, `gainPeak`, `restoreVigor`, `modifierFlat` e `modifierPercent` (com duração diferente de `immediate`), `drawCards`, `removeDebuffs` e `removeBuffs` (só `target: "self"`; `removeBuffs` nunca na coisa ruim de combate, §6.3). Durações aceitas: `immediate`, `infinite`, `untilEndOfTurn`, `untilStartOfNextTurn`, `forOwnTurns`, `untilEndOfRound`, `forRounds`, `untilLeaveZone`, `untilPartyEnd`, mais `untilEventEnd` e `untilEventPhaseEnd` em eventos aleatórios. Qualquer outra (ex.: `discardHandCards`, `elementResistance`, `moveDistanceBonus`, `whileInThisZone`) é recusada com «Variação de efeito desconhecida.». `spendVigor` é só custo/requisito, nunca ativação. Para perder Vigor, cartas ou ganhar resistência num desfecho, use outra ativação desta lista.
- Requisitos de evento valem todos juntos (não há alternativa "OU"); o `text` deve descrever só o que os dados pedem.
- Desfechos de **combate** (carta, missão ou chefe final) recusam `untilEventEnd` e `untilEventPhaseEnd`; eventos aleatórios aceitam.
- Habilidades: o `text` descreve os `effects` e o `power` com os mesmos números (§5.2); texto sem os valores dos efeitos é refeito.
- Habilidades: `duration` só na **Contínua**, e só `forOwnCombatTurns` ou `forCombatCycles`; nas outras formas, `duration: null`. `channel` só na Canalizada (senão `null`). Efeitos de habilidade não usam `whileSourceActive`.
- Atributo: `attributeArt: "standard"` só para Básica sem arte; demais `"exclusive"` (precisam de `artAssetId` para publicar). Básicas e Sinérgicas: `effects: []`; Aprimoradas: ao menos 1 efeito.
- Zona: `arrowSides` obrigatório: lados das setas, sem repetir, na ordem `north`, `east`, `south`, `west`, um por seta (tamanho = `connectionArrows`); Urbana com os quatro. `arrowLayout` derivado dos lados: 2 opostos (`north`+`south` ou `east`+`west`) = `"straight"`; 2 vizinhos = `"corner"`; `null` com 1, 3 ou 4 lados. Envie os dois, coerentes. Inclua `startEvent` em `zoneActions`; zona com `questDeck` não vazio inclui também `takeQuest`. `market` e `blacksmith` existem só se a ação correspondente estiver em `zoneActions`; senão `null`. `market.stock` = IDs de itens com `stockPrice`; `market.mounts` = IDs de montarias. Encantamentos com IDs únicos na zona; encantamento `effect` exige ao menos um efeito ou habilidade.
- Ferramenta: `toolKind` (kebab-case) só em itens `tool`, com `scavengeZoneTypes` não vazia; coletável: `scavengeTool` = `toolKind` da ferramenta. `stockQuantity` > 1 só com `stockPrice`.
- Missão: ligada à zona por `questDeck` (ordem inicial). Não repita o ID da missão no mapa. Etapa `randomEvent` exige evento executável da mesma coleção. A missão **não tem** `flavorText` nem campo de zona de origem. Cada etapa de `stages` leva `type`, `text` e `location` (`{ "type": "zoneType", "zoneType": "urban" }` ou `{ "type": "zoneTitle", "title": "..." }`), sem `id`. Os campos próprios de cada tipo de etapa são:
  - `interaction`: nenhum.
  - `objectives`: `randomEventSuccesses` e `combatVictories`.
  - `randomEvent`: `eventCardId` com o **ID completo** (`<collectionId>.<slug>`).
  - `combatEvent`: o bloco `combat` com os inimigos **dentro da etapa**. Uma etapa não aponta para uma carta de evento de combate. Para "vencer um combate qualquer", use `objectives` com `combatVictories`.

  Veja o exemplo de cada tipo de etapa na missão `recado` da §8.3.
- Dimensão: `eventDecks` e `rewardDecks` por tipo de zona, com IDs completos. Itens de conclusão: `completionItem: true` no item e `{ cardId, count, hint }` em `completion.requirement`. `completion.finalBoss` usa o bloco de inimigos, sem desfechos.
- Dica (FEAT-51, AH4). Indique em `hint` o tipo de zona ou um ponto de referência em até 200 caracteres sobre como encontrar o item, sem nomear zona, evento ou inimigo. Exemplo: “Procure em uma zona subterrânea, perto de trilhos e minério.” Ausência ou só espaços vira `null`. A saída sempre inclui a chave.
- Revelação (CONTRATO v1.169, FEAT-50). Use `{ "kind": "revealEnemyInfo", "info": ["modifiers", "abilities"], "target": "enemy" }` com duração `immediate`. Escolha de uma a quatro informações distintas. O grupo vê os dados até o fim do combate. Use `enemy` em efeito sem gatilho e com custo de item, equipamento ou montaria, ou em habilidade de jogador contra `opponent` ou `allOpponents` (inclusive gatilhos e Amplificar). Em outros efeitos de combate use `allEnemies`. Habilidades exigem `holder: "player"`. Contra oponentes, `enemy` revela os atingidos e `allEnemies` exige ao menos um acerto. Só inimigos vivos são revelados.
- Impedir o Reforço (CONTRATO v1.185, FEAT-59). `{ "kind": "forbidAttackBoost" }` só existe em habilidade Passiva exclusiva de inimigo (`holder: "enemy"`, `target: "self"`), como única ativação de um efeito com `trigger: null`, `cost: []`, `duration: { "kind": "infinite" }` e `mark: "buff"`. Use só em chefes e em alguns inimigos de categoria Elite, nunca em Comum.
- Efeitos da FEAT-60 (CONTRATO v1.201), só em `effects` de equipamento e montaria; nunca em item, atributo, zona, dimensão ou habilidade. Condições: `whileHealthPercent` e `whileEquipped` (pelo menos um filtro) usam `cost: []`, `duration: { "kind": "whileSourceActive" }` e só modificadores ou aura. Aura: `combatAuraFlat`, passiva, vale em combate para o dono e os aliados, e entre auras vale a maior. Momentos: `onBasicAttack` e `onCombatCycleEnd` pedem outra duração (`immediate` ou de combate). `limit: { "uses": 2, "per": "combat" }` (ou `"combatTurn"`) só em efeito com gatilho de combate. `extraEnchantment` é só de especialização.
- Lote 2 da FEAT-60, em equipamento e montaria. Use `whileTargetEnemyType` com 1 a 11 tipos em `enemyTypes`, sem custo, com `whileSourceActive` e somente `modifierFlat` de `attack`, `accuracy` ou `piercing`. O bônus vale uma vez por alvo compatível. Para reagir ao dano de uma habilidade, use `onElementAbilityDamage` com `element`, nas mesmas combinações de `onBasicAttack`, inclusive `limit`. Dispara uma vez por uso que tira vida de ao menos um inimigo. Para fuga e vantagem elemental, `fleeTargetModifier` e `elementalAdvantageOverride` também aceitam `trigger: null`, `cost: []` e `whileSourceActive`.
- Lote 3 da FEAT-60 (CONTRATO v1.205), em equipamento e montaria. `whileTargetHealthPercent` (`percent` de 1 a 100 e `op`) e `whileFirstStrike` seguem as combinações de `whileTargetEnemyType`. `whileSlotEmpty`, com 1 a 8 `slots`, usa `cost: []`, `whileSourceActive` e modificadores, aura ou `extraAttack`. `onLifeCostPaid` segue as combinações de `onBasicAttack`, inclusive `limit`. `enemyAuraFlat` é passiva, com `trigger: null`, `cost: []`, `whileSourceActive` e `amount` de −1 para baixo. Como passivos: `whileHandCount` e `whileInventoryResourceCount` só agem com modificadores ou aura; `extraAttack` aceita `trigger: null`, `whileEquipped`, `whileSlotEmpty` ou `whileHealthPercent`.
- Lote 4 da FEAT-60 (CONTRATO v1.208), em equipamento e montaria. `whileUsingAbility` vale só na habilidade usada que passa em todos os filtros (`forms`, `elements`, `sourceTags` e `maxHealthPercent`; lista vazia ou `null` = qualquer), com `cost: []`, `whileSourceActive` e `modifierFlat` de `attack`, `accuracy` ou `piercing`, `abilityVigorCostModifier` ou `channelChargeModifier`. `channelChargeModifier` também aceita `trigger: null`. `enemyDebuffBoost` é passiva, com `trigger: null`. `chooseNextAbilityElement` e `gainBaseHealth` com `whileSourceActive` são só de especialização: não use em carta.
- Lote 5 da FEAT-60 (CONTRATO v1.210), em equipamento e montaria, com `cost: []`. "Enquanto equipado, em zona X": `onEnterZoneFilter` com `whileInThisZone` e só modificadores ou aura. "Ao entrar em zona X": `onEnterZoneFilter` com outra duração. "Depois de mover / recuperar": `onZoneActionUsed` com `action` `move` ou `recover` e `times: 1`. `restoreVigorInZone` e a duração `untilCombatOrTurnEnd` só com esses dois gatilhos. `ignoreZoneEntryHarm` é passiva, com `trigger: null` e `whileSourceActive`. Em carta de zona, `onEnterThisZone` com `cost: []` resolve quando um jogador termina um Movimentar nela; use `polarity: "negative"` para o que prejudica.
- Lote 6 da FEAT-60 (CONTRATO v1.212), em equipamento e montaria, com `cost: []`. Passivos com `trigger: null` e `whileSourceActive`: `healingBonus`, `consumableBonus` (as `tags` são as etiquetas do consumível), `damageConsumableBonus` e `refinedEquipmentBonus`. "Ao vencer um combate, role um D20 por ouro": `onCombatWon` com `rollGold` e `immediate`. `craftMaterialDiscount`, `extraScavenge`, `freeScavenge`, `marketPriceModifier` e `limit.per: "turn"` são só de especialização: não use em carta.
- Lote 7 da FEAT-60. Reserve para especializações os formatos sanityWildcard, inspectEvent, orderDeck, chooseRoll, silenceEnemy, poisonOnAttack.
- Lote 8 da FEAT-60. Reserve para especializações os formatos rollCombatBonus, combatPact, charismaWildcard, transmuteMaterials.
- Lote 9. Para ferramenta descartável, use breakOnScavenge igual a true. Para custo de munição, use offerResources com resource igual a tag:Munição e count igual a 1. A etiqueta deve existir no item.
- `status: "draft"` por padrão; `"published"` só se pedirem e se as dependências estiverem publicadas.
- Imagem já cadastrada: `artAssetId`. Sem imagem: `artAssetId: null` e `imageUrl: null`.

### 8.1 Três formas de importar

| Forma | Quando | Envelope |
|---|---|---|
| **Coleção** | Coleção nova inteira | `CollectionExport` v2 (v1 continua válida, sem `assets`) |
| **Lote de cartas** | Acrescentar cartas à coleção aberta | `{ formatVersion: 1, mode: "cards", collectionId, cards: CardInput[] }`, 1 a 500 cartas |
| **Lote de coleções** | Várias coleções | `{ formatVersion: 1, mode: "collections", collections: CollectionExport[] }`, 1 a 20 coleções, até 500 cartas no total |

- **Coleção:** cada carta `{ status, card }`, com `card.id = <collectionId>.<slug>` e `card.collectionId = collection.id`. Use `classes: []` e `assets: []` quando não houver. O Editor recusa ID de coleção ocupado. Um erro recusa a coleção inteira.
- **Lote de cartas (`CardInput`):** cada carta usa os campos do seu tipo **mais `slug`**, **sem** `id`, `collectionId` e `imageUrl`. A API cria rascunhos `<collectionId>.<slug>`. Ordene dependências antes de quem as usa (itens → eventos → zonas com `questDeck: []` → missões → dimensão; depois, edite as zonas para preencher o `questDeck`). Slugs ocupados são recusados.
- **Converter `CardInput` em entrada de coleção:** retire `slug`; preencha `id`, `collectionId`, `artAssetId`, `imageUrl`; envolva em `{ "status": "draft", "card": … }`.
- **Imagens no arquivo (`assets`, v2):** `{ id, contentType, base64 }`. `id` = SHA-256 em hex minúsculo dos bytes + `.png`/`.jpg`/`.webp`; `base64` sem prefixo `data:`. Só com o arquivo real em mãos; nunca invente hash. Até 2 MB por imagem e 50 MiB por lote.
- A prévia do Editor simula sem gravar; ao confirmar, revalida e mostra o resultado por posição. Corrija os caminhos apontados.

### 8.2 Exemplo: coleção

```json
{
  "formatVersion": 2,
  "collection": {
    "id": "vale-exemplo",
    "name": "Vale das Lanternas",
    "description": ""
  },
  "cards": [
    {
      "status": "draft",
      "card": {
        "id": "vale-exemplo.forca",
        "collectionId": "vale-exemplo",
        "artAssetId": null,
        "imageUrl": null,
        "type": "attribute",
        "name": "Força",
        "flavorText": null,
        "rarity": "common",
        "attributeKind": "basic",
        "attributeArt": "standard",
        "attributes": ["strength"],
        "effects": [],
        "priceMultiplier": 1
      }
    }
  ],
  "classes": [],
  "assets": []
}
```

Lote de coleções: o mesmo objeto acima dentro de `{ "formatVersion": 1, "mode": "collections", "collections": [ … ] }`.

### 8.3 Exemplo: lote de cartas (os nove tipos)

Exemplo de autoria parcial: a coleção `vale-exemplo` precisa existir e os slugs precisam estar livres. A Dimensão não forma uma campanha completa.

```json
{
  "formatVersion": 1,
  "mode": "cards",
  "collectionId": "vale-exemplo",
  "cards": [
    {
      "slug": "forca",
      "type": "attribute",
      "name": "Força",
      "flavorText": null,
      "rarity": "common",
      "attributeKind": "basic",
      "attributeArt": "standard",
      "attributes": ["strength"],
      "effects": [],
      "priceMultiplier": 1
    },
    {
      "slug": "foice",
      "type": "item",
      "name": "Foice",
      "flavorText": null,
      "rarity": "common",
      "itemCategory": "tool",
      "tags": [],
      "effects": [],
      "toolKind": "foice",
      "scavengeZoneTypes": ["forest", "rural"],
      "scavengeTool": null,
      "stockPrice": 20,
      "stockQuantity": 1,
      "priceMultiplier": 1,
      "boosterCollectionId": null,
      "recipe": null,
      "completionItem": false
    },
    {
      "slug": "faca",
      "type": "equipment",
      "name": "Faca de Campo",
      "flavorText": null,
      "rarity": "common",
      "slot": "weapon",
      "tags": ["Faca"],
      "modifiers": [{ "modifier": "attack", "value": 4 }],
      "peakRequirement": null,
      "classRestriction": [],
      "blocksShield": false,
      "abilities": [],
      "effects": [],
      "refinement": null,
      "enchantment": null,
      "priceMultiplier": 1,
      "scavengeTool": null
    },
    {
      "slug": "poni",
      "type": "mount",
      "name": "Pônei da Serra",
      "flavorText": null,
      "rarity": "common",
      "mountTypes": ["beast"],
      "creature": "Pônei",
      "effects": [],
      "abilities": []
    },
    {
      "slug": "ponte-bamba",
      "type": "randomEvent",
      "title": "A Ponte Bamba",
      "flavorText": "As cordas rangem.",
      "noEscape": false,
      "escapeThreshold": null,
      "requirements": [
        {
          "id": "equilibrio",
          "text": "Pague 1 de Destreza.",
          "kind": "attributes",
          "specific": { "dexterity": 1 },
          "any": 0
        }
      ],
      "goodOutcome": {
        "text": "Ganhe 5 de ouro.",
        "steps": [
          {
            "type": "effect",
            "effect": {
              "text": "Ganhe 5 de ouro.",
              "activation": [{ "kind": "gainGold", "amount": 5 }],
              "duration": { "kind": "immediate" },
              "mark": null
            }
          }
        ]
      },
      "badOutcome": { "text": "Nada acontece.", "steps": [] }
    },
    {
      "slug": "lobos",
      "type": "combatEvent",
      "title": "Lobo na Trilha",
      "flavorText": null,
      "noEscape": false,
      "escapeThreshold": null,
      "enemies": [
        {
          "name": "Lobo",
          "flavorText": null,
          "count": 1,
          "enemyTypes": ["beast"],
          "creature": "Lobo",
          "enemyCategory": "common",
          "element": null,
          "health": 20,
          "modifiers": {
            "attack": 6,
            "defense": 2,
            "accuracy": 1,
            "evasion": 1,
            "celerity": 1,
            "piercing": 0,
            "reflection": 0
          },
          "vigor": null,
          "abilities": [],
          "behavior": "aggressive"
        }
      ],
      "goodOutcome": {
        "text": "Ganhe 5 de ouro.",
        "steps": [
          {
            "type": "effect",
            "effect": {
              "text": "Ganhe 5 de ouro.",
              "activation": [{ "kind": "gainGold", "amount": 5 }],
              "duration": { "kind": "immediate" },
              "mark": null
            }
          }
        ]
      },
      "badOutcome": { "text": "Nada acontece.", "steps": [] }
    },
    {
      "slug": "cidade",
      "type": "zone",
      "title": "Cidade das Lanternas",
      "zoneType": "urban",
      "location": "Cidade",
      "connectionArrows": 4,
      "arrowLayout": null,
      "arrowSides": ["north", "east", "south", "west"],
      "zoneActions": ["startEvent", "useVault", "saveRespawnPoint", "trainWithMentor"],
      "questDeck": [],
      "effects": [],
      "market": null,
      "blacksmith": null
    },
    {
      "slug": "recado",
      "type": "zoneQuest",
      "title": "Recado na Cidade",
      "summary": "Leve um recado à zeladora.",
      "stages": [
        {
          "type": "interaction",
          "text": "Entregue o recado.",
          "location": { "type": "zoneTitle", "title": "Cidade das Lanternas" }
        },
        {
          "type": "randomEvent",
          "text": "Atravesse a Ponte Bamba.",
          "location": { "type": "zoneType", "zoneType": "urban" },
          "eventCardId": "vale-exemplo.ponte-bamba"
        },
        {
          "type": "objectives",
          "text": "Vença um combate na cidade.",
          "location": { "type": "zoneType", "zoneType": "urban" },
          "randomEventSuccesses": 0,
          "combatVictories": 1
        },
        {
          "type": "combatEvent",
          "text": "Espante o lobo da zeladora.",
          "location": { "type": "zoneTitle", "title": "Cidade das Lanternas" },
          "combat": {
            "enemies": [
              {
                "name": "Lobo",
                "flavorText": null,
                "count": 1,
                "enemyTypes": ["beast"],
                "creature": "Lobo",
                "enemyCategory": "common",
                "element": null,
                "health": 20,
                "modifiers": {
                  "attack": 6,
                  "defense": 2,
                  "accuracy": 1,
                  "evasion": 1,
                  "celerity": 1,
                  "piercing": 0,
                  "reflection": 0
                },
                "vigor": null,
                "abilities": [],
                "behavior": "aggressive"
              }
            ],
            "goodOutcome": { "text": "", "steps": [] },
            "badOutcome": { "text": "", "steps": [] },
            "noEscape": false,
            "escapeThreshold": null
          }
        }
      ],
      "rewards": [
        {
          "type": "effect",
          "effect": {
            "text": "Ganhe 5 de ouro.",
            "activation": [{ "kind": "gainGold", "amount": 5 }],
            "duration": { "kind": "immediate" },
            "mark": null
          }
        }
      ]
    },
    {
      "slug": "vale",
      "type": "dimension",
      "name": "Vale das Lanternas",
      "flavorText": null,
      "releaseOrder": 1,
      "arrivalZoneTitle": "Cidade das Lanternas",
      "extendedCollectionIds": [],
      "reprintCollectionIds": [],
      "completion": null,
      "effects": [],
      "rewardDecks": [],
      "eventDecks": []
    }
  ]
}
```

### 8.4 Referência de tipos (contrato v1.106)

Notação: `?` = pode ser omitido; `null` = valor explícito; `|` = alternativas; `&` = junta os campos dos dois lados; `Int` = inteiro. Comentários de mín./máx. valem para o número ou o tamanho da lista anterior. As formas `Card` trazem `id` e `collectionId`; para `CardInput`, aplique a conversão da §8.1. Campos da ficha sem chave aqui (Tema, Zona de origem da missão) não entram no JSON.

#### Vocabulário do JSON

```ts
type CardType =
  | 'zone'
  | 'attribute'
  | 'equipment'
  | 'item'
  | 'randomEvent'
  | 'combatEvent'
  | 'zoneQuest'
  | 'dimension'
  | 'mount'

type ReceiveSpace = 'inventory' | 'tcgFolder' | 'mountInventory' | 'mountTcgFolder'

type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'

type ZoneType =
  | 'mountainous'
  | 'forest'
  | 'coastal'
  | 'lacustrine'
  | 'swamp'
  | 'grassland'
  | 'desert'
  | 'volcanic'
  | 'fluvial'
  | 'underground'
  | 'urban'
  | 'rural'
  | 'inhabited'
  | 'fortified'
  | 'religious'
  | 'industrial'

type EquipmentSlot = 'head' | 'torso' | 'legs' | 'feet' | 'cape' | 'weapon' | 'shield' | 'accessory'

type ItemCategory =
  'consumable' | 'material' | 'relic' | 'tool' | 'treasure' | 'document' | 'booster' | 'special'

type Element =
  | 'earth'
  | 'water'
  | 'fire'
  | 'air'
  | 'frost'
  | 'electric'
  | 'organic'
  | 'toxic'
  | 'arcane'
  | 'dark'
  | 'celestial'
  | 'draconic'
  | 'cosmic'
  | 'sonic'
  | 'psychic'
  | 'blood'
  | 'spiritual'

type EnemyType =
  | 'beast'
  | 'humanoid'
  | 'undead'
  | 'spirit'
  | 'demon'
  | 'celestial'
  | 'elemental'
  | 'construct'
  | 'draconic'
  | 'aberration'
  | 'plant'

type EnemyCategory = 'common' | 'elite' | 'boss'

type EnemyBehavior = 'aggressive' | 'defensive' | 'support' | 'hunter'

type PlayerClass =
  | 'warrior'
  | 'mage'
  | 'rogue'
  | 'cleric'
  | 'ranger'
  | 'druid'
  | 'monk'
  | 'bard'
  | 'alchemist'
  | 'artificer'
  | 'warlock'
  | 'sorcerer'

type Attribute =
  | 'strength'
  | 'dexterity'
  | 'endurance'
  | 'intelligence'
  | 'wisdom'
  | 'charisma'
  | 'spirit'
  | 'sanity'
  | 'luck'

type Modifier = 'attack' | 'defense' | 'accuracy' | 'evasion' | 'celerity' | 'piercing' | 'reflection'

type Direction = 'north' | 'east' | 'south' | 'west'

type ZoneAction =
  | 'move'
  | 'recover'
  | 'prepare'
  | 'adjustDeck'
  | 'negotiate'
  | 'abandonQuest'
  | 'artificerWorkshop'
  | 'startEvent'
  | 'scavenge'
  | 'useVault'
  | 'takeQuest'
  | 'continueQuest'
  | 'finishQuest'
  | 'takeTrialQuest'
  | 'completeDimension'
  | 'visitBlacksmith'
  | 'visitMarket'
  | 'trainWithMentor'
  | 'saveRespawnPoint'
```

#### Efeitos, requisitos e resultados

```ts
type EventPhase = 'anticipation' | 'encounter' | 'success' | 'setback'

type Comparison = 'eq' | 'lt' | 'lte' | 'gt' | 'gte'

type ModifierComparison = {
  left: Array<Modifier>
  op: Comparison
  right: Array<Modifier> | null
  value: number | null
}

type Trigger =
  | { kind: 'onEnterThisZone' }
  | { kind: 'onEnterZoneTitle'; zoneTitle: string }
  | {
      kind: 'onEnterZoneFilter'
      zoneTypes: Array<ZoneType>
      excludeZoneTypes: Array<ZoneType>
      locations: Array<string>
      excludeLocations: Array<string>
    }
  | { kind: 'onZoneActionUsed'; action: ZoneAction; times: number; consecutive: boolean }
  | { kind: 'onCombatWon' }
  | { kind: 'onZoneActionSkipped'; action: ZoneAction; zones: number }
  | { kind: 'whileZoneActionCountBelow'; action: ZoneAction; max: number }
  | { kind: 'onQuestCompleted' }
  | { kind: 'onZoneQuestsCompleted' }
  | { kind: 'onQuestCountReached'; count: number; perZone: boolean }
  | { kind: 'onQuestAbandoned' }
  | { kind: 'onEventPhase'; phases: Array<EventPhase>; exclude: boolean }
  | { kind: 'onEnemyDefeated'; count: number; distinct: boolean }
  | { kind: 'onCombatFleeAttempt' }
  | {
      kind: 'onAbilityUsed'
      slots: Array<EquipmentSlot>
      excludeSlots: Array<EquipmentSlot>
      tags: Array<string>
      cardId: string | null
    }
  | {
      kind: 'onResourceEffectActivated'
      source: 'any' | 'inventory' | 'equipment'
      count: number
      distinct: boolean
    }
  | { kind: 'whileResourceActivationCountBelow'; max: number; distinct: boolean }
  | { kind: 'whileInventoryResourceCount'; count: number; op: Comparison; distinct: boolean }
  | {
      kind: 'whileEffectUseCount'
      source: 'any' | 'inventory' | 'equipment'
      slots: Array<EquipmentSlot>
      excludeSlots: Array<EquipmentSlot>
      itemCategories: Array<ItemCategory>
      count: number
      op: Comparison
      distinct: boolean
    }
  | { kind: 'whileClassIs'; classes: Array<PlayerClass>; mode: 'anyOf' | 'allOf' }
  | { kind: 'whileSpecializationOf'; classes: Array<PlayerClass> }
  | { kind: 'whilePrimaryClassCount'; min: number; max: number | null }
  | { kind: 'whileSpecializationCount'; min: number; max: number | null }
  | { kind: 'whileHighestModifier'; modifiers: Array<Modifier> }
  | { kind: 'whileLowestModifier'; modifiers: Array<Modifier> }
  | {
      kind: 'whileModifierComparison'
      left: Array<Modifier>
      op: Comparison
      right: Array<Modifier> | null
      value: number | null
    }
  | {
      kind: 'whileHandAttributeCount'
      attributes: Array<Attribute>
      mode: 'each' | 'any'
      count: number
      op: Comparison
    }
  | { kind: 'whileHandDistinctAttributes'; count: number; op: Comparison }
  | { kind: 'whileHandCount'; count: number; op: Comparison }
  | { kind: 'whileAttributeDiscardCount'; count: number; op: Comparison }
  | { kind: 'whileAttributeDeckCount'; count: number; op: Comparison }
  | { kind: 'whileHealth'; value: number; op: Comparison }
  | { kind: 'whileGold'; value: number; op: Comparison }
  | { kind: 'whileVigorRatio'; percent: number; op: Comparison }
  | { kind: 'onVigorReached'; value: number }
  | { kind: 'whilePeak'; value: number; op: Comparison }
  | { kind: 'onVigorSpent'; amount: number }
  | { kind: 'onPeakLost' }
  | { kind: 'onElementAbilityUsed'; element: Element }
  | { kind: 'onElementalAdvantageHit' }
  | { kind: 'onElementDamageTaken'; element: Element | null }
  | { kind: 'whileUsedAbilitiesSameElement' }
  | { kind: 'onEngageEnemyElement'; element: Element }
  | { kind: 'onEngageEnemyType'; enemyTypes: Array<EnemyType> }
  | { kind: 'onEnemyCategoryDefeated'; category: EnemyCategory }
  | { kind: 'whileEnemyCount'; count: number; op: Comparison }
  | { kind: 'onAttackedByEnemyBehavior'; behavior: EnemyBehavior }
  | { kind: 'whileTargetEnemyType'; enemyTypes: Array<EnemyType> }
  | { kind: 'onElementAbilityDamage'; element: Element }
  | { kind: 'onBasicAttack'; tags: Array<string>; firstOfTurn: boolean }
  | { kind: 'onCombatCycleEnd' }
  | { kind: 'onLifeCostPaid' }
  | { kind: 'whileTargetHealthPercent'; percent: number; op: Comparison }
  | { kind: 'whileFirstStrike' }
  | { kind: 'whileUsingAbility'; forms: Array<'targeted' | 'projectile' | 'area' | 'continuous' | 'channeled' | 'passive'>; elements: Array<Element>; sourceTags: Array<string>; maxHealthPercent: number | null }
  | { kind: 'whileSlotEmpty'; slots: Array<EquipmentSlot> }
  | { kind: 'whileHealthPercent'; percent: number; op: Comparison }
  | { kind: 'whileEquipped'; slots: Array<EquipmentSlot>; tags: Array<string> }

type HandRequirement = {
  requirements: Array<{ attribute: Attribute | 'any'; count: number }>
  excludeAttributes: Array<Attribute>
  constraint: 'none' | 'distinct' | 'same'
  random: boolean
}

type Quantity =
  | number
  | {
      base:
        | 'equipmentInUseCount'
        | 'equipmentInInventoryCount'
        | 'resourcesInInventoryCount'
        | 'relicsAndDocumentsInInventoryCount'
        | 'attributeDiscardCount'
        | 'halfHealth'
        | 'halfGold'
        | 'halfVigor'
        | 'allVigor'
        | 'highestModifier'
        | 'lowestModifier'
        | 'perEnemy'
      multiplier: number
      minimum: number
    }

type EquipmentSelection = {
  slots: Array<EquipmentSlot>
  excludeSlots: Array<EquipmentSlot>
  count: number
  random: boolean
}

type ResourceOffer = {
  requirements: Array<{ resource: string; count: number }>
  constraint: 'none' | 'distinct' | 'same'
  exclude: Array<string>
}

type Cost =
  | { kind: 'consumeSelf' }
  | {
      kind: 'discardFromHand'
      requirements: Array<{ attribute: Attribute | 'any'; count: number }>
      excludeAttributes: Array<Attribute>
      constraint: 'none' | 'distinct' | 'same'
      random: boolean
    }
  | { kind: 'discardHandDownTo'; leave: number; minimum: number }
  | { kind: 'discardWholeHand'; minimum: number }
  | { kind: 'donateLife'; amount: Quantity }
  | { kind: 'payGold'; amount: Quantity }
  | {
      kind: 'abandonEquipment'
      slots: Array<EquipmentSlot>
      excludeSlots: Array<EquipmentSlot>
      count: number
      random: boolean
    }
  | {
      kind: 'offerResources'
      requirements: Array<{ resource: string; count: number }>
      constraint: 'none' | 'distinct' | 'same'
      exclude: Array<string>
    }
  | {
      kind: 'manipulateAttributeCards'
      mode: 'millTop' | 'millBottom' | 'reshuffleDiscard' | 'reshuffleHand' | 'handToTop' | 'handToBottom'
      count: number
      minimum: number | null
    }
  | { kind: 'spendVigor'; amount: Quantity }
  | { kind: 'reducePeak'; amount: number | null; percent: number | null }

type Activation =
  | { kind: 'gainGold'; amount: number }
  | { kind: 'loseGold'; amount: number }
  | { kind: 'heal'; amount: number }
  | { kind: 'loseLife'; amount: number | 'halfHealth' }
  | { kind: 'gainPeak'; amount: number }
  | { kind: 'restoreVigor'; amount: number }
  | { kind: 'restoreVigorInZone'; amount: number } // só com onZoneActionUsed ou onEnterZoneFilter
  | { kind: 'ignoreZoneEntryHarm' }
  | { kind: 'healingBonus'; percent: number }
  | { kind: 'consumableBonus'; tags: string[]; percent: number; modifiers: boolean; allies: boolean }
  | { kind: 'damageConsumableBonus'; percent: number; allEnemies: boolean }
  | { kind: 'refinedEquipmentBonus'; modifier: Modifier; amount: number; slots: EquipmentSlot[]; max: number }
  | { kind: 'rollGold'; minimum: number; amount: number } // só com onCombatWon
  | { kind: 'modifierFlat'; changes: Array<{ modifier: Modifier; amount: number }> }
  | { kind: 'modifierPercent'; changes: Array<{ modifier: Modifier; percent: number }> }
  | { kind: 'zeroModifiers'; modifiers: Array<Modifier> }
  | { kind: 'attributeValueMultiplier'; attribute: Attribute; factor: number }
  | { kind: 'effectDamage'; amount: number }
  | { kind: 'enemyModifierFlat'; changes: Array<{ modifier: Modifier; amount: number }> }
  | { kind: 'gainBaseHealth'; amount: number }
  | { kind: 'drawCards'; count: number }
  | {
      kind: 'discardHandCards'
      requirements: Array<{ attribute: Attribute | 'any'; count: number }>
      excludeAttributes: Array<Attribute>
      constraint: 'none' | 'distinct' | 'same'
      random: boolean
    }
  | { kind: 'returnDiscardToDeckTop'; count: number }
  | { kind: 'millDeck'; count: number; from: 'top' | 'bottom' }
  | {
      kind: 'searchAttribute'
      attribute: Attribute
      count: number
      source: 'deck' | 'discardPile'
      shuffle: boolean
    }
  | { kind: 'handToDeckTop'; count: number }
  | {
      kind: 'nullifyEffects'
      target: 'equipment' | 'item' | 'attributeCard'
      slots: Array<EquipmentSlot>
      itemCategories: Array<ItemCategory>
    }
  | { kind: 'nullifyAbilities'; slots: Array<EquipmentSlot>; tags: Array<string> }
  | { kind: 'keepPeakOnKnockout' }
  | { kind: 'actionPointsOverride'; value: number }
  | { kind: 'actionPointsBonus'; amount: number }
  | { kind: 'moveDistanceBonus'; zones: number }
  | { kind: 'recoverHealPercentOverride'; percent: number }
  | { kind: 'skipEventBackfire' }
  | { kind: 'handLimit'; max: number }
  | { kind: 'fleeTargetOverride'; value: number }
  | { kind: 'fleeTargetModifier'; amount: number | 'minusHandCount' }
  | { kind: 'marketShowcaseModifier'; mode: 'add' | 'set'; value: number }
  | { kind: 'diceChooseResult' }
  | { kind: 'diceResultModifier'; amount: number | 'minusHandCount' }
  | { kind: 'breakEquipment'; slots: Array<EquipmentSlot> }
  | {
      kind: 'abandonOwnEquipment'
      slots: Array<EquipmentSlot>
      excludeSlots: Array<EquipmentSlot>
      count: number
      random: boolean
    }
  | { kind: 'repairEquipment'; target: 'self' | 'allyInZone' }
  | {
      kind: 'offerResourcesAsEffect'
      requirements: Array<{ resource: string; count: number }>
      constraint: 'none' | 'distinct' | 'same'
      exclude: Array<string>
    }
  | { kind: 'changeNextAbilityElement'; element: Element }
  | { kind: 'grantElementToAbility'; element: Element }
  | { kind: 'removeEnemyElement' }
  | { kind: 'ignoreElementalDisadvantage' }
  | { kind: 'elementalAdvantageOverride'; percent: number }
  | { kind: 'invertElementalRelations' }
  | { kind: 'elementResistance'; element: Element }
  | { kind: 'elementImmunity'; element: Element }
  | { kind: 'elementVulnerability'; element: Element }
  | { kind: 'elementVigorCostModifier'; element: Element; percent: number }
  | { kind: 'defeatEnemy' }
  | { kind: 'revealEnemyInfo'; info: Array<'modifiers' | 'abilities' | 'vigor' | 'phases'>; target: 'enemy' | 'allEnemies' }
  | { kind: 'forbidAttackBoost' }
  | { kind: 'combatAuraFlat'; changes: Array<{ modifier: Modifier; amount: number }> }
  | { kind: 'enemyAuraFlat'; changes: Array<{ modifier: Modifier; amount: number }> } // amount ≤ -1
  | { kind: 'abilityVigorCostModifier'; percent: number } // só com whileUsingAbility
  | { kind: 'channelChargeModifier'; amount: number }
  | { kind: 'enemyDebuffBoost'; amount: number; cycles: number }
  | { kind: 'extraAttack'; count: number }
  | { kind: 'skipEnemyTurn'; count: number }
  | { kind: 'swapCombatOrder' }
  | { kind: 'reviveAlly'; healthPercent: number }
  | { kind: 'teleportToRespawn' }
  | { kind: 'moveToZoneOfType'; zoneType: ZoneType | 'sameAsCurrent' }
  | { kind: 'removeDebuffs'; target: 'self' | 'allyInZone' | 'enemy' }
  | { kind: 'removeBuffs'; target: 'self' | 'allyInZone' | 'enemy' }
  | { kind: 'loseMount' }
  | {
      // Bloqueia tipos de pagamento do jogador (ex.: com 'whileInThisZone'). Listas sem repetição; ao menos uma não vazia.
      kind: 'restrictPayment'
      costKinds: Array<Cost['kind'] | 'attributes' | 'actionPoints'>
      attributes: Array<Attribute>
    }

type Duration =
  | { kind: 'immediate' }
  | { kind: 'whileSourceActive' }
  | { kind: 'infinite' }
  | { kind: 'untilThisCardDiscarded' }
  | { kind: 'untilCardDiscarded'; cardId: string }
  | { kind: 'untilHandCount'; count: number; op: Comparison }
  | { kind: 'untilResourcesInLimbo'; count: number }
  | { kind: 'untilEndOfTurn' }
  | { kind: 'untilStartOfNextTurn' }
  | { kind: 'forOwnTurns'; turns: number }
  | { kind: 'untilEndOfNextPlayerTurn' }
  | { kind: 'untilEndOfRound' }
  | { kind: 'forRounds'; rounds: number }
  | { kind: 'untilStartOfNextRound' }
  | { kind: 'whileInThisZone' }
  | { kind: 'untilLeaveZone' }
  | { kind: 'untilEnterZoneType'; zoneTypes: Array<ZoneType> }
  | { kind: 'forZonesPassed'; count: number }
  | { kind: 'untilEventEnd' }
  | { kind: 'forEvents'; count: number }
  | { kind: 'untilEventSuccess' }
  | { kind: 'untilEventFailure' }
  | { kind: 'untilNextCombatEnd' }
  | { kind: 'untilCombatOrTurnEnd' } // só com onZoneActionUsed ou onEnterZoneFilter
  | { kind: 'forCombats'; count: number }
  | { kind: 'untilCombatWon' }
  | { kind: 'untilEventPhaseEnd'; phase: EventPhase }
  | { kind: 'duringEventPhases'; phases: Array<EventPhase> }
  | { kind: 'untilZoneActionUsed'; action: ZoneAction; count: number }
  | { kind: 'forZoneActions'; count: number }
  | { kind: 'untilOwnCombatTurnEnd' }
  | { kind: 'forOwnCombatTurns'; turns: number }
  | { kind: 'forCombatCycles'; cycles: number }
  | { kind: 'untilDamageTaken' }
  | { kind: 'untilAttackMade' }
  | { kind: 'untilAttackMissed' }
  | { kind: 'untilAbilityUsed'; element: Element | null }
  | { kind: 'forAbilitiesUsed'; count: number }
  | { kind: 'whileAbilityActive'; cardId: string }
  | { kind: 'untilOtherResourceEffectActivated' }
  | { kind: 'untilAnyEffectNullified' }
  | { kind: 'whileEffectActive'; cardId: string; effectIndex: number }
  | { kind: 'whileAttributeInHand'; attribute: Attribute; count: number }
  | { kind: 'untilAttributeDiscarded'; attribute: Attribute }
  | { kind: 'untilAttributeInDiscard'; attribute: Attribute; count: number }
  | { kind: 'untilKnockout' }
  | { kind: 'whileHealthThreshold'; value: number; op: Comparison }
  | { kind: 'untilHandEmpty' }
  | { kind: 'untilGoldSpent'; amount: number }
  | { kind: 'whileResourceInInventory'; cardId: string }
  | { kind: 'untilInventoryFull' }
  | { kind: 'untilResourceOffered' }
  | { kind: 'whileHighestModifierIs'; modifiers: Array<Modifier> }
  | { kind: 'untilVigorBelow'; value: number }
  | {
      kind: 'whileModifierComparison'
      left: Array<Modifier>
      op: Comparison
      right: Array<Modifier> | null
      value: number | null
    }
  | { kind: 'whileHasClass'; classes: Array<PlayerClass> }
  | { kind: 'untilSpecializationGained' }
  | { kind: 'whileSinglePrimaryClass' }
  | { kind: 'untilPartyEnd' }
  | { kind: 'untilLeaveDimension' }

type Effect = {
  text: string
  trigger: Trigger | null
  cost: Array<Cost>
  activation: Array<Activation>
  duration: Duration
  mark: 'buff' | 'debuff' | null
}

type ZoneEffect = {
  text: string
  trigger: Trigger | null
  cost: Array<Cost>
  activation: Array<Activation | { kind: 'forbidTrade' }>
  duration: Duration
  polarity: 'positive' | 'negative'
}

type EventOutcome = {
  text: string
  steps: Array<
    | {
        type: 'effect'
        effect: {
          text: string
          activation: Array<Activation>
          duration: Duration
          mark: 'buff' | 'debuff' | null
        }
      }
    | { type: 'drawRewards'; count: Int /* mín 1 */ }
    | { type: 'searchReward'; cardId: string }
    | { cardId: string; copies: Int /* mín 1 */; type: 'grantReward' }
  >
}

type RandomEventRules = {
  requirements: Array<
    { id: string; text: string } & (
      | { specific: Partial<Record<Attribute, Int /* mín 1 */>>; any: Int /* mín 0 */; kind: 'attributes' }
      | { kind: 'minimum'; stat: 'peak' | 'vigor' | Modifier; value: number }
      | {
          kind: 'discardFromHand'
          requirements: Array<{ attribute: Attribute | 'any'; count: number }>
          excludeAttributes: Array<Attribute>
          constraint: 'none' | 'distinct' | 'same'
          random: boolean
        }
      | { kind: 'discardHandDownTo'; leave: number; minimum: number }
      | { kind: 'discardWholeHand'; minimum: number }
      | { kind: 'donateLife'; amount: Quantity }
      | { kind: 'payGold'; amount: Quantity }
      | {
          kind: 'abandonEquipment'
          slots: Array<EquipmentSlot>
          excludeSlots: Array<EquipmentSlot>
          count: number
          random: boolean
        }
      | {
          kind: 'offerResources'
          requirements: Array<{ resource: string; count: number }>
          constraint: 'none' | 'distinct' | 'same'
          exclude: Array<string>
        }
      | {
          kind: 'manipulateAttributeCards'
          mode: 'millTop' | 'millBottom' | 'reshuffleDiscard' | 'reshuffleHand' | 'handToTop' | 'handToBottom'
          count: number
          minimum: number | null
        }
      | { kind: 'spendVigor'; amount: Quantity }
    )
  > /* mín 1 */
  goodOutcome: EventOutcome
  badOutcome: EventOutcome
  escapeThreshold: number | null
}
```

#### Cartas, classes e coleção

```ts
type RuleText = { text: string }

type ExecutableAbility = {
  name: string
  text: string
  id: string /* mínimo 1 caracteres */
  form: 'targeted' | 'projectile' | 'area' | 'continuous' | 'channeled' | 'passive'
  element: Element | null
  cost: Array<Cost>
  power: Int /* mín 0 */ | null
  effects: Array<Effect>
  cooldown: Int /* mín 0 */
  timing: 'combat' | 'outsideCombat' | 'both'
  classRestriction: Array<PlayerClass>
  usesPerTurn: Int
  target: 'self' | 'opponent' | 'ally' | 'allOpponents'
  duration: Duration | null // só em 'continuous': forOwnCombatTurns | forCombatCycles; nas demais, null
  channel: { chargesRequired: Int; releaseForm: 'targeted' | 'projectile' | 'area' } | null
  /** FEAT-42 (`validado`). Pode ser omitido (ausente = `null`). `null` em Passiva e em toda habilidade de inimigo. */
  amplify?: {
    unitCost: Array<Cost> /* 1 a 3; só discardFromHand, donateLife, payGold; em donateLife e payGold, amount é número fixo */
    maxUnits: Int /* 1 a 5 */
    powerPerUnit: Int /* mín 0; > 0 exige power não nulo */
    effectsPerUnit: Array<Effect> /* powerPerUnit > 0 ou ao menos 1 efeito; cada efeito com trigger: null e cost: [] */
    text: string /* Texto obrigatório quando há Amplificar, exibido uma única vez na face. */
  } | null
}

type Ability = ExecutableAbility | { name: string; text: string }

type EnemyAbilityPriority =
  'selfBuff' | 'continuous' | 'selfBuffOrContinuous' | 'supportWoundedAlly' | 'highestPower'

type EnemyAbilityPriorities = Array<EnemyAbilityPriority> /* mín 1 */

type MaterialRequirement = { cardId: string /* mínimo 1 caracteres */; quantity: Int /* mín 1 */ }

type BlacksmithEnchantment =
  | {
      id: string /* mínimo 1 caracteres */
      name: string
      kind: 'element'
      element: Element
      bonusPercent: Int /* mín 1, máx 100 */
      materials: Array<MaterialRequirement>
    }
  | {
      id: string /* mínimo 1 caracteres */
      name: string
      kind: 'effect'
      effects: Array<Effect>
      abilities: Array<Ability>
      materials: Array<MaterialRequirement>
    }

type ModifierValues = {
  attack: Int /* mín 0 */
  defense: Int /* mín 0 */
  accuracy: Int /* mín 0 */
  evasion: Int /* mín 0 */
  celerity: Int /* mín 0 */
  piercing: Int /* mín 0 */
  reflection: Int /* mín 0 */
}

type ZoneCard = {
  type: 'zone'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  title: string
  zoneType: ZoneType
  location: string
  connectionArrows: Int /* mín 1, máx 4 */
  arrowLayout: 'straight' | 'corner' | null /* derivado de arrowSides */
  arrowSides: Array<Direction> /* sem repetir, ordem north, east, south, west; tamanho = connectionArrows; urban = os quatro */
  zoneActions: Array<ZoneAction>
  questDeck?: Array<string>
  effects: Array<ZoneEffect>
  market?: { stock: Array<string>; singles: boolean; mounts?: Array<string> } | null
  blacksmith?: { enchantments: Array<BlacksmithEnchantment> } | null
}

type AttributeCard = {
  type: 'attribute'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  name: string
  flavorText: string | null
  rarity: Rarity
  attributeKind: 'basic' | 'synergy' | 'enhanced'
  attributeArt?: 'standard' | 'exclusive'
  attributes: Array<Attribute> /* mín 1 */
  effects: Array<Effect>
  priceMultiplier?: number /* mín 0.8, máx 1.5 */
}

type EquipmentCard = {
  type: 'equipment'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  name: string
  flavorText: string | null
  rarity: Rarity
  slot: EquipmentSlot
  tags: Array<string>
  modifiers: Array<{ modifier: Modifier; value: number }>
  peakRequirement: number | null
  classRestriction: Array<PlayerClass>
  blocksShield: boolean
  abilities: Array<Ability>
  effects: Array<Effect>
  refinement: { maxLevel: Int /* mín 1, máx 10 */; materials: Array<MaterialRequirement> } | null
  enchantment: {
    slots: Array<{ kind: 'element' | 'effect'; minRefinement: Int /* mín 0, máx 10 */ }> /* mín 1 */
  } | null
  priceMultiplier: number /* mín 0.8, máx 1.5 */
  scavengeTool: string | null
}

type ItemCard = {
  type: 'item'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  name: string
  flavorText: string | null
  rarity: Rarity
  completionItem?: boolean
  itemCategory: ItemCategory
  tags: Array<string>
  effects: Array<Effect>
  toolKind: string | null
  scavengeZoneTypes: Array<ZoneType>
  scavengeTool: string | null
  priceMultiplier?: number /* mín 0.8, máx 1.5 */
  stockPrice?: Int /* mín 1 */ | null
  stockQuantity?: Int /* mín 1 */
  boosterCollectionId?: string | null
  recipe?: {
    equipmentId: string /* mínimo 1 caracteres */
    materials: Array<MaterialRequirement>
    gold: Int /* mín 0 */
    consumed: boolean
  } | null
}

type ExecutableRandomEventCard = {
  type: 'randomEvent'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  title: string
  flavorText: string | null
  noEscape: boolean
} & RandomEventRules

type RandomEventCard =
  | ExecutableRandomEventCard
  | {
      type: 'randomEvent'
      id: string
      collectionId: string
      artAssetId?: string | null
      imageUrl?: string | null
      title: string
      flavorText: string | null
      requirements: Array<RuleText> /* mín 1 */
      goodOutcome: RuleText
      badOutcome: RuleText
      noEscape: boolean
      escapeThreshold?: never
    }

type Enemy = {
  name: string
  flavorText: string | null
  count: Int /* mín 1 */
  enemyTypes: Array<EnemyType> /* mín 1 */
  creature: string
  enemyCategory: EnemyCategory
  element: Element | null
  health: Int /* mín 1 */
  modifiers: ModifierValues
  vigor: number | null
  abilities: Array<Ability>
  behavior: EnemyBehavior
  combatRules?: {
    abilityUsesPerTurn?: Int
    abilityPriority?: EnemyAbilityPriorities
    preferredAbilityIds?: Array<string>
  }
}

type CombatEventCard = {
  type: 'combatEvent'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  title: string
  flavorText: string | null
  enemies: Array<Enemy> /* mín 1 */
  goodOutcome: EventOutcome | { text: string } /* text "" e steps [] = sem coisa boa */
  badOutcome: EventOutcome | { text: string } /* text "" e steps [] = sem coisa ruim */
  escapeThreshold?: Int /* mín 0, máx 20 */ | null
  noEscape: boolean
}

type FinalBoss = {
  enemies: Array<Enemy> /* mín 1 */
  escapeThreshold?: Int /* mín 0, máx 20 */ | null
  title: string
  flavorText: string | null
  noEscape: boolean
}

type DimensionCompletion = {
  zoneTitle: string
  requirement: Array<{ cardId: string; count: Int /* mín 1 */; hint?: string | null /* máx 200 */ }> /* mín 1 */
  grandPrize: { cards: Array<{ cardId: string; copies: Int /* mín 1 */ }>; gold: Int /* mín 0 */ }
  finalBoss: FinalBoss | null
}

type DimensionCard = {
  type: 'dimension'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  name: string
  flavorText: string | null
  releaseOrder: Int /* mín 1 */
  extendedCollectionIds?: Array<string>
  reprintCollectionIds?: Array<string>
  completion?: DimensionCompletion | null
  arrivalZoneTitle: string | null
  effects: Array<ZoneEffect>
  rewardDecks: Array<{
    zoneType: ZoneType
    cards: Array<{ cardId: string; copies: Int /* mín 1 */ }> /* mín 1 */
  }>
  eventDecks?: Array<{
    zoneType: ZoneType
    cards: Array<{ cardId: string; copies: Int /* mín 1 */ }> /* mín 1 */
  }>
}

type ZoneQuestCard = {
  type: 'zoneQuest'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  title: string
  summary: string
  stages: Array<
    | {
        location:
          | { type: 'zoneType'; zoneType: ZoneType }
          | { type: 'zoneTitle'; title: string /* mínimo 1 caracteres */ }
        text: string
        type: 'interaction'
      }
    | {
        location:
          | { type: 'zoneType'; zoneType: ZoneType }
          | { type: 'zoneTitle'; title: string /* mínimo 1 caracteres */ }
        text: string
        type: 'objectives'
        randomEventSuccesses: Int /* mín 0 */
        combatVictories: Int /* mín 0 */
      }
    | {
        location:
          | { type: 'zoneType'; zoneType: ZoneType }
          | { type: 'zoneTitle'; title: string /* mínimo 1 caracteres */ }
        text: string
        type: 'randomEvent'
        eventCardId: string
      }
    | {
        location:
          | { type: 'zoneType'; zoneType: ZoneType }
          | { type: 'zoneTitle'; title: string /* mínimo 1 caracteres */ }
        text: string
        type: 'combatEvent'
        combat: {
          enemies: Array<Enemy> /* mín 1 */
          goodOutcome: EventOutcome | { text: string }
          badOutcome: EventOutcome | { text: string }
          noEscape: boolean
          escapeThreshold?: Int /* mín 0, máx 20 */ | null
        }
      }
  > /* mín 1 */
  rewards: Array<
    | {
        type: 'effect'
        effect: {
          text: string
          activation: Array<Activation>
          duration: Duration
          mark: 'buff' | 'debuff' | null
        }
      }
    | { type: 'drawRewards'; count: Int /* mín 1 */ }
    | { type: 'searchReward'; cardId: string }
    | { cardId: string; copies: Int /* mín 1 */; type: 'grantReward' }
  >
}

type MountCard = {
  type: 'mount'
  id: string
  collectionId: string
  artAssetId?: string | null
  imageUrl?: string | null
  name: string
  flavorText: string | null
  rarity: Rarity
  mountTypes: Array<EnemyType> /* mín 1 */
  creature: string
  effects: Array<Effect>
  abilities: Array<Ability>
}

type Card =
  | ZoneCard
  | AttributeCard
  | EquipmentCard
  | ItemCard
  | RandomEventCard
  | CombatEventCard
  | DimensionCard
  | ZoneQuestCard
  | MountCard

type ClassDefinition = {
  specializations?: Array<{
    id: string
    name: string
    additionalAttributes: Array<Attribute> /* máx 2 */
    reinforcedAttributes: Array<Attribute>
    effects: Array<Effect>
    description: string | null
    flavorText: string | null
  }>
  playerClass: PlayerClass
  collectionId: string
  name: string
  description: string | null // pt-BR, até 600 caracteres
  flavorText: string | null
  attributeAffinity: Record<Attribute, 'essential' | 'high' | 'medium' | 'low'> // 'essential' só nos essenciais
  artAssetId: string | null
  imageUrl: string | null
  essentialAttributes: Array<Attribute> /* mín 1, máx 2 */
  baseModifiers: ModifierValues
  starterDeck: Array<{ cardId: string; copies: Int /* mín 1 */ }>
}

type ContentStatus = 'draft' | 'published'

type EditorCard = { status: ContentStatus; card: Card }

type EditorClass = { status: ContentStatus; classDefinition: ClassDefinition }

type AssetFile = { id: string; contentType: 'image/png' | 'image/jpeg' | 'image/webp'; base64: string }

type CollectionExport = {
  formatVersion: 1 | 2
  collection: { id: string; name: string; description: string; coverAssetId?: string | null }
  cards: Array<EditorCard>
  classes?: Array<EditorClass>
  assets?: Array<AssetFile>
}
```

---

## 9. Exemplo de ficha completa

**Pedido:** "Equipamento: uma espada rúnica de fogo, rara." Junto veio o dossiê mínimo abaixo (num pedido real, o dossiê completo da §2.1).

**Dossiê mínimo (exemplo):**

| Campo | Valor |
|---|---|
| Tema em uma frase | Vale vulcânico onde forjas antigas ainda ardem sob templos de basalto |
| Povos e facções | Ferreiros do Basalto (aventais de couro, braços cobertos de fuligem) |
| Fio da história | "a Forja Adormecida", que só reacende com runas de fogo |
| Frase de tema | `volcanic valley, black basalt temples, glowing forges, ember-red and ash-grey palette, smoky orange light` |
| Zona planejada | Templo da Forja (Religiosa) · frase de zona `basalt temple interior, stone altar, cracked floor with glowing lava seams` |

Imagem pendente

| Campo | Valor |
|---|---|
| Tipo de carta | Equipamento |
| Âncora | Templo da Forja · Ferreiros do Basalto · a Forja Adormecida |
| Nome | Espada Rúnica (sugerido) |
| Flavor text | Os Ferreiros do Basalto gravaram nela a última runa da Forja Adormecida. (sugerido) |
| Categoria | Arma |
| Tipos | Espada, Rúnica (sugerido) |
| Raridade | Rara |
| Modificadores | +12 Ataque, +5 Precisão (sugerido) |
| Requisito de Pico | Pico 30 (sugerido) |
| Restrição de classe | — |
| Bloqueia escudo | Não (sugerido) |
| Habilidades | Corte Flamejante — Direcionada, Fogo, 20 Vigor, Poder +40, recarga 1, em combate. Texto: "O oponente alvo recebe um ataque de Fogo (Ataque + Poder 40)." Campo `amplify.text` — “Amplificar: Você pode descartar até 3 cartas de Força para ganhar +6 de Poder por carta neste uso.” (sugerido) |
| Efeitos | — |
| Refino | Refinável, máx. +10; 1 minério de ferro + 1 gema bruta por tentativa (sugerido) |
| Encantamentos | 1 elemental a partir de +3 (sugerido) |
| Ajuste de preço | ×1,2 (sugerido) |
| Ferramenta de coleta | — |

Prompt usado:

```text
Low-angle close-up of a rune-engraved longsword resting on a stone altar inside a basalt temple, a faint orange glow spilling from abstract grooves onto the cracked floor, basalt temple interior, stone altar, cracked floor with glowing lava seams, volcanic valley, black basalt temples, glowing forges, ember-red and ash-grey palette, smoky orange light. Centered subject, simple lower third, 2:3 portrait.
STYLE (mandatory, overrides any theme or reference): a real screenshot from an original Sony PlayStation 1 (PS1/PSX) 3D game, around 1997–1999, running on original hardware.
- Models: extremely low-poly; angular, faceted silhouettes; simple blocky shapes; stiff, primitive characters with few polygons.
- Textures: tiny, blurry, pixelated, crude hand-painted textures; muddy colors; warped affine texture mapping; slight vertex jitter.
- Lighting: simple flat vertex lighting, little shading, basic diffuse materials, hard simple shadows, low color depth with light dithering.
- Image: low internal resolution (about 320x240 look), visible pixels, jagged aliased edges, short draw distance, distance fog when fitting.
- Mood: nostalgic, slightly eerie, imperfect, surreal when fitting.
- NEVER: photorealism, high-poly models, smooth or detailed textures, PBR, ray tracing, cinematic CGI, Unreal Engine look, modern game graphics, anti-aliasing, depth of field, bloom, heavy post-processing, painterly illustration, anime or cartoon 2D drawing, vector art.
- NO card frame, border, UI, HUD, text, letters, numbers, subtitles, icons, logo or watermark.
```
