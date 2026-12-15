# Backlog de upgrades

Regra: a cada atualização de rodada, fazer **um** item da lista (o primeiro que couber no tempo), marcar como feito com a data e registrar no CHANGELOG. Ideias novas que surgirem dos dados entram aqui, no lugar certo da prioridade, com uma linha explicando por que importam.

## Prioridade alta

- [ ] **Tirar os números fixos da aba Time.** Os textos da aba Time (KPIs, trajetória, mando, sistema, GPS, técnicos, reta final) ainda têm números escritos no HTML. Mover os números para `data/` e deixar só a interpretação no texto, para a atualização não depender de procurar valores no código.
- [ ] **Carga física e risco.** Minutos acumulados e jogos seguidos por jogador, queda de distância e sprints nas últimas 3 rodadas contra a média da temporada. Sinalizar quem está no limite antes da sequência de 4 jogos em 14 dias.
- [ ] **Recalcular a aba Gols com o montar.py.** Os números da aba Gols e do impacto em campo foram calculados antes do montar.py e diferem levemente (método de minuto final). Alinhar os textos com o resumo.

## Prioridade média

- [ ] **Comparação com os rivais diretos em xG e bola parada.** Pontos e gols por jogo já estão na aba Time; falta xG e bola parada, que exigem coletar os jogos dos rivais.
- [ ] **Bola parada defensiva em detalhe.** Mapa só dos gols e chutes sofridos de escanteio e falta, por zona de origem e marcação.
- [ ] **Histórico rodada a rodada da nota de cada jogador** usando os arquivos de `data/rodadas/` (tendência das últimas 5).

## Novas (01/11)

- [ ] **Palpite de placar do analista.** Hoje o palpite é o favorito do modelo; registrar um palpite próprio (resultado e placar) em `data/previsoes.json` deixa o placar de credibilidade mais interessante.
- [ ] **Card de pré-jogo.** Mesmo molde do card da rodada, com a escalação sugerida e a ficha do adversário, para postar no dia do jogo.
- [ ] **Painel de visitas.** Depois de ativar o GoatCounter, mostrar na mensagem pós-rodada as visitas da semana.

## Novas (05/11)

- [ ] **xG por tempo em cada jogo.** No clássico, 0,38 de xG no 1º tempo e 1,49 no 2º; a janela 46-60 é a pior em gols sofridos. Um recorte 1º × 2º tempo jogo a jogo mostra se o intervalo melhora ou piora o time.
- [ ] **Card e Reels pós-jogo pelo mesmo molde, lendo `rodada-NN.json`.** O Reels da R34 tem os chutes escritos à mão; gerar a lista a partir do `SHOTMAP` evita erro de cópia.

## Para 2027

- [ ] **Trocar o ID de temporada no coletor (`SEASON`, hoje 87678) quando o Brasileirão 2027 começar (27/01).** O ID novo sai de `/api/v1/unique-tournament/325/seasons` no SofaScore. Abrir `data/rodadas/2027/` e guardar as rodadas de 2026 só no computador.
- [ ] **Coletar todas as competições, não só o Brasileirão.** A edição final de 2026 mostrou que o padrão casa × fora e a volta do intervalo valem para os 60 jogos; o coletor de 2027 deve trazer Paulistão, Copa do Brasil e Sul-Americana.
- [ ] **Placar das metas de 2027.** Os oito indicadores do capítulo 04 (pontos fora, bola parada, pontos após os 80', gols entre 46 e 60 min, dependência da dupla, técnicos) viram uma seção que se atualiza sozinha a cada rodada.
- [ ] **Avaliação do técnico por processo.** Saldo de xG, chutes cedidos e pontos fora em janelas fixas (fim do Paulistão, 10ª rodada, fim do 1º turno).
- [ ] **Recuperar o GPS por jogo.** Desde a 35ª rodada o SofaScore não trouxe a distância do time; verificar se mudou o nome do campo.

## Feito

- 15/12/2026 · Edição final da temporada: capítulo 04 virou "Balanço e 2027" (60 jogos em todas as competições, placar final das previsões, prioridades de reforço por setor, plano e metas para 2027) e o item "Planejamento: contratos, idade por posição e reforço por setor" entrou no relatório.

- 05/11/2026 · Gráficos por rodada leem o número de rodadas dos dados (parte do item "Tirar os números fixos").

- 01/11/2026 · Impacto das substituições (aba Gols), placar das previsões (aba Próximos jogos), checagens automáticas no montar.py, plano B do coletor, ficha do adversário em números, janelas de 15 minutos com xG, simulador da reta final, vizinhos e média da liga, card da rodada e modo fim de temporada.

- 01/11/2026 · Estrutura do projeto, coletor, montar.py, skill e tarefas agendadas.
