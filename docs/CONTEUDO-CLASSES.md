# Misadventures — Textos padrão das classes e especializações

> **Versão:** 1.0 · **Data:** 2026-12-21 · **Arquivo compartilhado** (frontend e backend), como o CONTRATO.
>
> Conteúdo de fábrica da coleção `base` (CONTRATO, Aditivo FEAT-39 "Conteúdo padrão das classes", v1.125). Atributos adicionais e reforçados vêm do README 8.6. Os textos partem dos conceitos do README 8.7 e 8.8. São **apresentação**: não criam regra e não têm números, porque os valores são configuráveis. Os exemplos são ilustrativos. Textos escritos pelo agente do frontend a pedido do autor (D-160). O autor continua podendo editá-los no Editor.
>
> Formato: `description` da classe; depois, para cada especialização, `id` · nome · adicionais · reforçados e a `description`. `flavorText`, `strengths` e `weaknesses` ficam como estão (`null` e `[]`).

## Guerreiro (`warrior`)

**description:** Linha de frente do grupo. O Guerreiro recebe menos dano e usa armas Pesadas sem as desvantagens delas. Com isso, pode pôr no deck as cartas de Força e Resistência que os outros não aguentam carregar. Ex.: com um martelo de guerra, ele bate forte sem perder Precisão e segura o inimigo enquanto os aliados se preparam.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `knight` | Cavaleiro | wisdom | endurance |
| `barbarian` | Bárbaro | spirit | strength, endurance |
| `swordsman` | Espadachim | dexterity | strength |
| `gladiator` | Gladiador | charisma | strength, endurance |

- **knight:** Escudo do grupo. O Cavaleiro dá Defesa extra a si e aos aliados no mesmo combate, então rende mais quando o grupo luta junto. Ex.: numa luta contra várias criaturas, ele segura os golpes enquanto o Mago prepara uma habilidade.
- **barbarian:** Quanto mais ferido, mais forte. O Ataque do Bárbaro cresce conforme a vida dele cai, e isso premia arriscar. Ex.: com pouca vida, ele troca a fuga pelo golpe que pode encerrar o combate.
- **swordsman:** Técnica com espadas. O Espadachim compra cartas extras ao atacar com espada e ganha Precisão com ela, mantendo a mão cheia para o próximo golpe. Ex.: cada ataque de espada repõe as cartas que ele gastou.
- **gladiator:** Fica mais perigoso a cada ciclo. O Gladiador acumula Ataque ao longo do combate, então aguentar o começo compensa nas lutas longas. Ex.: contra um chefe resistente, os golpes do fim do combate batem bem mais que os primeiros.

## Mago (`mage`)

**description:** A força do Mago está nas habilidades: elas são mais fortes e custam menos Vigor que as das outras classes. Em troca, ele tem pouca defesa e depende de ficar fora do alcance dos inimigos. Ex.: ele guarda Vigor para usar a mesma habilidade várias vezes no combate, em vez de atacar com a arma.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `necromancer` | Necromante | sanity | intelligence, spirit |
| `illusionist` | Ilusionista | charisma | intelligence |
| `summoner` | Invocador | charisma | intelligence, spirit |
| `elementalist` | Elementalista | wisdom | intelligence, spirit |

- **necromancer:** A morte alimenta a magia. O Necromante restaura Vigor ao derrotar inimigos e ganha bônus contra Mortos-vivos. Ex.: derrubar o primeiro inimigo de um grupo devolve o Vigor para a próxima habilidade.
- **illusionist:** Engana em vez de enfrentar. O Ilusionista reduz a Precisão dos inimigos e facilita a fuga, então erra menos quem está do lado dele. Ex.: diante de um inimigo forte demais, ele embaralha a visão do inimigo e o grupo escapa.
- **summoner:** Invocações mais rápidas. As habilidades Canalizadas do Invocador precisam de uma carga a menos, e ele chega antes ao efeito delas. Ex.: uma criatura que levaria várias rodadas para chegar entra na luta um ciclo mais cedo.
- **elementalist:** Explora fraquezas. A vantagem elemental dá ao Elementalista um bônus maior que o normal, então escolher o elemento certo vale mais. Ex.: contra uma criatura fraca contra Água, a habilidade de Água dele causa bem mais dano.

## Ladino (`rogue`)

**description:** O Ladino controla o próprio deck: olha e reordena as cartas do topo, compra cartas extras e foge com mais facilidade. É a classe que menos depende da sorte na compra. Ex.: antes de um teste, ele põe no topo a carta de Destreza de que vai precisar.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `thief` | Ladrão | intelligence | dexterity |
| `assassin` | Assassino | intelligence, luck | dexterity |
| `spy` | Espião | charisma | dexterity |
| `trickster` | Trapaceiro | charisma, luck | dexterity |

