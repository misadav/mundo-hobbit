/* Intro aislada del juego: al entrar se elimina el iframe, junto con su audio y animación. */
(function () {
  'use strict';
  var inicio = document.getElementById('inicio');
  var repetir = document.getElementById('repetir-bienvenida');
  var capa = null, marco = null, temporizador = null, fallback = null;
  // Antes de dvh, 100vh podía extenderse detrás de las barras del navegador.
  if (!window.CSS || !CSS.supports('height', '100dvh')) {
    var v = window.visualViewport;
    function ajustarAlto() {
      if (v && Math.abs(v.scale - 1) > .01) return;
      document.documentElement.style.setProperty('--alto-visible', Math.round(v ? v.height : window.innerHeight) + 'px');
    }
    ajustarAlto();
    window.addEventListener('resize', ajustarAlto);
    if (v) v.addEventListener('resize', ajustarAlto);
  }

  function cerrar() {
    if (!capa) return;
    clearTimeout(temporizador);
    capa.remove();
    capa = marco = fallback = null;
    inicio.inert = false;
    document.documentElement.classList.remove('en-bienvenida');
    window.scrollTo(0, 0);
    document.getElementById('titulo-inicio').focus({ preventScroll: true });
    window.dispatchEvent(new Event('mundo-hobbit:precarga'));
  }

  function abrir() {
    if (capa) return;
    inicio.inert = true;
    document.documentElement.classList.add('en-bienvenida');
    capa = document.createElement('div');
    capa.className = 'bienvenida-capa';
    marco = document.createElement('iframe');
    marco.className = 'bienvenida-marco';
    marco.title = 'Bienvenida animada de Mundo Hobbit';
    marco.allow = 'autoplay';
    marco.src = new URLSearchParams(location.search).get('intro') === 'original' ? 'bienvenida/original.html?v=4' : 'bienvenida/index.html?v=7';
    fallback = document.createElement('button');
    fallback.className = 'bienvenida-fallback';
    fallback.type = 'button';
    fallback.textContent = 'Saltar intro';
    fallback.addEventListener('click', cerrar);
    capa.append(marco, fallback);
    document.body.appendChild(capa);
    // Si el dispositivo no logra cargar la animación, nunca bloqueamos el acceso al juego.
    temporizador = setTimeout(function () { if (fallback) fallback.hidden = false; }, 8000);
    fallback.focus({ preventScroll: true });
  }

  window.addEventListener('message', function (e) {
    if (!marco || e.origin !== location.origin || e.source !== marco.contentWindow || !e.data) return;
    if (e.data.type === 'mundo-hobbit:ready') {
      clearTimeout(temporizador);
      fallback.hidden = true;
      marco.focus();
    } else if (e.data.type === 'mundo-hobbit:recursos-listos') window.dispatchEvent(new Event('mundo-hobbit:precarga'));
    else if (e.data.type === 'mundo-hobbit:menu') cerrar();
  });
  repetir.addEventListener('click', abrir);
  if (!new URLSearchParams(location.search).has('sin-bienvenida') && location.hash !== '#festejo') abrir();
  else window.dispatchEvent(new Event('mundo-hobbit:precarga'));
})();
