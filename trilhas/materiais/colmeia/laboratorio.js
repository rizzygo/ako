/* Kubernetes na colmeia: laboratório livre. Um Deployment "loja" num cluster de três nodes.
   O tempo anda rápido: o que leva minutos num cluster de verdade leva segundos aqui. */
(function () {
  'use strict';
  var raiz = document.getElementById('laboratorio');
  if (!raiz || !window.Colmeia) return;
  var TICK = 700;
  var ESPERA_NODE = 5; // ticks até tirar os Pods de um node fora do ar (no cluster real, uns 5 minutos)
  var log = raiz.querySelector('.lab-log');
  var placar = raiz.querySelector('.lab-placar');
  var est;

  var palco = window.Colmeia.criar(raiz.querySelector('svg'), {
    clicavel: function (p) {
      if (p.tipo === 'pod' && !/st-(saindo|pendente)/.test(p.cls)) return 'Apagar o ' + p.rotulo;
      if (p.tipo === 'no') return (/st-caido/.test(p.cls) ? 'Religar o ' : 'Derrubar o ') + p.rotulo.replace(', fora do ar', '');
      return null;
    }
  });

  function nome() {
    var a = 'bcdfghjklmnpqrstvwxz2456789', s = '';
    for (var i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)];
    return 'loja-' + s;
  }
  function escrever(txt, tipo) {
    var li = document.createElement('li');
    if (tipo) li.className = tipo;
    li.textContent = txt;
    log.appendChild(li);
    while (log.children.length > 40) log.removeChild(log.firstChild);
    log.scrollTop = log.scrollHeight;
  }
  function cmd(txt) { escrever('$ ' + txt, 'cmd'); }

  function iniciar() {
    est = {
      desejado: 3, versao: 1, hi: [],
      nos: [{ id: 'n1', up: true, fora: 0 }, { id: 'n2', up: true, fora: 0 }, { id: 'n3', up: true, fora: 0 }],
      pods: []
    };
    [['n1', 2], ['n2', 4], ['n3', 1]].forEach(function (x) {
      est.pods.push({ id: nome(), no: x[0], slot: x[1], v: 1, st: 'ok' });
    });
    log.innerHTML = '';
    escrever('Cluster pronto: 3 nodes, Deployment loja com 3 réplicas da v1.', 'info');
    desenhar();
  }

  function no(id) { for (var i = 0; i < est.nos.length; i++) if (est.nos[i].id === id) return est.nos[i]; }
  function contam() { return est.pods.filter(function (p) { return p.st !== 'saindo'; }); }
  function prontos() { return est.pods.filter(function (p) { return p.st === 'ok' && no(p.no) && no(p.no).up; }); }

  function agendar() {
    est.pods.forEach(function (p) {
      if (p.st !== 'pendente') return;
      var livres = est.nos.filter(function (n) { return n.up; }).map(function (n) {
        var usados = est.pods.filter(function (q) { return q.no === n.id; }).map(function (q) { return q.slot; });
        return { n: n, usados: usados };
      }).filter(function (x) { return x.usados.length < 6; });
      if (!livres.length) return;
      livres.sort(function (x, y) { return x.usados.length - y.usados.length; });
      var alvo = livres[0];
      var ordem = [2, 5, 0, 3, 1, 4];
      for (var i = 0; i < ordem.length; i++) {
        if (alvo.usados.indexOf(ordem[i]) < 0) { p.slot = ordem[i]; break; }
      }
      p.no = alvo.n.id;
      p.st = 'novo';
      est.hi.push('sched');
      escrever('scheduler: ' + p.id + ' vai para o ' + alvo.n.id.replace('n', 'node-') + '.');
    });
  }

  function criarPod(v) {
    var p = { id: nome(), no: null, slot: 0, v: v, st: 'pendente' };
    est.pods.push(p);
    est.hi.push('ctrl');
    escrever('ReplicaSet da v' + v + ': criou ' + p.id + ' (Pending).');
  }
  function tirar(p, motivo) {
    p.st = 'saindo';
    escrever(motivo + ': ' + p.id + ' saindo.');
  }

  function passo() {
    est.hi = [];
    // Pods saindo somem; Pods subindo ficam prontos.
    est.pods = est.pods.filter(function (p) { return p.st !== 'saindo'; });
    est.pods.forEach(function (p) {
      if (p.st === 'novo' && no(p.no).up) { p.st = 'ok'; escrever(p.id + ' está Running e pronto.', 'bom'); }
    });
    // Node fora do ar: espera e depois tira os Pods de lá.
    est.nos.forEach(function (n) {
      if (n.up) return;
      n.fora++;
      if (n.fora === ESPERA_NODE) {
        est.pods.forEach(function (p) { if (p.no === n.id && p.st !== 'saindo') tirar(p, 'node controller tirou do ' + n.id.replace('n', 'node-')); });
        est.hi.push('ctrl');
      }
    });
    // Reconciliação do Deployment, com rolling update de um Pod por vez.
    var vivos = contam();
    var novos = vivos.filter(function (p) { return p.v === est.versao; });
    var velhos = vivos.filter(function (p) { return p.v !== est.versao; });
    if (velhos.length) {
      var novosProntos = novos.filter(function (p) { return p.st === 'ok'; });
      var emAndamento = novos.filter(function (p) { return p.st !== 'ok'; }).length;
      if (novosProntos.length + velhos.length > est.desejado) {
        tirar(velhos[velhos.length - 1], 'rolling update');
      } else if (!emAndamento && novos.length < est.desejado) {
        criarPod(est.versao);
      }
      if (!contam().some(function (p) { return p.v !== est.versao; })) escrever('Rollout da v' + est.versao + ' concluído.', 'bom');
    } else if (vivos.length < est.desejado) {
      for (var i = vivos.length; i < est.desejado; i++) criarPod(est.versao);
    } else if (vivos.length > est.desejado) {
      var sobra = vivos.length - est.desejado;
      var ordem = vivos.slice().sort(function (a, b) { return (a.st === 'ok') - (b.st === 'ok'); });
      for (var j = 0; j < sobra; j++) tirar(ordem[j], 'ReplicaSet reduziu');
    }
    agendar();
    desenhar();
  }

  function desenhar() {
    var ok = prontos();
    var setas = [['usuarios', 'svc', { fluxo: true }]].concat(ok.map(function (p) { return ['svc', p.id, { fluxo: true }]; }));
    palco.desenhar({
      cp: { hi: est.hi },
      usuarios: 3,
      svc: {},
      nos: est.nos.map(function (n, i) { return { id: n.id, nome: 'node-' + (i + 1), st: n.up ? 'ok' : 'caido' }; }),
      pods: est.pods.map(function (p) {
        var st = p.st;
        if (p.no && !no(p.no).up && st !== 'saindo') st = 'perdido';
        return { id: p.id, no: p.no, slot: p.slot, v: p.v, st: st };
      }),
      setas: setas
    });
    var emPe = est.nos.filter(function (n) { return n.up; }).length;
    placar.innerHTML =
      '<li>Pedido <b>' + est.desejado + '</b></li>' +
      '<li>Prontos <b>' + ok.length + '</b></li>' +
      '<li>Versão <b>v' + est.versao + '</b></li>' +
      '<li>Nodes de pé <b>' + emPe + ' de 3</b></li>';
  }

  // Ações da pessoa.
  function apagarPod(id) {
    var p = est.pods.filter(function (q) { return q.id === id; })[0];
    if (!p || p.st === 'saindo') return;
    cmd('kubectl delete pod ' + p.id);
    tirar(p, 'você apagou');
    desenhar();
  }
  function alternarNode(id) {
    var n = no(id);
    var nomeNo = id.replace('n', 'node-');
    n.up = !n.up;
    n.fora = 0;
    if (n.up) {
      escrever(nomeNo + ' voltou e está Ready.', 'bom');
      est.pods.forEach(function (p) { if (p.no === id && p.st !== 'saindo') p.st = 'ok'; });
    } else {
      escrever(nomeNo + ' parou de responder: NotReady. O cluster espera antes de agir (aqui, poucos segundos; no cluster real, uns 5 minutos).', 'ruim');
    }
    desenhar();
  }

  raiz.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-acao]');
    if (b) {
      var a = b.dataset.acao;
      if (a === 'mais' && est.desejado < 9) { est.desejado++; cmd('kubectl scale deployment/loja --replicas=' + est.desejado); }
      if (a === 'menos' && est.desejado > 1) { est.desejado--; cmd('kubectl scale deployment/loja --replicas=' + est.desejado); }
      if (a === 'apagar') {
        var alvo = est.pods.filter(function (p) { return p.st === 'ok'; });
        if (alvo.length) apagarPod(alvo[Math.floor(Math.random() * alvo.length)].id);
      }
      if (a === 'versao') {
        est.versao = est.versao === 1 ? 2 : 1;
        cmd('kubectl set image deployment/loja loja=loja:' + est.versao + '.0');
        b.textContent = est.versao === 1 ? 'Atualizar para a v2' : 'Voltar para a v1';
      }
      if (a === 'zerar') { iniciar(); raiz.querySelector('[data-acao="versao"]').textContent = 'Atualizar para a v2'; }
      desenhar();
      return;
    }
    var g = ev.target.closest('[data-id][role="button"]');
    if (!g) return;
    if (/^n\d$/.test(g.dataset.id)) alternarNode(g.dataset.id); else apagarPod(g.dataset.id);
  });
  raiz.addEventListener('keydown', function (ev) {
    var g = ev.target.closest && ev.target.closest('[data-id][role="button"]');
    if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });

  iniciar();
  var rel = null;
  // Só roda o relógio com o laboratório na tela: economiza bateria.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !rel) rel = setInterval(passo, TICK);
        if (!e.isIntersecting && rel) { clearInterval(rel); rel = null; }
      });
    }).observe(raiz);
  } else {
    rel = setInterval(passo, TICK);
  }
})();
