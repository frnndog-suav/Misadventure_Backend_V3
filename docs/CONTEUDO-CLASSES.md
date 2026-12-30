# Misadventures — Textos padrão das classes e especializações

> **Versão:** 1.10 · **Data:** 2026-12-30 · **Arquivo compartilhado** (frontend e backend), como o CONTRATO.
>
> Conteúdo de fábrica da coleção `base` (CONTRATO, Aditivo FEAT-39 "Conteúdo padrão das classes", v1.125). Atributos adicionais e reforçados vêm do README 8.6. Os textos partem dos conceitos do README 8.7 e 8.8. São **apresentação**: não criam regra. São curtos e diretos, sem exemplos. A `description` da classe não tem números, porque os modificadores são configuráveis. A da especialização com efeito em funcionamento traz os números dele, que ficam no próprio efeito (README B.39). Textos aprovados pelo autor em 2026-12-29 (D-191) e, os do Guerreiro e os dos lotes 2 a 6 da FEAT-60, com números, em 2026-12-30. O autor continua podendo editá-los no Editor.
>
> **Especializações:** o texto só entra no jogo quando o efeito dela funcionar. Até lá, a `description` publicada é `null` (CONTRATO, Aditivo FEAT-39 "Travas e textos diretos das classes", v1.183). Os textos sem números das demais são provisórios: cada lote da FEAT-60 traz os definitivos.
>
> Formato: `description` da classe; depois, para cada especialização, `id` · nome · adicionais · reforçados e a `description`. `flavorText`, `strengths` e `weaknesses` ficam como estão (`null` e `[]`).

## Guerreiro (`warrior`)

**description:** Tem a maior Defesa e um dos maiores Ataques, mas é a classe mais lenta.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `knight` | Cavaleiro | wisdom | endurance |
| `barbarian` | Bárbaro | spirit | strength, endurance |
| `swordsman` | Espadachim | dexterity | strength |
| `gladiator` | Gladiador | charisma | strength, endurance |

- **knight:** Em combate, você e seus aliados ganham +2 de Defesa.
- **barbarian:** Com metade da vida ou menos, ganhe +3 de Ataque. Com um quarto ou menos, o bônus passa a ser +5.
- **swordsman:** Com uma espada em uso, ganhe +10 de Precisão. No seu primeiro ataque de cada turno, compre 1 carta de atributo, até 2 por combate.
- **gladiator:** Em combate, ganhe +1 de Ataque ao fim de cada ciclo, até +4.

## Mago (`mage`)

**description:** Tem a maior Perfuração e boa Precisão, mas o Ataque e a Defesa são baixos.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `necromancer` | Necromante | sanity | intelligence, spirit |
| `illusionist` | Ilusionista | charisma | intelligence |
| `summoner` | Invocador | charisma | intelligence, spirit |
| `elementalist` | Elementalista | wisdom | intelligence, spirit |

- **necromancer:** Ao derrotar inimigos, restaure 5 de Vigor. Contra Mortos-vivos, ganhe +3 de Ataque.
- **illusionist:** Em combate, os inimigos perdem 4 de Precisão. O valor para fugir diminui em 3.
- **summoner:** Suas habilidades Canalizadas pedem 1 carga a menos, no mínimo 1.
- **elementalist:** Sua vantagem elemental dá +50% de dano em vez de +25%.

## Ladino (`rogue`)

**description:** É uma das classes mais rápidas e desvia bem, mas aguenta poucos golpes.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `thief` | Ladrão | intelligence | dexterity |
| `assassin` | Assassino | intelligence, luck | dexterity |
| `spy` | Espião | charisma | dexterity |
| `trickster` | Trapaceiro | charisma, luck | dexterity |

- **thief:** Pague 15% menos no mercado. Ao vencer um combate, role um D20: com 15 ou mais, ganhe 10 de ouro.
- **assassin:** No seu primeiro ataque do combate, se o alvo ainda não agiu, ganhe +8 de Ataque.
- **spy:** Uma vez por vez, na antecipação, veja a próxima carta de evento e decida se a manda para o fundo.
- **trickster:** Uma vez por vez, em fuga, evento ou ferreiro, role dois D20 e escolha um.

## Clérigo (`cleric`)

