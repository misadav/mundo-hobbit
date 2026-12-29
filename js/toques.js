// Mundo Hobbit — selección táctil independiente de la respuesta correcta.
(function (raiz) {
  'use strict';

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
      return respuesta(cerca.id);
    }

    if (o.fuera) return {tipo:'nada'}; // lugar ajeno a la modalidad: nunca elegir un vecino

    var otros = new Set(interior.concat(exterior).filter(Boolean));
    puntos.forEach(function (p) { if (p.distancia <= Math.max(12, p.radio + 3)) otros.add(p.id); });
    if (centro) {
      otros.delete(centro);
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
  raiz.MundoToques = { resolver:resolver, crearGestos:crearGestos };
})(typeof module === 'object' && module.exports ? module.exports : window);
