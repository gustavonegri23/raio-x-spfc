# Changelog

## 30/12/2026 · campo 3D mais fácil de ler

- **Mapa de finalizações (2.5):** as colunas altas tapavam umas às outras e o gol. Agora chute sem gol é um disco na grama e gol é uma bola com contorno num pino baixo, os dois maiores conforme o xG. A curva até a rede aparece ao tocar no gol ou com até 8 gols por lado na tela. Câmera mais alta, ataque enquadrado de frente e toque que pega o chute mais próximo.
- **Mapa de calor da ficha:** relevo mais baixo e visto mais de cima, borda suave e linhas do campo sempre à vista por cima da mancha.
- **Um padrão só para todas as cenas 3D** (`RX3D.COR` em `visual/cena3d.js`): grama escura listrada, São Paulo em vermelho, adversário em branco, vista de frente e nada tapado. Vale para os estádios (gramado escuro), a trajetória, gols e xG por janela, GPS, notas e quilômetros. As notas usam a escala do mapa de calor, do vinho ao claro. Legendas e textos atualizados; os gráficos 2D de reserva mantêm as cores antigas. `og-card.png` refeito.
- **Gols da ficha do jogador:** mesmo desenho, com o número no lugar da bola.

## 21/12/2026 · visual novo, em 3D

- **Estádio inspirado no Morumbi:** arquibancada contínua em três anéis, casca de concreto com faixa escura e pilares, refletores, pista de atletismo e gramado listrado. Cada setor é um jogo e cada anel vermelho, um ponto; empate deixa dois anéis em concreto e derrota apaga o setor. Vale para a capa, os 60 jogos, os cards e a imagem de prévia.
- **Identidade:** campos cheios de vermelho, preto e branco; letra Anybody, larga em casa e apertada fora. Estilo em `visual/estilo.css`, carregado depois do estilo base.
- **Cenas 3D** (`visual/cena3d.js` e `visual/pagina.js`, com Three.js 0.160 pela jsDelivr): estádio da capa em que cada setor é um jogo e cada anel um ponto, com três divisões (casa e fora, turno, adversário); estádio dos 60 jogos do ano; chance de Top 5 e Z4 em paredes; gols, xG, notas e GPS em barras; todas as finalizações num campo só, com câmera e filtros; mapa de calor em relevo; gols de cada jogador com a trajetória. Sem WebGL, os gráficos 2D continuam aparecendo.
- **Correções:** a matriz de confrontos ainda mostrava as rodadas 35 a 38 como "a jogar" e as posições da 34ª, agora lê `data/dados.js`; o gráfico de impacto em campo estava com números antigos, agora é calculado dos dados (uma casa decimal); gols sofridos com Roger Machado na tabela 1.2 (17, não 16); cobertura do GPS na ficha (29 de 38 rodadas).
- `index.html` virou documento completo (idioma, codificação e viewport); o `montar.py` também carimba a versão dos arquivos de `visual/`; `og-card.png` com o estádio.

## 15/12/2026 · fim de temporada (rodadas 35 a 38 e os 60 jogos do ano)

- Coleta completa do SofaScore até a 38ª rodada (4 etapas, sem falhas) pelo Chrome, com o computador fora do alcance; `data/rodadas/rodada-38.json` reconstituído no ambiente de trabalho e conferido bloco a bloco. O SofaScore não trouxe a distância por jogo nas rodadas 35 a 38; o GPS das rodadas 1 a 34 foi mantido. Checagens automáticas sem erro.
- **Capa:** relatório R38, edição final, corte 15 dez. Título "Quinto em casa, 16º fora de casa", lede, KPIs finais (11º, 49 pts, 44:43, 65/21 e 47% no ano), seis achados da temporada e notícias de 19/11 a 11/12 (saída de Dorival, eleição de Marcelo Portugal Gouvêa, Guanaes e Cícero Souza, Sul-Americana, aportes, Lucas e Artur). O placar mostra FIM.
- **Capítulo 04 virou "Balanço e 2027"** (O que levar para 2027?): os 60 jogos em quatro competições, mês a mês e por técnico; mando e decisão dos jogos no ano; elenco no ano (24 que mais jogaram); placar final das previsões, o que acertou e errou; nova gestão, dívida, calendário e decisões de elenco; prioridades de reforço por setor; plano em sete frentes e oito metas para 2027. Simulador e escalações saíram (`data/escalacoes.js` vazio).
- Capítulos 01 a 03 atualizados até a 38ª: trajetória, técnicos (todas as competições), mando por nível do adversário com a tabela final, diagnóstico de gols (44 × 53,4 de xG; 10 pontos perdidos após os 80′), tipos de gol, mapa por jogada, formações (3-4-2-1 com 1,70 ponto por jogo), ataque (Calleri 12, Luciano 9), impacto e duplas. `data/notas.js`: Rafael, Calleri, Luciano, Artur, Bobadilla e Pedro Lima.
- Card de encerramento (`relatorios/card-rodada-38.png`), `og-card.png` novo, `relatorios/retrospectiva-2026.md` e arquivo da temporada em `arquivo/2026/`.
- Os achados para as redes ficam num documento à parte, fora do site.