**description:** Tem boa Defesa e devolve parte do dano, mas ataca fraco e é um pouco lento.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `priest` | Sacerdote | charisma | wisdom, spirit |
| `exorcist` | Exorcista | sanity | spirit |
| `inquisitor` | Inquisidor | intelligence | wisdom, spirit |
| `oracle` | Oráculo | sanity | wisdom, spirit |

- **priest:** Suas curas são 30% mais fortes. Recuperar não conta.
- **exorcist:** Contra Espíritos, Demônios e Mortos-vivos, ganhe +4 de Ataque.
- **inquisitor:** Uma vez por combate, remova os bônus de um inimigo e impeça suas habilidades por 1 ciclo.
- **oracle:** Uma vez por vez, veja as 3 cartas do topo do seu deck de atributos e reordene-as.

## Patrulheiro (`ranger`)

**description:** É a classe que menos erra ataques, mas tem pouca Defesa.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `hunter` | Caçador | endurance | dexterity, wisdom |
| `archer` | Arqueiro | strength | dexterity |
| `explorer` | Explorador | endurance | wisdom |
| `tracker` | Rastreador | intelligence | wisdom, dexterity |

- **hunter:** Contra Feras, ganhe +3 de Ataque. Contra inimigos com metade da vida ou menos, ganhe +2 de Ataque.
- **archer:** Suas habilidades de Projétil ganham +4 de Ataque e custam 15% menos Vigor.
- **explorer:** Ignore os efeitos negativos de entrar em uma zona.
- **tracker:** Depois de se mover, ganhe +10 de Precisão e +4 de Celeridade no primeiro combate da mesma vez.

## Druida (`druid`)

**description:** Tem boa Defesa e Esquiva equilibrada, mas é a classe que mais erra ataques.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `shapeshifter` | Metamorfo | dexterity | endurance |
| `guardian` | Guardião | spirit | wisdom, endurance |
| `shaman` | Xamã | sanity | wisdom |
| `naturalist` | Naturalista | intelligence | wisdom |

- **shapeshifter:** Ganhe um bônus conforme a zona: Florestal, Campestre ou Rural, +10 de Esquiva; Montanhosa, Subterrânea ou Fortificada, +3 de Defesa; Vulcânica, Desértica ou Industrial, +3 de Ataque; Costeira, Lacustre, Fluvial ou Pantanosa, +5 de Celeridade; Urbana, Habitada ou Religiosa, +20 de Precisão.
- **guardian:** Em combate fora de zona Urbana, Fortificada ou Industrial, você e seus aliados ganham +3 de Defesa.
- **shaman:** Ao entrar em zona Religiosa, Florestal ou Pantanosa, recupere 5 de Vigor. Suas habilidades Espirituais custam 20% menos Vigor.
- **naturalist:** Uma vez por vez, Vasculhar dá mais 1 carta. Seus consumíveis de Erva ou Planta curam e restauram 50% mais.

## Monge (`monk`)

**description:** É quem mais desvia e está entre os mais rápidos, mas tem Ataque e Defesa baixos.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `martial-master` | Mestre Marcial | strength | dexterity, spirit |
| `ascetic` | Asceta | endurance | spirit |
| `shadow-master` | Mestre das Sombras | luck | dexterity |
| `elemental-fist` | Punho Elemental | wisdom | spirit, dexterity |

- **martial-master:** Sem arma em uso, faça 1 ataque básico a mais por turno.
- **ascetic:** Com a mão vazia, ganhe +3 de Defesa. Com até 2 cartas no inventário, ganhe +6 de Esquiva.
- **shadow-master:** Ganhe +8 de Esquiva. O valor para fugir diminui em 3.
- **elemental-fist:** Suas habilidades elementais de manoplas e garras ganham +5 de Ataque e custam 20% menos Vigor.

## Bardo (`bard`)

**description:** É rápido e desvia bem, mas ataca fraco.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `minstrel` | Menestrel | dexterity | charisma |
| `troubadour` | Trovador | wisdom | charisma |
| `diplomat` | Diplomata | intelligence | charisma |
| `artist` | Artista | luck | charisma |

