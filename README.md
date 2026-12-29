# Mundo Hobbit

Juego de geografía en español con varios modos de juego, todos sobre el mismo mapa:

- **Países:** aparece el nombre de un país y hay que hacer clic en él en el mapa.
- **Capitales, busca el país:** aparece una capital y hay que hacer clic en su país.
- **Capitales, elige la capital:** un país se marca en azul y hay que elegir su capital entre cuatro botones (las opciones falsas son de países vecinos).
- **Banderas:** aparece el nombre de un país y hay que tocar su bandera, como en Seterra. En cada continente se ven todas sus banderas juntas; en el mundo entero van en 7 grupos de unas 30 (`POR_GRUPO` en `js/banderas.js`). Las banderas encontradas quedan marcadas con ✓. Cada una de las 197 banderas tiene un dato curioso (qué significan sus colores y símbolos o de dónde viene), que sale desde el inicio aunque dé pistas: el juego es para aprender y divertirse. Los significados vienen de The World Factbook de la CIA y de Wikipedia.
- **Costa Rica:** las 7 provincias, los 84 cantones (todos juntos o por provincia), 9 volcanes y 14 parques nacionales, con datos curiosos.
- **Agua del mundo:** océanos, mares y golfos.
- **Relieve:** cordilleras (21) y desiertos (14) como zonas del mapa, y las montañas más altas (12) y volcanes famosos (17) como puntos. Cada acierto muestra un dato curioso.
- **Repasar el mapa:** al terminar, el botón «Repasar el mapa» deja el mapa como quedó, con los colores de cada intento. Al tocar un lugar se ve qué es, cómo te fue y su dato curioso; «Ver mi resultado» vuelve a la ventana final. En Galaxias y nebulosas el repaso es una lista con cada foto.
- **Datos curiosos:** los 197 países, las 197 capitales, los 84 cantones y los 31 mares y océanos tienen un dato (en `js/datos.js` y `NOTAS_AGUA` en `js/juego.js`). El dato sale debajo del título desde que se pregunta el lugar y cambia junto con el título, así siempre es del lugar que se busca. Los datos están escritos para no decir la respuesta; si un dato la nombrara, `respuestaTexto` lo esconde hasta responder. Cada juego lo define con `dato` (desde que se pregunta) y, si quiere sumar algo al responder, `datoAcierto`.
- **Espacio:** sistema solar (planetas, lunas y Plutón con fotos reales), la Luna (15 cráteres, 11 mares, los Apeninos y el sitio del Apolo 11 sobre una foto real, en `js/luna.js`), constelaciones y estrellas brillantes en un cielo de noche, y galaxias y nebulosas (foto real y cuatro botones). Cada acierto muestra un dato curioso.

## Cómo se juega

- Primero se elige el modo y luego el mapa: el mundo entero, África, América, América del Norte y Central, América del Sur, Europa, Asia u Oceanía.
- Arriba aparece un país. Se hace clic en ese país en el mapa.
- Hay 3 intentos por país. Si no se encuentra, el juego muestra dónde está (se resalta en rojo) y pasa al siguiente.
- Los colores muestran cómo le fue con cada país: verde al primer intento, verde claro al segundo, naranja al tercero y rojo si no lo encontró.
- Los países muy pequeños (Luxemburgo, Andorra, Mónaco, San Marino, Vaticano, Liechtenstein, Malta, islas de África y Asia) tienen un **punto blanco** grande.
- Las islas del Caribe y del Pacífico tienen además un **cuadro punteado**: se puede hacer clic en cualquier parte del cuadro.
- Si un país tiene varios grupos de islas (Kiribati, Palaos, Micronesia…), lleva un solo punto y una sola figura punteada que los encierra a todos.
- **En el celular:** el título y el dato quedan siempre a la vista, el mapa usa todo el alto y los botones de zoom van en su propia franja. De pie, el mundo se dibuja en Mercator (más alto) y los planetas bajan en órbitas; acostado, la pregunta va a la izquierda. Si se toca una frontera o varios lugares muy juntos, el mapa se acerca sin gastar intentos. Al alcanzar el zoom máximo, pide un toque más preciso. Arrastrar, pellizcar y mantener pulsado nunca registran una respuesta. El zoom manual se conserva entre preguntas.
- Al pasar el mouse, el país, su punto y su cuadro se pintan de amarillo, para saber cuál se va a marcar.
- Zoom con los botones **+**, **−** y **⟲**, o con la rueda del mouse. El mapa se arrastra para moverlo.
- Si se completa **cualquier modalidad con todos los aciertos al primer intento**, sin errores ni ayudas, aparece la celebración familiar de expedición perfecta con el helicóptero, confeti y la frase de la familia antes del resultado.
- El juego tiene cuatro señales sonoras breves (acierto, error, expedición completada y perfecta), precargadas sin bloquear la partida y sin música continua. Para compararlas: `pruebas/sonidos.html`; para jugar sin los nuevos efectos, añadir `?sin-sonidos=1` (la bienvenida se mantiene igual). Las transiciones de opacidad respetan la preferencia del sistema de movimiento reducido. Para verla sin jugar: abrir la página con `#festejo` al final de la dirección.
- El mejor resultado de cada modo y mapa (porcentaje de aciertos y tiempo) se guarda en el navegador.
- **Agua del mundo → Mares y océanos:** 31 lugares (5 océanos, 16 mares, 10 golfos, bahías y el Río de la Plata) en 5 mapas: los cinco océanos, el mundo entero, América, Europa y África, Asia y Oceanía. Los mares pequeños que no se preguntan forman parte de su océano (el Adriático y el Egeo cuentan como Mediterráneo).
- Capitales con más de una ciudad: se usa la capital oficial y el aviso explica el resto (Bolivia: Sucre, el gobierno está en La Paz; Sudáfrica: Pretoria; Países Bajos: Ámsterdam).