- **thief:** Lucra com cada oportunidade. O Ladrão ganha descontos no mercado e tem chance de recompensa extra ao vencer combates. Ex.: depois de uma vitória, ele pode sair com uma carta a mais que os aliados.
- **assassin:** Tudo no primeiro golpe. O Assassino causa dano extra no primeiro ataque do combate se agir antes do alvo, então Celeridade e iniciativa contam muito. Ex.: agindo primeiro, ele derruba um inimigo frágil antes que o inimigo ataque.
- **spy:** Sabe o que vem pela frente. Na antecipação, o Espião olha a carta do topo do deck de eventos e decide se a manda para o fundo. Ex.: ao ver um combate perigoso no topo, ele o empurra para o fundo e o grupo entra num evento mais tranquilo.
- **trickster:** Escolhe a própria sorte. Algumas vezes, o Trapaceiro rola o D20 duas vezes e fica com o resultado que quiser. Ex.: num teste decisivo, ele joga de novo o resultado ruim e aproveita o melhor.

## Clérigo (`cleric`)

**description:** O Clérigo cura e remove debuffs de si e dos aliados na mesma zona, mantendo o grupo de pé por mais tempo. Aguenta bem os golpes, mas não causa muito dano. Ex.: depois de um combate duro, ele cura o aliado mais ferido e tira o veneno que ficou.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `priest` | Sacerdote | charisma | wisdom, spirit |
| `exorcist` | Exorcista | sanity | spirit |
| `inquisitor` | Inquisidor | intelligence | wisdom, spirit |
| `oracle` | Oráculo | sanity | wisdom, spirit |

- **priest:** O curandeiro do grupo. O Sacerdote tem curas mais fortes, em si e nos aliados da mesma zona. Ex.: uma única cura dele devolve ao Guerreiro boa parte da vida perdida.
- **exorcist:** Caçador do sobrenatural. O Exorcista causa dano extra contra Espíritos, Demônios e Mortos-vivos. Ex.: numa cripta cheia de Mortos-vivos, ele passa a ser quem mais causa dano no grupo.
- **inquisitor:** Desfaz o que o inimigo prepara. O Inquisidor anula efeitos e buffs dos inimigos. Ex.: quando um inimigo se fortalece para o próximo golpe, ele tira esse fortalecimento antes do ataque.
- **oracle:** Vê a mão antes de comprá-la. O Oráculo olha e reordena as cartas do topo do próprio deck de atributos. Ex.: ao planejar a próxima habilidade, ele organiza o topo para comprar os atributos certos.

## Patrulheiro (`ranger`)

**description:** O Patrulheiro se move bem pelo mapa e ataca à distância com Projétil, então acerta sem ficar no alcance do inimigo. Ex.: ele atravessa o mapa mais rápido para chegar a uma missão e, no combate, atira de longe enquanto o Guerreiro segura a frente.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `hunter` | Caçador | endurance | dexterity, wisdom |
| `archer` | Arqueiro | strength | dexterity |
| `explorer` | Explorador | endurance | wisdom |
| `tracker` | Rastreador | intelligence | wisdom, dexterity |

- **hunter:** Persegue a presa até o fim. O Caçador ganha bônus contra Feras e contra inimigos com pouca vida, e é quem termina as lutas. Ex.: um lobo ferido que tenta escapar cai com o próximo disparo dele.
- **archer:** Maestria com o arco. As habilidades de Projétil do Arqueiro são mais fortes e gastam menos munição. Ex.: com a mesma aljava, ele dispara mais vezes e com mais força que outro Patrulheiro.
- **explorer:** Nenhum terreno o assusta. O Explorador ignora os efeitos negativos de "ao entrar nesta zona". Ex.: ele atravessa um pântano que envenena quem entra sem sofrer nada.
- **tracker:** Chega pronto para a luta. O Rastreador ganha Precisão e Celeridade no primeiro combate depois de se mover na vez. Ex.: ele segue o rastro até a zona do inimigo e já entra no combate agindo antes e errando menos.

## Druida (`druid`)

**description:** A força do Druida vem do lugar onde ele está: ele ganha bônus conforme o tipo de zona. Escolher onde lutar faz parte do jogo dele. Ex.: numa zona Florestal ele rende mais, enquanto numa Urbana fica perto do básico.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `shapeshifter` | Metamorfo | dexterity | endurance |
| `guardian` | Guardião | spirit | wisdom, endurance |
| `shaman` | Xamã | sanity | wisdom |
| `naturalist` | Naturalista | intelligence | wisdom |