## 05/11/2026 · pós-rodada 34 (São Paulo 0 x 0 Corinthians, Vila Belmiro)

- Coleta do SofaScore completa (4 etapas, sem falhas) em `data/rodadas/rodada-34.json`; checagens automáticas sem erro nem aviso.
- **Capa:** relatório R34, corte 5 nov; lede, KPIs (44 pts em 34, 39:39, 67/20, Sul-Americana 74%) e seis achados novos: o 0 a 0 com mais chances (20 a 18 finalizações, 1,87 a 1,24 de xG), o segundo tempo com Calleri e Pablo Maia (0,38 → 1,49 de xG), Rafael 8,1, tabela (6 pts do 7º, 2 acima do 12º), placar da previsão (palpite V errou; 10 de 11 titulares) e mando.
- **ValorFinal mudou de versão** (2.0, Dixon e Coles, 1.000.000 de simulações). A queda da Sul-Americana de 84% para 74% mistura o empate com a troca de modelo; registrado no achado e na metodologia.
- Capítulos: trajetória (R34), mando (casa × metade de baixo 21/27; Z4 agora com Grêmio), matriz de adversários reordenada, clássicos (2 pontos em 18), diagnóstico 4 (primeiro 0 a 0 do ano), formações (onze; 4-1-4-1 estreou), GPS (34ª sem rastreamento), reta final com quatro jogos (pontos esperados 5,32, projeção 49, distribuição nova da posição final, cenários).
- `data/notas.js`: Rafael, Iago, Pedro Lima, Bobadilla, Lucas Moura e Newton. `data/escalacoes.js`: R34 removida; probabilidades e posições das R35–R38 atualizadas; Calleri como referência contra o Fluminense.
- **Card da rodada:** campo opcional `estadio` em `data/card.js` (o card dizia Morumbis) e nome do time encolhe sozinho se não couber. `og-card.png` com "Em casa" no lugar de "No Morumbis".
- **Upgrade:** os gráficos por rodada (notas, gols e GPS da ficha do jogador) leem o número de rodadas dos dados (`window.NR`), sem o 33 fixo no código.
- **Reels pós-jogo** `social/2026-11-05/reels-posjogo-r34.mp4` (molde `social/moldes/reels-posjogo-r34.html`): 0,82 bloqueado, 0 a 0 mas não igual, xG acumulado minuto a minuto, segundo tempo, Rafael e Sul-Americana.

## 03/11/2026 · notícias de 31/10 a 3/11 (corte 3 nov)

- **Destaque de notícias na capa** (seção nova `#s-noticias`, logo depois dos achados): seis cartões com data e fonte — Sabino, Marcos Antônio/Iago/Artur, local e adversário do Majestoso, chance de Libertadores (G9), futuro de Artur e Lucas Moura, eleição do clube.
- **Correção sobre Sabino:** ele cumpre suspensão (3º amarelo, contra o Bahia) e opera a cartilagem do joelho direito em 4/11. O clube não deu prazo; a imprensa fala em risco de perder o resto da temporada (o registro de pré-jogo dizia "fora da temporada", o que ainda não é confirmado).
- `data/escalacoes.js`: texto de atualização da R34 revisado (Artur liberado, Osorio à frente de Tolói na imprensa); Sabino tirado das escalações das R35 a R38 (Tolói ou Newton na linha de três, Osorio no banco). As previsões registradas não foram alteradas.
- Capa: corte em 3 nov, chance de Sul-Americana em 84% (ValorFinal, 3/11). Reta final: quadro de disponibilidade atualizado.

## 03/11/2026 · pré-jogo do Majestoso (R34)

- Atualização pré-jogo em `data/escalacoes.js`: Sabino fora da temporada (cirurgia no joelho), Marcos Antônio fora (tornozelo). Djhordney entra no lugar de Danielzinho e Pedro Lima no de Lucas Ramon; Tolói mantido à frente de Osorio.
- Previsão da R34 registrada às 15h de 03/11 em `data/previsoes.json`: escalação revisada, probabilidades do ValorFinal (46,6 / 28,9 / 24,5) e palpite V.
- Chave do jogo com as chances de Sul-Americana atualizadas (94,7% com vitória, 80,9% com empate, 68,0% com derrota).
- Relatório local `relatorios/prejogo-rodada-34.md` com fontes e impacto esperado.

## 01/11/2026 · local do Majestoso

- São Paulo x Corinthians (R34, 04/11) será na Vila Belmiro, com o Morumbis ocupado por um show. Novo campo opcional `estadio` em `data/escalacoes.js`; o placar da capa e a ficha do jogo usam esse campo quando o mando não é no Morumbis. Textos da capa do diagnóstico (2.3) e da reta final ajustados.

## 01/11/2026 · novo layout: capa e quatro capítulos