## Cómo está hecho

Es una página estática, sin servidor ni base de datos:

```
index.html            la página
css/estilos.css       colores y tamaños
js/mapas.js           los 8 mapas: qué países entran, proyección, puntos y cuadros
js/capitales.js       capitales en español, notas y regiones para las opciones falsas
js/datos.js           datos curiosos de países y capitales (solo los que tienen algo distintivo)
js/banderas.js        Banderas: datos curiosos de las banderas y grupos de banderas para el mundo entero
js/costarica.js       Costa Rica: mapas de provincias y cantones, volcanes, parques nacionales y datos curiosos
js/geometria.js       calcula el dibujo: países, puntos y cuadros sin que se encimen
js/relieve.js         sección Relieve: cordilleras, desiertos, montañas, volcanes, mapas y datos curiosos
js/espacio.js         sección Espacio: astros, constelaciones, estrellas, galaxias, fotos y datos curiosos
js/luna.js            la Luna: foto, cráteres, mares, contornos, posiciones y datos curiosos
js/juego.js           pantallas, modos de juego (MODOS y JUEGOS), zoom, preguntas, puntaje, tiempo y récords
data/mundo.json       fronteras de los países (TopoJSON) con nombres en español
data/agua.json        océanos, mares y golfos (TopoJSON) y la Antártida
data/relieve.json     zonas de las cordilleras y los desiertos (GeoJSON)
data/cielo.json       estrellas, líneas de las 88 constelaciones y Vía Láctea
data/costarica.json   84 cantones y 7 provincias de Costa Rica, con Nicaragua y Panamá de fondo (TopoJSON)
banderas/             las 197 banderas en SVG, con el código del país en minúsculas (cri.svg)
vendor/               D3 y topojson-client (copias locales)
herramientas/         script para regenerar data/mundo.json (no hace falta para jugar)
```

### Probarlo en la computadora

El navegador no deja cargar el mapa abriendo `index.html` directamente, así que hay que usar un servidor local:

```
python3 -m http.server 8000
```

y abrir http://localhost:8000

### Cambios comunes

- **Nombre de un país:** en `herramientas/construir-datos.js`, lista `nameFix`, y volver a generar `data/mundo.json`.
- **Qué países llevan punto siempre:** `SIEMPRE_PUNTO` en `js/mapas.js`.
- **Tamaño de los puntos:** `radioPunto` de cada mapa en `js/mapas.js` (en píxeles de la pantalla).
- **Colores:** variables al inicio de `css/estilos.css`.
- **Después de cambiar CSS o JS:** subir el número `?v=` en las etiquetas de `index.html`, para que los navegadores no usen la versión vieja guardada.

### Regenerar el mapa

```
cd herramientas
npm install
curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
node construir-datos.js ne_50m_admin_0_countries.geojson ../data/mundo.json
curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_geography_marine_polys.geojson
node construir-agua.js ne_50m_geography_marine_polys.geojson ne_50m_admin_0_countries.geojson ../data/agua.json
```

Para el relieve, bajar `ne_50m_geography_regions_polys.geojson` y `ne_10m_geography_regions_polys.geojson` de la misma carpeta de Natural Earth y correr:

```
python3 herramientas/construir-relieve.py CARPETA data/relieve.json
```

