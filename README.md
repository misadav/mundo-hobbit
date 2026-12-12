# Mundo Hobbit

Juego de geografía en español: aparece el nombre de un país y hay que hacer clic en él en el mapa.

## Cómo se juega

- Se elige el mapa: el mundo entero, África, América del Norte y Central, Centroamérica y el Caribe, América del Sur, Europa, Asia u Oceanía.
- Arriba aparece un país. Se hace clic en ese país en el mapa.
- Hay 3 intentos por país. Si no se encuentra, el juego muestra dónde está (parpadea en rojo) y pasa al siguiente.
- Los colores muestran cómo le fue con cada país: verde al primer intento, verde claro al segundo, naranja al tercero y rojo si no lo encontró.
- Los países muy pequeños (Luxemburgo, Andorra, Mónaco, San Marino, Vaticano, Liechtenstein, Malta, islas de África y Asia) tienen un **punto blanco** grande.
- Las islas del Caribe y del Pacífico tienen además un **cuadro punteado**: se puede hacer clic en cualquier parte del cuadro.
- Si un país tiene varios grupos de islas (Kiribati, Palaos, Micronesia…), lleva un solo punto y una sola figura punteada que los encierra a todos.
- Al pasar el mouse, el país, su punto y su cuadro se pintan de amarillo, para saber cuál se va a marcar.
- Zoom con los botones **+**, **−** y **⟲**, o con la rueda del mouse. El mapa se arrastra para moverlo.
- El mejor resultado de cada mapa (porcentaje de aciertos y tiempo) se guarda en el navegador.

## Cómo está hecho

Es una página estática, sin servidor ni base de datos:

```
index.html            la página
css/estilos.css       colores y tamaños
js/mapas.js           los 8 mapas: qué países entran, proyección, puntos y cuadros
js/geometria.js       calcula el dibujo: países, puntos y cuadros sin que se encimen
js/juego.js           pantallas, zoom, preguntas, puntaje, tiempo y récords
data/mundo.json       fronteras de los países (TopoJSON) con nombres en español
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
```

### Más adelante

Como es una página estática, se puede pasar tal cual a Vercel. Para guardar el progreso en varios aparatos se podría agregar Supabase: hoy los récords viven en `localStorage` (funciones `leerRecords` y `guardarRecord` en `js/juego.js`), que es el único lugar que habría que cambiar.

## Créditos

- Mapa: [Natural Earth](https://www.naturalearthdata.com/), escala 1:50 millones, dominio público.
- [D3](https://d3js.org/) y [topojson-client](https://github.com/topojson/topojson-client), licencia ISC (ver `vendor/`).
- Hay 197 países: los 193 miembros de la ONU más Vaticano, Palestina, Kosovo y Taiwán.
