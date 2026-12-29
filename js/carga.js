// Carga compartida de recursos: reintentos acotados, deduplicación y caché recuperable.
(function (raiz) {
  'use strict';
  var datos = new Map(), imagenes = new Map();
  var esperas = [400, 1000];
  function dormir(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function reintentar(tarea, intento) {
    intento = intento || 0;
    return Promise.resolve().then(tarea).catch(function (error) {
      if (intento >= esperas.length || error.permanente) throw error;
      return dormir(esperas[intento]).then(function () { return reintentar(tarea, intento + 1); });
    });
  }
  // Dos plazas para la precarga; una tercera queda disponible para lo que el jugador elija.
  var pendientes = [], activas = 0;
  function despachar() {
    while (activas < 3) {
      var i = pendientes.findIndex(function (r) { return !r.fondo; });
      if (i < 0 && activas < 2 && pendientes.length) i = 0;
      if (i < 0) return;
      var r = pendientes.splice(i, 1)[0];
      ejecutar(r);
    }
  }
  function ejecutar(r) {
    activas++;
    reintentar(function () { return r.tarea(r.fondo); }).then(r.resolver, r.rechazar).finally(function () {
      activas--;
      despachar();
    });
  }
  function compartir(cache, url, tarea, fondo) {
    var existente = cache.get(url);
    if (existente) {
      if (!fondo && existente.fondo) { existente.fondo = false; despachar(); }
      return existente.promesa;
    }
    var r = { tarea: tarea, fondo: !!fondo, valor: null };
    r.promesa = new Promise(function (resolve, reject) {
      r.resolver = resolve; r.rechazar = reject;
    }).then(function (valor) {
      r.valor = valor;
      return valor;
    }).catch(function (error) {
      if (cache.get(url) === r) cache.delete(url);
      throw error;
    });
    cache.set(url, r);
    pendientes.push(r);
    despachar();
    return r.promesa;
  }
  function solicitar(url, fondo) {
    var ctrl = new AbortController(), t = setTimeout(function () { ctrl.abort(); }, 15000);
    return fetch(url, { signal: ctrl.signal, priority: fondo ? 'low' : 'high' }).then(function (r) {
      if (!r.ok) {
        var error = new Error('HTTP ' + r.status + ': ' + url);
        error.permanente = r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429;
        throw error;
      }
      return { respuesta: r, acabar: function () { clearTimeout(t); } };
    }).catch(function (error) { clearTimeout(t); throw error; });
  }
  function json(url, fondo) {
    return compartir(datos, url, function (enFondo) {
      return solicitar(url, enFondo).then(function (r) {
        return r.respuesta.json().finally(r.acabar);
      });
    }, fondo);
  }
  // Guardamos bytes comprimidos durante la sesión, no cientos de bitmaps decodificados.
  // Así las fotos/flags ya precargadas no esperan una segunda petición al hosting privado.
  function imagen(url, fondo) {
    return compartir(imagenes, url, function (enFondo) {
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        return solicitar(url, enFondo).then(function (r) {
          return r.respuesta.blob().then(function (blob) {
            if (!blob.size) throw new Error('Imagen vacía: ' + url);
            if (!/^image\//.test(blob.type)) {
              // Algunos alojamientos sirven archivos estáticos como octet-stream.
              var mime = /\.webp(?:\?|$)/i.test(url) ? 'image/webp' : /\.svg(?:\?|$)/i.test(url) ? 'image/svg+xml' : '';
              if (!mime || !/^(application\/octet-stream)?$/.test(blob.type)) throw new Error('Imagen inválida: ' + url);
              blob = new Blob([blob], { type: mime });
            }
            return URL.createObjectURL(blob);
          }).finally(r.acabar);
        });
      }
      // Compatibilidad con entornos que no soporten URL de objetos.
      return new Promise(function (resolve, reject) {
        var img = new Image();
        if ('fetchPriority' in img) img.fetchPriority = enFondo ? 'low' : 'high';
        var t = setTimeout(function () { terminar(new Error('Tiempo de espera: ' + url)); }, 15000);
        function terminar(e) {
          clearTimeout(t);
          img.onload = img.onerror = null;
          if (e) { img.removeAttribute('src'); reject(e); }
          else resolve(url);
        }
        img.onload = function () { terminar(); };
        img.onerror = function () { terminar(new Error('No se pudo cargar: ' + url)); };
        img.src = url;
      });
    }, fondo);
  }
  function srcLista(url) {
    var r = imagenes.get(url);
    return r && r.valor || null;
  }
  function precargar(urls, esJson) {
    return Promise.allSettled(Array.from(new Set(urls)).map(function (url) {
      return esJson ? json(url, true) : imagen(url, true);
    }));
  }
  // Evita lanzar docenas de descargas simultáneas desde el celular.
  function grupo(urls) {
    var cola = Array.from(new Set(urls)), indice = 0, fallo = null;
    function trabajador() {
      if (fallo || indice >= cola.length) return Promise.resolve();
      return imagen(cola[indice++]).then(trabajador, function (e) { fallo = e; });
    }
    return Promise.all(Array.from({length: Math.min(3, cola.length)}, trabajador)).then(function () {
      if (fallo) throw fallo;
    });
  }
  // Esperar la imagen que realmente se presenta en el SVG, no solamente su descarga.
  var svgPendientes = new WeakMap();
  function svgImagen(el, url) {
    var previo = svgPendientes.get(el);
    if (previo && previo.url === url) return previo.promesa;
    if (previo) previo.cancelar();
    var cancelar, registro = {url: url};
    registro.promesa = new Promise(function (resolve, reject) {
      var t;
      function limpiar() {
        clearTimeout(t);
        el.removeEventListener('load', listo);
        el.removeEventListener('error', error);
      }
      function listo() { limpiar(); resolve(url); }
      var src = srcLista(url) || url;
      function error() {
        if (src !== url) {
          src = url;
          clearTimeout(t);
          t = setTimeout(error, 10000);
          el.setAttribute('href', url);
          return;
        }
        limpiar();
        if (svgPendientes.get(el) === registro) {
          svgPendientes.delete(el);
          el.removeAttribute('href');
          var anterior = srcLista(url);
          if (anterior && anterior !== url && typeof URL !== 'undefined') URL.revokeObjectURL(anterior);
          imagenes.delete(url);
        }
        reject(new Error('No se pudo mostrar: ' + url));
      }
      cancelar = function () { limpiar(); reject(new Error('Imagen sustituida')); };
      el.addEventListener('load', listo);
      el.addEventListener('error', error);
      t = setTimeout(error, 10000);
      el.setAttribute('href', src);
    });
    registro.cancelar = cancelar;
    svgPendientes.set(el, registro);
    return registro.promesa;
  }
  raiz.MundoCarga = { json: json, imagen: imagen, grupo: grupo, precargar: precargar, srcLista: srcLista, svgImagen: svgImagen, reintentar: reintentar };
})(typeof window !== 'undefined' ? window : globalThis);