Para el cielo, bajar `stars.6.json`, `constellations.lines.json` y `mw.json` de https://github.com/ofrohn/d3-celestial/tree/master/data a una carpeta y correr:

```
cd herramientas
python3 construir-cielo.py CARPETA ../data/cielo.json
```

Para Costa Rica, bajar https://github.com/schweini/CR_distritos_geojson y correr:

```
cd herramientas
node construir-costarica.js CARPETA/geojson ../data/mundo.json ../data/costarica.json
```

En `herramientas/construir-agua.js`, `AGUAS` dice qué se pregunta y en qué mapas, y `ASIGNAR` a qué masa de agua pertenece cada polígono de Natural Earth.

### Agregar un modo de juego

En `js/juego.js`, cada modo es una entrada de `JUEGOS` con la pregunta, cómo se responde (`'mapa'` o `'botones'`) y los textos de los avisos; `MODOS` dice cómo aparece en la pantalla de inicio. El mapa, el zoom, los 3 intentos y los récords son los mismos para todos.

### Más adelante

Como es una página estática, se puede pasar tal cual a Vercel. Para guardar el progreso en varios aparatos se podría agregar Supabase: hoy los récords viven en `localStorage` (funciones `leerRecords` y `guardarRecord` en `js/juego.js`), que es el único lugar que habría que cambiar.

## Créditos

