/* Kubernetes na colmeia: desenha o cluster como uma colmeia em SVG.
   Cada node é um favo, cada Pod é uma célula. Sem dependências.
   Uso: var palco = Colmeia.criar(svg); palco.desenhar(estado);
   O formato do estado está descrito em specs/kubernetes-na-colmeia.md. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var W = 480, H = 600;
  var R_NO = 92, R_POD = 24, DIST = 54;

  // Onde cada peça fica no palco (centro, largura e altura).
  var LUGAR = {
    kubectl: { x: 76, y: 40, w: 120, h: 44 },
    ingress: { x: 240, y: 40, w: 120, h: 44 },
    usuarios: { x: 404, y: 40, w: 120, h: 44 },
    api: { x: 74, y: 125, w: 100, h: 30 },
    etcd: { x: 180, y: 125, w: 100, h: 30 },
    sched: { x: 74, y: 161, w: 100, h: 30 },
    ctrl: { x: 180, y: 161, w: 100, h: 30 },
    cm: { x: 302, y: 112, w: 100, h: 40 },
    secret: { x: 412, y: 112, w: 100, h: 40 },
    hpa: { x: 302, y: 162, w: 100, h: 40 },
    pvc: { x: 412, y: 162, w: 100, h: 40 },
    svc: { x: 240, y: 217, w: 180, h: 34 },
    pv: { x: 72, y: 548, w: 104, h: 44 }
  };
  var NOS = [{ x: 158, y: 345 }, { x: 322, y: 345 }, { x: 240, y: 487 }];
  var NOMES_CP = { api: 'API server', etcd: 'etcd', sched: 'scheduler', ctrl: 'controllers' };
  // Seis células por favo, em volta do nome do node: em cima à esquerda e segue no sentido do relógio.
  var SLOTS = [
    { x: -DIST / 2, y: -46.8 }, { x: DIST / 2, y: -46.8 }, { x: DIST, y: 0 },
    { x: DIST / 2, y: 46.8 }, { x: -DIST / 2, y: 46.8 }, { x: -DIST, y: 0 }
  ];

  function hex(r) {
    var p = [];
    for (var i = 0; i < 6; i++) {
      var a = (60 * i - 90) * Math.PI / 180;
      p.push((r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1));
    }
    return p.join(' ');
  }
  var HEX_NO = hex(R_NO), HEX_POD = hex(R_POD);

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function el(nome, attrs) {
    var e = document.createElementNS(NS, nome);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  function chip(l, rotulo, sub) {
    var t = '<rect x="' + (-l.w / 2) + '" y="' + (-l.h / 2) + '" width="' + l.w + '" height="' + l.h + '" rx="10"/>';
    if (sub) {
      t += '<text class="c-rot" y="-3">' + esc(rotulo) + '</text><text class="c-sub" y="13">' + esc(sub) + '</text>';
    } else {
      t += '<text class="c-rot" y="5">' + esc(rotulo) + '</text>';
    }
    return t;
  }

  // Transforma o estado da cena numa lista de peças com id, tipo, posição e desenho.
  function pecas(e) {
    var lista = [];
    var pos = {};
    function add(id, tipo, x, y, cls, html, extra) {
      pos[id] = { x: x, y: y, tipo: tipo, w: extra && extra.w, h: extra && extra.h };
      lista.push({ id: id, tipo: tipo, x: x, y: y, cls: cls || '', html: html, rotulo: extra && extra.rotulo });
    }
    (e.nos || []).forEach(function (n, i) {
      var c = NOS[i];
      var sub = n.st === 'caido' ? 'NotReady' : (n.sub || 'kubelet');
      add(n.id, 'no', c.x, c.y, 'no st-' + (n.st || 'ok') + (n.hi ? ' hi' : ''),
        '<polygon points="' + HEX_NO + '"/><text class="n-nome" y="-2">' + esc(n.nome) + '</text><text class="n-sub" y="15">' + esc(sub) + '</text>',
        { rotulo: n.nome + (n.st === 'caido' ? ', fora do ar' : '') });
    });
    var fila = 0;
    (e.pods || []).forEach(function (p) {
      var x, y;
      var idx = -1;
      (e.nos || []).forEach(function (n, i) { if (n.id === p.no) idx = i; });
      if (idx >= 0) {
        var s = SLOTS[p.slot % 6];
        x = NOS[idx].x + s.x; y = NOS[idx].y + s.y;
      } else {
        if (fila >= 6) return;
        x = 378 + (fila % 3) * 40; y = 548 + Math.floor(fila / 3) * 40;
        fila++;
      }
      var rot = p.r || ('v' + (p.v || 1));
      add(p.id, 'pod', x, y, 'pod v' + (p.v || 1) + ' st-' + (p.st || 'ok') + (p.hi ? ' hi' : '') + (idx < 0 ? ' na-fila' : ''),
        '<polygon points="' + HEX_POD + '"/><text y="5">' + esc(rot) + '</text>',
        { rotulo: 'Pod ' + p.id + ', versão ' + (p.v || 1) + ', ' + ({ ok: 'rodando', novo: 'subindo', pendente: 'pendente', saindo: 'saindo', erro: 'com erro', 'nao-pronto': 'fora do Service', perdido: 'sem resposta' }[p.st || 'ok'] || p.st) });
    });
    if (fila) {
      add('fila-rot', 'rotulo', 418, 512, 'fila-rot', '<text>Pending</text>');
    }
    if (e.cp) {
      var hi = e.cp.hi || [];
      add('cp', 'painel', 127, 134, 'cp' + (hi.length === 4 ? ' hi' : ''),
        '<rect x="-111" y="-50" width="222" height="100" rx="14"/><text class="cp-tit" x="-97" y="-30">control plane</text>');
      ['api', 'etcd', 'sched', 'ctrl'].forEach(function (k) {
        var l = LUGAR[k];
        add(k, 'chip', l.x, l.y, 'chip comp' + (hi.indexOf(k) >= 0 ? ' hi' : ''),
          chip(l, NOMES_CP[k]), { w: l.w, h: l.h });
      });
    }
    if (e.kubectl) {
      var lk = LUGAR.kubectl;
      add('kubectl', 'chip', lk.x, lk.y, 'chip voce' + (e.kubectl.hi ? ' hi' : ''), chip(lk, 'kubectl', e.kubectl.sub || 'você'), { w: lk.w, h: lk.h });
    }
    if (e.usuarios) {
      var lu = LUGAR.usuarios;
      add('usuarios', 'chip', lu.x, lu.y, 'chip gente' + (e.usuarios > 3 ? ' muitos' : ''),
        chip(lu, 'usuários', e.usuarios > 3 ? 'muita gente' : 'acessando'), { w: lu.w, h: lu.h });
    }
    if (e.ingress) {
      var li = LUGAR.ingress;
      add('ingress', 'chip', li.x, li.y, 'chip rede' + (e.ingress.hi ? ' hi' : ''), chip(li, 'Ingress', e.ingress.sub || 'loja.com.br'), { w: li.w, h: li.h });
    }
    if (e.svc) {
      var ls = LUGAR.svc;
      add('svc', 'chip', ls.x, ls.y, 'chip rede svc' + (e.svc.hi ? ' hi' : ''), chip(ls, 'Service: ' + (e.svc.nome || 'loja')), { w: ls.w, h: ls.h });
    }
    (e.objs || []).forEach(function (o) {
      var l = LUGAR[o.id];
      add(o.id, 'chip', l.x, l.y, 'chip obj' + (o.hi ? ' hi' : '') + (o.alerta ? ' alerta' : ''), chip(l, o.nome, o.sub), { w: l.w, h: l.h });
    });
    if (e.pv) {
      var lp = LUGAR.pv;
      add('pv', 'chip', lp.x, lp.y, 'chip obj disco' + (e.pv.hi ? ' hi' : ''), chip(lp, 'PV', e.pv.sub || 'disco 10 GiB'), { w: lp.w, h: lp.h });
    }
    return { lista: lista, pos: pos };
  }

  // Ponto na borda da peça, na direção de outro ponto: a seta não entra no desenho.
  function borda(p, alvo) {
    var dx = alvo.x - p.x, dy = alvo.y - p.y;
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var t;
    if (p.tipo === 'chip') {
      t = Math.min((p.w / 2 + 4) / (Math.abs(dx) || 1e-6), (p.h / 2 + 4) / (Math.abs(dy) || 1e-6));
      t = Math.min(t, 0.45);
      return { x: p.x + dx * t, y: p.y + dy * t };
    }
    var r = p.tipo === 'pod' ? R_POD + 4 : p.tipo === 'no' ? R_NO - 6 : 20;
    return { x: p.x + dx / d * r, y: p.y + dy / d * r };
  }

  function criar(svg, opcoes) {
    opcoes = opcoes || {};
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.classList.add('colmeia');
    var defs = el('defs', {});
    var idSeta = 'seta-' + Math.random().toString(36).slice(2, 7);
    defs.innerHTML = '<marker id="' + idSeta + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ponta"/></marker>';
    svg.appendChild(defs);
    var fundo = el('g', { 'class': 'fundo', 'aria-hidden': 'true' });
    // Favos de fundo bem leves: a colmeia vazia onde o cluster cresce.
    var f = '';
    for (var y = 0; y < 16; y++) {
      for (var x = 0; x < 11; x++) {
        var cx = x * 48 + (y % 2 ? 24 : 0), cy = y * 42 - 6;
        if (cy > H + 30) continue;
        f += '<polygon transform="translate(' + cx + ' ' + cy + ')" points="' + hex(26) + '"/>';
      }
    }
    fundo.innerHTML = f;
    svg.appendChild(fundo);
    var camadas = {
      painel: el('g', {}), no: el('g', {}), setas: el('g', { 'class': 'setas', 'aria-hidden': 'true' }),
      chip: el('g', {}), rotulo: el('g', {}), pod: el('g', {})
    };
    ['painel', 'no', 'setas', 'chip', 'rotulo', 'pod'].forEach(function (k) { svg.appendChild(camadas[k]); });
    var vivos = {};
    var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function desenhar(estado) {
      var r = pecas(estado || {});
      var novos = {};
      r.lista.forEach(function (p) {
        var g = vivos[p.id];
        var tr = 'translate(' + p.x + 'px,' + p.y + 'px)';
        if (!g || g.dataset.saindo) {
          if (g) { g.remove(); }
          g = el('g', { 'data-id': p.id });
          g.style.transform = tr;
          g.style.opacity = '0';
          camadas[p.tipo].appendChild(g);
          g.getBoundingClientRect();
          requestAnimationFrame(function () { g.style.opacity = ''; });
        }
        if (g.dataset.html !== p.html) { g.innerHTML = p.html; g.dataset.html = p.html; }
        g.style.transform = tr;
        g.setAttribute('class', 'peca ' + p.cls);
        var clicavel = opcoes.clicavel && opcoes.clicavel(p);
        if (clicavel) {
          g.setAttribute('role', 'button');
          g.setAttribute('tabindex', '0');
          g.setAttribute('aria-label', clicavel);
        } else {
          g.removeAttribute('role'); g.removeAttribute('tabindex'); g.removeAttribute('aria-label');
        }
        novos[p.id] = g;
      });
      Object.keys(vivos).forEach(function (id) {
        if (novos[id]) return;
        var g = vivos[id];
        if (g.dataset.saindo) return;
        g.dataset.saindo = '1';
        g.style.opacity = '0';
        setTimeout(function () { if (g.dataset.saindo) g.remove(); }, calmo ? 0 : 450);
      });
      vivos = novos;
      // Setas: redesenhadas a cada passo.
      var s = '';
      (estado.setas || []).forEach(function (a) {
        var de = r.pos[a[0]], para = r.pos[a[1]];
        if (!de || !para) return;
        var p1 = borda(de, para), p2 = borda(para, de);
        var cls = 'seta' + (a[2] && a[2].fluxo ? ' fluxo' : '') + (a[2] && a[2].fraca ? ' fraca' : '');
        s += '<line class="' + cls + '" x1="' + p1.x.toFixed(1) + '" y1="' + p1.y.toFixed(1) + '" x2="' + p2.x.toFixed(1) + '" y2="' + p2.y.toFixed(1) + '" marker-end="url(#' + idSeta + ')"/>';
      });
      camadas.setas.innerHTML = s;
    }

    return { desenhar: desenhar, svg: svg };
  }

  window.Colmeia = { criar: criar };
})();
