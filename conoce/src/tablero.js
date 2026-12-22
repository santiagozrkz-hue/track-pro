// Dibuja en un canvas la vista horizontal de telemetría de la app (misma distribución que #tele).
import ruta from './ruta.js';
export const W = 1688, H = 780;
const OR = '#ff6b1a', GR = '#3ddc84', MU = '#8d8d8d', LI = 'rgba(255,255,255,.1)';
const I = (w, s) => `${w} ${s}px Inter,system-ui,sans-serif`, M = s => `400 ${s}px Michroma,Inter,sans-serif`;
const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
export const fmt = (s, d = true) => { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (d ? r.toFixed(1).padStart(4, '0') : String(Math.floor(r)).padStart(2, '0')); };
const com = n => n.toFixed(1).replace('.', ',');
function txt(c, t, x, y, f, col, al = 'left', sp = 0) { c.font = f; c.fillStyle = col; c.textAlign = al; c.letterSpacing = sp + 'px'; c.fillText(t, x + (al === 'center' ? sp / 2 : 0), y); c.letterSpacing = '0px'; }
function panel(c, x, y, w, h, r = 26) { box(c, x, y, w, h, r); c.fillStyle = '#121212'; c.fill(); c.strokeStyle = LI; c.lineWidth = 2; c.stroke(); }
// proyección de la ruta al mini mapa
const xs = ruta.map(p => p[0]), ys = ruta.map(p => p[1]), minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
const L = [0]; for (let i = 1; i < ruta.length; i++) L.push(L[i - 1] + Math.hypot(ruta[i][0] - ruta[i - 1][0], ruta[i][1] - ruta[i - 1][1]));
export const largo = L;
// rectángulos de cada capa, para separarlas en 3D
export const CAPAS = {
  mapa: [40, 34, 372, 712], rpm: [436, 84, 1232, 70], marcha: [452, 184, 218, 356],
  centro: [700, 170, 560, 384], inclinacion: [1286, 184, 362, 356], pie: [452, 566, 1196, 150],
};
const DR = {
  mapa(c, s) {
    panel(c, 41, 35, 370, 710, 30);
    txt(c, 'ALTO DEL VINO – LA VEGA', 64, 76, M(14.5), MU, 'left', 2.2);
    const k = Math.min(270 / (maxx - minx), 560 / (maxy - miny)), ox = 226 - (minx + maxx) / 2 * k, oy = 405 - (miny + maxy) / 2 * k;
    const P = i => [ruta[i][0] * k + ox, ruta[i][1] * k + oy]; // el sur queda abajo del mapa invertido
    c.lineJoin = c.lineCap = 'round';
    const tr = (a, b, col, w) => { c.beginPath(); for (let i = a; i <= b; i++) { const p = P(i); i === a ? c.moveTo(...p) : c.lineTo(...p); } c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    const n = ruta.length - 1; let j = 0; const d = (s.prog || 0) * L[n]; while (j < n && L[j] < d) j++;
    tr(0, n, '#5a5a5a', 6); if (j > 0) tr(0, j, OR, 7);
    const q = P(j); c.fillStyle = 'rgba(255,107,26,.25)'; c.beginPath(); c.arc(...q, 26, 0, 7); c.fill(); c.fillStyle = OR; c.beginPath(); c.arc(...q, 13, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke();
    const e = P(n); c.fillStyle = GR; c.beginPath(); c.arc(...e, 9, 0, 7); c.fill();
  },
  rpm(c, s) {
    const n = 15, on = Math.round((s.rpm || 0) / 11000 * n), w = 62;
    for (let i = 0; i < n; i++) { box(c, 453 + i * (w + 6), 102, w, 32, 6); c.fillStyle = i < on ? (i < 8 ? GR : i < 12 ? '#ffb21a' : '#ff3b30') : '#1e1e1e'; c.fill(); }
    txt(c, Math.round(s.rpm || 0).toLocaleString('es-CO'), 1572, 132, I(300, 38), '#fff', 'right'); txt(c, 'RPM', 1588, 131, M(13), MU, 'left', 2);
  },
  marcha(c, s) { panel(c, 453, 185, 216, 354, 30); txt(c, String(s.gear ?? 'N'), 561, 420, I(500, 210), OR, 'center'); txt(c, 'MARCHA', 561, 496, M(16), MU, 'center', 4); },
  centro(c, s) {
    if (s.luces > 0) {
      txt(c, String(Math.round(s.kmh || 0)), 980, 340, I(200, 210), '#fff', 'center');
      const w = 520, x0 = 980 - w / 2; box(c, x0, 372, w, 128, 26); c.fillStyle = '#141414'; c.fill(); c.strokeStyle = LI; c.lineWidth = 2; c.stroke();
      for (let i = 0; i < 6; i++) { const on = s.verde ? i === 5 : i < 5 && i < s.luces, col = i < 2 ? '#eef4ff' : i < 5 ? '#ffb21a' : GR;
        for (let j = 0; j < 2; j++) { const r = i < 2 ? 13 : 21, x = x0 + 52 + i * 83, y = 410 + j * 52; c.shadowBlur = on ? 30 : 0; c.shadowColor = col; c.fillStyle = on ? col : '#1f1f1f'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.shadowBlur = 0; } }
      txt(c, s.verde ? 'YA' : 'PREPÁRATE', 980, 540, M(24), s.verde ? GR : '#fff', 'center', 6);
    } else {
      txt(c, String(Math.round(s.kmh || 0)), 980, 372, I(200, 260), '#fff', 'center'); txt(c, 'KM/H', 980, 414, M(16), OR, 'center', 4);
      txt(c, fmt(s.t || 0), 980, 540, I(200, 122), s.fin ? GR : '#fff', 'center');
    }
  },
  inclinacion(c, s) {
    panel(c, 1287, 185, 360, 354, 30); const a = s.lean || 0; txt(c, 'INCLINACIÓN', 1467, 232, M(15), MU, 'center', 3);
    c.save(); c.translate(1467, 306); c.strokeStyle = '#333'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.stroke(); c.rotate(a * Math.PI / 180); c.strokeStyle = OR; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 34); c.lineTo(0, -34); c.stroke(); c.restore();
    txt(c, Math.abs(Math.round(a)) + '°', 1475, 472, I(200, 130), '#fff', 'center'); txt(c, Math.abs(a) < 2 ? 'RECTA' : a > 0 ? 'DERECHA' : 'IZQUIERDA', 1467, 512, M(15), OR, 'center', 3);
  },
  pie(c, s) {
    const T = [['A LA META', com(27.1 * (1 - (s.prog || 0))) + ' km', '#fff'], ['VS RÉCORD', s.dlt == null ? '–' : (s.dlt > 0 ? '+' : '−') + com(Math.abs(s.dlt)) + ' s', s.dlt == null ? '#fff' : s.dlt > 0 ? '#ff5a4f' : GR], ['MÁXIMA', s.max ? Math.round(s.max) + ' km/h' : '–', '#fff']];
    T.forEach((q, i) => { const x = 453 + i * 402; panel(c, x, 567, 390, 122, 24); txt(c, q[0], x + 26, 606, M(14), MU, 'left', 2.5); txt(c, q[1], x + 26, 664, I(300, 50), q[2]); });
    box(c, 453, 706, 1194, 9, 5); c.fillStyle = '#1e1e1e'; c.fill(); if (s.prog > 0) { box(c, 453, 706, 1194 * Math.min(1, s.prog), 9, 5); c.fillStyle = OR; c.fill(); }
  },
};
export function fondo(c) { const g = c.createRadialGradient(0, H / 2, 0, 0, H / 2, W * .8); g.addColorStop(0, '#171717'); g.addColorStop(1, '#070707'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
export function tablero(c, s, k) {
  c.setTransform(k, 0, 0, k, 0, 0); fondo(c);
  c.fillStyle = s.t > 0 ? GR : OR; c.beginPath(); c.arc(462, 56, 8, 0, 7); c.fill();
  txt(c, s.fin ? 'META · GUARDADO' : s.t > 0 ? 'CRONOMETRANDO' : 'GPS LISTO · ESPERANDO LA SALIDA', 484, 62, M(15), MU, 'left', 3);
  for (const n in DR) DR[n](c, s);
}
export function capa(n, s, k) {
  const [x, y, w, h] = CAPAS[n], cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k; const c = cv.getContext('2d');
  c.setTransform(k, 0, 0, k, -x * k, -y * k); if (n === 'centro' || n === 'rpm') panel(c, x + 1, y + 1, w - 2, h - 2, n === 'rpm' ? 18 : 30); DR[n](c, s); return cv;
}
