/* Kubernetes na colmeia: desenha o cluster em blocos isométricos, em SVG, e anima a troca entre estados.
   Uso: var palco = Colmeia.criar(svg, {clicavel}); palco.desenhar(estado);
   O formato do estado está em trilhas/specs/kubernetes-na-colmeia.md.

   A arte isométrica (blocos com sombra e contorno, slabs, setas, pacotes de tráfego, câmera)
   foi adaptada do projeto Kubernetes Visual, de André Luiz:
   https://github.com/andrentfs/kubernetes-visual
   Trechos adaptados sob a licença MIT:
     Copyright (c) 2026 André Luiz
     Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
     associated documentation files (the "Software"), to deal in the Software without restriction,
     including without limitation the rights to use, copy, modify, merge, publish, distribute,
     sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is
     furnished to do so, subject to the following conditions: The above copyright notice and this
     permission notice shall be included in all copies or substantial portions of the Software.
     THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var U = 27, UX = U * 0.866, UY = U * 0.5;
  function P(x, y) { return [(x - y) * UX, (x + y) * UY]; }
  function at(a, b) { return [(a + b) / 2, (b - a) / 2]; } // posição na tela, em unidades da grade
  function f1(v) { return +v.toFixed(1); }

  var COR = {
    blue: ['#e3eefb', '#cfe1f6', '#bcd3ef', '#a6c3e8'], green: ['#e4f3d9', '#d1e9c2', '#c3e1b2', '#afd59a'],
    orange: ['#fee8d0', '#fcd4ad', '#f9c697', '#f2b07a'], yellow: ['#fff4d8', '#fee7b0', '#fbd98a', '#f4c865'],
    violet: ['#f0e8fa', '#e2d6f4', '#d2c2ed', '#bfaae3'], grey: ['#eeeae3', '#e1dbd1', '#d0c8bb', '#c1b7a8'],
    red: ['#f9dcd8', '#f1c3bd', '#e6aaa3', '#d9928a'], paper: ['#fffaf3', '#f7efe4', '#eee4d6', '#e1d6c5']
  };
  var IC = {
    pod: '<path d="M0 -11 10 -5.5v11L0 11l-10-5.5v-11Z"/><path d="M-10 -5.5 0 0l10-5.5M0 0v11"/>',
    svc: '<circle cx="-7" cy="0" r="3.2"/><circle cx="8" cy="-8" r="3"/><circle cx="8" cy="0" r="3"/><circle cx="8" cy="8" r="3"/><path d="M-3.8 0H5M-4.5-1.8 5-6.5M-4.5 1.8 5 6.5"/>',
    api: '<path d="M-4 -9c-4 0-4 2-4 5s-3 4-3 4 3 1 3 4 0 5 4 5M4 -9c4 0 4 2 4 5s3 4 3 4-3 1-3 4 0 5-4 5"/>',
    db: '<ellipse cx="0" cy="-6" rx="9" ry="3.5"/><path d="M-9 -6v12c0 2 4 3.5 9 3.5s9-1.5 9-3.5V-6M-9 0c0 2 4 3.5 9 3.5S9 2 9 0"/>',
    cal: '<rect x="-10" y="-8" width="20" height="17" rx="2.5"/><path d="M-10 -3h20M-5 -11v5M5 -11v5M-4 3h2M2 3h2"/>',
    loop: '<path d="M8 -4a9 9 0 1 0 1 7"/><path d="M9 -10v6H3"/>',
    term: '<rect x="-11" y="-9" width="22" height="18" rx="2.5"/><path d="M-6 -3l4 3-4 3M1 4h5"/>',
    gauge: '<path d="M-10 5a10 10 0 1 1 20 0"/><path d="M0 5 5 -3"/>',
    globe: '<circle r="10"/><path d="M-10 0h20M0 -10c-5 5-5 15 0 20M0 -10c5 5 5 15 0 20"/>',
    log: '<path d="M-8 -9h12l4 4v14H-8Z"/><path d="M-4 -2h8M-4 3h8"/>',
    lock: '<rect x="-8" y="-2" width="16" height="12" rx="2"/><path d="M-5 -2v-4a5 5 0 0 1 10 0v4"/>',
    link: '<path d="M-2 5-5 8a4 4 0 0 1-6-6l3-3M2-5l3-3a4 4 0 0 1 6 6l-3 3M-4 4l8-8"/>'
  };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  // Polígono com cantos arredondados.
  function rp(a, r) {
    var n = a.length, d = '';
    for (var i = 0; i < n; i++) {
      var p0 = a[(i - 1 + n) % n], p1 = a[i], p2 = a[(i + 1) % n];
      var l1 = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]), l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      var r1 = Math.min(r, l1 / 2.2), r2 = Math.min(r, l2 / 2.2);
      var A = [p1[0] + (p0[0] - p1[0]) / l1 * r1, p1[1] + (p0[1] - p1[1]) / l1 * r1];
      var B = [p1[0] + (p2[0] - p1[0]) / l2 * r2, p1[1] + (p2[1] - p1[1]) / l2 * r2];
      d += (i ? 'L' : 'M') + f1(A[0]) + ' ' + f1(A[1]) + 'Q' + f1(p1[0]) + ' ' + f1(p1[1]) + ' ' + f1(B[0]) + ' ' + f1(B[1]);
    }
    return d + 'Z';
  }
  function pl(a) { return a.map(function (p) { return f1(p[0]) + ',' + f1(p[1]); }).join(' '); }
  function pill(x, y, t, tom) {
    var w = String(t).length * 7.6 + 20;
    return '<g class="pill ' + (tom || '') + '" transform="translate(' + f1(x) + ',' + f1(y) + ')"><rect x="' + f1(-w / 2) + '" y="-12" width="' + f1(w) + '" height="24" rx="12"/><text y="4.5">' + esc(t) + '</text></g>';
  }
  // Rótulo na frente do bloco; se não couber, vira uma etiqueta embaixo.
  function rotulo(e, a, b, h, cls) {
    var n = String(e.lb).length, k = b / a;
    for (var fs = e.s < 2.1 ? 13.5 : 15; fs >= 9.5; fs -= 0.5) {
      var w = n * fs * 0.61, cap = fs * 0.72, topo = b - h + 3, base = b - (w / 2) * k - 3;
      if (base - topo >= cap) return '<text x="0" y="' + f1((topo + base) / 2 + cap / 2) + '" class="' + cls + '" style="font-size:' + fs + 'px">' + esc(e.lb) + '</text>';
    }
    return pill(0, b + 20, e.lb);
  }

  var DESENHO = {
    block: function (e) {
      var a = e.s * UX, b = e.s * UY, h = e.h, c = e.st === 'dead' ? 'grey' : e.c, r = Math.min(10, a * 0.18), g = e.grad;
      var topo = [[0, -b - h], [a, -h], [0, b - h], [-a, -h]], dir = [[0, b - h], [a, -h], [a, 0], [0, b]];
      var fora = [[0, -b - h], [a, -h], [a, 0], [0, b], [-a, 0], [-a, -h]];
      var s = '';
      if (e.anel) s += '<path d="' + rp([[0, -b - 9], [a + 16, 0], [0, b + 9], [-a - 16, 0]], 8) + '" class="anel ' + e.anel + '"/>';
      if (e.st === 'pend') {
        s += '<path d="' + rp(fora, r) + '" class="fantasma"/><polyline points="' + pl([[-a + 3, -h + 2], [0, b - h], [a - 3, -h + 2]]) + '" class="fantasma" style="fill:none"/>' + rotulo(e, a, b, h, 'gt');
      } else {
        s += '<path d="' + rp([[0, -b + 6], [a + 4, 8], [0, b + 12], [-a - 4, 8]], r) + '" class="sombra" filter="url(#' + g + '-blur)"/>' +
          '<path d="' + rp(fora, r) + '" fill="url(#' + g + '-' + c + '-s)"/>' +
          '<path d="' + rp(dir, r * 0.5) + '" fill="#3a2a14" opacity=".07"/>' +
          '<path d="' + rp(topo, r) + '" fill="url(#' + g + '-' + c + '-t)"/>' +
          '<polyline points="' + pl([[-a + r, -h + 2.5], [0, b - h + 2.5], [a - r, -h + 2.5]]) + '" class="brilho"/>' +
          '<path d="M0 ' + f1(b - h + 2) + 'V' + f1(b - 2) + '" stroke="#211e1b" stroke-opacity=".18" stroke-width="1.5"/>' +
          '<path d="' + rp(fora, r) + '" class="contorno"/>' +
          '<polyline points="' + pl([[-a + r * 0.6, -h + r * 0.3], [0, b - h], [a - r * 0.6, -h + r * 0.3]]) + '" class="contorno"/>';
        if (e.st === 'dead') {
          var k = Math.min(a * 0.3, 12);
          s += '<path d="M' + (-k) + ' ' + f1(-h - k * 0.6) + 'L' + k + ' ' + f1(-h + k * 0.6) + 'M' + k + ' ' + f1(-h - k * 0.6) + 'L' + (-k) + ' ' + f1(-h + k * 0.6) + '" stroke="#c0392b" stroke-width="3.5" stroke-linecap="round"/>';
        } else if (e.ic) {
          s += '<g class="icone" transform="translate(0,' + f1(-h) + ') scale(' + f1(Math.min(1, e.s / 2)) + ')">' + IC[e.ic] + '</g>';
        }
        s += rotulo(e, a, b, h, 'bt');
      }
      var y = -b - h - 17 - (e._bo || 0);
      if (e._bo > 6) s += '<path d="M0 ' + f1(-b - h - 3) + 'V' + f1(y + 12) + '" class="guia"/>';
      if (e.b) s += pill(0, y, e.b[0], e.b[1] || '');
      return s;
    },
    slab: function (e) {
      var t = e.th, g = e.grad;
      var c = [[0, 0], [e.w * UX, e.w * UY], [(e.w - e.d) * UX, (e.w + e.d) * UY], [-e.d * UX, e.d * UY]];
      var T = c.map(function (p) { return [p[0], p[1] - t]; }), r = 10;
      var caido = e.st === 'down', papel = e.c === 'paper' && !caido;
      var fT = papel ? 'class="laje-t"' : 'fill="url(#' + g + '-' + (caido ? 'red' : e.c) + '-t)"';
      var fS = papel ? 'class="laje-s"' : 'fill="url(#' + g + '-' + (caido ? 'red' : e.c) + '-s)"';
      var sil = [T[0], T[1], c[1], c[2], c[3], T[3]];
      var s = '<path d="' + rp(c.map(function (p) { return [p[0], p[1] + 8]; }), r) + '" class="sombra" filter="url(#' + g + '-blur)"/>' +
        '<path d="' + rp(sil, r) + '" ' + fS + '/><path d="' + rp([T[2], T[1], c[1], c[2]], r * 0.5) + '" fill="#3a2a14" opacity=".06"/>' +
        '<path d="' + rp(T, r) + '" ' + fT + '/>';
      if (e.st === 'hi') s += '<path d="' + rp(T, r) + '" fill="none" class="laje-hi"/>';
      s += '<path d="' + rp(sil, r) + '" class="laje-c"/><polyline points="' + pl([[T[3][0] + r * 0.7, T[3][1] + r * 0.35], T[2], [T[1][0] - r * 0.7, T[1][1] + r * 0.35]]) + '" class="laje-c" stroke-linejoin="round"/>';
      if (e.gente) {
        var n = e.gente, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), pal = ['#a6c3e8', '#afd59a', '#f2b07a', '#bfaae3', '#f4c865'], lista = [];
        for (var i = 0; i < n; i++) lista.push([(i % cols + 0.5) * e.w / cols, (Math.floor(i / cols) + 0.5) * e.d / rows, pal[(i * 7) % 5]]);
        lista.sort(function (p, q) { return (p[0] + p[1]) - (q[0] + q[1]); }).forEach(function (q, pi) {
          var pt = P(q[0], q[1]), y = pt[1] - t;
          s += '<g class="pessoa" style="animation-delay:' + (300 + pi * 70) + 'ms"><rect x="' + f1(pt[0] - 6) + '" y="' + f1(y - 19) + '" width="12" height="17" rx="6" fill="' + q[2] + '" stroke="#211e1b" stroke-width="1.6"/><circle cx="' + f1(pt[0]) + '" cy="' + f1(y - 25) + '" r="5.3" fill="' + q[2] + '" stroke="#211e1b" stroke-width="1.6"/></g>';
        });
      }
      if (e.lb) {
        var m = e.lr ? [(c[2][0] + c[1][0]) / 2 + 10, (c[2][1] + c[1][1]) / 2 + 22] : [(c[3][0] + c[2][0]) / 2 - 8, (c[3][1] + c[2][1]) / 2 + 22];
        s += pill(m[0], m[1], caido ? e.lb + ', NotReady' : e.lb, caido ? 'ruim' : '');
      }
      return s;
    }
  };

  function limites(e) {
    var pt = P(e.x, e.y), x = pt[0], y = pt[1], z = e.z || 0;
    if (e.t === 'block') {
      var a = e.s * UX, b = e.s * UY, lw = e.b ? e.b[0].length * 7.6 + 20 : 0;
      return [x - Math.max(a + 18, lw / 2 + 6), y - z - b - e.h - (e.b ? 34 : 12) - (e._bo || 0), x + Math.max(a + 18, lw / 2 + 6), y - z + b + 14];
    }
    var c = [[0, 0], [e.w * UX, e.w * UY], [(e.w - e.d) * UX, (e.w + e.d) * UY], [-e.d * UX, e.d * UY]];
    var xs = c.map(function (p) { return p[0]; }), ys = c.map(function (p) { return p[1]; });
    return [x + Math.min.apply(null, xs) - (e.lb ? 60 : 10), y - z - e.th - (e.gente ? 34 : 6), x + Math.max.apply(null, xs) + 10, y - z + Math.max.apply(null, ys) + (e.lb ? 40 : 12)];
  }
  function forma(e) {
    var pt = P(e.x, e.y), x = pt[0], y = pt[1], z = e.z || 0;
    if (e.t === 'block') {
      var a = e.s * UX, b = e.s * UY, Y = y - z;
      return { c: [x, Y], poly: [[x, Y - b], [x + a, Y], [x, Y + b], [x - a, Y]] };
    }
    var c = [[0, 0], [e.w * UX, e.w * UY], [(e.w - e.d) * UX, (e.w + e.d) * UY], [-e.d * UX, e.d * UY]].map(function (p) { return [x + p[0], y - z - e.th + p[1]]; });
    return { c: [(c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2], poly: c };
  }
  function saida(S, ux, uy) {
    var melhor = 0, cx = S.c[0], cy = S.c[1], p = S.poly;
    for (var i = 0; i < p.length; i++) {
      var x1 = p[i][0], y1 = p[i][1], x2 = p[(i + 1) % p.length][0], y2 = p[(i + 1) % p.length][1];
      var ex = x2 - x1, ey = y2 - y1, den = ux * ey - uy * ex;
      if (Math.abs(den) < 1e-9) continue;
      var t = ((x1 - cx) * ey - (y1 - cy) * ex) / den, u = ((x1 - cx) * uy - (y1 - cy) * ux) / den;
      if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) melhor = Math.max(melhor, t);
    }
    return melhor;
  }
  function ligar(a, b) {
    var A = forma(a), B = forma(b), dx = B.c[0] - A.c[0], dy = B.c[1] - A.c[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    var ta = Math.min(saida(A, ux, uy) + 7, L * 0.42), tb = Math.min(saida(B, -ux, -uy) + 7, L * 0.42);
    return 'M' + f1(A.c[0] + ux * ta) + ' ' + f1(A.c[1] + uy * ta) + 'L' + f1(B.c[0] - ux * tb) + ' ' + f1(B.c[1] - uy * tb);
  }
  function profundidade(e) { return e.t === 'block' ? (e.x + e.y + (e.z || 0) / 40) : -999; }

  // Etiquetas (b) sobem quando bateriam em outro bloco.
  function desencavalar(lista) {
    var blocos = lista.filter(function (e) { return e.t === 'block'; }), postos = [];
    function corpo(e) { var pt = P(e.x, e.y), a = e.s * UX, b = e.s * UY, z = e.z || 0; return [pt[0] - a, pt[1] - z - b - e.h, pt[0] + a, pt[1] - z + b]; }
    blocos.filter(function (e) { return e.b; }).sort(function (p, q) { return profundidade(q) - profundidade(p); }).forEach(function (e) {
      var pt = P(e.x, e.y), b = e.s * UY, z = e.z || 0, bw = e.b[0].length * 7.6 + 20, topo = pt[1] - z - b - e.h;
      var r = [pt[0] - bw / 2 - 3, topo - 29, pt[0] + bw / 2 + 3, topo - 5];
      var obs = postos.concat(blocos.filter(function (o) { return o !== e && profundidade(o) > profundidade(e); }).map(corpo));
      var off = 0;
      for (var k = 0; k < 12; k++) {
        var bate = obs.filter(function (p) { return r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1]; })[0];
        if (!bate) break;
        var d = r[3] - bate[1] + 4;
        if (off + d > 90) break;
        off += d; r = [r[0], r[1] - d, r[2], r[3] - d];
      }
      e._bo = off; postos.push(r);
    });
  }

  // ---------- Onde cada peça do estado fica, em unidades da grade ----------
  // Dois arranjos: largo (nodes lado a lado) e estreito (nodes empilhados, para o celular).
  var K = 7.6;
  var SL = [[1.4, 1.3], [4.3, 1.3], [7.2, 1.3], [1.4, 3.9], [4.3, 3.9], [7.2, 3.9]];
  var COMP = [['api', 'API server', 'api'], ['etcd', 'etcd', 'db'], ['sched', 'scheduler', 'cal'], ['ctrl', 'controller', 'loop']];
  var ARRANJO = {
    largo: {
      nos: [[0, 0], [K, -K], [2 * K, -2 * K]],
      cp: { c: at(30, -17), w: 10.6, off: 2.7, s: 1.9, h: 38 },
      gente: 4,
      fila: function (i) { return at(-14 + (i % 3) * 4.6, -14 + Math.floor(i / 3) * 5); },
      lugar: {
        kubectl: at(3, -10), usuarios: at(5, -21), ingress: at(10.5, -13.5), svc: at(16.9, -6.1),
        cm: at(9, -16), secret: at(18, -14), hpa: at(-5, -6.1), pvc: at(9, -14), pv: at(26, -6)
      }
    },
    estreito: {
      nos: [at(0, 0), at(0, 15.5), at(0, 31)],
      cp: { c: at(0.5, -26), w: 7.4, off: 1.85, s: 1.45, h: 30 },
      gente: 3,
      fila: function (i) { return at(-8.6, 4 + i * 4.2); },
      lugar: {
        kubectl: at(-5, -13), usuarios: at(10, -16.5), ingress: at(-4.5, -13), svc: at(2, -6),
        cm: at(-5.5, -5), secret: at(8.5, -6), hpa: at(-5.5, -5), pvc: at(8.5, -6), pv: at(8.5, -17)
      }
    }
  };
  var OBJ = {
    cm: { c: 'yellow', ic: 'log' }, secret: { c: 'yellow', ic: 'lock' }, hpa: { c: 'violet', ic: 'gauge' }, pvc: { c: 'yellow', ic: 'link' }
  };

  function blk(id, xy, c, lb, o) {
    o = o || {};
    return { id: id, t: 'block', x: xy[0], y: xy[1], z: o.z || 0, s: o.s || 2.6, h: o.h || 40, c: c, lb: lb, ic: o.ic, st: o.st || '', b: o.b, anel: o.anel };
  }

  function entidades(e, AR) {
    var L = [], meta = {};
    function add(x, m) { L.push(x); meta[x.id] = m || {}; }
    var idxNo = {};
    (e.nos || []).forEach(function (n, i) {
      idxNo[n.id] = i;
      add({ id: n.id, t: 'slab', x: AR.nos[i][0], y: AR.nos[i][1], w: 8.6, d: 5.2, th: 12, c: 'paper', lb: n.nome, st: n.st === 'caido' ? 'down' : n.hi ? 'hi' : '' },
        { tipo: 'no', cls: 'no st-' + (n.st || 'ok'), rotulo: n.nome + (n.st === 'caido' ? ', fora do ar' : '') });
    });
    if (e.cp) {
      var hi = e.cp.hi || [];
      var CP = AR.cp.c, o2 = AR.cp.off;
      add({ id: 'cp', t: 'slab', x: CP[0] - AR.cp.w / 2, y: CP[1] - AR.cp.w / 2, w: AR.cp.w, d: AR.cp.w, th: 12, c: 'violet', lb: 'control plane', lr: 1 }, { tipo: 'painel' });
      COMP.forEach(function (k, i) {
        var on = hi.indexOf(k[0]) >= 0;
        var sx = i < 2 ? o2 : -o2, sy = i % 2 ? -o2 : o2;
        add(blk(k[0], [CP[0] + sx, CP[1] + sy], on ? 'violet' : 'paper', k[1], { z: 12, s: AR.cp.s, h: AR.cp.h, ic: k[2], anel: on ? 'hi' : '' }), { tipo: 'chip' });
      });
    }
    var fila = 0;
    (e.pods || []).forEach(function (p) {
      var xy;
      if (p.no && idxNo[p.no] != null) {
        var n = AR.nos[idxNo[p.no]], s = SL[p.slot % 6];
        xy = [n[0] + s[0], n[1] + s[1]];
      } else {
        if (fila >= 6) return;
        xy = AR.fila(fila);
        fila++;
      }
      var st = p.st || 'ok', v = p.v || 1;
      var o = { z: xy && p.no ? 12 : 0, s: 1.6, h: 27, ic: p.r === 'db' ? 'db' : 'pod' };
      var cor = v === 2 ? 'yellow' : 'blue';
      if (st === 'pendente') o.st = 'pend';
      if (st === 'erro') o.st = 'dead';
      if (st === 'perdido') { cor = 'grey'; o.b = ['Unknown', 'ruim']; }
      if (st === 'saindo') o.b = ['Terminating'];
      if (st === 'nao-pronto') o.b = ['0/1 pronto', 'ruim'];
      if (st === 'novo') o.anel = 'novo';
      if (p.hi) o.anel = 'hi';
      var x = blk(p.id, xy, cor, p.r || ('v' + v), o);
      x.pod = 1; x.saindo = st === 'saindo';
      add(x, {
        tipo: 'pod', cls: 'pod v' + v + ' st-' + st,
        rotulo: 'Pod ' + p.id + ', versão ' + v + ', ' + ({ ok: 'rodando', novo: 'subindo', pendente: 'pendente', saindo: 'saindo', erro: 'com erro', 'nao-pronto': 'fora do Service', perdido: 'sem resposta' }[st] || st)
      });
    });
    if (e.kubectl) add(blk('kubectl', AR.lugar.kubectl, 'orange', 'kubectl', { s: 2.3, h: 36, ic: 'term', b: e.kubectl.sub ? [e.kubectl.sub] : null, anel: e.kubectl.hi ? 'hi' : '' }), { tipo: 'chip' });
    if (e.usuarios) {
      var u = AR.lugar.usuarios;
      var gt = AR.gente;
      add({ id: 'usuarios', t: 'slab', x: u[0] - gt / 2, y: u[1] - gt / 2, w: gt, d: gt, th: 10, c: 'paper', gente: Math.min(e.usuarios, 9), lb: 'usuários' }, { tipo: 'chip' });
    }
    if (e.ingress) add(blk('ingress', AR.lugar.ingress, 'yellow', 'Ingress', { ic: 'globe', b: [e.ingress.sub || 'loja.com.br'], anel: e.ingress.hi ? 'hi' : '' }), { tipo: 'chip' });
    if (e.svc) add(blk('svc', AR.lugar.svc, 'orange', 'Service', { ic: 'svc', b: [e.svc.nome || 'loja'], anel: e.svc.hi ? 'hi' : '' }), { tipo: 'chip' });
    (e.objs || []).forEach(function (o) {
      add(blk(o.id, AR.lugar[o.id], OBJ[o.id].c, o.nome, { s: 2.3, h: 34, ic: OBJ[o.id].ic, b: o.sub ? [o.sub, o.alerta ? 'ruim' : ''] : null, anel: o.hi ? 'hi' : '' }), { tipo: 'chip' });
    });
    if (e.pv) add(blk('pv', AR.lugar.pv, 'green', 'PV', { s: 2.3, h: 34, ic: 'db', b: [e.pv.sub || 'disco 10 GiB'], anel: e.pv.hi ? 'hi' : '' }), { tipo: 'chip' });
    return { lista: L, meta: meta };
  }

  // ---------- Palco ----------
  var conta = 0;
  function criar(svg, opcoes) {
    opcoes = opcoes || {};
    var g = 'cz' + (++conta);
    svg.classList.add('colmeia');
    svg.innerHTML = '';
    var defs = document.createElementNS(NS, 'defs');
    defs.innerHTML = Object.keys(COR).map(function (k) {
      var c = COR[k];
      return '<linearGradient id="' + g + '-' + k + '-t" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>' +
        '<linearGradient id="' + g + '-' + k + '-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[2] + '"/><stop offset="1" stop-color="' + c[3] + '"/></linearGradient>';
    }).join('') +
      '<filter id="' + g + '-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>' +
      '<pattern id="' + g + '-iso" width="' + f1(2 * UX) + '" height="' + f1(2 * UY) + '" patternUnits="userSpaceOnUse"><path d="M0 ' + f1(UY) + 'L' + f1(UX) + ' 0L' + f1(2 * UX) + ' ' + f1(UY) + 'L' + f1(UX) + ' ' + f1(2 * UY) + 'Z" class="grade"/></pattern>' +
      '<marker id="' + g + '-seta" viewBox="0 0 12 10" refX="11" refY="5" markerWidth="11" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0.5L12 5L0 9.5z" class="ponta"/></marker>';
    svg.appendChild(defs);
    function camada(cls) { var x = document.createElementNS(NS, 'g'); if (cls) x.setAttribute('class', cls); svg.appendChild(x); return x; }
    var fundo = document.createElementNS(NS, 'rect');
    fundo.setAttribute('fill', 'url(#' + g + '-iso)');
    svg.appendChild(fundo);
    var bg = camada(), lk = camada('ligacoes'), fg = camada(), pk = camada('pacotes');
    lk.setAttribute('aria-hidden', 'true'); pk.setAttribute('aria-hidden', 'true');
    var modo = 'largo', assinLinhas = null, vivos = new Map(), vb = null, anim = 0, primeira = true, ultimo = null, tLinhas = 0, tOrdem = 0;
    var calmo = function () { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; };

    function aplicarVB(v) {
      vb = v;
      svg.setAttribute('viewBox', v.map(f1).join(' '));
      fundo.setAttribute('x', v[0] - v[2]); fundo.setAttribute('y', v[1] - v[3]);
      fundo.setAttribute('width', v[2] * 3); fundo.setAttribute('height', v[3] * 3);
    }
    // Câmera: enquadra a cena (base) e aplica a lupa (zoom) e o arrasto (ox, oy).
    var base = null, zoom = 1, ox = 0, oy = 0, NIVEIS = [1, 1.5, 2, 3];
    function comZoom() {
      var w = base[2] / zoom, h = base[3] / zoom, mx = (base[2] - w) / 2, my = (base[3] - h) / 2;
      ox = Math.max(-mx, Math.min(mx, ox)); oy = Math.max(-my, Math.min(my, oy));
      return [base[0] + mx + ox, base[1] + my + oy, w, h];
    }
    function ir(alvo, instante) {
      cancelAnimationFrame(anim);
      if (!vb || instante || calmo()) { aplicarVB(alvo); return; }
      var ini = vb.slice(), t0 = performance.now(), D = 850;
      anim = requestAnimationFrame(function passo2(n) {
        var k = Math.min(1, (n - t0) / D);
        k = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        aplicarVB(ini.map(function (v, i) { return v + (alvo[i] - v) * k; }));
        if (k < 1) anim = requestAnimationFrame(passo2);
      });
    }
    function camera(lista, instante) {
      var b = [1e9, 1e9, -1e9, -1e9];
      lista.forEach(function (e) { var q = limites(e); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; });
      var pad = 14, cw = svg.clientWidth || 640, ch = svg.clientHeight || 480, A = cw / ch;
      var x = b[0] - pad, y = b[1] - pad, w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2;
      var minW = cw < 560 ? 300 : 560;
      if (w < minW) { x -= (minW - w) / 2; w = minW; }
      var topo = 46 * Math.max(w / cw, h / ch); y -= topo; h += topo; // espaço da lupa
      if (w / h < A) { var nw = h * A; x -= (nw - w) / 2; w = nw; } else { var nh = w / A; y -= (nh - h) / 2; h = nh; }
      base = [x, y, w, h];
      ir(comZoom(), instante);
    }

    // Lupa: botões de mais e menos, arrastar para mover e tela cheia.
    var tela = svg.parentNode, ctl = document.createElement('div');
    ctl.className = 'lupa';
    ctl.setAttribute('role', 'group');
    ctl.setAttribute('aria-label', 'Zoom do desenho');
    ctl.innerHTML = '<button type="button" data-z="-" aria-label="Diminuir o zoom">−</button>' +
      '<button type="button" data-z="0" class="lupa-nivel" aria-label="Voltar ao tamanho normal">100%</button>' +
      '<button type="button" data-z="+" aria-label="Aumentar o zoom">+</button>' +
      (tela.requestFullscreen ? '<button type="button" data-z="tela" aria-label="Abrir em tela cheia" aria-pressed="false">⛶</button>' : '');
    tela.appendChild(ctl);
    var bMenos = ctl.querySelector('[data-z="-"]'), bMais = ctl.querySelector('[data-z="+"]'), bNivel = ctl.querySelector('.lupa-nivel'), bTela = ctl.querySelector('[data-z="tela"]');
    function marcar() {
      bNivel.textContent = Math.round(zoom * 100) + '%';
      bMenos.disabled = zoom <= NIVEIS[0];
      bMais.disabled = zoom >= NIVEIS[NIVEIS.length - 1];
      tela.classList.toggle('ampliada', zoom > 1);
    }
    function mudarZoom(z) {
      if (!base) return;
      if (z === 1) { ox = 0; oy = 0; }
      else { var r = z / zoom; ox *= r; oy *= r; }
      zoom = z; marcar(); ir(comZoom(), false);
    }
    ctl.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      var i = NIVEIS.indexOf(zoom), q = b.getAttribute('data-z');
      if (q === '+') mudarZoom(NIVEIS[Math.min(NIVEIS.length - 1, i + 1)]);
      else if (q === '-') mudarZoom(NIVEIS[Math.max(0, i - 1)]);
      else if (q === '0') mudarZoom(1);
      else if (q === 'tela') { if (document.fullscreenElement === tela) document.exitFullscreen(); else tela.requestFullscreen().catch(function () {}); }
    });
    document.addEventListener('fullscreenchange', function () {
      var cheia = document.fullscreenElement === tela;
      if (bTela) { bTela.setAttribute('aria-pressed', cheia ? 'true' : 'false'); bTela.setAttribute('aria-label', cheia ? 'Sair da tela cheia' : 'Abrir em tela cheia'); }
    });
    var arr = null, arrastou = false;
    svg.addEventListener('pointerdown', function (ev) {
      if (zoom <= 1 || ev.button !== 0) return;
      arr = { x: ev.clientX, y: ev.clientY, ox: ox, oy: oy, id: ev.pointerId }; arrastou = false;
    });
    svg.addEventListener('pointermove', function (ev) {
      if (!arr || ev.pointerId !== arr.id) return;
      var dx = ev.clientX - arr.x, dy = ev.clientY - arr.y;
      if (!arrastou && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!arrastou) { arrastou = true; svg.setPointerCapture(ev.pointerId); tela.classList.add('arrastando'); }
      var k = vb[2] / (svg.clientWidth || 1);
      ox = arr.ox - dx * k; oy = arr.oy - dy * k;
      cancelAnimationFrame(anim); aplicarVB(comZoom());
    });
    function soltar() { arr = null; tela.classList.remove('arrastando'); }
    svg.addEventListener('pointerup', soltar);
    svg.addEventListener('pointercancel', soltar);
    svg.addEventListener('click', function (ev) { if (arrastou) { ev.stopPropagation(); ev.preventDefault(); arrastou = false; } }, true);
    marcar();

    function desenhar(estado) {
      modo = (svg.clientWidth || 640) < 560 ? 'estreito' : 'largo';
      var r = entidades(estado || {}, ARRANJO[modo]);
      var lista = r.lista, porId = {};
      lista.forEach(function (e) { porId[e.id] = e; });
      desencavalar(lista);
      var animar = !calmo();
      camera(lista, primeira);
      var novos = lista.filter(function (e) { return !vivos.has(e.id); }).sort(function (a, b) {
        return ((a.t === 'slab' ? -1e3 : 0) + profundidade(a)) - ((b.t === 'slab' ? -1e3 : 0) + profundidade(b));
      });
      var gap = Math.min(55, 700 / Math.max(1, novos.length)), atraso = {};
      novos.forEach(function (e, i) { atraso[e.id] = primeira ? i * gap : i * 35 + 120; });
      var vistos = {};
      lista.forEach(function (e) {
        vistos[e.id] = 1;
        var el = vivos.get(e.id), novo = !el, pt = P(e.x, e.y), ty = pt[1] - (e.z || 0);
        if (!el) {
          el = document.createElementNS(NS, 'g');
          el.style.transition = 'none';
          el.style.opacity = 0;
          el.style.transform = 'translate(' + f1(pt[0]) + 'px,' + f1(ty - (animar ? (primeira ? 90 : 44) : 0)) + 'px)';
          (e.t === 'slab' ? bg : fg).appendChild(el);
          vivos.set(e.id, el);
        }
        el._saindo = 0;
        el.dataset.id = e.id;
        el.dataset.k = profundidade(e);
        var m = r.meta[e.id] || {};
        el.setAttribute('class', 'ent' + (e.saindo ? ' some' : '') + (m.cls ? ' ' + m.cls : ''));
        e.grad = g;
        var assin = JSON.stringify(e, function (k, v) { return k === 'x' || k === 'y' || k === 'z' ? undefined : v; });
        if (el.dataset.assin !== assin) { el.innerHTML = DESENHO[e.t](e); el.dataset.assin = assin; }
        var clic = opcoes.clicavel && (m.tipo === 'pod' || m.tipo === 'no') ? opcoes.clicavel(m) : null;
        if (clic) { el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', clic); }
        else { el.removeAttribute('role'); el.removeAttribute('tabindex'); el.removeAttribute('aria-label'); }
        if (novo) {
          el.getBoundingClientRect();
          if (animar) {
            el.classList.add('cai');
            el.style.transition = '';
            el.style.transitionDelay = atraso[e.id] + 'ms';
            (function (el2, d) { setTimeout(function () { el2.classList.remove('cai'); el2.style.transitionDelay = ''; }, d + 900); })(el, atraso[e.id]);
          } else el.style.transition = '';
        }
        el.style.transform = 'translate(' + f1(pt[0]) + 'px,' + f1(ty) + 'px)';
        requestAnimationFrame(function () { el.style.opacity = ''; });
      });
      vivos.forEach(function (el, id) {
        if (vistos[id] || el._saindo) return;
        el._saindo = 1;
        el.style.opacity = 0;
        setTimeout(function () { if (el._saindo) { el.remove(); vivos.delete(id); } }, animar ? 480 : 0);
      });
      function ordenar() {
        Array.prototype.slice.call(fg.children).sort(function (a, b) { return a.dataset.k - b.dataset.k; }).forEach(function (x, i) { if (fg.children[i] !== x) fg.appendChild(x); });
      }
      clearTimeout(tOrdem);
      if (primeira) ordenar(); else tOrdem = setTimeout(ordenar, 900);
      ultimo = { estado: estado, porId: porId, lista: lista };
      // Só refaz as setas quando elas ou as pontas mudam: o laboratório redesenha a cada passo.
      var assinL = JSON.stringify((estado.setas || []).map(function (x) {
        var A = porId[x[0]], B = porId[x[1]];
        return A && B ? [x[0], x[1], x[2], A.x, A.y, B.x, B.y] : null;
      }));
      if (assinL !== assinLinhas) {
        assinLinhas = assinL;
        lk.style.opacity = 0; pk.style.opacity = 0;
        clearTimeout(tLinhas);
        tLinhas = setTimeout(linhas, primeira ? Math.min(novos.length * gap + 650, 1500) : (animar ? 650 : 0));
      }
      if (primeira) {
        var centrar = function () {
          var pai = svg.parentNode;
          if (pai && pai.scrollWidth > pai.clientWidth) pai.scrollLeft = (pai.scrollWidth - pai.clientWidth) / 2;
        };
        centrar(); requestAnimationFrame(centrar); window.addEventListener('load', centrar);
      }
      primeira = false;
    }

    // ---------- Setas e pacotes de tráfego ----------
    var PK = { fl: [], ps: [], raf: 0, ultimo: 0, visivel: true };
    function linhas() {
      if (!ultimo) return;
      var porId = ultimo.porId, a = '', F = [], vistos = {};
      (ultimo.estado.setas || []).forEach(function (s) {
        var A = porId[s[0]], B = porId[s[1]];
        if (!A || !B) return;
        var chave = s[0] + '>' + s[1];
        if (vistos[chave]) return;
        vistos[chave] = 1;
        var d = ligar(A, B), o = s[2] || {};
        var cls = 'lnk' + (o.fraca ? ' fraca' : '');
        a += '<path d="' + d + '" class="' + cls + '"' + (o.fraca ? '' : ' marker-end="url(#' + g + '-seta)"') + '/>';
        if (o.fluxo) F.push({ d: d, n: 2 });
      });
      lk.innerHTML = a;
      pararPk(); pk.innerHTML = '';
      lk.style.opacity = 1;
      if (calmo()) {
        F.forEach(function (f) {
          var p = caminho(f.d), L = p.getTotalLength(), fim = Math.max(8, L - 14);
          for (var i = 0; i < f.n; i++) {
            var pt = p.getPointAtLength(fim * (i + 0.5) / f.n), el = pacote();
            el.setAttribute('transform', 'translate(' + f1(pt.x) + ',' + f1(pt.y) + ')');
          }
        });
        pk.style.opacity = 1;
        return;
      }
      lk.querySelectorAll('path.lnk:not(.fraca)').forEach(function (p, i) {
        var L = p.getTotalLength();
        p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
        p.style.transition = 'stroke-dashoffset .55s cubic-bezier(.4,0,.2,1) ' + (i * 70) + 'ms';
        p.getBoundingClientRect();
        p.style.strokeDashoffset = 0;
      });
      var n = lk.querySelectorAll('path').length;
      iniciarPk(F);
      setTimeout(function () { pk.style.opacity = 1; }, Math.min(1200, n * 70 + 420));
    }
    function pacote() {
      var el = document.createElementNS(NS, 'g');
      el.setAttribute('class', 'pkt');
      el.innerHTML = '<circle r="5.5" class="pk"/>';
      pk.appendChild(el);
      return el;
    }
    function caminho(d) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d); p.setAttribute('class', 'pkp');
      pk.appendChild(p);
      return p;
    }
    function pararPk() { cancelAnimationFrame(PK.raf); PK.raf = 0; PK.fl = []; PK.ps = []; }
    function iniciarPk(F) {
      pararPk();
      var VEL = 125;
      PK.fl = F.map(function (f) {
        var p = caminho(f.d), L = p.getTotalLength(), fim = Math.max(8, L - 14);
        return { P: p, fim: fim, vel: VEL, taxa: f.n / (fim / VEL), acc: Math.random() };
      });
      PK.fl.forEach(function (f) { for (var i = 0; i < 2; i++) PK.ps.push({ f: f, d: f.fim * (i + Math.random() * 0.4) / 2, el: pacote() }); });
      if (PK.fl.length) { PK.ultimo = performance.now(); pintarPk(); PK.raf = requestAnimationFrame(tick); }
    }
    function anel(pt) {
      var el = document.createElementNS(NS, 'g');
      el.setAttribute('class', 'fx');
      el.setAttribute('transform', 'translate(' + f1(pt.x) + ',' + f1(pt.y) + ')');
      el.innerHTML = '<circle r="5.5" class="fx-anel"/>';
      pk.appendChild(el);
      setTimeout(function () { el.remove(); }, 700);
    }
    function pintarPk() {
      PK.ps.forEach(function (p) { var pt = p.f.P.getPointAtLength(p.d); p.el.setAttribute('transform', 'translate(' + f1(pt.x) + ',' + f1(pt.y) + ')'); });
    }
    function tick(t) {
      var dt = Math.min(0.05, (t - PK.ultimo) / 1000);
      PK.ultimo = t;
      PK.raf = requestAnimationFrame(tick);
      if (document.hidden || !PK.visivel) return;
      PK.fl.forEach(function (f) {
        f.acc += dt * f.taxa;
        while (f.acc >= 1) { f.acc--; PK.ps.push({ f: f, d: Math.random() * f.vel * 0.05, el: pacote() }); }
      });
      var fica = [];
      PK.ps.forEach(function (p) {
        p.d += p.f.vel * dt;
        if (p.d >= p.f.fim) { anel(p.f.P.getPointAtLength(p.f.fim)); p.el.remove(); return; }
        fica.push(p);
      });
      PK.ps = fica;
      pintarPk();
    }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (es) { PK.visivel = es[0].isIntersecting; PK.ultimo = performance.now(); }).observe(svg);
    }
    window.addEventListener('resize', function () {
      if (!ultimo) return;
      var m = (svg.clientWidth || 640) < 560 ? 'estreito' : 'largo';
      if (m !== modo) { assinLinhas = null; desenhar(ultimo.estado); } else camera(ultimo.lista, true);
    });

    return { desenhar: desenhar, svg: svg };
  }

  window.Colmeia = { criar: criar };
})();
