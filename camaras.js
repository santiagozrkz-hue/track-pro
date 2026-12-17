/* Cámaras de fotodetección (fotomultas) autorizadas por la ANSV.
   Fuente: https://fotodeteccion.ansv.gov.co/map/ubicaciones-aprobadas.html (actualizada 16/12/2026).
   Muestra inicial copiada a mano del listado oficial (Bogotá y Cundinamarca). Para cargar el país completo:
   python3 tools/camaras_ansv.py sast.json > camaras.js   (sast.json = https://fotodeteccion.ansv.gov.co/map/data/sast.json)
   Formato: [lat, lon, dirección, municipio, departamento, estado ('op' operando | 'inst' autorizada, por instalar), km/h máx o null] */
window.TP_CAMS={fuente:'ANSV',actualizada:'2026-12-16',lista:[
[4.625369,-74.082919,'AV NQS - CL 25A (N-S) · Calzada rápida','BOGOTA D.C','BOGOTA D.C','op',null],
[4.625369,-74.082919,'AV NQS - CL 25A (N-S) · Calzada lenta','BOGOTA D.C','BOGOTA D.C','inst',null],
[4.610038,-74.095511,'AV NQS - CL 9 (N-S)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.609685,-74.095247,'AV NQS - CL 9 (S-N)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.649063,-74.078201,'AV NQS - CL 58A (S-N)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.648925,-74.078891,'AV NQS - CL 58A calzada lenta (N-S)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.628517,-74.114517,'AV AMÉRICAS - CR 58 (E-O)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.627825,-74.115063,'AV AMÉRICAS - CR 58 (O-E)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.6310022,-74.1453275,'AV AMÉRICAS - CR 78 calzada rápida (O-E)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.6330768,-74.1504052,'AV AMÉRICAS - TR 78C (E-O)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.6738595,-74.042357,'AV CR 7 - CL 93A (S-N)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.673936,-74.042327,'AV CR 7 - CL 93A (N-S)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.7554641,-74.045385,'AU. NORTE - CL 175 (S-N)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.596582,-74.175915,'AU. SUR - CR 75D (O-E)','BOGOTA D.C','BOGOTA D.C','op',null],
[4.8352,-74.070828,'Vía Guaymaral Chía–La Balsa, a 0,66 km del puente Estrecho Río Bogotá','CHIA','CUNDINAMARCA','op',null],
[4.864669,-74.040756,'Avenida Pradilla con Carrera 5 Este (occidente-oriente)','CHIA','CUNDINAMARCA','op',null],
[4.46851,-74.384014,'Vía Silvania-Bogotá, Ruta 4005 PR 89+020 (norte-sur)','SILVANIA','CUNDINAMARCA','inst',null],
[4.468536,-74.38379,'Vía Silvania-Bogotá, Ruta 4005 PR 89+020 (sur-norte)','SILVANIA','CUNDINAMARCA','inst',null]
]};
