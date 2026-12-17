"""Convierte el listado oficial de la ANSV (sast.json) en camaras.js para Track Pro.

Uso:  python3 tools/camaras_ansv.py sast.json > camaras.js
sast.json se descarga de https://fotodeteccion.ansv.gov.co/map/data/sast.json
Solo toma las cámaras vigentes: 'Operando' (op) y 'Autorizada instalar' (inst)."""
import json, sys, datetime

EST = {'operando': 'op', 'vigente': 'op', 'prorrogada': 'op', 'autorizada instalar': 'inst', 'suspendida': 'inst'}

def main(path):
    data = json.load(open(path, encoding='utf-8'))
    out, seen = [], set()
    for sol in data.get('results', []):
        for u in sol.get('ubicaciones') or []:
            est = EST.get(str(u.get('estado_operacion') or '').strip().lower())
            if not est:
                continue
            try:
                lat, lon = float(u['latitud']), float(u['longitud'])
            except (TypeError, ValueError, KeyError):
                continue
            if not (-5 < lat < 14 and -82 < lon < -66):   # fuera de Colombia: dato malo
                continue
            vmax = u.get('velocidad_maxima_permitida')
            try:
                vmax = int(float(vmax)) if vmax not in (None, '') else None
            except ValueError:
                vmax = None
            dirc = ' '.join(str(u.get('direccion') or '').split())
            key = (round(lat, 6), round(lon, 6), dirc)
            if key in seen:
                continue
            seen.add(key)
            out.append([round(lat, 6), round(lon, 6), dirc, sol.get('municipio') or '', sol.get('departamento') or '', est, vmax])
    hoy = datetime.date.today().isoformat()
    print('/* Cámaras de fotodetección autorizadas por la ANSV (generado con tools/camaras_ansv.py el %s, %d cámaras).' % (hoy, len(out)))
    print('   Formato: [lat, lon, dirección, municipio, departamento, estado, km/h máx o null] */')
    print('window.TP_CAMS={fuente:"ANSV",actualizada:"%s",lista:%s};' % (hoy, json.dumps(out, ensure_ascii=False, separators=(',', ':'))))

if __name__ == '__main__':
    main(sys.argv[1])