- **shapeshifter:** Muda de forma com o terreno. O Metamorfo ganha uma "forma" conforme o tipo de zona, cada uma com um bônus diferente. Ex.: na Florestal ele fica mais esquivo; na Montanhosa, mais resistente.
- **guardian:** Protege a natureza e quem está nela. O Guardião dá Defesa extra a si e aos aliados em zonas que não sejam Urbanas, Fortificadas ou Industriais. Ex.: numa trilha na floresta, o grupo todo aguenta mais os golpes.
- **shaman:** Recarrega nos lugares certos. O Xamã restaura Vigor ao entrar em zonas Religiosas e em outros tipos listados no efeito, e tem bônus em habilidades Espirituais. Ex.: passar por um templo antes do combate o deixa com Vigor para as habilidades.
- **naturalist:** Conhece cada erva e cada trilha. O Naturalista vasculha com mais eficiência, e os consumíveis de ervas ficam mais fortes nas mãos dele. Ex.: ao vasculhar uma zona, ele acha mais coisas, e as poções de ervas dele curam mais.

## Monge (`monk`)

**description:** O Monge ataca várias vezes e age rápido (Celeridade), e luta bem mesmo sem arma. Ele depende pouco de equipamento. Ex.: sem arma nenhuma, ele encadeia golpes e age antes da maioria dos inimigos.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `martial-master` | Mestre Marcial | strength | dexterity, spirit |
| `ascetic` | Asceta | endurance | spirit |
| `shadow-master` | Mestre das Sombras | luck | dexterity |
| `elemental-fist` | Punho Elemental | wisdom | spirit, dexterity |

- **martial-master:** O corpo é a arma. O Mestre Marcial ganha Ataque extra quando luta sem arma. Ex.: com as mãos livres, ele bate mais forte que muitos guerreiros armados.
- **ascetic:** Força na falta. O Asceta ganha bônus quando está com a mão vazia ou o inventário quase vazio. Ex.: depois de gastar todas as cartas da mão num ataque, ele fica ainda mais forte para o próximo.
- **shadow-master:** Ninguém o acerta. O Mestre das Sombras ganha Esquiva extra e foge com mais facilidade. Ex.: cercado, ele desvia dos golpes e sai do combate quando quiser.
- **elemental-fist:** Golpes carregados de elemento. As habilidades elementais de manoplas e garras custam menos e causam mais dano com ele. Ex.: com uma manopla de Fogo, ele usa a habilidade da arma mais vezes e com mais força.

## Bardo (`bard`)

**description:** O Bardo é suporte: dá buffs aos aliados e consegue descontos no mercado e vantagens nas negociações. Sozinho é fraco, mas em grupo ajuda todo mundo. Ex.: antes do combate, ele fortalece os aliados e depois negocia um preço melhor na loja da cidade.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `minstrel` | Menestrel | dexterity | charisma |
| `troubadour` | Trovador | wisdom | charisma |
| `diplomat` | Diplomata | intelligence | charisma |
| `artist` | Artista | luck | charisma |

- **minstrel:** A música que move o grupo. O Menestrel dá buffs de Ataque e Celeridade aos aliados no combate. Ex.: com uma canção dele, o Guerreiro age antes do inimigo e bate mais forte.
- **troubadour:** Histórias que restauram. Quando o Trovador usa Recuperar, os aliados na mesma zona também restauram Vigor. Ex.: quando ele usa Recuperar, o grupo inteiro na zona também recupera Vigor.
- **diplomat:** Resolve com conversa. O Diplomata ganha descontos no mercado e vantagens na negociação, e paga alguns requisitos de evento com Carisma. Ex.: um guarda que exigiria força para passar o deixa seguir depois de uma boa conversa.
- **artist:** Inspiração imprevisível. O Artista rola um D20 e recebe um bônus forte, que varia a cada vez. Ex.: num combate difícil, a rolagem pode dar a ele o impulso de que o grupo precisava.

## Alquimista (`alchemist`)

**description:** O Alquimista tira mais de cada consumível e cria consumíveis a partir de materiais. A força dele vem do que leva no inventário. Ex.: com as ervas e os minérios que juntou pelo caminho, ele prepara as poções que o grupo vai usar no combate.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `transmuter` | Transmutador | spirit | intelligence |
| `toxicologist` | Toxicologista | endurance | intelligence |
| `bomber` | Bombardeiro | dexterity | intelligence |
| `pharmacist` | Farmacêutico | wisdom | intelligence |

- **transmuter:** Transforma o que tem no que precisa. O Transmutador converte materiais em outros materiais. Ex.: sem o minério que a receita pede, ele transforma os peixes que pegou no material que falta.
- **toxicologist:** Dano que continua. O Toxicologista envenena os inimigos, que continuam perdendo vida ao longo do combate. Ex.: ele envenena o chefe no começo e deixa o veneno trabalhar enquanto se defende.
- **bomber:** Explosões para todo lado. Os consumíveis de dano em Área (bombas) do Bombardeiro são mais fortes. Ex.: contra um bando de criaturas, uma bomba dele atinge todas de uma vez.
- **pharmacist:** Remédio para o grupo. As poções do Farmacêutico curam mais e podem ser usadas nos aliados. Ex.: ele usa uma poção no Guerreiro quase caído sem que o Guerreiro gaste a própria vez.