- **Estrutura em capítulos**: Capa · 01 Temporada · 02 Diagnóstico · 03 Elenco · 04 Reta final · Método. Cada capítulo abre com numeral, pergunta, introdução e sumário clicável, e termina com a passagem para o próximo.
- **Seções reorganizadas na ordem da história**: o que aconteceu (trajetória, técnicos, copas), por quê (mando, adversários, clássicos, finalização, chutes, janelas, sistema, físico), quem (ataque, duplas, fichas) e o que fazer (prioridades, simulador, escalações). O placar das previsões e a metodologia viraram o epílogo "Método e acerto".
- **Capa**: placar no estilo do antigo letreiro do Morumbi com o próximo jogo, campanha jogo a jogo por mando e aproveitamento em casa e fora (tudo calculado de `dados.js`, atualiza sozinho), KPIs, achados e selo do placar das previsões.
- **Navegação**: barra fixa com progresso de leitura, links diretos para cada seção (ex.: `#s-shots`) e os links antigos (`#gols`, `#jogos`, `#jogadores`, `#j-<jogador>`) continuam funcionando.
- **Compartilhamento**: metatags para WhatsApp/LinkedIn, favicon e `og-card.png` (1200×630) gerado por `ferramentas/gerar-og.js` a partir de `ferramentas/og.html`. Lê só `dados.js`; rodar depois do `gerar-card.js` a cada rodada.
- **Achados da capa**: o título conta os itens sozinho ("Seis achados"); a skill pode escrever de 3 a 6 sem mexer no título.
- **Fim de temporada**: sem próximos jogos, o placar da capa mostra "FIM" e a posição final.
- **README** reescrito como vitrine: imagem de prévia, link do site, capítulos, como é atualizado e estrutura.

## 01/11/2026 · credibilidade, conteúdo novo e card para redes

- **Placar das previsões** (aba Próximos jogos): escalação sugerida e palpite registrados antes do jogo em `data/previsoes.json`; o `montar.py` preenche o resultado, os titulares acertados e o Brier do modelo. Previsões das rodadas 34 a 38 registradas hoje (palpite = favorito do modelo).
- **Checagens automáticas** (`ferramentas/validar.py`): placar × lista de gols, mapa de chutes, tabela × campanha, notas e minutos plausíveis, titulares da rodada nova. Com erro, o `montar.py` para; com `--forcar`, a página mostra o selo de dados incompletos.
- **Plano B do coletor**: 3 tentativas por chamada, `RX.status()` e `RX.retomar()`; o JSON sai marcado com `incompleto` quando algo falhar.
- **Coletor novo na etapa 4**: estatísticas do São Paulo, tabela de mandantes e visitantes e forma dos próximos adversários. Para a R33 esses campos foram coletados à parte em 01/11 e acrescentados ao `rodada-33.json`.
- **Ficha do adversário em números** em cada jogo da aba Próximos jogos.
- **Janelas de 15 minutos com xG e impacto das substituições** (aba Gols, seção nova). O gráfico de gols por faixa passou a ler os dados do `montar.py`.
- **Simulador da reta final** e **ritmo dos vizinhos × média da Série A** (aba Time, seção Reta final).
- **Card da rodada** (`ferramentas/card.html` + `gerar-card.js`): PNG 1080×1350 em `relatorios/`, números de `data/card-base.js` (automático) e textos de `data/card.js`.
- **Contador de visitas** pronto para ligar (GoatCounter, sem cookies): basta preencher `window.RX_CONTADOR` no `index.html`.
- **Modo fim de temporada**: `montar.py --temporada` gera `relatorios/retrospectiva-2026.md`.
- Tabelas que estouravam a largura no celular agora rolam dentro do quadro.

## 01/11/2026 · mapa de finalizações interativo

- Mapa de chutes com filtros por mando, adversário, tipo de jogada e "só gols"; cada chute mostra rodada, placar, minuto, autor, parte do corpo, jogada e xG ao passar o mouse ou tocar.
- Formato do `SHOTMAP` mudou para v2 (17 caracteres por chute, com rodada, minuto e autor). `coletor.js` e `montar.py` já usam o novo formato.
- Mapa dos gols na ficha do jogador maior no desktop (card em largura total quando o jogador tem gol).
- Projeto salvo em Documentos\raio-x-spfc.

## 01/11/2026 · versão base (após a 33ª rodada)

- Relatório separado em página (`index.html`) e dados (`data/`).
- Coletor do SofaScore (`ferramentas/coletor.js`) e gerador de dados e resumo (`ferramentas/montar.py`).
- Primeira foto completa: `data/rodadas/rodada-33.json`. Foi montada a partir das coletas desta sessão; os campos `GOLS` e `CAMPO` vêm da mesma fonte, mas os textos de impacto em campo da aba Gols foram escritos com um cálculo anterior e podem diferir em até 0,1 do resumo.
- Página marcada como análise independente, sem vínculo com o clube.
- Escalações para as rodadas 34 a 38 em `data/escalacoes.js`.
