# 346 — FEAT-60 — Lote 9

2026-12-30 · T-319 a T-321 · sem validação do frontend.

| Carta ou habilidade | Antes | Depois | Motivo |
|---|---|---|---|
| Adaga Serrilhada de Latão | Adaga, Leve, Curta | Também Garra | Ativar Punho Elemental sem restrição de classe |
| Golpe Rápido | Sem elemento | Dracônico, Poder 15 e 10 Vigor mantidos | Dar dano Dracônico e permitir o desconto de Vigor |
| Florescer Ancestral | Área imediata | Canalizada, 2 cargas, Área | Invocador reduz para 1 carga |
| Pimenta de Estopim | +4 Ataque nesta vez | 10 de dano de efeito | Bombardeiro causa 15 em todos |
| Campo de Lava de Obsidiana | Sem efeito de entrada | Perda de 3 de vida ao entrar | Explorador ignora a penalidade |
| Pena Chamuscada | Pluma e Fogo | Também Munição | Dar um recurso empilhável ao disparo |
| Cacarejo Incendiário | 24 Vigor | 24 Vigor e 1 Munição | Consumir munição da besta |
| Alicate do Terceiro Turno | Reutilizável | Quebra no primeiro Vasculhar válido | Dar desgaste a uma ferramenta |
| Sifão Abissal | 20 Vigor | 20 Vigor e 2 de vida | Dar ao Demonologista outro custo de vida em combate |

T-319 a T-321 implementadas. O carregador validou a coleção, as habilidades globais e as 48 especializações publicadas. O teste com o catálogo real detectou dois rascunhos na primeira seleção. Luva do Inspetor e Golpe de Sondagem foram restaurados. A adaga já publicada foi escolhida pela lâmina serrilhada e pela ausência de restrição de classe. O projétil neutro do teste passou a declarar element null para continuar neutro.

525 unitários, 100 cenários com dados reais em banco isolado. Dos 84 e2e de regressão, 83 verdes na primeira execução. Após explicitar o elemento do projétil, os 11 casos REQ-373 passaram. Tipos, build e ESLint do código alterado sem erros. Sem validação do frontend e sem revisão independente.

Roteiro: em ammo, use Cacarejo Incendiário oferecendo uma Pena Chamuscada. Confira o consumo de uma unidade. Em life-cost, use Sifão Abissal. Em tool-wear, vasculhe a Mola de Aço. O alicate deve sair do inventário e a repetição sem ferramenta deve ser recusada.

## Campanhas persistentes

API local http://localhost:3333, health 1.218 após reinício pelo autor. Criadas e consultadas 100 campanhas com IDs distintos (24, 15, 18, 20, 12, 8 e 3 por lote, do 3 ao 9). A consulta revelou que a picareta básica não tinha alvo na dimensão ativa. O preparador agora equipa o Ímã de Ferro-Fundo, inclui eventos distintos para o Espião, duas exigências de atributo para o Diplomata, bônus removível para o Inquisidor, Sanidade e habilidade Cósmica para o Abissalista. Os cenários afetados foram ajustados e relidos na API, mantendo os IDs. Os 14 e2e desses pares passaram. Roteiro e IDs na entrega única ao frontend. Não executar o preparador de novo para testar esses saves, pois cria grupos adicionais.

## Retorno do frontend (lote 3)

2026-12-30. O frontend concluiu a T-439 com mocks e aceita os cinco formatos do lote 3 (CONTRATO v1.205). O pedido de implementar o lote já estava atendido desde a T-289. O ROADMAP recebido era a versão 1.177, escrita em paralelo com a daqui: as duas foram reunidas na 1.190, sem trazer a cópia antiga por cima.

Conferido na API (health 1.218): 48 especializações com efeitos e texto e os 100 saves dos lotes 3 a 9 sem uso. Como o conteúdo já traz os formatos dos lotes 4 a 9, o frontend precisa aceitá-los antes de validar o lote 3. Sem mudança de código nem testes nesta etapa.
