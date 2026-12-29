// Mundo Hobbit — selección táctil independiente de la respuesta correcta.
(function (raiz) {
  'use strict';

  // Países pequeños que el jugador no ve porque los tapa un punto o el propio dedo.
  // Solo se usa donde se toca un país para responder: ningún otro modo, ni el repaso, cambia.
  // Con el zoom al máximo no se usa: ahí no queda más por acercar y todo lugar debe poder elegirse.
  var JUEGOS_CON_AYUDA = ['paises', 'capitales-buscar'];
  function ayudaPequenos(o) {
    return JUEGOS_CON_AYUDA.indexOf(o.juego) !== -1 && !o.repaso && o.zoom < o.zoomMaximo * .995;
  }
  // bajo: países cuya forma está justo bajo el dedo, aunque un punto los tape. anillo: los que lo rodean.
  // desvio: distancia del dedo al centro del punto. En pleno centro solo se duda por un país casi invisible.
  // medir(id): largo (t) y ancho (fino) en pixeles, o null si el país tiene punto propio.
  function pequenosCerca(o) {
    function mide(id, lado, px) { var m = id !== o.dueno && o.medir(id); return !!m && m[lado] < px; }
    if (!o.esPunto) return { tapado: null, diminutos: o.anillo.filter(function (id) { return mide(id, 't', 13); }) };
    var tapado = o.bajo.indexOf(o.dueno) === -1 && o.bajo.find(function (id) { return mide(id, 't', 45); });
    var angosto = o.desvio > 2.5 ? 16 : 7;
    return { tapado: tapado || o.anillo.find(function (id) { return mide(id, 'fino', angosto); }) || null, diminutos: [] };
  }

  function resolver(o) {
    var centro = o.centro || null;
    var interior = o.interior || [], exterior = o.exterior || [];
    // Un mismo lugar puede tener más de un punto, por ejemplo un archipiélago.
    var porId = new Map();
    (o.puntos || []).forEach(function (p) {
      if (!porId.has(p.id) || porId.get(p.id).distancia > p.distancia) porId.set(p.id, p);
    });
    var puntos = Array.from(porId.values()).filter(function (p) {
      return p.distancia <= Math.max(13, p.radio + 6);
    }).sort(function (a, b) { return a.distancia - b.distancia; });

    var cerca = puntos[0], segundo = puntos[1];
    function respuesta(id) { return { tipo: 'elegir', id: id }; }
    function duda() { return { tipo: 'acercar' }; }

    // La parte visible de un punto tiene prioridad sobre la tierra que queda debajo.
    // Si los centros son casi indistinguibles, la capa de dibujo no decide por el jugador.
    if (cerca && cerca.distancia <= cerca.radio + 1 &&
        (o.esPunto || cerca.distancia <= Math.min(5, cerca.radio))) {
      var rival = segundo && segundo.distancia <= segundo.radio + 5;
      if (rival && segundo.distancia - cerca.distancia < 7) return duda();
      if (o.tapado && o.tapado !== cerca.id) return duda(); // Israel bajo el punto de Palestina
      return respuesta(cerca.id);
    }

    if (o.fuera) return {tipo:'nada'}; // lugar ajeno a la modalidad: nunca elegir un vecino

    var otros = new Set(interior.concat(exterior).filter(Boolean));
    puntos.forEach(function (p) { if (p.distancia <= Math.max(12, p.radio + 3)) otros.add(p.id); });
    if (centro) {
      otros.delete(centro);
      // Un país diminuto junto al dedo (Esuatini dentro de Sudáfrica): va antes que cualquier respuesta directa.
      if (!o.esPunto && (o.diminutos || []).some(function (id) { return id !== centro; })) return duda();
      if (!otros.size) {
        // Un punto es una zona pequeña. No aceptar solamente su borde invisible.
        if (o.esPunto && (!cerca || cerca.id !== centro || cerca.distancia > cerca.radio + 4)) return {tipo:'nada'};
        return respuesta(centro);
      }
      var propios = interior.filter(function (id) { return id === centro; }).length;
      var vecinoPunto = puntos.some(function (p) { return p.id !== centro && p.distancia <= Math.max(11, p.radio + 2); });
      // Un toque firme dentro de un país grande no se penaliza por tener un vecino.
      if (!o.esPunto && propios >= Math.ceil(interior.length * .75) && !vecinoPunto) return respuesta(centro);
      return duda();
    }

    // En mar o espacio vacío, solo ayudar si hay un único candidato próximo.
    if (otros.size > 1) return duda();
    if (otros.size === 1) return respuesta(otros.values().next().value);
    return { tipo: 'nada' };
  }

  // Se considera un toque únicamente cuando todo el gesto fue de un dedo, corto,
  // sin arrastre y con la pulsación y la suelta dentro del mapa.
  function crearGestos() {
    var dedos = new Map(), multiple = false;
    function abajo(e, bloqueado) {
      dedos.set(e.id, { x:e.x, y:e.y, t:e.t, movido:false, bloqueado:!!bloqueado });
      if (dedos.size > 1) multiple = true;
    }
    function mover(e) {
      var d = dedos.get(e.id);
      if (d && Math.hypot(e.x-d.x,e.y-d.y) >= 8) d.movido = true;
    }
    function arriba(e, cancelado, dentro) {
      var d = dedos.get(e.id);
      if (!d) return null;
      mover(e);
      var toque = !cancelado && dentro && !multiple && !d.movido && !d.bloqueado && e.t-d.t < 1000;
      dedos.delete(e.id);
      if (!dedos.size) multiple = false;
      return toque ? {x:e.x,y:e.y} : null;
    }
    function reiniciar() { dedos.clear(); multiple=false; }
    return {abajo:abajo,mover:mover,arriba:arriba,reiniciar:reiniciar,activo:function(){return dedos.size>0;}};
  }
  raiz.MundoToques = { resolver:resolver, crearGestos:crearGestos, ayudaPequenos:ayudaPequenos, pequenosCerca:pequenosCerca };
})(typeof module === 'object' && module.exports ? module.exports : window);
