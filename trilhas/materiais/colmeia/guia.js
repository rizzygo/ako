/* Kubernetes na colmeia: navegação das cenas guiadas.
   Link direto para um passo: #cena/<id>/<número do passo>. */
(function () {
  'use strict';
  var raiz = document.getElementById('guia');
  if (!raiz || !window.Colmeia || !window.COLMEIA_CENAS) return;
  var CENAS = window.COLMEIA_CENAS;
  var palco = window.Colmeia.criar(raiz.querySelector('svg'));
  var lista = raiz.querySelector('.cenas');
  var tit = raiz.querySelector('.cena-tit');
  var cont = raiz.querySelector('.cena-cont');
  var texto = raiz.querySelector('.cena-texto');
  var cod = raiz.querySelector('.cena-cod');
  var ant = raiz.querySelector('[data-ir="ant"]');
  var prox = raiz.querySelector('[data-ir="prox"]');
  var pontos = raiz.querySelector('.cena-pontos');
  var atual = { c: 0, p: 0 };
  var CHAVE = 'rizzygo-colmeia-vistas';

  function vistas() {
    try { return JSON.parse(localStorage.getItem(CHAVE) || '[]'); } catch (e) { return []; }
  }
  function marcarVista(id) {
    try {
      var v = vistas();
      if (v.indexOf(id) < 0) { v.push(id); localStorage.setItem(CHAVE, JSON.stringify(v)); }
    } catch (e) { /* sem armazenamento: segue sem marcar */ }
  }

  lista.innerHTML = CENAS.map(function (c, i) {
    return '<li><button type="button" data-cena="' + i + '"><span class="cena-num">' + (i + 1) + '</span>' + c.titulo + '</button></li>';
  }).join('');

  function mostrar(c, p, foco) {
    var cena = CENAS[c];
    p = Math.max(0, Math.min(p, cena.passos.length - 1));
    atual = { c: c, p: p };
    var passo = cena.passos[p];
    palco.desenhar(passo.e);
    tit.textContent = cena.titulo;
    cont.textContent = 'Passo ' + (p + 1) + ' de ' + cena.passos.length;
    texto.textContent = passo.t;
    if (passo.cod) { cod.hidden = false; cod.querySelector('pre').textContent = passo.cod; } else { cod.hidden = true; }
    ant.disabled = c === 0 && p === 0;
    var ultima = c === CENAS.length - 1 && p === cena.passos.length - 1;
    prox.disabled = ultima;
    prox.textContent = p === cena.passos.length - 1 && !ultima ? 'Próxima cena' : 'Próximo';
    pontos.innerHTML = cena.passos.map(function (_, i) {
      return '<i' + (i === p ? ' class="agora"' : i < p ? ' class="foi"' : '') + '></i>';
    }).join('');
    if (p === cena.passos.length - 1) marcarVista(cena.id);
    var v = vistas();
    lista.querySelectorAll('button').forEach(function (b, i) {
      if (i === c) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('vista', v.indexOf(CENAS[i].id) >= 0);
    });
    var marcado = lista.querySelector('[aria-current]');
    if (marcado && marcado.scrollIntoView && foco !== 'nenhum') {
      var faixa = lista.getBoundingClientRect(), b = marcado.getBoundingClientRect();
      if (b.left < faixa.left || b.right > faixa.right) lista.scrollLeft += b.left - faixa.left - 16;
    }
    var hash = '#cena/' + cena.id + '/' + (p + 1);
    if (location.hash !== hash && foco !== 'nenhum') history.replaceState(null, '', hash);
  }

  function andar(d) {
    var c = atual.c, p = atual.p + d;
    if (p >= CENAS[c].passos.length) { if (c < CENAS.length - 1) { c++; p = 0; } else return; }
    if (p < 0) { if (c > 0) { c--; p = CENAS[c].passos.length - 1; } else return; }
    mostrar(c, p);
  }

  lista.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-cena]');
    if (b) mostrar(+b.dataset.cena, 0);
  });
  ant.addEventListener('click', function () { andar(-1); });
  prox.addEventListener('click', function () { andar(1); });
  raiz.addEventListener('keydown', function (ev) {
    if (ev.target.closest('input, textarea')) return;
    if (ev.key === 'ArrowRight') { andar(1); ev.preventDefault(); }
    if (ev.key === 'ArrowLeft') { andar(-1); ev.preventDefault(); }
  });

  function lerHash() {
    var m = /^#cena\/([a-z-]+)(?:\/(\d+))?$/.exec(location.hash);
    if (!m) return false;
    for (var i = 0; i < CENAS.length; i++) {
      if (CENAS[i].id === m[1]) { mostrar(i, (+m[2] || 1) - 1); return true; }
    }
    return false;
  }
  window.addEventListener('hashchange', function () {
    if (lerHash()) raiz.scrollIntoView({ block: 'start' });
  });
  if (lerHash()) {
    raiz.scrollIntoView({ block: 'start' });
  } else {
    mostrar(0, 0, 'nenhum');
  }
})();