- Mapa, cordilleras y desiertos: [Natural Earth](https://www.naturalearthdata.com/), escalas 1:50 y 1:10 millones, dominio público.
- [D3](https://d3js.org/) y [topojson-client](https://github.com/topojson/topojson-client), licencia ISC (ver `vendor/`).
- Cielo: datos de [d3-celestial](https://github.com/ofrohn/d3-celestial) de Olaf Frohn (licencia BSD de 3 cláusulas, Copyright (c) 2015, Olaf Frohn), basados en el catálogo Hipparcos.
- Fotos del espacio: recursos locales WebP procedentes de [Wikimedia Commons](https://commons.wikimedia.org/), con el encuadre original. La página muestra el crédito en la esquina de abajo; las fuentes, autores y licencias individuales están en [assets/espacio/CREDITOS.md](assets/espacio/CREDITOS.md). Venus usa la política de reutilización de JPL con atribución NASA/JPL-Caltech. Las imágenes de todos los mapas se precargan durante la bienvenida.
  - Sistema solar (NASA, JPL, ESA, Hubble, SDO, Apolo 17, MESSENGER, New Horizons, Cassini, Voyager): The_Sun_by_the_Atmospheric_Imaging_Assembly_of_NASA's_Solar_Dynamics_Observatory_-_20100819.jpg, Mercury_in_color_-_Prockter07-edit1.jpg, PIA23791-Venus-NewlyProcessedView-20200608.jpg, The_Earth_seen_from_Apollo_17.jpg, Mars_Valles_Marineris.jpeg, Jupiter_and_its_shrunken_Great_Red_Spot.jpg, Saturn_during_Equinox.jpg, Uranus2.jpg, Neptune_Full.jpg, Pluto_in_True_Color_-_High-Res.jpg, Full_Moon_(5836482263).jpg, Io_highest_resolution_true_color.jpg, Europa-moon-with-margins.jpg, Ganymede_g1_true-edit1.jpg, Titan_in_true_color.jpg.
  - La Luna: mosaico de la cámara de gran angular de la sonda Lunar Reconnaissance Orbiter, diciembre de 2010, NASA/GSFC/Arizona State University, dominio público (Moon_nearside_LRO_5000.jpg, 5000 × 5000). Las tres versiones locales (1280, 1920 y 3840 píxeles) se precargan; al acercar se cambia a una resolución mayor y, si falla, se mantiene la anterior. Es una vista ortográfica centrada en latitud 0 y longitud 0, con el norte arriba, así que las posiciones salen de la latitud y longitud de la [nomenclatura de la IAU](https://planetarynames.wr.usgs.gov/). Los contornos de los mares son aproximados, trazados sobre la foto.
  - Galaxias y nebulosas de dominio público (NASA, ESA, CSA, STScI, Hubble y James Webb): Orion_Nebula_-_Hubble_2006_mosaic_18000.jpg, Pillars_of_Creation_(NIRCam_Image).jpg, Crab_Nebula.jpg, Messier51_sRGB.jpg, M104_ngc4594_sombrero_galaxy_hi-res.jpg, NGC6543.jpg, M57_The_Ring_Nebula.JPG, Pleiades_large.jpg, Stephan's_Quintet_taken_by_James_Webb_Space_Telescope.jpg.
  - Galaxia de Andrómeda: Adam Evans, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) (Andromeda_Galaxy_(with_h-alpha).jpg).
  - Vía Láctea: ESO/S. Brunier, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (ESO_-_Milky_Way.jpg).
  - Agujero negro de M87: Event Horizon Telescope, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (Black_hole_-_Messier_87_crop_max_res.jpg, recortada por quien la subió a Commons).
  - Nebulosa Cabeza de Caballo: Ken Crawford, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) (Barnard_33.jpg).
- Banderas: colección [country-flags](https://github.com/hampusborgos/country-flags) de Hampus Joakim Borgos, versión 1.2.10, basada en Wikimedia Commons, dominio público. Puestas al día en diciembre de 2026: Kirguistán (rayos rectos, 2023; dibujo de [flag-icons](https://github.com/lipis/flag-icons), licencia MIT, copia en `banderas/LICENCIA-flag-icons.txt`), Sudán del Sur (triángulo celeste y estrella derecha, 2023) y Corea del Norte (proporción 1:1,65, 2026). La de Afganistán es la que sigue usando en la ONU (negra, roja y verde); su dato curioso explica que el gobierno talibán usa otra.
- Costa Rica: límites de los distritos de [CR_distritos_geojson](https://github.com/schweini/CR_distritos_geojson) (licencia Apache-2.0, copia en `data/LICENCIA-CR_distritos_geojson.txt`), convertidos del mapa de distritos de datos abiertos de geotecnologías (daticos-geotec). Los distritos se unieron en cantones y provincias, y los cantones nuevos (Río Cuarto, Monteverde y Puerto Jiménez) se armaron con el distrito del que salieron. Volcanes y parques son puntos aproximados.
- Hay 197 países: los 193 miembros de la ONU más Vaticano, Palestina, Kosovo y Taiwán.

## Estabilidad y pruebas
- Recursos JSON compartidos: dos reintentos ante fallos transitorios, tiempo de espera de 15 segundos por solicitud y descarte de la caché fallida. Tras agotar los intentos, se puede reintentar o volver al menú sin recargar.
- Precarga de los cinco JSON, las 31 fotografías del espacio (incluidas las tres resoluciones lunares) y las 197 banderas, cuando los recursos de la bienvenida ya están listos. Aproximadamente 13 MB en archivos comprimidos, con dos descargas de fondo y una plaza reservada para acciones del jugador. La modalidad elegida obtiene prioridad; las fotografías se guardan comprimidas durante la sesión y se decodifican al mostrarlas. En conexiones lentas se mantiene la entrada libre y la recuperación de errores; los paneles de espera sólo aparecen si la preparación supera un breve umbral.
- Cada inicio de partida tiene un identificador que impide que una descarga anterior sustituya la partida actual. Las preguntas fotográficas no permiten responder ni avanzar el reloj hasta que se muestra la fotografía.
- No se introduce service worker, instalación PWA ni cambio en las claves de almacenamiento de récords.
- Pruebas unitarias: `node --test pruebas/*.test.cjs`. Regresión de carga: elegir cada modo y comprobar que muestra la primera pregunta; simular fallos HTTP temporales, recuperación manual y salida durante una descarga lenta. Verificar también el modo vertical en un dispositivo físico antes de publicar.


### Compatibilidad móvil (rama de pruebas)

- La bienvenida conserva la composición, los recursos y los 16,8 segundos aprobados. El audio de hélices viene habilitado; cuando el navegador lo bloquea, «Activar sonido» lo desbloquea con un toque. La pausa y salida del navegador no deben dejar audio reproduciéndose.
- La altura se adapta al área visible del navegador. En motores sin `dvh`, se usa `visualViewport` (o `innerHeight`). Los créditos no dependen de `:has()`. En pantallas compactas el dato curioso puede desplazarse; cuatro opciones largas y el crédito de una foto no deben hacer desaparecer el área de juego.
- El giro conserva la partida; recalcula el mapa y tamaños de puntos. El arrastre puro mueve la capa sin redimensionar todos sus elementos. El reloj no aumenta mientras la página está oculta.
- Regresión de interfaz: servir el repositorio por HTTP y abrir `pruebas/movil.html`. Recorre los 18 tipos de juego a 390×844 y 320×568, girando en cada partida y comprobando fotos, controles y respuestas; no sustituye pruebas en dispositivos iOS/Android reales. Para validar físicamente: abrir la bienvenida, activar el sonido si el navegador lo pide, pausar/continuar, jugar Luna y Galaxias, rotar, salir y volver a la app sin perder la pregunta.
