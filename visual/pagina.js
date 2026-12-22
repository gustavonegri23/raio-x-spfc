/* Raio-X Tricolor · visual/pagina.js
   Liga os dados de data/ às cenas de visual/cena3d.js. Nenhum número é escrito aqui. */
(function () {
  'use strict';
  var RX = window.RX3D; if (!RX || !RX.ok) return;
  var $ = function (id) { return document.getElementById(id); };
  function br(v, d) { return v === null || v === undefined || isNaN(v) ? '—' : Number(v).toFixed(d || 0).replace('.', ','); }
  function pts(g) { return g.gf > g.ga ? 3 : g.gf === g.ga ? 1 : 0; }
  function placar(g) { return g.home ? 'São Paulo ' + g.gf + ' x ' + g.ga + ' ' + g.opp : g.opp + ' ' + g.ga + ' x ' + g.gf + ' São Paulo'; }
  function aprov(a) { return a.length ? Math.round(a.reduce(function (s, g) { return s + pts(g); }, 0) / (a.length * 3) * 100) : 0; }
  function ganhou(g) { var p = pts(g); return p === 3 ? 'três pontos' : p ? 'um ponto' : 'nenhum ponto'; }
  function aperta(b, irmaos) { irmaos.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); }
  var G = SOFA.G.map(function (g) { return { rd: g[0], home: g[2] === 1, opp: g[3], gf: g[4], ga: g[5] }; }).sort(function (a, b) { return a.rd - b.rd; });
  var NR = window.NR || 38, cats = []; for (var i = 1; i <= NR; i++) cats.push(String(i));

  /* capa: o estádio do campeonato */
  var pos = {}; (window.TABELA || []).forEach(function (r) { pos[r[1]] = r[0]; }); var meu = pos['São Paulo'] || 20;
  function grupo(nome, f, ord) { var ix = G.map(function (_, i) { return i; }).filter(function (i) { return f(G[i]); }); if (ord) ix.sort(function (a, b) { return ord(G[a]) - ord(G[b]); }); return { gs: ix.map(function (i) { return G[i]; }), nome: nome, idx: ix }; }
  function par(a, b) { var pa = aprov(a.gs), pb = aprov(b.gs); [a, b].forEach(function (x) { var p = aprov(x.gs), o = x === a ? pb : pa; x.nome += '<b>' + p + '%</b>'; x.cls = p < o ? 'baixo' : ''; }); return [b, a]; }
  var P = function (g) { return pos[g.opp] || 99; };
  if ($('est')) {
    var ei = $('est-info'), modos = {
      mando: par(grupo('Em casa', function (g) { return g.home; }), grupo('Fora', function (g) { return !g.home; })),
      turno: par(grupo('1º turno', function (g) { return g.rd <= 19; }), grupo('2º turno', function (g) { return g.rd > 19; })),
      tabela: par(grupo('Times acima', function (g) { return P(g) < meu; }, P), grupo('Times abaixo', function (g) { return P(g) > meu; }, P)) };
    if (!modos.turno[0].idx.length) { delete modos.turno; var bt = document.querySelector('[data-modo=turno]'); if (bt) bt.remove(); }
    var est = RX.estadio($('est'), { jogos: G.map(function (g) { return { pts: pts(g) }; }), modos: modos, modo: 'mando', gramado: '#9d0013', empate: '#ff9aa5', pitch: .6,
      rotulo: 'Estádio em 3D em que cada setor é um jogo e cada degrau cheio é um ponto. Em casa, ' + aprov(modos.mando[1].gs) + '% dos degraus cheios; fora, ' + aprov(modos.mando[0].gs) + '%.',
      info: function (k) { ei.textContent = k < 0 ? 'Toque num setor para ver o jogo. Arraste para girar.' : G[k].rd + 'ª rodada: ' + placar(G[k]) + ', ' + ganhou(G[k]) + '.'; } });
    var bs = [].slice.call(document.querySelectorAll('[data-modo]')); bs.forEach(function (b) { b.addEventListener('click', function () { if (est.modo === b.dataset.modo) return; aperta(b, bs); est.troca(b.dataset.modo); }); });
  }

  /* os 60 jogos do ano */
  if ($('est60') && window.ANO) {
    var A = ANO.map(function (g) { return { c: g[0], home: g[1] === 1, opp: g[2], gf: g[3], ga: g[4] }; }), NM = { P: 'Paulistão', C: 'Copa do Brasil', S: 'Sul-Americana', B: 'Brasileirão' }, ai = $('est60-info');
    var gr = ['B', 'P', 'C', 'S'].map(function (c) { var ix = A.map(function (_, i) { return i; }).filter(function (i) { return A[i].c === c; }); return { nome: NM[c] + '<b>' + aprov(ix.map(function (i) { return A[i]; })) + '%</b>', cls: 'mini' + (c === 'B' ? ' baixo' : ''), idx: ix }; });
    RX.estadio($('est60'), { jogos: A.map(function (g) { return { pts: pts(g) }; }), modos: { a: gr }, modo: 'a', gramado: '#9d0013', empate: '#ff9aa5', yaw: -.1, pitch: .7,
      rotulo: 'Estádio em 3D com os ' + A.length + ' jogos do ano, separados por competição',
      info: function (k) { ai.textContent = k < 0 ? 'Toque num setor para ver o jogo.' : NM[A[k].c] + ': ' + placar(A[k]) + ', ' + ganhou(A[k]) + '.'; } });
  }

  /* trajetória */
  var Q = window.RXPROB;
  if (Q && $('traj3d')) {
    var ti = $('traj-info'), f1 = function (v) { return v < .1 ? '<0,1%' : br(v, 1) + '%'; }, im = Q.z4.indexOf(Math.max.apply(null, Q.z4));
    RX.muros($('traj3d'), { x: Q.rounds, series: [{ vals: Q.lib, cor: '--ink' }, { vals: Q.z4, cor: '--brand' }], fmt: function (v) { return v + '%'; }, marcas: [0, 25, 50, 75], max: 86,
      faixas: [{ de: 0, ate: 9.5, nome: 'Roger', cor: '--line' }, { de: 9.5, ate: Q.rounds.length - 1, nome: 'Dorival', cor: '--line-soft' }],
      notas: [{ s: 0, i: 0, txt: f1(Q.lib[0]), cls: 'v3-chip' }, { s: 1, i: im, txt: 'Risco ' + f1(Q.z4[im]), cls: 'v3-chip' }], rotulo: 'Paredes em 3D: chance de Top 5 e risco de rebaixamento por rodada',
      info: function (k) { if (k >= 0) ti.textContent = Q.rounds[k] + 'ª rodada: Top 5 ' + f1(Q.lib[k]) + ', rebaixamento ' + f1(Q.z4[k]) + '.'; } });
  }

  /* gols e xG por janela */
  var J = (window.EXTRA || {}).janelas;
  if (J) {
    var rot = J.rot.map(function (r) { return r + '′'; });
    if ($('min3d')) RX.barras($('min3d'), { cats: rot, series: [{ vals: J.gf, cor: '--win' }, { vals: J.gc, cor: '--loss' }], rotulo: 'Barras 3D: gols marcados e sofridos por faixa de minuto', info: function (k) { if (k >= 0) $('min-info').textContent = rot[k] + ': ' + J.gf[k] + ' marcados e ' + J.gc[k] + ' sofridos.'; } });
    if ($('jan3d')) RX.barras($('jan3d'), { cats: rot, series: [{ vals: J.xgf, cor: '--win' }, { vals: J.xgc, cor: '--loss' }], fmt: function (v) { return br(v, 1); }, rotulo: 'Barras 3D: xG criado e cedido por janela', info: function (k) { if (k >= 0) $('jan-info').textContent = rot[k] + ': criou ' + br(J.xgf[k], 1) + ' de xG e fez ' + J.gf[k] + ' gols; cedeu ' + br(J.xgc[k], 1) + ' e sofreu ' + J.gc[k] + '.'; } });
  }

  /* chutes no campo inteiro */
  var campo;
  function chutes(l) { var d = l.map(function (s) { return { x: s.x, y: s.y, xg: s.xg, gol: s.t === 'g', nos: s.us === '1', s: s }; }); if (campo) { campo.lista0 = d; campo.dados(d); return; } if (!$('campo3d')) return;
    campo = RX.campo($('campo3d'), { chutes: d, rotulo: 'Campo em 3D com todas as finalizações: vermelho para o São Paulo, branco para os adversários, altura igual ao xG', info: function (k) { window.RXDESC && RXDESC(k < 0 ? null : campo.lista0[k].s); } }); campo.lista0 = d; }
  if (window.RXSH) chutes(RXSH);
  var bf = [].slice.call(document.querySelectorAll('[data-foco]')); bf.forEach(function (b) { b.addEventListener('click', function () { aperta(b, bf); campo && campo.foca(b.dataset.foco); }); });

  /* GPS do time */
  if ($('gps3d') && window.RXGPS) {
    var sp = [], op = []; cats.forEach(function (_, i) { var t = RXGPS[i + 1]; sp.push(t ? t.sp : null); op.push(t ? t.op : null); });
    RX.barras($('gps3d'), { cats: cats, cada: 3, cadaM: 6, valores: false, min: 60, max: 120, marcas: [80, 100, 120], larg: .84, rel: .7, series: [{ vals: sp, cor: '--brand' }, { vals: op, cor: '--faint' }], rotulo: 'Barras 3D: distância por jogo, São Paulo e adversário',
      info: function (k) { if (k < 0) return; var g = G.filter(function (x) { return x.rd === k + 1; })[0], t = RXGPS[k + 1]; $('gpsinfo').textContent = (k + 1) + 'ª rodada: ' + placar(g) + (t ? '. São Paulo correu ' + br(t.sp, 1) + ' km; o adversário, ' + br(t.op, 1) + ' km.' : '. Sem rastreamento.'); } });
  }

  /* ficha do jogador */
  var vivos = [];
  function jogador(d) {
    vivos.forEach(function (v) { v.fim(); }); vivos = [];
    if ($('heat3d')) vivos.push(RX.relevo($('heat3d'), d.hm, { rotulo: 'Mapa de calor em relevo de ' + d.nome }));
    if ($('nota3d')) vivos.push(RX.barras($('nota3d'), { cats: cats, cada: 3, cadaM: 6, valores: false, min: 5.5, max: 10, marcas: [6, 7, 8, 9, 10], larg: .8, rel: .66, corBola: '--brand', bolas: d.notas.map(function (r) { return r ? r.gols : 0; }),
      series: [{ vals: d.notas.map(function (r) { return r ? r.nota : null; }), cores: d.notas.map(function (r) { return !r ? '--line' : r.nota >= 7.5 ? '--win' : r.nota >= 7 ? '--ink' : r.nota >= 6.5 ? '--faint' : '--loss'; }) }], rotulo: 'Barras 3D: nota por rodada', info: function (k) { if (k >= 0) $('rinfo').textContent = d.notas[k] ? d.notas[k].txt : (k + 1) + 'ª rodada: sem nota.'; } }));
    if ($('gol3d') && d.gols.length) vivos.push(RX.campo($('gol3d'), { meio: true, numeros: true, esc: 9, chutes: d.gols, rotulo: 'Meio-campo em 3D com a trajetória de cada gol' }));
    if ($('km3d')) vivos.push(RX.barras($('km3d'), { cats: cats, cada: 3, cadaM: 6, valores: false, max: 13, marcas: [4, 8, 12], larg: .8, rel: .62, series: [{ vals: d.km.map(function (r) { return r ? r.km : null; }), cores: d.km.map(function (r) { return r && r.cheio ? '--brand' : '--faint'; }) }], rotulo: 'Barras 3D: quilômetros por jogo', info: function (k) { if (k >= 0) $('ginfo').textContent = d.km[k] ? d.km[k].txt : (k + 1) + 'ª rodada: sem rastreamento.'; } }));
  }
  /* a letra e as cenas mudam a altura da página: refaz o salto para a seção do link */
  var h0 = location.hash; if (/^#s-/.test(h0) && document.fonts) document.fonts.ready.then(function () { setTimeout(function () { var t = $(h0.slice(1)); if (t && location.hash === h0) (t.closest('section') || t).scrollIntoView(); }, 60); });
  window.RXP = { chutes: chutes, jogador: jogador };
  if (window.RXJ) jogador(RXJ);
})();