- **minstrel:** Em combate, você e seus aliados ganham +1 de Ataque e +3 de Celeridade.
- **troubadour:** Ao Recuperar, você e os aliados na mesma zona restauram mais 4 de Vigor.
- **diplomat:** Compre 10% mais barato e venda 10% mais caro. Em cada evento, até 2 cartas de Carisma valem qualquer atributo.
- **artist:** No início do combate, role D20. De 1 a 5, +4 Defesa. De 6 a 10, +16 Esquiva. De 11 a 15, +8 Celeridade. De 16 a 19, +5 Ataque. Com 20, +5 Ataque e +4 Defesa.

## Alquimista (`alchemist`)

**description:** Não tem grandes fraquezas e perfura um pouco a Defesa, mas ataca fraco.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `transmuter` | Transmutador | spirit | intelligence |
| `toxicologist` | Toxicologista | endurance | intelligence |
| `bomber` | Bombardeiro | dexterity | intelligence |
| `pharmacist` | Farmacêutico | wisdom | intelligence |

- **transmuter:** Uma vez por vez, fora de combate, troque 2 materiais da mesma raridade por 1 à escolha dessa raridade.
- **toxicologist:** Ao causar dano com ataque, envenene o alvo. Ele perde 3 de vida no início de cada um dos próximos 3 turnos. Novo veneno renova a duração sem acumular.
- **bomber:** Seus consumíveis de dano são 50% mais fortes e atingem todos os inimigos.
- **pharmacist:** Suas Poções, Elixires, Unguentos, Infusões e Antídotos são 50% mais fortes e podem ser usados em um aliado na mesma zona.

## Artífice (`artificer`)

**description:** Tem boa Defesa e conserta, refina e cria equipamentos fora do ferreiro, mas erra mais ataques.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `gadgeteer` | Engenhoqueiro | wisdom | dexterity |
| `inventor` | Inventor | luck | intelligence |
| `builder` | Construtor | strength | intelligence |
| `arcane-smith` | Ferreiro Arcano | spirit | intelligence |

- **gadgeteer:** Uma vez por vez, use Vasculhar sem gastar ponto de ação.
- **inventor:** Criar gasta 1 a menos de cada material, com mínimo de 1.
- **builder:** Ganhe +1 de Defesa por armadura ou escudo refinado em uso, até +5.
- **arcane-smith:** Pode pôr um encantamento além do limite nos próprios equipamentos.

## Bruxo (`warlock`)

**description:** É quem mais devolve dano ao inimigo, mas desvia pouco e tem pouca Defesa.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `demonologist` | Demonologista | endurance | spirit |
| `occultist` | Ocultista | intelligence | sanity |
| `pact-bearer` | Pactário | charisma | spirit |
| `abyssalist` | Abissalista | wisdom | spirit, sanity |

- **demonologist:** Em combate, ao pagar um custo com vida, ganhe +2 de Ataque até o fim do combate, até +6.
- **occultist:** Os efeitos negativos que você aplica em inimigos reduzem 2 a mais e duram 1 ciclo a mais.
- **pact-bearer:** Uma vez por combate, ganhe +6 Ataque até o fim. Depois perca 20% da vida máxima, ficando com pelo menos 1 de vida.
- **abyssalist:** Cartas de Sanidade valem qualquer atributo em custos, exceto requisitos de evento. Habilidades Cósmicas gastam 20% menos Vigor.

## Feiticeiro (`sorcerer`)

**description:** Tem um dos maiores Ataques, mas é frágil.

| id | Nome | Adicionais | Reforçados |
|---|---|---|---|
| `draconic` | Dracônico | endurance | spirit |
| `elemental` | Elemental | wisdom | spirit |
| `celestial` | Celestial | wisdom | spirit, charisma |
| `fiendish` | Trevoso | sanity | spirit |

- **draconic:** Ganhe +4 de vida base. Suas habilidades Dracônicas ganham +5 de Ataque e custam 20% menos Vigor.
- **elemental:** Uma vez por combate, escolha o elemento da sua próxima habilidade.
- **celestial:** Ao causar dano com uma habilidade Celestial, cure 3 de vida.
- **fiendish:** Com metade da vida ou menos, suas habilidades Obscuras ganham +6 de Ataque.

Revisão 1.9 · 2026-12-30 | FEAT-60, lote 7 planejado (T-307 a T-313), sem validação do frontend.
Revisão 1.10 · Textos aprovados do lote 8.
