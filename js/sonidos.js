/* Sonidos de expedición. No bloquean el juego ni compiten con la bienvenida.
   Enlace de comparación del laboratorio: ?sin-sonidos=1 (solo afecta a estos efectos). */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.MundoSonido = factory(root, root.document);
})(typeof window !== 'undefined' ? window : this, function (win, doc) {
  'use strict';
  var ACTIVOS = true; // interruptor central para retirar todos los efectos sin cambiar el juego
  var AudioCtx = win.AudioContext || win.webkitAudioContext;
  var habilitado = ACTIVOS && !!AudioCtx && typeof win.fetch === 'function' &&
    !new URLSearchParams(win.location.search).has('sin-sonidos');
  var nombres = ['acierto', 'error', 'fin', 'perfecta'];
  var archivos = {}, buffers = {}, decodificando = {};
  var ctx = null, fuenteActual = null, reanudando = null;
  var iniciados = 0, ultimo = null;

  // Una sola descarga por sonido. Si falla o aún no está listo, la partida continúa en silencio.
  function precargar() {
    if (!habilitado) return;
    nombres.forEach(function (nombre) {
      if (archivos[nombre]) return;
      try {
        archivos[nombre] = win.fetch('assets/sonidos/' + nombre + '.mp3?v=1', { priority: 'low' })
          .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
          .catch(function () { return null; });
      } catch (_) { archivos[nombre] = Promise.resolve(null); }
    });
    decodificar();
  }

  function decodificar() {
    if (!ctx) return;
    nombres.forEach(function (nombre) {
      if (!archivos[nombre] || decodificando[nombre]) return;
      decodificando[nombre] = true;
      archivos[nombre].then(function (datos) {
        if (!datos) return;
        // Safari admite la versión callback incluso en dispositivos antiguos.
        try {
          var pendiente = ctx.decodeAudioData(datos.slice(0), function (buffer) {
            buffers[nombre] = buffer;
          }, function () {});
          if (pendiente && pendiente.catch) pendiente.catch(function () {});
        } catch (_) { /* fallo de audio nunca se convierte en fallo del juego */ }
      });
    });
  }

  // iOS exige que se desbloquee el AudioContext EN un gesto del usuario.
  // Se captura el primer gesto del menú; no se reproduce ningún sonido de menú.
  function activar(evento) {
    if (!habilitado || !evento.isTrusted || doc.hidden) return;
    try {
      if (!ctx) ctx = new AudioCtx();
      if (ctx.state !== 'running' && ctx.state !== 'closed' && !reanudando) {
        reanudando = Promise.resolve(ctx.resume()).catch(function () {}).then(function () { reanudando = null; });
      }
      precargar();
    } catch (_) { /* permitir jugar aunque el navegador bloquee el sonido */ }
  }

  function detener() {
    if (!fuenteActual) return;
    var anterior = fuenteActual;
    fuenteActual = null;
    // El fundido diminuto evita chasquidos al cambiar de una señal a otra.
    try {
      if (!ctx || ctx.state !== 'running' || doc.hidden) anterior.source.stop();
      else {
        var ahora = ctx.currentTime;
        anterior.gain.gain.setValueAtTime(anterior.gain.gain.value, ahora);
        anterior.gain.gain.linearRampToValueAtTime(0, ahora + .025);
        anterior.source.stop(ahora + .03);
      }
    } catch (_) {}
  }

  function reproducir(nombre) {
    if (!habilitado || !ctx || ctx.state !== 'running' || doc.hidden || !buffers[nombre]) return false;
    detener();
    try {
      var source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffers[nombre];
      gain.gain.value = .78;
      source.connect(gain); gain.connect(ctx.destination);
      var registro = { source: source, gain: gain };
      source.onended = function () {
        if (fuenteActual === registro) fuenteActual = null;
        try { source.disconnect(); gain.disconnect(); } catch (_) {}
      };
      source.start();
      fuenteActual = registro;
      iniciados++; ultimo = nombre;
      return true;
    } catch (_) { return false; }
  }

  if (habilitado) {
    // Pointerup covers touches; click covers keyboards and older Safari. Never sound on pointerdown.
    doc.addEventListener('pointerup', activar, { capture: true, passive: true });
    doc.addEventListener('click', activar, { capture: true, passive: true });
    doc.addEventListener('keydown', activar, { capture: true, passive: true });
    win.addEventListener('mundo-hobbit:precarga', precargar);
    win.addEventListener('pagehide', detener);
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) detener(); });
  }
  return {
    reproducir: reproducir, detener: detener,
    estado: function () { return { habilitado: habilitado, contexto: ctx && ctx.state,
      listos: nombres.filter(function (n) { return !!buffers[n]; }), ultimo: ultimo,
      reproducciones: iniciados, sonando: !!fuenteActual }; }
  };
});
