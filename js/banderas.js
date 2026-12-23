// Mundo Hobbit · Banderas: datos curiosos de las banderas y cómo se arman los grupos de banderas.
// Las imágenes están en banderas/<id del país en minúsculas>.svg (dominio público, ver README).
// Solo llevan dato las banderas que tienen algo realmente distintivo; las demás no llevan.
(function (raiz) {
  'use strict';

  var NOTAS = {
    // América
    CRI: 'La diseñó en 1848 Pacífica Fernández, esposa del presidente José María Castro Madriz. La franja roja del centro es el doble de ancha que las demás.',
    USA: 'Tiene 50 estrellas, una por cada estado, y 13 franjas por las 13 colonias que se independizaron.',
    CAN: 'Su hoja de arce roja se estrenó en 1965.',
    MEX: 'Tiene un águila sobre un nopal comiéndose una serpiente, como en la leyenda de la fundación de Tenochtitlan.',
    GTM: 'Tiene un quetzal, el ave nacional, que también le da nombre a su moneda.',
    BLZ: 'Es la única bandera de un país donde se ven personas en grande: dos leñadores junto a un árbol de caoba.',
    HND: 'Sus cinco estrellas son los cinco países de Centroamérica que estuvieron unidos.',
    NIC: 'El arcoíris de su escudo tiene morado, un color rarísimo en las banderas de los países.',
    PAN: 'Sus cuadros azul y rojo representan los dos partidos políticos que había cuando nació el país.',
    CUB: 'Su estrella se llama la Estrella Solitaria.',
    DOM: 'Es la única bandera con una Biblia en el escudo.',
    HTI: 'En los Juegos Olímpicos de 1936 descubrieron que era igual a la de Liechtenstein, que después le agregó una corona a la suya.',
    JAM: 'Es la única bandera de un país que no tiene ni rojo, ni blanco, ni azul.',
    BRB: 'Tiene el tridente de Neptuno roto, que significa que el país rompió con su pasado de colonia.',
    DMA: 'Tiene un loro sisserou, que solo vive en esa isla, y su morado es un color rarísimo en las banderas.',
    BRA: 'Tiene el cielo de Río de Janeiro la mañana del 15 de noviembre de 1889, con 27 estrellas, y el lema «Orden y progreso».',
    ARG: 'El sol del centro se llama Sol de Mayo.',
    URY: 'Tiene el Sol de Mayo, igual que la de Argentina.',
    PRY: 'Tiene un escudo distinto en cada lado; es la única bandera de un país así.',
    COL: 'Comparte el amarillo, el azul y el rojo con Ecuador y Venezuela porque los tres formaron la Gran Colombia.',
    ECU: 'Comparte el amarillo, el azul y el rojo con Colombia y Venezuela porque los tres formaron la Gran Colombia.',
    VEN: 'Comparte el amarillo, el azul y el rojo con Colombia y Ecuador porque los tres formaron la Gran Colombia.',
    // Europa
    DNK: 'Se considera la bandera de un país más antigua que se sigue usando. La leyenda dice que cayó del cielo en 1219.',
    CHE: 'Es cuadrada; solo hay otra bandera de un país así, la del Vaticano.',
    VAT: 'Es cuadrada, igual que la de Suiza, y tiene las llaves de San Pedro.',
    GBR: 'Junta tres cruces: la de Inglaterra, la de Escocia y la de Irlanda.',
    FRA: 'Su azul, blanco y rojo vienen de la Revolución francesa.',
    GRC: 'Tiene nueve franjas; se dice que son las sílabas de «Libertad o muerte» en griego.',
    CYP: 'Tiene dibujado el mapa de la isla; solo hay otra bandera así, la de Kosovo.',
    KOS: 'Tiene el mapa del país y seis estrellas, una por cada pueblo principal que vive allí.',
    ALB: 'Tiene un águila negra de dos cabezas.',
    MLT: 'Tiene la Cruz de Jorge, una medalla que el rey británico le dio a todo el pueblo de Malta en 1942.',
    PRT: 'Tiene una esfera armilar, un instrumento que usaban los navegantes.',
    LIE: 'Tiene una corona que le agregaron después de los Juegos Olímpicos de 1936, al ver que era igual a la de Haití.',
    MCO: 'Es casi igual a la de Indonesia; solo cambia un poco la forma.',
    IRL: 'Se parece a la de Costa de Marfil, pero con los colores al revés.',
    ROU: 'Es casi igual a la de Chad; la de Chad tiene el azul un poco más oscuro.',
    UKR: 'Su azul y amarillo representan el cielo sobre los campos de trigo.',
    // Asia
    NPL: 'Es la única bandera de un país que no es rectangular: son dos triángulos, uno encima del otro.',
    BTN: 'Tiene un dragón del trueno, que le da nombre al país en su idioma: «tierra del dragón del trueno».',
    JPN: 'Se llama Hinomaru, que quiere decir «círculo del sol».',
    KOR: 'Tiene en el centro el símbolo del yin y el yang, rodeado de cuatro grupos de rayas.',
    LBN: 'Tiene un cedro, el árbol que es símbolo del país.',
    IND: 'La rueda azul del centro tiene 24 rayos.',
    LKA: 'Tiene un león que sostiene una espada.',
    SAU: 'Tiene escrita una frase sagrada del islam y una espada; por eso nunca se pone a media asta.',
    KHM: 'Tiene dibujado el templo de Angkor Wat.',
    KAZ: 'Tiene un águila de la estepa volando debajo de un sol.',
    QAT: 'Es la bandera de un país más alargada: es más de dos veces y media más larga que alta.',
    IDN: 'Es casi igual a la de Mónaco; solo cambia un poco la forma.',
    MYS: 'Tiene 14 franjas rojas y blancas: 13 por sus estados y una por el gobierno federal.',
    ISR: 'Tiene la estrella de David entre dos franjas azules.',
    AFG: 'Es la bandera que sigue representando a Afganistán en la ONU; desde 2021 el gobierno talibán usa otra, blanca con letras negras.',
    // África
    MOZ: 'Es la única bandera de un país con un fusil moderno.',
    KEN: 'Tiene un escudo masái con dos lanzas.',
    UGA: 'Tiene una grulla coronada, el ave del país.',
    ZWE: 'Tiene el ave de Zimbabue, una figura antigua tallada en piedra.',
    ZAF: 'Se estrenó en 1994, cuando terminó el apartheid; su forma de Y representa caminos que se unen.',
    LBR: 'Se parece a la de Estados Unidos porque el país lo fundaron personas liberadas de la esclavitud que llegaron de allí.',
    ETH: 'Su verde, amarillo y rojo inspiraron las banderas de muchos países africanos.',
    GHA: 'Fue la primera bandera africana con la estrella negra, símbolo de la libertad de África.',
    TCD: 'Es casi igual a la de Rumania; la de Chad tiene el azul un poco más oscuro.',
    CIV: 'Se parece a la de Irlanda, pero con los colores al revés.',
    // Oceanía
    AUS: 'Tiene la Cruz del Sur, la bandera del Reino Unido y una estrella grande de siete puntas.',
    NZL: 'Tiene cuatro estrellas rojas de la Cruz del Sur.',
    PNG: 'Tiene un ave del paraíso y las estrellas de la Cruz del Sur.',
    KIR: 'Tiene un ave fragata volando sobre un sol que sale del mar.'
  };

  var POR_GRUPO = 30; // en el mundo entero se muestran las banderas de a 30

  // Reparte las preguntas en grupos de tamaño parecido, de no más de POR_GRUPO
  function grupos(ids) {
    if (ids.length <= POR_GRUPO + 5) return [ids.slice()];
    var n = Math.ceil(ids.length / POR_GRUPO), salida = [], i, desde = 0;
    for (i = 0; i < n; i++) {
      var tam = Math.floor(ids.length / n) + (i < ids.length % n ? 1 : 0);
      salida.push(ids.slice(desde, desde + tam));
      desde += tam;
    }
    return salida;
  }

  function imagen(id) { return 'banderas/' + id.toLowerCase() + '.svg?v=26'; }

  // dato del país para mostrar antes de responder, cuando el normal habla de su bandera
  var ANTES = {
    NPL: 'Tiene el monte Everest, la montaña más alta del mundo.',
    KHM: 'Tiene Angkor Wat, el templo más grande del mundo.'
  };

  raiz.MundoBanderas = { NOTAS: NOTAS, ANTES: ANTES, grupos: grupos, imagen: imagen, POR_GRUPO: POR_GRUPO,
    CREDITO: 'Banderas: colección country-flags, basada en Wikimedia Commons (dominio público)' };
})(window);
