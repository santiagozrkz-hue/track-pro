// Celular en 3D con las pantallas reales de la app y la telemetría dibujada en vivo.
import * as T from 'three';
import { W, H, CAPAS, capa, tablero } from './tablero.js';
const AN = 390 / 844, B = .5, A = B * AN, R = .062, BZ = .014; // semialto, semiancho, radio, marco
const forma = (a, b, r) => { const s = new T.Shape(); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
function entorno(gl) { // estudio: tiras de luz sobre negro
  const s = new T.Scene(); s.background = new T.Color(0x050505); const t = (x, y, z, w, h, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  t(-6, 2, 3, 1.4, 9, '#ffffff', 9); t(6, 3, 2, 1, 9, '#ffd9c2', 7); t(0, 7, 1, 9, 1.6, '#ffffff', 6); t(4, -5, 4, 5, 1, '#ff6b1a', 5); t(-3, -4, -6, 6, 2, '#ff8a4a', 4); t(0, 1, 9, 5, 3, '#8a8a8a', 1);
  const p = new T.PMREMGenerator(gl), e = p.fromScene(s, .03).texture; p.dispose(); return e; }
export default function celular(gl, movil) {
  const S = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 60); cam.position.z = 10; S.environment = entorno(gl);
  const fuera = new T.Group(), g = new T.Group(); fuera.add(g); S.add(fuera);
  const met = new T.MeshStandardMaterial({ color: 0x3a3937, metalness: 1, roughness: .26 }), neg = new T.MeshPhysicalMaterial({ color: 0x0b0b0c, metalness: .1, roughness: .5, clearcoat: 1, clearcoatRoughness: .12 });
  const cu = new T.Mesh(new T.ExtrudeGeometry(forma(A + BZ - .008, B + BZ - .008, R + .006), { depth: .034, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 5, curveSegments: 20 }), met); cu.position.z = -.045; g.add(cu);
  const cara = new T.Mesh(new T.ShapeGeometry(forma(A + BZ - .009, B + BZ - .009, R + .005), 20), new T.MeshBasicMaterial({ color: 0x020202 })); cara.position.z = -.0025; g.add(cara);
  const tras = new T.Mesh(new T.ShapeGeometry(forma(A + BZ - .01, B + BZ - .01, R + .005), 20), neg); tras.rotation.y = Math.PI; tras.position.z = -.0535; g.add(tras);
  // reverso: módulo de cámaras y marca
  const mod = new T.Mesh(new T.ExtrudeGeometry(forma(.085, .085, .03), { depth: .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 3 }), neg); mod.position.set(.125, .385, -.066); g.add(mod);
  [[.035, .035], [.035, -.035], [-.037, 0]].forEach(([x, y]) => { const a = new T.Mesh(new T.CylinderGeometry(.031, .031, .012, 40), met), l = new T.Mesh(new T.CylinderGeometry(.024, .024, .014, 40), new T.MeshPhysicalMaterial({ color: 0x05070c, roughness: .05, clearcoat: 1, metalness: .3 })); [a, l].forEach(m => { m.rotation.x = Math.PI / 2; m.position.set(.125 + x, .385 + y, -.074); g.add(m); }); });
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d'); x.font = '400 62px Michroma,sans-serif'; x.letterSpacing = '22px'; x.textBaseline = 'middle'; const w = x.measureText('TRACK PRO').width, o = (1024 - w) / 2; x.fillStyle = '#d8d8d8'; x.fillText('TRACK ', o, 64); x.fillStyle = '#ff6b1a'; x.fillText('PRO', o + x.measureText('TRACK ').width, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(.34, .0425), new T.MeshBasicMaterial({ map: t, transparent: true })); m.rotation.y = Math.PI; m.position.set(0, -.08, -.0545); g.add(m); }
  const bot = (x, y, h) => { const m = new T.Mesh(new T.BoxGeometry(.006, h, .014), met); m.position.set(x, y, -.028); g.add(m); }; bot(A + BZ + .002, .16, .1); bot(-A - BZ - .002, .2, .055); bot(-A - BZ - .002, .125, .055);
  // pantallas
  const pan = (giro, z) => { const m = new T.Mesh(new T.ShapeGeometry(forma(A, B, R - .004), 20), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, color: 0xffffff })); const p = m.geometry.attributes.position, u = m.geometry.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); giro ? u.setXY(i, .5 - y / (2 * B), .5 + x / (2 * A)) : u.setXY(i, .5 + x / (2 * A), .5 + y / (2 * B)); } m.position.z = z; g.add(m); return m; };
  const ver = pan(0, 0), hor = pan(1, .0004); hor.material.opacity = 0;
  const brillo = pan(0, .0012); brillo.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uB: { value: 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;uniform float uB;void main(){float d=vU.x*.55+vU.y*.45-uB;float a=smoothstep(.0,.012,d)*smoothstep(.34,.1,d);gl_FragColor=vec4(vec3(1.),a*.075);}' });
  const cargar = new T.TextureLoader(), tex = {};
  const pide = n => tex[n] || (tex[n] = (() => { const t = cargar.load('img/' + n + '.webp', t => { api.sube && api.sube(t); }); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; })());
  // canvas en vivo
  const k = movil ? .66 : .85, cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k); const cx = cv.getContext('2d'), tv = new T.CanvasTexture(cv); tv.colorSpace = T.SRGBColorSpace; tv.generateMipmaps = false; tv.minFilter = T.LinearFilter; hor.material.map = tv; let firma = '', pint = 0;
  // capas separables de la telemetría
  const orden = ['pie', 'mapa', 'marcha', 'inclinacion', 'rpm', 'centro'], capas = {}, est = { kmh: 83, t: 252.7, rpm: 7840, gear: 4, lean: 41, prog: .42, dlt: -3.2, max: 131 };
  const armarCapas = () => orden.forEach((n, i) => { const [x, y, w, h] = CAPAS[n], t = new T.CanvasTexture(capa(n, est, k)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(h / H * 2 * A, w / W * 2 * B), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }));
    const u = m.geometry.attributes.uv, p = m.geometry.attributes.position, pw = w / W * 2 * B, ph = h / H * 2 * A; for (let j = 0; j < p.count; j++) u.setXY(j, .5 - p.getY(j) / pw, .5 + p.getX(j) / ph);
    m.position.set(.5 * 2 * A - (y + h / 2) / H * 2 * A, .5 * 2 * B - (x + w / 2) / W * 2 * B, .001); m.visible = false; m.renderOrder = 10 + i; g.add(m); capas[n] = m; });
  // letras gigantes detrás del celular
  const letra = (t, col) => { const c = document.createElement('canvas'); c.width = 2048; c.height = 420; const x = c.getContext('2d'); x.font = '400 300px Michroma,sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; const w = x.measureText(t).width + 40; c.width = w; x.font = '400 300px Michroma,sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = col; x.fillText(t, w / 2, 214); const q = new T.CanvasTexture(c); q.colorSpace = T.SRGBColorSpace; q.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(w / 420, 1), new T.MeshBasicMaterial({ map: q, transparent: true, toneMapped: false, depthWrite: false })); m.userData.r = w / 420; m.renderOrder = -5; S.add(m); return m; };
  let L1, L2;
  const api = { S, cam, sucio: true, letras: () => { L1 = letra('TRACK', '#f4f1ee'); L2 = letra('PRO', '#ff6b1a'); armarCapas(); }, pide,
    alto: () => 2 * cam.position.z * Math.tan(cam.fov * Math.PI / 360),
    vivo(s) { const f = [s.kmh | 0, (s.t * 10) | 0, s.lean | 0, (s.prog * 400) | 0, s.luces | 0, !!s.verde, !!s.fin, s.gear, s.dlt == null ? '' : s.dlt.toFixed(1)].join(); if (f === firma) return; const ya = performance.now(); if (ya - pint < 30 && !window.__paso) return; pint = ya; firma = f; // el tablero se redibuja a 30 por segundo; el 3D va a la velocidad de la pantalla
      tablero(cx, s, k); tv.needsUpdate = true; api.sucio = true; }, est,
    pose(p, vw, vh) { const u = api.alto(), a = vw / vh; cam.aspect = a; cam.updateProjectionMatrix();
      fuera.visible = Math.abs(p.y) < 1.7; fuera.position.set(p.x * u * a / 2, p.y * u / 2, 0); fuera.scale.setScalar(p.l / vh * u); fuera.rotation.set(p.rx, p.ry, 0); g.rotation.z = p.rz;
      const hh = Math.max(0, Math.min(1, (p.h - .4) / .2)); hor.material.opacity = hh; hor.visible = hh > .01; ver.visible = hh < .99; brillo.material.uniforms.uB.value = .35 + p.ry * .5 + p.rx * .3;
      const t = pide(p.img); if (ver.material.map !== t) { ver.material.map = t; ver.material.needsUpdate = true; }
      const e = p.e; orden.forEach((n, i) => { const m = capas[n]; if (!m) return; m.visible = e > .004; const f = p.foco == null ? 0 : p.foco[n] || 0; m.position.z = .001 + e * (.05 + i * .04 + f * .055); m.material.color.setScalar(1 - e * p.hay * (1 - f) * .68); });
      hor.material.color.setScalar(1 - Math.min(1, e * 18) * .97);
      if (L1) { const w = p.w, o = Math.max(0, 1 - w * 1.5), ang = u * a; [L1, L2].forEach(m => { m.material.opacity = o; m.visible = o > .01; });
        const z = -1.2, kz = (cam.position.z - z) / cam.position.z; // compensar la profundidad
        if (a < .8) { const s1 = ang * .92 / L1.userData.r * kz, s2 = ang * .92 / L2.userData.r * kz; L1.scale.setScalar(s1); L2.scale.setScalar(s2); L1.position.set(-w * ang * .8, u * .325 * kz, z); L2.position.set(w * ang * .8, u * .06 * kz, z); }
        else { const hue = p.l0 / vh * u * AN * .8, s = Math.min((ang * .95 - hue) / (L1.userData.r + L2.userData.r), u * .36) * kz, an = (L1.userData.r + L2.userData.r) * s + hue * kz; L1.scale.setScalar(s); L2.scale.setScalar(s); L1.position.set(-an / 2 + L1.userData.r * s / 2 - w * ang * .7, u * .06 * kz, z); L2.position.set(an / 2 - L2.userData.r * s / 2 + w * ang * .7, u * .06 * kz, z); fuera.position.x += (L1.userData.r - L2.userData.r) * s / 2 / kz * Math.max(0, 1 - w * 1.1); } } } };
  return api;
}
