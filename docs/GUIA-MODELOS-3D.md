# Guia de modelos 3D

Como criar, preparar e importar um modelo 3D para o Misadventures.

> **Estado (2026-12-29):** regras aprovadas pelo autor (README B.36, spec D-198). A importação ainda **não existe** no jogo: é a FEAT-55, planejada para o futuro. Os limites são iniciais e serão revistos com o primeiro modelo real.

## 1. O essencial

| Regra         | Valor                                                             | Situação |
| ------------- | ----------------------------------------------------------------- | -------- |
| Formato       | Um arquivo `.glb` (glTF 2.0 binário)                              | decidido |
| Estilo        | PSX, conforme README II.5, em todos os modelos                    | decidido |
| Fora do limite | A importação **recusa** o arquivo e diz o motivo                 | decidido |
| Geometria     | Até **2.000 triângulos** no modelo inteiro                        | inicial  |
| Texturas      | Até **256 × 256 px** cada, em PNG ou JPEG                         | inicial  |
| Tamanho       | Até **1 MB** por arquivo                                          | inicial  |
| Conteúdo      | Tudo dentro do `.glb`, sem arquivos externos                      | inicial  |

Os limites são tetos, não metas. Um objeto simples, como uma chave, deve ficar bem abaixo deles.

O jogo continua 2D, com objetos 3D pontuais. Nenhuma informação ou ação depende só do modelo: sempre há uma alternativa 2D.

## 2. Estilo PSX

