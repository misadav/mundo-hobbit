#!/usr/bin/env python3
"""Arma data/relieve.json (cordilleras y desiertos) desde Natural Earth (dominio público).

Uso: python3 herramientas/construir-relieve.py CARPETA_NE data/relieve.json
CARPETA_NE debe tener ne_50m_geography_regions_polys.geojson y ne_10m_geography_regions_polys.geojson
(https://github.com/nvkelso/natural-earth-vector, carpeta geojson).
"""
import json, sys, os

# id del juego -> (archivo, NAME de Natural Earth)
ELEGIDOS = {
    # cordilleras
    'andes': ('50m', 'ANDES'), 'rocosas': ('50m', 'ROCKY MOUNTAINS'), 'apalaches': ('50m', 'APPALACHIAN MTS.'),
    'sierra-madre-occ': ('50m', 'SIERRA MADRE OCCIDENTAL'), 'sierra-madre-or': ('50m', 'SIERRA MADRE ORIENTAL'),
    'alpes': ('50m', 'ALPS'), 'pirineos': ('50m', 'PYRENEES'), 'carpatos': ('50m', 'CARPATHIAN MOUNTAINS'),
    'urales': ('50m', 'URAL MOUNTAINS'), 'caucaso': ('50m', 'CAUCASUS MTS.'), 'escandinavos': ('50m', 'KJØLEN MOUNTAINS'),
    'himalaya': ('50m', 'HIMALAYAS'), 'karakorum': ('50m', 'KARAKORAM RA.'), 'tian-shan': ('50m', 'TIAN SHAN'),
    'hindu-kush': ('50m', 'HINDU KUSH'), 'zagros': ('50m', 'ZAGROS MOUNTAINS'), 'altai': ('50m', 'ALTAY MOUNTAINS'),
    'atlas': ('50m', 'ATLAS MOUNTAINS'), 'drakensberg': ('50m', 'DRAKENSBERG'),
    'gran-divisoria': ('50m', 'GREAT DIVIDING RANGE'), 'alpes-sur': ('50m', 'SOUTHERN ALPS'),
    # desiertos
    'sahara': ('50m', 'SAHARA'), 'gobi': ('50m', 'GOBI DESERT'), 'kalahari': ('50m', 'KALAHARI DESERT'),
    'namib': ('50m', 'NAMIB DESERT'), 'arabia': ('50m', 'RUB’ AL KHALI'), 'atacama': ('50m', 'DESIERTO DE ATACAMA'),
    'gran-arenoso': ('50m', 'GREAT SANDY DESERT'), 'gran-victoria': ('50m', 'GREAT VICTORIA DESERT'),
    'thar': ('50m', 'THAR DESERT'), 'sirio': ('50m', 'SYRIAN DESERT'), 'karakum': ('50m', 'GARAGUM DESERT'),
    'taklamakan': ('10m', 'TAKLIMAKAN DESERT'), 'sonora': ('10m', 'SONORAN DESERT'), 'chihuahua': ('10m', 'CHIHUAHUAN DESERT'),
}


def anillo(coords):
    out = []
    for x, y in coords:
        p = [round(x, 2), round(y, 2)]
        if not out or out[-1] != p:
            out.append(p)
    if out[0] != out[-1]:
        out.append(out[0])
    return out if len(out) >= 4 else None


def area(r):
    return sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1)) / 2


def orientar(rs):
    # d3-geo quiere el anillo exterior en sentido horario y los huecos al revés
    return [r if (area(r) < 0) == (i == 0) else r[::-1] for i, r in enumerate(rs)]


def poligonos(geom):
    polys = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']
    res = []
    for pol in polys:
        rs = [r for r in (anillo(r) for r in pol) if r]
        if rs:
            res.append(orientar(rs))
    return res


def main(carpeta, salida):
    fuentes = {}
    for k in ('50m', '10m'):
        d = json.load(open(os.path.join(carpeta, 'ne_%s_geography_regions_polys.geojson' % k), encoding='utf-8'))
        fuentes[k] = d['features']
    feats = []
    for id_, (k, nombre) in ELEGIDOS.items():
        partes = []
        for f in fuentes[k]:
            if f['properties']['NAME'] == nombre:
                partes += poligonos(f['geometry'])
        if not partes:
            raise SystemExit('No encontré ' + nombre)
        feats.append({'type': 'Feature', 'id': id_, 'properties': {},
                      'geometry': {'type': 'MultiPolygon', 'coordinates': partes}})
    json.dump({'type': 'FeatureCollection', 'features': feats}, open(salida, 'w', encoding='utf-8'),
              ensure_ascii=False, separators=(',', ':'))
    print(len(feats), 'lugares,', os.path.getsize(salida), 'bytes')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