## Artífice (`artificer`)

**description:** O Artífice repara, refina e cria equipamentos fora do ferreiro, para si e para os aliados na mesma zona (Oficina do Artífice). A força dele vem dos equipamentos. Ex.: no meio da floresta, ele conserta a espada quebrada do Guerreiro sem precisar voltar à cidade.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `gadgeteer` | Engenhoqueiro | wisdom | dexterity |
| `inventor` | Inventor | luck | intelligence |
| `builder` | Construtor | strength | intelligence |
| `arcane-smith` | Ferreiro Arcano | spirit | intelligence |

- **gadgeteer:** Faz tudo durar. As ferramentas do Engenhoqueiro duram mais, com mais usos antes de quebrar. Ex.: a mesma picareta aguenta mais idas à mina com ele.
- **inventor:** Cria com pouco. O Inventor gasta menos materiais para criar. Ex.: com os materiais de um equipamento, ele quase consegue fazer dois.
- **builder:** Armaduras mais sólidas. O Construtor ganha Defesa extra em armaduras e escudos refinados. Ex.: um escudo que ele refinou protege mais que o mesmo escudo refinado por outro.
- **arcane-smith:** Magia além do limite. O Ferreiro Arcano põe um encantamento a mais que o limite, só nos próprios equipamentos. Ex.: a armadura dele carrega um encantamento que a de mais ninguém teria espaço para levar.

## Bruxo (`warlock`)

**description:** O Bruxo paga custos com vida ou com Sanidade (descartando cartas de Sanidade no lugar de Vigor) e lança maldições nos inimigos. Ele troca segurança por poder. Ex.: sem Vigor para uma habilidade, ele paga com a própria vida e amaldiçoa o inimigo do mesmo jeito.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `demonologist` | Demonologista | endurance | spirit |
| `occultist` | Ocultista | intelligence | sanity |
| `pact-bearer` | Pactário | charisma | spirit |
| `abyssalist` | Abissalista | wisdom | spirit, sanity |

- **demonologist:** O sangue paga e fortalece. O Demonologista ganha Ataque quando paga custos com vida. Ex.: cada habilidade paga com vida deixa o próximo golpe dele mais forte.
- **occultist:** Maldições que pesam. As maldições (debuffs nos inimigos) do Ocultista são mais fortes e duram mais. Ex.: uma maldição dele enfraquece o inimigo até quase o fim do combate.
- **pact-bearer:** Poder agora, conta depois. O Pactário recebe um bônus grande na hora, com um custo cobrado mais tarde em vida ou Pico. Ex.: ele aceita o pacto para vencer o chefe agora e paga o preço quando o perigo passar.
- **abyssalist:** A loucura como recurso. O Abissalista usa cartas de Sanidade no lugar de qualquer atributo em custos e tem bônus em habilidades Cósmicas. Ex.: sem a carta de Inteligência que a habilidade pede, ele paga com Sanidade.

## Feiticeiro (`sorcerer`)

**description:** O Feiticeiro converte cartas de atributo em efeitos e fortalece as habilidades elementais dos equipamentos. Não tem elemento próprio: o elemento vem das habilidades, e o ataque básico dele é sem elemento. Causa muito dano, mas é frágil. Ex.: com um cajado Elétrico, ele transforma cartas da mão em habilidades elétricas mais fortes.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `draconic` | Dracônico | endurance | spirit |
| `elemental` | Elemental | wisdom | spirit |
| `celestial` | Celestial | wisdom | spirit, charisma |
| `fiendish` | Trevoso | sanity | spirit |

- **draconic:** Herança de dragão. Com a trava cumprida, o Dracônico ganha mais vida base, e as habilidades Dracônicas dele são mais fortes. Ex.: mais resistente que outros Feiticeiros, ele aguenta ficar mais perto da luta.
- **elemental:** Muda o elemento quando precisa. Uma vez por combate, o Elemental troca o elemento de uma habilidade. Ex.: com uma habilidade de Fogo contra um inimigo que resiste a Fogo, ele a converte num elemento que o inimigo não resiste.
- **celestial:** Dano que cura. As habilidades Celestiais do Celestial curam um pouco quando causam dano. Ex.: cada ataque celestial devolve a ele parte da vida que perdeu.
- **fiendish:** Mais perigoso quando ferido. Com pouca vida, o Trevoso causa mais dano com habilidades Obscuras. Ex.: quase caído, ele usa uma habilidade Obscura que pode virar o combate.
