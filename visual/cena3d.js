/* Raio-X Tricolor · visual/cena3d.js
   Cenas 3D do relatório. Um único WebGL desenha todas as cenas (cada uma copia o quadro para o seu <canvas>),
   e só quando algo muda: não gasta bateria com a página parada. Sem WebGL, RX3D.ok fica falso e a página
   usa os gráficos 2D.
   Cenas: estadio (inspirado no Morumbi; cada anel aceso é um ponto), barras, muros (linhas no tempo), campo (chutes), relevo (mapa de calor)
   e bolas (contagem de gols). */
(function () {
  'use strict';
  var T = window.THREE, R = null, vistas = [];
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    if (T) {
      R = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      R.setClearColor(0, 0); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.autoClear = true;
    }
  } catch (e) { R = null; }
  var RX = window.RX3D = { ok: !!R };
  if (!R) return;
  document.documentElement.classList.add('tem3d');

  function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  function cor(c) { return new T.Color(/^--/.test(c) ? css(c) : c); }
  function mat(c, o) { return new T.MeshLambertMaterial(Object.assign({ color: cor(c) }, o || {})); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  /* padrão das cenas (menos o estádio, que tem as cores próprias): grama escura listrada, São Paulo em vermelho, adversário em branco, vista sem nada tapado */
  var COR = RX.COR = { grama: '#21161a', faixa: '#291c20', nos: '#ff2b45', eles: '#ffffff', apagado: '#8d7b7f', grade: '#ffffff' };
  var bufW = 0, bufH = 0;

  /* ---------- vista: câmera, luz, giro, toque, rótulos ---------- */
  function Vista(host, o) {
    var v = this; v.o = o = Object.assign({ yaw: 0, pitch: .5, fov: 24, luz: 1, margem: .95, gira: true, info: null }, o);
    v.host = host; host.classList.add('v3'); host.innerHTML = '';
    v.cv = document.createElement('canvas'); host.appendChild(v.cv);
    v.rot = document.createElement('div'); v.rot.className = 'v3-rot'; host.appendChild(v.rot);
    v.cx = v.cv.getContext('2d');
    v.cena = new T.Scene(); v.raiz = new T.Group(); v.cena.add(v.raiz);
    v.cam = new T.PerspectiveCamera(o.fov, 1, .1, 2000);
    v.cena.add(new T.HemisphereLight(0xffffff, 0x8a8080, 1.9 * o.luz));
    v.sol = new T.DirectionalLight(0xffffff, 2.3 * o.luz); v.cena.add(v.sol, v.sol.target);
    v.sol.castShadow = true; v.sol.shadow.mapSize.set(1024, 1024); v.sol.shadow.bias = -.0012; v.sol.shadow.normalBias = .04;
    v.yaw = o.yaw; v.pitch = o.pitch; v.alvo = new T.Vector3(); v.raio = 50; v.itens = []; v.rotulos = []; v.anims = []; v.sel = -1;
    v.visivel = false; v.sujo = true;
    if (o.rotulo) { host.setAttribute('role', 'img'); host.setAttribute('aria-label', o.rotulo); }
    host.tabIndex = 0;
    v.io = new IntersectionObserver(function (es) { v.visivel = es[es.length - 1].isIntersecting; if (v.visivel) { if (!v.entrou) { v.entrou = true; v.entrada && v.entrada(); } v.pinta(); } }, { rootMargin: '80px' });
    v.io.observe(host);
    v.ro = new ResizeObserver(function () { if (host.clientWidth && host.clientWidth !== v.w) { v.w = 0; v.refaz ? v.refaz() : v.enquadra(); v.pinta(); } }); v.ro.observe(host);
    var ini = null, mov = false;
    host.addEventListener('pointerdown', function (e) { ini = { x: e.clientX, y: e.clientY, yaw: v.yaw, p: v.pitch }; mov = false; });
    host.addEventListener('pointermove', function (e) {
      if (ini && o.gira) {
        var dx = e.clientX - ini.x; if (Math.abs(dx) > 5 && !mov) { mov = true; try { host.setPointerCapture(e.pointerId); } catch (x) {} }
        if (mov) { v.yaw = ini.yaw - dx * .008; if (o.maxYaw !== undefined) v.yaw = Math.max(o.yaw - o.maxYaw, Math.min(o.yaw + o.maxYaw, v.yaw));
          if (e.pointerType === 'mouse') v.pitch = Math.max(.12, Math.min(1.45, ini.p + (e.clientY - ini.y) * .005)); v.mexeu = true; v.pinta(); }
      } else if (e.pointerType === 'mouse') v.toca(e);
    });
    function fim(e) { if (ini && !mov && e.type === 'pointerup') v.toca(e, true); ini = null; }
    host.addEventListener('pointerup', fim); host.addEventListener('pointercancel', fim);
    host.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault();
      if (e.shiftKey || !v.nItens) { v.yaw += d * .15; v.pinta(); } else v.escolhe((v.sel + d + v.nItens) % v.nItens);
    });
    vistas.push(v);
  }
  Vista.prototype = {
    dir: function () { var c = Math.cos(this.pitch); return new T.Vector3(Math.sin(this.yaw) * c, Math.sin(this.pitch), Math.cos(this.yaw) * c); },
    /* distância e centro para todos os pontos caberem na tela */
    enquadra: function (pts) {
      var v = this; if (pts) v.pts = pts; pts = v.pts; if (!pts) return;
      var w = v.host.clientWidth || 300, h = v.host.clientHeight || 300, m = v.o.margem; v.w = w; v.cam.aspect = w / h; v.cam.updateProjectionMatrix();
      var c = new T.Box3().setFromPoints(pts).getCenter(new T.Vector3()), r = 60, q = new T.Vector3();
      for (var i = 0; i < 14; i++) {
        v.cam.position.copy(c).addScaledVector(v.dir(), r); v.cam.lookAt(c); v.cam.updateMatrixWorld();
        var a = [9, 9, -9, -9]; pts.forEach(function (p) { q.copy(p).project(v.cam); a[0] = Math.min(a[0], q.x); a[1] = Math.min(a[1], q.y); a[2] = Math.max(a[2], q.x); a[3] = Math.max(a[3], q.y); });
        var ty = Math.tan(v.cam.fov * Math.PI / 360) * r, tx = ty * v.cam.aspect, X = new T.Vector3(), Y = new T.Vector3(); v.cam.matrixWorld.extractBasis(X, Y, q);
        c.addScaledVector(X, (a[0] + a[2]) / 2 * tx).addScaledVector(Y, (a[1] + a[3]) / 2 * ty);
        r *= Math.max(a[2] - a[0], a[3] - a[1]) / 2 / m;
      }
      v.alvo.copy(c); v.raio = r;
      var b = new T.Box3().setFromPoints(pts), s = b.getSize(new T.Vector3()).length() / 2, k = b.getCenter(new T.Vector3());
      v.sol.target.position.copy(k); v.sol.position.copy(k).add(new T.Vector3(-.55, 1.5, .8).normalize().multiplyScalar(s * 2.2));
      var sc = v.sol.shadow.camera; sc.left = sc.bottom = -s * 1.1; sc.right = sc.top = s * 1.1; sc.near = .1; sc.far = s * 5; sc.updateProjectionMatrix();
    },
    pinta: function () { this.sujo = true; agenda(); },
    anima: function (ms, f, fim) { if (RM || !this.visivel) { f(1); fim && fim(); this.pinta(); return; } this.anims = [{ t0: performance.now(), ms: ms, f: f, fim: fim }]; this.pinta(); },
    etiqueta: function (txt, pos, cls) { var e = document.createElement('span'); e.className = 'v3-l ' + (cls || ''); e.innerHTML = txt; this.rot.appendChild(e); var r = { e: e, p: pos }; this.rotulos.push(r); return r; },
    limpa: function () { var v = this; solta(v.raiz); v.raiz.clear(); v.rot.innerHTML = ''; v.rotulos = []; v.itens = []; v.anims = []; },
    desenha: function (agora) {
      var v = this, w = v.host.clientWidth, h = v.host.clientHeight; if (!w || !h) return;
      v.anims = v.anims.filter(function (a) { var t = Math.min(1, (agora - a.t0) / a.ms); a.f(ease(t)); if (t >= 1 && a.fim) a.fim(); return t < 1; });
      var d = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d);
      if (v.cv.width !== W || v.cv.height !== H) { v.cv.width = W; v.cv.height = H; }
      if (W > bufW || H > bufH) { bufW = Math.max(W, bufW); bufH = Math.max(H, bufH); R.setSize(bufW, bufH, false); }
      R.setViewport(0, 0, W, H); R.setScissor(0, 0, W, H); R.setScissorTest(true);
      v.cam.position.copy(v.alvo).addScaledVector(v.dir(), v.raio); v.cam.lookAt(v.alvo); v.cam.updateMatrixWorld();
      R.render(v.cena, v.cam);
      v.cx.clearRect(0, 0, W, H); v.cx.drawImage(R.domElement, 0, bufH - H, W, H, 0, 0, W, H);
      var q = new T.Vector3(); v.rotulos.forEach(function (r) { q.copy(r.p.isVector3 ? r.p : r.p()).project(v.cam); r.e.style.transform = 'translate(' + ((q.x + 1) / 2 * w).toFixed(1) + 'px,' + ((1 - q.y) / 2 * h).toFixed(1) + 'px) translate(-50%,-50%)'; });
      /* números que cairiam um sobre o outro sobem até achar espaço */
      if (v.o.numeros) { var ps = []; v.rotulos.forEach(function (r) { q.copy(r.p).project(v.cam); var x = (q.x + 1) / 2 * w, y = (1 - q.y) / 2 * h, n = 0, x0 = x, y0 = y; while (n++ < 90 && ps.some(function (p) { return Math.abs(p[0] - x) < 23 && Math.abs(p[1] - y) < 23; })) { x = x0 + Math.cos(n * 2.4) * n * 1.7; y = y0 - Math.abs(Math.sin(n * 2.4)) * n * 1.5; } ps.push([x, y]); r.e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)'; }); }
      /* placas dos setores: não saem da tela nem ficam uma sobre a outra */
      if (v.placas) { var ja = []; v.rotulos.map(function (r) { q.copy(r.p).project(v.cam); var lw = r.e.offsetWidth, lh = r.e.offsetHeight; return { e: r.e, w: lw, h: lh, x: Math.max(lw / 2, Math.min(w - lw / 2 - 5, (q.x + 1) / 2 * w)), y: (1 - q.y) / 2 * h }; }).sort(function (m, n) { return m.y - n.y; }).forEach(function (m) { ja.forEach(function (k) { if (Math.abs(k.x - m.x) < (k.w + m.w) / 2 + 4 && Math.abs(k.y - m.y) < (k.h + m.h) / 2 + 6) m.y = k.y + (k.h + m.h) / 2 + 6; }); ja.push(m); m.e.style.transform = 'translate(' + m.x.toFixed(1) + 'px,' + m.y.toFixed(1) + 'px) translate(-50%,-50%)'; }); }
      v.sujo = v.anims.length > 0;
    },
    toca: function (e, clique) {
      var v = this, b = v.host.getBoundingClientRect(), ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), v.cam);
      var k = v.acha ? v.acha(ray, e.clientX - b.left, e.clientY - b.top) : (function () { var h = ray.intersectObjects(v.itens, true)[0]; if (!h) return -1; if (h.object.userData.mapa) return h.object.userData.mapa[h.instanceId]; return h.object.userData.i; })();
      if (k === undefined) k = -1; if (k !== v.sel && (k >= 0 || clique)) v.escolhe(k);
    },
    escolhe: function (k) { this.sel = k; this.marca && this.marca(k); this.o.info && this.o.info(k); this.pinta(); },
    fim: function () { var i = vistas.indexOf(this); if (i >= 0) vistas.splice(i, 1); this.io.disconnect(); this.ro.disconnect(); solta(this.raiz); }
  };
  function solta(g) { g.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) [].concat(m.material).forEach(function (x) { x.dispose(); }); }); }
  var ped = 0; function agenda() { if (!ped) ped = requestAnimationFrame(quadro); }
  function quadro(t) { ped = 0; var mais = false; vistas.forEach(function (v) { if (v.sujo && v.visivel) { v.desenha(performance.now()); mais = mais || v.sujo; } }); if (mais) agenda(); }
  function tema() { setTimeout(function () { vistas.forEach(function (v) { v.refaz && v.refaz(); v.pinta(); }); }, 30); }
  new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', tema); } catch (e) {}
  /* pinta tudo já, para tirar fotos (cards) */
  RX.pintaTudo = function () { vistas.forEach(function (v) { v.visivel = true; if (!v.entrou) { v.entrou = true; v.entrada && v.entrada(); } v.anims.forEach(function (a) { a.t0 = -1e9; }); v.desenha(performance.now()); }); };

  function caixa(w, h, d, m, sombra) { var g = new T.Mesh(new T.BoxGeometry(w, h, d), m); g.castShadow = sombra !== false; g.receiveShadow = true; return g; }
  function chaoSombra(w, d, op) { var m = new T.Mesh(new T.PlaneGeometry(w, d), new T.ShadowMaterial({ opacity: op || .22 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; }
  function cantos(x0, x1, y0, y1, z0, z1) { var a = []; [x0, x1].forEach(function (x) { [y0, y1].forEach(function (y) { [z0, z1].forEach(function (z) { a.push(new T.Vector3(x, y, z)); }); }); }); return a; }
  function linhas(p, c, op) { return new T.LineSegments(new T.BufferGeometry().setFromPoints(p), new T.LineBasicMaterial({ color: cor(c), transparent: true, opacity: op === undefined ? 1 : op })); }

  /* ---------- estádio inspirado no Morumbi: cada setor é um jogo, cada anel aceso é um ponto ---------- */
  /* gira um perfil [r, y] em torno do eixo; faces planas, para os lances da arquibancada aparecerem */
  function gira(perfil, a, passos, fechado, tampas) {
    var P = [], n = perfil.length, m = fechado ? n : n - 1;
    function pt(p, t) { return [Math.sin(t) * p[0], p[1], Math.cos(t) * p[0]]; }
    function tri(x, y, z) { P.push.apply(P, x); P.push.apply(P, y); P.push.apply(P, z); }
    for (var i = 0; i < passos; i++) { var t0 = -a / 2 + a * i / passos, t1 = -a / 2 + a * (i + 1) / passos; for (var k = 0; k < m; k++) { var p = perfil[k], q = perfil[(k + 1) % n], A = pt(p, t0), B = pt(p, t1), C = pt(q, t1), D = pt(q, t0); tri(A, B, C); tri(A, C, D); } }
    if (tampas) T.ShapeUtils.triangulateShape(perfil.map(function (p) { return new T.Vector2(p[0], p[1]); }), []).forEach(function (f) { [-a / 2, a / 2].forEach(function (t) { tri(pt(perfil[f[0]], t), pt(perfil[f[1]], t), pt(perfil[f[2]], t)); }); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
  }
  /* anel de arquibancada: lances em degrau de (r0,y0) até (r1,y1), com fundo inclinado */
  function anelPerfil(r0, r1, y0, y1, filas, esp) { var p = [], dr = (r1 - r0) / filas, dy = (y1 - y0) / filas; for (var i = 0; i < filas; i++) { p.push([r0 + dr * i, y0 + dy * i - (i ? 0 : dy)], [r0 + dr * i, y0 + dy * i]); p.push([r0 + dr * (i + 1), y0 + dy * i]); } p.push([r1, y1 - dy - esp], [r0, y0 - dy - esp * .6]); return p.filter(function (q, i) { return !i || q[0] !== p[i - 1][0] || q[1] !== p[i - 1][1]; }); }
  RX.estadio = function (host, o) {
    /* o: jogos:[{pts}], modos:{nome:[{nome, idx:[...]}]}, modo; cores: cheio (ponto), vazio (anel sem ponto), derrota, concreto, vidro */
    o = Object.assign({ cheio: '#e3001b', vazio: '#d9d2cf', derrota: '#241a1c', concreto: '#efeae7', vidro: '#171012', gramado: '#2f8247', pista: '#a8402f', linha: '#ffffff', yaw: 0, pitch: .7, fov: 24, sombra: .32 }, o);
    var v = new Vista(host, o), N = o.jogos.length, S = [], maxG = Math.max.apply(null, Object.keys(o.modos).map(function (k) { return o.modos[k].length; }));
    v.nItens = N; v.placas = true;
    var folga = .07, passo = (Math.PI * 2 - folga * maxG) / N, a = passo * .965, EX = 1.26, R0 = 6.3, RE = 11.7, YT = 3.95;
    var ANEIS = [[6.3, 7.75, .42, 1.0, 4, .2], [7.95, 9.35, 1.5, 2.15, 4, .2], [9.2, 11.6, 2.75, 4.0, 7, .22]];
    function posicoes(modo) { var g = o.modos[modo], f = (Math.PI * 2 - passo * N) / g.length, t = f / 2 + (g.length === 2 ? 0 : Math.PI), out = [], cen = []; g.forEach(function (x) { var t0 = t; x.idx.forEach(function (i) { out[i] = t + passo / 2; t += passo; }); cen.push((t0 + t) / 2); t += f; }); return { a: out, c: cen }; }
    function lados(m) { m.side = T.DoubleSide; return m; }
    function disco(r, y, c) { var d = new T.Mesh(new T.CircleGeometry(r, 96), mat(c)); d.rotation.x = -Math.PI / 2; d.position.y = y; d.receiveShadow = true; return d; }
    function monta() {
      if (!v.mexeu) v.pitch = (host.clientWidth || 900) < 620 ? Math.max(o.pitch, .82) : o.pitch;
      v.limpa(); S = []; var raiz = v.raiz; raiz.scale.set(EX, 1, 1); var tudo = Math.PI * 2;
      var sh = chaoSombra(70, 70, o.sombra); sh.position.y = -.02; raiz.add(sh);
      /* campo: pista de atletismo, grama listrada e linhas */
      raiz.add(disco(RE - .35, .02, o.vidro), disco(6.25, .05, o.pista), disco(5.3, .08, o.gramado));
      var W = 3.75, Z = 3.05, claro = mat(o.gramado); claro.color.lerp(new T.Color('#ffffff'), .13);
      for (var i = 0; i < 12; i += 2) { var fx = new T.Mesh(new T.PlaneGeometry(W * 2 / 12, Z * 2), claro); fx.rotation.x = -Math.PI / 2; fx.position.set(-W + W * 2 / 12 * (i + .5), .1, 0); fx.receiveShadow = true; raiz.add(fx); }
      var L = [], y = .14; function l(x1, z1, x2, z2) { L.push(new T.Vector3(x1, y, z1), new T.Vector3(x2, y, z2)); }
      function ret(x0, z0, x1, z1) { l(x0, z0, x1, z0); l(x1, z0, x1, z1); l(x1, z1, x0, z1); l(x0, z1, x0, z0); }
      ret(-W, -Z, W, Z); l(0, -Z, 0, Z); ret(-W, -1.7, -W + 1.1, 1.7); ret(W - 1.1, -1.7, W, 1.7); ret(-W, -.75, -W + .4, .75); ret(W - .4, -.75, W, .75);
      for (i = 0; i < 32; i++) { var p = i / 32 * tudo, q = (i + 1) / 32 * tudo; l(Math.cos(p) * .82 / EX, Math.sin(p) * .82, Math.cos(q) * .82 / EX, Math.sin(q) * .82); }
      raiz.add(linhas(L, o.linha, .9));
      /* casca: borda de concreto, faixa escura de vidro, laje, vão sombreado e embasamento */
      var con = lados(mat(o.concreto)), vid = lados(mat(o.vidro));
      function casca(perfil, m) { var g = new T.Mesh(gira(perfil, tudo, 128, false), m); g.castShadow = g.receiveShadow = true; raiz.add(g); }
      casca([[RE - .08, 3.6], [RE - .08, YT + .1], [RE + .22, YT + .1], [RE + .08, 3.0], [RE - .3, 2.85]], con);
      casca([[RE - .25, 3.0], [RE - .25, 2.0]], vid);
      casca([[RE - .3, 2.05], [RE + .28, 2.02], [RE + .28, 1.72], [RE - .5, 1.68]], con);
      casca([[RE - .5, 1.75], [RE - .6, .3]], vid);
      casca([[RE - .7, .42], [RE + .55, .4], [RE + .62, 0]], con);
      casca([[R0 - .06, .06], [R0 - .06, .36], [R0 + .12, .36]], con);
      /* pilares da fachada */
      var np = 88, gp = new T.BoxGeometry(.09, 2.7, .16), pil = new T.InstancedMesh(gp, mat(o.concreto), np), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
      for (i = 0; i < np; i++) { var t = (i + .5) / np * tudo; E.set(-.1, t, 0, 'YXZ'); pil.setMatrixAt(i, M.compose(new T.Vector3(Math.sin(t) * (RE + .02), 1.6, Math.cos(t) * (RE + .02)), Q.setFromEuler(E), new T.Vector3(1, 1, 1))); } pil.castShadow = true; raiz.add(pil);
      /* quatro torres de refletores e o placar */
      [.72, Math.PI - .72, Math.PI + .72, -.72].forEach(function (t) { var g = new T.Group(), c = mat(o.concreto); [-.22, .22].forEach(function (x) { var h = caixa(.1, 7.2, .14, c); h.position.set(x, 3.6, 0); g.add(h); }); var pn = caixa(1.25, .85, .16, mat('#ffffff')); pn.position.set(0, 7.3, -.1); pn.rotation.x = .25; g.add(pn); var K = []; for (var k = 0; k <= 5; k++) { K.push(new T.Vector3(-.62 + k * .248, 6.9, -.22), new T.Vector3(-.62 + k * .248, 7.7, -.02)); } g.position.set(Math.sin(t) * (RE + .55), 0, Math.cos(t) * (RE + .55)); g.rotation.y = t; raiz.add(g); });
      var pl = caixa(2.2 / EX, .95, .2, vid); pl.position.set(0, YT + .75, -(RE - .1)); raiz.add(pl);
      /* arquibancada: um setor por jogo */
      var gT = ANEIS.map(function (x) { return gira(anelPerfil.apply(null, x), a, 6, true, true); }), Mt = { v: lados(mat(o.cheio)), e: lados(mat(o.vazio)), d: lados(mat(o.derrota)) };
      o.jogos.forEach(function (j, i) { var g = new T.Group(); g.userData.t = []; for (var k = 0; k < 3; k++) { var m = new T.Mesh(gT[k], k < j.pts ? Mt.v : j.pts ? Mt.e : Mt.d); m.castShadow = m.receiveShadow = true; m.userData.i = i; g.add(m); if (k < j.pts) g.userData.t.push(m); } raiz.add(g); S.push(g); v.itens.push(g); });
      aplica(posicoes(v.modo)); rotula(); v.enquadra(contorno());
    }
    function contorno() { var p = [], r = RE + .6; for (var i = 0; i < 24; i++) { var t = i / 24 * Math.PI * 2; p.push(new T.Vector3(Math.sin(t) * r * EX, 0, Math.cos(t) * r), new T.Vector3(Math.sin(t) * r * EX, YT, Math.cos(t) * r)); } [.72, -.72].forEach(function (t) { p.push(new T.Vector3(Math.sin(t) * r * EX, 7.8, -Math.cos(t) * r)); }); return p; }
    function aplica(P) { P.a.forEach(function (t, i) { S[i].rotation.y = t; }); }
    function rotula() { v.rot.innerHTML = ''; v.rotulos = []; var g = o.modos[v.modo], P = posicoes(v.modo); g.forEach(function (x, k) { if (!x.nome) return; var t = P.c[k], r = 10.4; v.etiqueta(x.nome, new T.Vector3(Math.sin(t) * r * EX, YT + 1.2, Math.cos(t) * r), 'v3-setor ' + (x.cls || '')); }); }
    v.modo = o.modo; v.refaz = monta; monta();
    /* toque na fachada ou num vão também vale: acha o setor pelo ângulo */
    v.acha = function (ray) {
      var h = ray.intersectObjects(v.itens, true)[0]; if (h) return h.object.userData.i;
      var p = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -2.2), new T.Vector3()); if (!p) return -1; var x = p.x / EX, r = Math.hypot(x, p.z); if (r < R0 || r > RE + 1) return -1;
      var t = Math.atan2(x, p.z), b = -1, d = 9; S.forEach(function (g, i) { var e = Math.abs(Math.atan2(Math.sin(g.rotation.y - t), Math.cos(g.rotation.y - t))); if (e < d) { d = e; b = i; } }); return b;
    };
    v.marca = function (k) { S.forEach(function (g, i) { g.position.y = i === k ? 1.3 : 0; }); };
    v.entrada = function () { v.anima(1600, function (t) { S.forEach(function (g, i) { g.userData.t.forEach(function (m, k) { var q = Math.max(0, Math.min(1, t * 2.4 - i / N * 1.1 - k * .15)); m.position.y = (1 - q) * 5; m.visible = q > 0; }); }); if (!v.mexeu) v.yaw = o.yaw + (1 - t) * .8; }); };
    v.troca = function (modo) {
      var de = S.map(function (g) { return g.rotation.y; }), P = posicoes(modo); v.modo = modo; v.rot.innerHTML = ''; v.rotulos = [];
      v.anima(1100, function (t) { S.forEach(function (g, i) { var d = P.a[i] - de[i]; g.rotation.y = de[i] + d * t; g.position.y = Math.sin(t * Math.PI) * (Math.abs(d) > .2 ? 2.4 + (i % 5) * .35 : 0); }); }, function () { rotula(); });
    };
    return v;
  };

  function piso(v, x0, x1, z0, z1, n) { var w = (x1 - x0) / n; for (var i = 0; i < n; i++) { var m = caixa(w, .1, z1 - z0, mat(i % 2 ? COR.faixa : COR.grama), false); m.position.set(x0 + w * (i + .5), -.06, (z0 + z1) / 2); v.raiz.add(m); } }

  /* ---------- barras ---------- */
  RX.barras = function (host, o) {
    /* o: cats, series:[{cor, vals, cores?}], min, max, marcas, fmt, rotulo a cada n, valores(bool) , alturaRel, linha:{v,cor,txt} */
    o = Object.assign({ min: 0, fmt: String, cada: 1, valores: true, yaw: 0, pitch: .24, fov: 14, maxYaw: .55, marcas: [], larg: .74, rel: .74 }, o);
    var v = new Vista(host, o), n = o.cats.length; v.nItens = n; var B = [];
    function monta() {
      v.limpa(); B = []; var w = host.clientWidth || 320, h = host.clientHeight || 260, X = n * 1.0, Y = X * h / w * o.rel, k = o.series.length, bw = o.larg / k, dz = Math.min(o.larg * .8, .8);
      var mx = o.max || Math.max.apply(null, [].concat.apply([], o.series.map(function (s) { return s.vals; }))) || 1; function y(q) { return Math.max(0, (q - o.min) / (mx - o.min)) * Y; }
      piso(v, 0, X, -dz * 1.3, dz * 1.3, Math.min(n, 12));
      var g = []; o.marcas.concat([o.min]).forEach(function (q) { g.push(new T.Vector3(0, y(q), -dz), new T.Vector3(X, y(q), -dz)); if (q !== o.min) v.etiqueta(o.fmt(q), new T.Vector3(-X * (w < 520 ? .055 : .02), y(q), -dz), 'v3-eixo'); });
      g.push(new T.Vector3(0, 0, dz * .9), new T.Vector3(X, 0, dz * .9)); v.raiz.add(linhas(g, COR.grade, .2));
      if (o.linha) { v.raiz.add(linhas([new T.Vector3(0, y(o.linha.v), dz * .6), new T.Vector3(X, y(o.linha.v), dz * .6)], o.linha.cor)); }
      for (var i = 0; i < n; i++) {
        var gp = new T.Group();
        o.series.forEach(function (s, j) {
          var q = s.vals[i]; if (q === null || q === undefined) return; var hh = Math.max(y(q), Y * .008), m = caixa(bw * .94, 1, dz, mat(s.cores ? s.cores[i] : s.cor));
          m.position.set(i + .5 - o.larg / 2 + bw * (j + .5), hh / 2, 0); m.scale.y = hh; m.userData = { i: i, h: hh }; gp.add(m); B.push(m); v.itens.push(m);
          if (o.bolas && o.bolas[i]) for (var b = 0; b < Math.min(4, o.bolas[i]); b++) { var bb = new T.Mesh(new T.SphereGeometry(.3, 16, 12), mat(o.corBola)); bb.castShadow = true; bb.position.set(m.position.x, hh + .4 + b * .64, 0); gp.add(bb); }
          if (o.valores) v.etiqueta(o.rot ? o.rot(q, j, i) : o.fmt(q), new T.Vector3(m.position.x, hh + Y * .1, -dz / 2), 'v3-val');
        });
        v.raiz.add(gp);
        if (i % (w < 520 ? (o.cadaM || o.cada) : o.cada) === 0) v.etiqueta(o.cats[i], new T.Vector3(i + .5, -Y * (o.baixo || .07), dz * .9), 'v3-cat');
      }
      v.enquadra(cantos(-X * (o.marcas.length ? w < 520 ? .1 : .035 : 0), X, -Y * (o.baixo || .07) * 1.6, Y * 1.16, -dz, dz));
    }
    v.refaz = monta; monta();
    v.marca = function (k) { B.forEach(function (m) { m.material.emissive = cor(m.userData.i === k ? '#5a4a10' : '#000'); m.scale.z = m.userData.i === k ? 1.5 : 1; }); };
    v.entrada = function () { v.anima(900, function (t) { B.forEach(function (m) { var q = Math.max(.001, Math.min(1, t * 1.5 - m.userData.i / n * .5)); m.scale.y = m.userData.h * q; m.position.y = m.userData.h * q / 2; }); }); };
    v.acha = function (ray, x, y) { var h = ray.intersectObjects(v.itens)[0]; if (h) return h.object.userData.i; var b = -1, d = 1e9, q = new T.Vector3(); for (var i = 0; i < n; i++) { q.set(i + .5, 0, 0).project(v.cam); var e = Math.abs((q.x + 1) / 2 * v.w - x); if (e < d) { d = e; b = i; } } return d < v.w / n ? b : -1; };
    return v;
  };

  /* ---------- muros: séries no tempo como paredes ---------- */
  RX.muros = function (host, o) {
    o = Object.assign({ yaw: 0, pitch: .34, fov: 14, maxYaw: .5, rel: .74, max: 100, marcas: [0, 50, 100], fmt: String, faixas: [], notas: [] }, o);
    var v = new Vista(host, o), n = o.x.length; v.nItens = n; var mk;
    function monta() {
      v.limpa(); var w = host.clientWidth || 320, h = host.clientHeight || 300, X = 30, Y = X * h / w * o.rel, e = 1.1, sep = 2.6, x = function (i) { return i / (n - 1) * X; }, y = function (q) { return q / o.max * Y; };
      var zf = (o.series.length - 1) * sep + e, zb = -.6;
      o.faixas.forEach(function (f) { var a = x(f.de), b = x(f.ate), m = caixa(b - a - .08, .22, zf - zb + 1.2, mat(f.cor), false); m.position.set((a + b) / 2, -.13, (zf + zb) / 2); v.raiz.add(m); v.etiqueta(f.nome, new T.Vector3((a + b) / 2, -.2, zf + 1.5), 'v3-cat'); });
      var g = []; o.marcas.forEach(function (q) { g.push(new T.Vector3(0, y(q), zb), new T.Vector3(X, y(q), zb)); v.etiqueta(o.fmt(q), new T.Vector3(w < 520 ? -2.1 : -.9, y(q), zb), 'v3-eixo'); }); v.raiz.add(linhas(g, COR.grade, .2));
      o.series.forEach(function (s, j) {
        var z = j * sep, sh = new T.Shape(); sh.moveTo(0, 0); s.vals.forEach(function (q, i) { sh.lineTo(x(i), Math.max(.03, y(q))); }); sh.lineTo(X, 0); sh.lineTo(0, 0);
        var m = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false }), mat(s.cor, { side: T.DoubleSide })); m.position.z = z; m.castShadow = m.receiveShadow = true; v.raiz.add(m); v.itens.push(m);
      });
      o.notas.forEach(function (t) { v.etiqueta(t.txt, new T.Vector3(x(t.i), y(o.series[t.s].vals[t.i]) + Y * .09, t.s * sep + e), 'v3-val ' + (t.cls || '')); });
      mk = caixa(.09, Y * 1.02, zf - zb + .5, new T.MeshBasicMaterial({ color: cor('#ffd23f'), transparent: true, opacity: .6 }), false); mk.position.set(0, Y / 2, (zf + zb) / 2); mk.visible = false; v.raiz.add(mk);
      v.enquadra(cantos(w < 520 ? -3.6 : -1.6, X + .4, -Y * .05, Y * (o.topo || 1), zb, zf + 1.6));
    }
    v.refaz = monta; monta();
    v.marca = function (k) { mk.visible = k >= 0; if (k >= 0) mk.position.x = k / (n - 1) * 30; };
    v.acha = function (r, px) { var b = -1, d = 1e9, q = new T.Vector3(); for (var i = 0; i < n; i++) { q.set(i / (n - 1) * 30, 0, 2).project(v.cam); var e = Math.abs((q.x + 1) / 2 * v.w - px); if (e < d) { d = e; b = i; } } return b; };
    v.entrada = function () { v.anima(900, function (t) { v.itens.forEach(function (m) { m.scale.y = Math.max(.001, t); }); }); };
    return v;
  };

  /* ---------- campo e chutes ---------- */
  function gramado(v, meio, c, l) {
    var g = new T.Group(), x0 = meio ? 0 : -52.5, b = caixa(52.5 - x0 + 6, 1, 74, mat(c), false); b.position.set((x0 + 52.5) / 2, -.55, 0); g.add(b);
    var L = [], y = .06; function s(a, b2, c2, d) { L.push(new T.Vector3(a, y, b2), new T.Vector3(c2, y, d)); } function r(a, b2, c2, d) { s(a, b2, c2, b2); s(c2, b2, c2, d); s(c2, d, a, d); s(a, d, a, b2); }
    function arco(cx, cz, ra, a0, a1) { for (var i = 0; i < 28; i++) { var p = a0 + (a1 - a0) * i / 28, q = a0 + (a1 - a0) * (i + 1) / 28; s(cx + Math.cos(p) * ra, cz + Math.sin(p) * ra, cx + Math.cos(q) * ra, cz + Math.sin(q) * ra); } }
    r(x0, -34, 52.5, 34); if (!meio) s(0, -34, 0, 34);
    if (meio) arco(0, 0, 9.15, -Math.PI / 2, Math.PI / 2); else arco(0, 0, 9.15, 0, Math.PI * 2);
    (meio ? [1] : [1, -1]).forEach(function (k) {
      r(52.5 * k, -20.16, 36 * k, 20.16); r(52.5 * k, -9.16, 47 * k, 9.16); var t = .927; arco(41.5 * k, 0, 9.15, k > 0 ? Math.PI - t : -t, k > 0 ? Math.PI + t : t);
      var m = mat('#ffffff'), p1 = caixa(.35, 2.44, .35, m), p2 = p1.clone(), tr = caixa(.35, .35, 7.7, m); p1.position.set(52.5 * k, 1.22, -3.66); p2.position.set(52.5 * k, 1.22, 3.66); tr.position.set(52.5 * k, 2.55, 0); g.add(p1, p2, tr);
      var N = []; for (var i = 0; i <= 8; i++) { var z = -3.66 + 7.32 * i / 8; N.push(new T.Vector3(52.5 * k, 2.44, z), new T.Vector3(55 * k, 0, z)); } for (i = 1; i < 5; i++) { N.push(new T.Vector3((52.5 + 2.5 * i / 5) * k, 2.44 * (1 - i / 5), -3.66), new T.Vector3((52.5 + 2.5 * i / 5) * k, 2.44 * (1 - i / 5), 3.66)); } g.add(linhas(N, '#ffffff', .5));
    });
    var ri = linhas(L, l, .75); g.add(ri); g.userData = { L: L, risco: ri }; return g;
  }
  function listras(v, c, de) { for (var n = de; n < 5; n++) { var f = new T.Mesh(new T.PlaneGeometry(10.5, 68), mat(c)); f.rotation.x = -Math.PI / 2; f.position.set(-42 + n * 21, -.03, 0); f.receiveShadow = true; v.raiz.add(f); } }
  RX.campo = function (host, o) {
    /* o.chutes: [{x (0 = linha do gol, em % do campo), y (0 a 100), xg, gol, nos}]; meio: só o ataque do São Paulo */
    o = Object.assign({ chutes: [], grama: COR.grama, faixa: COR.faixa, linha: '#ffffff', nos: COR.nos, eles: COR.eles, fov: 26, luz: 1 }, o);
    var est = function () { return (host.clientWidth || 320) < 620; };
    var v = new Vista(host, Object.assign(o, { yaw: 0, pitch: .75 })), foco = o.meio ? 'nos' : 'tudo', L = [], marcado;
    function pos(s) { var k = s.nos ? 1 : -1; return new T.Vector3(k * (52.5 - Math.min(s.x, 52) * 1.05), 0, k * (Math.max(1, Math.min(99, s.y)) / 100 - .5) * 68); }
    function olha() {
      if (foco === 'tudo') { v.yaw = est() ? -Math.PI / 2 : 0; v.pitch = est() ? 1.12 : 1.02; } else { var k = foco === 'nos' ? 1 : -1; v.yaw = -Math.PI / 2 * k; v.pitch = o.meio ? 1 : est() ? 1.12 : .85; }
      v.enquadra(foco === 'tudo' ? cantos(-54, 54, -1, 2, -36, 36) : o.meio ? (function () { var x0 = 31, zz = 15; L.forEach(function (s) { var p = pos(s); x0 = Math.min(x0, p.x - 3); zz = Math.max(zz, Math.abs(p.z) + 4); }); return cantos(x0, 55, -1, 3, -zz, zz); })() : (function (d) { return cantos(foco === 'nos' ? d : -55, foco === 'nos' ? 55 : -d, -1, 3, -22, 22); })(est() ? 9 : 25));
    }
    function monta() {
      v.limpa(); v.raiz.add(gramado(v, o.meio, o.grama, o.linha)); L = v.lista || o.chutes; v.nItens = L.length; plano();
    }
    /* chute sem gol é um disco deitado na grama (cresce com o xG), gol é uma bola num pino baixo.
       Nada tapa o que está atrás; a curva até a rede aparece no lance escolhido, com até 8 gols por lado na tela e na ficha do jogador */
    function raioDe(s) { return .38 + Math.sqrt(s.xg) * 1.75; }
    function altGol(s) { return 1.3 + s.xg * 2.6; }
    function curva(s, i) { var k = s.nos ? 1 : -1, p = pos(s), f; p.y = s.gol ? altGol(s) : .3; f = new T.Vector3(53.4 * k, 1.2, Math.max(-3, Math.min(3, p.z * .22 + ((i * 7) % 5 - 2) * .5))); var c = p.clone().lerp(f, .5); c.y = p.y + 1.5 + p.distanceTo(f) * .14; return new T.TubeGeometry(new T.QuadraticBezierCurve3(p, c, f), 24, o.meio ? .09 : .15, 6); }
    function plano() {
      listras(v, o.faixa, o.meio ? 3 : 0);
      var M = new T.Matrix4(), q = new T.Quaternion(), um = new T.Vector3(1, 1, 1), disco = new T.CircleGeometry(1, 24); disco.rotateX(-Math.PI / 2); var aro = new T.RingGeometry(.86, 1, 24); aro.rotateX(-Math.PI / 2);
      [1, 0].forEach(function (nos) {
        var fora = [], gols = [], c = nos ? o.nos : o.eles; L.forEach(function (s, i) { if (!!s.nos === !!nos) (s.gol ? gols : fora).push(i); });
        if (fora.length) [[disco, nos ? .2 : .16, .08], [aro, nos ? .6 : .42, .1]].forEach(function (t) {
          var im = new T.InstancedMesh(t[0], new T.MeshBasicMaterial({ color: cor(c), transparent: true, opacity: t[1], depthWrite: false }), fora.length);
          fora.forEach(function (i, k) { var p = pos(L[i]), r = raioDe(L[i]); p.y = t[2]; im.setMatrixAt(k, M.compose(p, q, new T.Vector3(r, 1, r))); }); v.raiz.add(im); });
        if (gols.length) {
          var m = mat(c), pino = new T.InstancedMesh(new T.CylinderGeometry(.13, .13, 1, 8), m, gols.length), bola = new T.InstancedMesh(new T.SphereGeometry(1, 20, 14), m, gols.length); bola.castShadow = true;
          var borda = new T.InstancedMesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: 0x120809, side: T.BackSide }), gols.length); /* contorno escuro separa a bola dos discos */
          gols.forEach(function (i, k) { var s = L[i], p = pos(s), h = altGol(s), r = .72 + Math.sqrt(s.xg) * .35; p.y = h / 2; pino.setMatrixAt(k, M.compose(p, q, new T.Vector3(1, h, 1))); p.y = h; bola.setMatrixAt(k, M.compose(p, q, um.clone().multiplyScalar(r))); borda.setMatrixAt(k, M.compose(p, q, um.clone().multiplyScalar(r + .28)));
            if (o.numeros) v.etiqueta(String(s.n), p.clone(), 'v3-num'); }); v.raiz.add(pino, borda, bola);
          if (o.meio || gols.length <= 8) gols.forEach(function (i) { v.raiz.add(new T.Mesh(curva(L[i], i), m)); });
        }
      });
      marcado = new T.Group(); marcado.visible = false; v.raiz.add(marcado); olha();
    }
    /* o toque pega o chute mais perto do dedo; gol tem preferência */
    v.acha = function (ray, x, y) { var b = -1, d = 24, q = new T.Vector3(), w = host.clientWidth, h = host.clientHeight; L.forEach(function (s, i) { q.copy(pos(s)); if (s.gol) q.y = altGol(s); q.project(v.cam); var e = Math.hypot((q.x + 1) / 2 * w - x, (1 - q.y) / 2 * h - y) - (s.gol ? 5 : 0); if (e < d) { d = e; b = i; } }); return b; };
    v.refaz = monta; monta();
    v.marca = function (k) {
      marcado.visible = k >= 0; if (k < 0) return;
      solta(marcado); marcado.clear(); var m = new T.MeshBasicMaterial({ color: 0xffd23f }), a = new T.Mesh(new T.TorusGeometry(raioDe(L[k]) + .5, .2, 8, 32), m); a.rotation.x = Math.PI / 2; a.position.copy(pos(L[k])); a.position.y = .25; marcado.add(a);
      if (L[k].gol) marcado.add(new T.Mesh(curva(L[k], k), m));
    };
    v.dados = function (l) { v.lista = l; v.sel = -1; var y = v.yaw, p = v.pitch, a = v.alvo.clone(), r = v.raio, m = v.mexeu; monta(); if (m) { v.yaw = y; v.pitch = p; v.alvo = a; v.raio = r; } v.pinta(); };
    v.foca = function (f) { var y = v.yaw, p = v.pitch, a = v.alvo.clone(), r = v.raio; foco = f; v.mexeu = false; olha(); var y1 = v.yaw, p1 = v.pitch, a1 = v.alvo.clone(), r1 = v.raio; y = y % (Math.PI * 2); if (y1 - y > Math.PI) y += Math.PI * 2; if (y - y1 > Math.PI) y -= Math.PI * 2;
      v.anima(900, function (t) { v.yaw = y + (y1 - y) * t; v.pitch = p + (p1 - p) * t; v.alvo.lerpVectors(a, a1, t); v.raio = r + (r1 - r) * t; }); };
    return v;
  };

  /* ---------- relevo do mapa de calor ---------- */
  RX.relevo = function (host, hm, o) {
    /* relevo baixo, com borda que some na grama; as linhas do campo acompanham o relevo e ficam sempre à vista */
    o = Object.assign({ yaw: 0, pitch: 1.02, fov: 22, grama: COR.grama, faixa: COR.faixa, alto: 4.5 }, o); var v = new Vista(host, o), GX = 16, GY = 10, NX = 126, NY = 82, grupo;
    function calor(x, z) { var u = (x + 52.5) / 105 * GX, w = (z + 34) / 68 * GY, s = 0; for (var r = 0; r < GY; r++) for (var k = 0; k < GX; k++) { var q = +hm[r * GX + k]; if (!q) continue; var dx = u - k - .5, dy = w - (GY - 1 - r) - .5; s += q * Math.exp(-(dx * dx + dy * dy) / .95); } return s; }
    function monta() {
      v.limpa(); var campo = gramado(v, false, o.grama, '#ffffff'); v.raiz.add(campo); listras(v, o.faixa, 0); grupo = new T.Group(); v.raiz.add(grupo);
      var g = new T.PlaneGeometry(105, 68, NX, NY); g.rotateX(-Math.PI / 2); var p = g.attributes.position, z = [], mx = 0, i, k;
      for (i = 0; i < p.count; i++) { z.push(calor(p.getX(i), p.getZ(i))); mx = Math.max(mx, z[i]); }
      var pal = [[0, cor('#5c0a18')], [.3, cor('#8f1024')], [.65, cor('#ff2b45')], [1, cor('#ffc9b8')]], cs = new Float32Array(p.count * 4), c = new T.Color();
      for (i = 0; i < p.count; i++) { var t = mx ? z[i] / mx : 0, a = Math.max(0, Math.min(1, (t - .03) / .2)); p.setY(i, .08 + t * o.alto); for (k = 1; k < 3; k++) if (t <= pal[k][0]) break; c.copy(pal[k - 1][1]).lerp(pal[k][1], (t - pal[k - 1][0]) / (pal[k][0] - pal[k - 1][0])); c.toArray(cs, i * 4); cs[i * 4 + 3] = a * a * (3 - 2 * a) * .95; }
      g.setAttribute('color', new T.BufferAttribute(cs, 4)); g.computeVertexNormals();
      grupo.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false })));
      var L = campo.userData.L, P = []; for (i = 0; i < L.length; i += 2) { var n = Math.max(1, Math.ceil(L[i].distanceTo(L[i + 1]) / 1.2)); for (k = 0; k < n; k++) [k, k + 1].forEach(function (m) { var q = L[i].clone().lerp(L[i + 1], m / n); q.y = .16 + (mx ? calor(q.x, q.z) / mx : 0) * o.alto; P.push(q); }); }
      campo.userData.risco.visible = false; var ls = linhas(P, '#ffffff', .8); ls.material.depthTest = false; ls.renderOrder = 2; grupo.add(ls);
      v.enquadra(cantos(-54, 54, -1, 3, -36, 36));
    }
    v.refaz = monta; monta(); v.entrada = function () { v.anima(900, function (t) { grupo.scale.y = Math.max(.001, t); }); }; return v;
  };

  /* ---------- bolas empilhadas: contagem de gols ---------- */
  RX.bolas = function (host, o) {
    o = Object.assign({ yaw: -.35, pitch: .26, fov: 14, maxYaw: .5, sombra: .25 }, o); var v = new Vista(host, o), B = [];
    function monta() {
      v.limpa(); B = []; var x = 0, r = .5, geo = new T.SphereGeometry(r * .97, 28, 20), topo = 0;
      o.itens.forEach(function (it) { var m = mat(it.cor), c = it.colunas || 3; for (var i = 0; i < it.n; i++) { var f = Math.floor(i / c), b = new T.Mesh(geo, m); b.castShadow = b.receiveShadow = true; b.position.set(x + (i % c) + .5, f + .5, 0); b.userData.y = f + .5; v.raiz.add(b); B.push(b); topo = Math.max(topo, f + 1); }
        v.etiqueta(it.nome, new T.Vector3(x + c / 2, -.55, .5), 'v3-cat'); v.etiqueta(String(it.n), new T.Vector3(x + c / 2, Math.ceil(it.n / c) + .55, 0), 'v3-val'); x += c + 1.1; });
      var f = chaoSombra(x + 8, 8, o.sombra); f.position.x = x / 2; v.raiz.add(f); v.enquadra(cantos(-.2, x - .9, -.9, topo + 1, -.5, .5));
    }
    v.refaz = monta; monta(); v.entrada = function () { v.anima(1100, function (t) { B.forEach(function (b, i) { var q = Math.max(0, Math.min(1, t * 1.8 - i / B.length * .8)); b.position.y = b.userData.y + (1 - q) * 9; b.visible = q > 0; }); }); }; return v;
  };
})();