O texto de referência é o [README II.5](README.md#ii5-estilo-gráfico-psx). Parte do estilo vem do arquivo e parte será aplicada pelo jogo.

**O que precisa vir certo no arquivo:**

- pouquíssimos polígonos, silhueta angular e formas simples;
- detalhes pintados na textura, não modelados;
- texturas pequenas, simples, com aparência de pintura à mão;
- cor base sem reflexos realistas.

**O que o jogo aplicará em todos os modelos:**

- baixa resolução interna, pixels visíveis e bordas serrilhadas;
- textura sem suavização e com a deformação típica do PS1;
- faces aparentes e leve tremor dos vértices;
- luz simples por vértice e material fosco;
- poucas cores, com pontilhado leve;
- sombra dura e névoa, só quando fizerem sentido.

Não aplique esses efeitos de tela no arquivo: eles ficariam duplicados.

**Proibido:** fotorrealismo, modelos muito detalhados, texturas de alta resolução, PBR, ray tracing, bloom, desfoque de profundidade e pós-processamento pesado.

**O jogo não simplifica o modelo.** O visual PSX não transforma uma malha detalhada em low-poly.

## 3. Geometria, escala e pivô

- Conte **triângulos**, não faces: um quadrado vale dois triângulos. Vale a soma de todas as peças.
- Use só malhas de triângulos. Linhas e pontos soltos são recusados.
- Remova faces internas, vértices duplicados e peças escondidas. Confira se as faces apontam para fora.
- Modele em escala real: no glTF, 1 unidade é 1 metro. O tamanho na tela será definido pelo jogo.
- No arquivo exportado, **+Y é para cima** e a frente do modelo aponta para **+Z**. No Blender, isso equivale a deixar a frente voltada para **-Y** e exportar com "+Y Up".
- Aplique rotação e escala antes de exportar.
- O **pivô** é o ponto em torno do qual a peça gira. Num objeto inteiro, use o centro ou a base. Numa peça móvel, use a articulação, como a dobradiça de uma tampa.

## 4. Peças e nomes

O que será manipulado separadamente precisa ser uma **peça separada**. Se tudo estiver fundido, o jogo só consegue mover, girar e redimensionar o conjunto.

- Dê a cada peça, material e animação um nome único, em inglês, com letras minúsculas, números e `_`. Exemplos: `key_body`, `key_gem`, `gold`, `turn`.
- Não use espaços, acentos, pontos, barras nem colchetes.
- Depois que uma mecânica usar um nome, não o mude numa versão nova.

| Quero mudar no jogo                 | O arquivo precisa ter                         |
| ----------------------------------- | --------------------------------------------- |
| Posição, rotação ou tamanho de tudo | nada além do modelo                           |
| Uma parte sem mexer no resto        | peça separada, com pivô próprio               |
| A cor de uma parte                  | material próprio para essa parte              |
| Uma deformação, como dobrar         | esqueleto (rig) ou animação pronta            |

Para trocar de cor pelo jogo, prefira uma textura clara ou neutra nessa parte: a cor aplicada multiplica a da textura.

## 5. Materiais e texturas

- Use só **cor base** (Base Color), por textura, cor lisa ou cor por vértice.
- Use lados de 16, 32, 64, 128 ou 256 px. Prefira uma textura só para o modelo inteiro.
- Remova mapas de normal, metal, rugosidade e oclusão. O jogo os ignora, e eles ocupam espaço.
- Para recortes, como grades, use transparência de tudo ou nada (Mask). Evite transparência gradual.
- Pinte a textura já no tamanho final, ou reduza sem suavizar.

Luzes e câmeras do arquivo são ignoradas. Remova-as.

## 6. Animações (opcionais)

- Animações de posição, rotação, escala e esqueleto podem vir no `.glb`. Cada uma é um clipe com nome próprio.
- Um clipe em repetição precisa terminar na mesma pose em que começa.
- Anime o objeto no lugar. O deslocamento pela mesa é do jogo.
- Com esqueleto, use até 4 ossos por vértice.
- Movimentos simples, como girar ou flutuar, podem ser feitos pelo jogo e não precisam de clipe.
- O modelo deve ficar bem **parado**: com movimento reduzido, ele não gira, não treme e não se desloca.

## 7. Como criar o modelo

1. **Defina o objeto:** o que é, o que se move e o que muda de cor.
2. **Modele ou obtenha a malha:** à mão, de uma biblioteca ou de um gerador por IA.
3. **Simplifique** até ficar abaixo do limite, preservando a silhueta.
4. **Separe e nomeie** as peças e os materiais.
5. **Pinte a textura** no tamanho final.
6. **Ajuste** escala, frente e pivôs.
7. **Exporte e confira** (§8 e §9).

Cuidados conforme a origem:

- **Imagem de referência:** não é um modelo. Alguém ou alguma ferramenta precisa construir a geometria.
- **Gerador por IA:** costuma entregar malha densa, peças fundidas e textura grande. Conte com simplificar, separar e refazer a textura.
- **Biblioteca de modelos:** confira se a licença permite uso e modificação no jogo. Guarde autor, endereço e licença.

Guarde o arquivo editável (por exemplo, `.blend`) fora do `.glb`. O `.glb` é a versão de entrega.

## 8. Exportar pelo Blender

Os nomes podem variar um pouco conforme a versão.

1. Selecione só o que faz parte do modelo.
2. Aplique rotação e escala: `Ctrl + A` → **Rotation & Scale**. Se houver esqueleto ou animação, faça isso **antes** de animar.
3. Abra **File → Export → glTF 2.0**.
4. Em **Format**, escolha **glTF Binary (.glb)**.
5. Em **Include**, marque **Selected Objects** e deixe câmeras e luzes desmarcadas.
6. Em **Transform**, mantenha **+Y Up**.
7. Em **Mesh**, marque **Apply Modifiers**, **UVs** e **Normals**.
8. Deixe a **compressão desligada**.
9. Marque **Animation** só se houver animação.

## 9. O que a importação vai recusar

O backend conferirá o conteúdo do arquivo, não só a extensão. Um arquivo recusado não é gravado, nem em parte. O jogo não corrige nem reduz o modelo.

| Motivo                                                   | Como corrigir                                      |
| -------------------------------------------------------- | -------------------------------------------------- |
| Não é um GLB 2.0 válido                                  | exporte de novo como glTF Binary                   |
| Acima do limite de triângulos                            | simplifique a malha                                |
| Textura acima do limite                                  | reduza a imagem                                    |
| Arquivo acima do limite de tamanho                       | remova mapas, peças e animações sem uso            |
| Aponta para arquivos externos                            | exporte com tudo incorporado                       |
| Exige extensão do glTF, como compressão Draco, meshopt ou KTX2 | exporte sem compressão nem extensões obrigatórias |
| Não tem malha de triângulos, ou tem linhas ou pontos | mantenha só malhas                      |

A mensagem dirá o que passou do limite e quanto. Exemplo: "O modelo tem 3.480 triângulos. O limite é 2.000."

A importação confere números e estrutura. **Ela não reconhece estilo:** a aparência PSX é conferida por uma pessoa, na prévia.

## 10. Como será a importação (planejado)

1. Abrir **Modelos 3D** no editor de conteúdo.
2. Enviar o `.glb` e informar se ele é global ou de uma coleção.
3. Corrigir o arquivo, se for recusado, e enviar de novo.
4. Abrir a prévia, que já usa o visual PSX, e conferir o modelo.

Os ajustes da prévia são temporários e não alteram o arquivo. Importar um modelo não o coloca em nenhuma partida: isso exige uma tarefa própria.

**Versão nova de um modelo** (decisão do autor, 2026-12-29): ela vale em todos os lugares, inclusive nos saves antigos. O editor avisará se faltarem peças, materiais ou animações da versão anterior, que fica guardada para você poder voltar.

Autor e licença são campos opcionais do catálogo. Um modelo em uso não pode ser excluído.

Por enquanto, **exportar uma coleção não leva os modelos 3D** (decisão do autor, 2026-12-29). Para usá-los em outra instalação, importe os `.glb` de novo por lá.

## 11. Lista de conferência

- [ ] É um único `.glb`, com tudo incorporado.
- [ ] Triângulos, texturas e tamanho estão dentro dos limites do §1.
- [ ] A silhueta é simples e reconhecível em tamanho pequeno.
- [ ] Só há cor base, sem mapas realistas.
- [ ] Escala, frente e pivôs estão corretos.
- [ ] Peças, materiais e animações têm nomes no padrão do §4.
- [ ] Não há câmera, luz, peça escondida nem compressão.
- [ ] O arquivo passa sem erros no [validador oficial do glTF](https://github.khronos.org/glTF-Validator/).
- [ ] O modelo fica bem parado.
- [ ] Autor e licença estão anotados, se for de terceiros.

## 12. O que ainda será detalhado

Antes da implementação, com o autor:

- rever os limites do §1 com o primeiro modelo real;
- definir os valores exatos do visual PSX (resolução, cores, pontilhado e tremor);
- decidir como os modelos entram na exportação de coleção, quando uma carta ou mecânica usar um deles.
