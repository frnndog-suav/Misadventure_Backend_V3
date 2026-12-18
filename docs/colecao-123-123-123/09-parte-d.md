# 09 · Parte D · Vasculhar, missões e conectividade · 18/12/2026

**Aprovada e aplicada em 18/12/2026, com a recomendação.** [Plano da etapa 09](09-12-integracao.md) · [Dados](09-parte-d.json).

## 1 · Coleta (Vasculhar)

Uma carta é coletável quando seu `scavengeTool` é igual ao `toolKind` de uma ferramenta e o tipo da zona está na lista da ferramenta (D-86, REQ-90). Hoje só 4 cartas estão marcadas; as 12 ferramentas compradas não encontram quase nada. A coluna Coletável por de [recursos.csv](recursos.csv) propõe 3 alvos por ferramenta (36). Proposta: marcar as **32 que faltam**, sem mudar mais nada nas cartas.

| Ferramenta | Zonas da ferramenta | Alvos (✓ = já marcado) |
|---|---|---|
| Detector de Troco Real | urbana | Abotoadura de Safira, Fecho de Ouro, Ventosa |
| Pente de Colheita Tardia | rural | Algodão Macio, Fio de Seda, Palha Encantada |
| Peneira de Luar | lacustre | Argola de Plástico, Fio de Prata, Sucata Plástica |
| Rede de Meia Ponte | fluvial | Camarão Fresco, Corda Encerada, Tábua Podre |
| Picareta de Contracanto | montanhosa | Carvão Mineral, Gema Bruta, Minério de Ferro |
| Gancho de Recuperação | costeira | Concha de Duas Marés ✓, Pedra de Sal, Tecido Impermeável |
| Descosturador de Palafita | habitada | Couro Curtido, Lona Encerada, Rolo de Linho |
| Escova de Escavação Real | subterrânea | Cristal Puro, Lingote de Ouro, Osso Antigo |
| Ímã de Ferro-Fundo | subterrânea | Lingote de Latão, Lingote de Prata, Prego de Ferro |
| Serrote dos Desvios | florestal | Madeira de Freixo, Madeira de Teixo, Tábua de Pinho |
| Alicate do Terceiro Turno | industrial | Mola de Aço, Pistão de Ferro, Tubo de Latão |
| Pinça de Enxertia | florestal | Olho do Ancião de Freixo ✓, Pomada de Espinho Invertido ✓, Semente de Segunda Folha ✓ |

Cada tipo de zona das ferramentas tem ao menos uma zona com a ação Vasculhar. A coleta só encontra a carta se ela estiver no deck de recompensas daquele tipo de zona na Carta de Dimensão (REQ-90); isso é conferido na etapa 10.

## 2 · Destinos das etapas

Conferido pelo validador do catálogo: todas as etapas por título citam zonas que existem, e todas as etapas por tipo têm pelo menos uma zona daquele tipo. Toda zona tem `startEvent`, então as etapas de evento podem sair em qualquer uma do tipo. Nada a mudar.

## 3 · Conectividade do mapa

Montei o mapa com as 40 zonas e chegada em Valoria, com 100 sementes (1 a 100) e o limite de 50 tentativas por montagem (o padrão é 1000). Resultado: **100 de 100 montagens, todas conectadas** (toda zona alcançável a partir de Valoria pelas travessias). As 91 setas bastam; nada a mudar. Ainda falta repetir com a Carta de Dimensão real (etapa 11), que pode trocar a chegada.

## Dúvidas

1. **Uma ferramenta por carta.** O campo `scavengeTool` aceita uma só ferramenta; a planilha já propõe uma por carta. Nada a decidir.
2. **Pinça de Enxertia** e **Serrote dos Desvios** coletam ambos em zona florestal; o jogador com as duas encontra 6 alvos lá. Recomendo manter.
