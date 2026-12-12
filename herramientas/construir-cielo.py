#!/usr/bin/env python3
"""Genera data/cielo.json a partir de los datos de d3-celestial (Olaf Frohn, licencia BSD-3).

Uso: python3 construir-cielo.py CARPETA_DATOS ../data/cielo.json
CARPETA_DATOS tiene stars.6.json, constellations.lines.json y mw.json de
https://github.com/ofrohn/d3-celestial/tree/master/data
Coordenadas: [ascensión recta en grados (-180 a 180), declinación].
"""
import json, sys, os

carpeta, salida = sys.argv[1], sys.argv[2]
cargar = lambda n: json.load(open(os.path.join(carpeta, n)))
r2 = lambda v: round(v, 2)

estrellas = [[r2(f['geometry']['coordinates'][0]), r2(f['geometry']['coordinates'][1]), round(f['properties']['mag'], 1)]
             for f in cargar('stars.6.json')['features'] if f['properties']['mag'] <= 5.2]
indice = {str(f['id']): f['geometry']['coordinates'] for f in cargar('stars.6.json')['features']}

lineas = {f['id']: [[[r2(x), r2(y)] for x, y in l] for l in f['geometry']['coordinates']]
          for f in cargar('constellations.lines.json')['features']}

# Vía Láctea: solo las dos capas más claras, con menos puntos
via = []
for f in cargar('mw.json')['features'][:2]:
    for pol in f['geometry']['coordinates']:
        anillos = []
        for anillo in pol:
            pts = anillo[::3]
            if len(pts) >= 4:
                if pts[0] != pts[-1]: pts.append(pts[0])
                anillos.append([[round(x, 1), round(y, 1)] for x, y in pts])
        if anillos: via.append(anillos)

# Estrellas con nombre que se preguntan (número HIP del catálogo)
HIP = {'sirio': 32349, 'canopo': 30438, 'arturo': 69673, 'vega': 91262, 'capella': 24608, 'rigel': 24436,
       'betelgeuse': 27989, 'procion': 37279, 'aldebaran': 21421, 'antares': 80763, 'espiga': 65474,
       'polar': 11767, 'altair': 97649, 'deneb': 102098, 'regulo': 49669, 'alfa-centauri': 71683,
       'polux': 37826, 'fomalhaut': 113368}
brillantes = {k: [r2(indice[str(v)][0]), r2(indice[str(v)][1])] for k, v in HIP.items()}

json.dump({'estrellas': estrellas, 'lineas': lineas, 'via': via, 'brillantes': brillantes},
          open(salida, 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(estrellas), 'estrellas,', len(lineas), 'constelaciones,', len(via), 'partes de la Vía Láctea,',
      os.path.getsize(salida) // 1024, 'KB')
