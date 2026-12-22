// La ruta real en relieve de puntos, con dos luces: tu pasada y el fantasma.
import * as T from 'three';
import ruta from './ruta.js';
import { largo as L } from './tablero.js';
const R0 = a => a < .8 ? 19.5 : 13, E = .62, n = ruta.length, TOT = L[n - 1], rnd = i => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const alt = f => 2.25 - 2.75 * f; // desciende hacia La Vega (relieve ilustrativo)
const P3 = ruta.map((p, i) => new T.Vector3(p[0] * E, alt(L[i] / TOT), p[1] * E));
export function enRuta(f) { const d = Math.max(0, Math.min(1, f)) * TOT; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; L[m] <= d ? a = m : b = m; } return P3[a].clone().lerp(P3[b], (d - L[a]) / Math.max(1e-6, L[b] - L[a])); }
const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, h = (a, b) => rnd(a * 57 + b * 131), s = t => t * t * (3 - 2 * t); return (h(i, j) * (1 - s(u)) + h(i + 1, j) * s(u)) * (1 - s(v)) + (h(i, j + 1) * (1 - s(u)) + h(i + 1, j + 1) * s(u)) * s(v); };
export default function mapa(movil) {
  const S = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .1, 100), U = { uT: { value: 0 }, uP: { value: 2 }, uV: { value: 0 } };
  const paso = movil ? .115 : .085, A = [], Rz = ruta.filter((_, i) => i % 9 === 0).map((p, i) => [p[0] * E, p[1] * E, alt(L[i * 9] / TOT)]);
  for (let x = -7.4; x <= 7.4; x += paso) for (let z = -6.4; z <= 6.4; z += paso) {
    const r = Math.hypot(x / 7.4, z / 6.4); if (r > 1) continue; let b = 1e9, h = 0, w = 0; for (const q of Rz) { const d = (q[0] - x) ** 2 + (q[1] - z) ** 2; if (d < b) b = d; const k = 1 / (d * d + .02); w += k; h += q[2] * k; }
    b = Math.sqrt(b); const m = (ns(x * .9 + 20, z * .9 + 20) - .42) * 2.3 + (ns(x * 2.4 + 50, z * 2.4 + 9) - .5) * .85 + (ns(x * 6 + 5, z * 6 + 70) - .5) * .22; A.push(x, h / w - .06 + m * Math.min(1, b / 1.5) * 1.15, z, r); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Float32Array(A), 4), 3, 0)); g.setAttribute('r', new T.InterleavedBufferAttribute(g.attributes.position.data, 1, 3));
  const pts = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'attribute float r;uniform float uT,uP,uV;varying float vA;varying float vH;void main(){vec3 p=position;float e=smoothstep(r*.8,r*.8+.3,uV*1.15);p.y=mix(-2.6,p.y,e);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=uP*(24./-v.z);vA=(1.-smoothstep(.55,1.,r))*e;vH=p.y;}', fragmentShader: 'varying float vA;varying float vH;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;float h=clamp((vH+1.)/4.4,0.,1.);gl_FragColor=vec4(mix(vec3(.34,.3,.3),vec3(1.,.95,.9),h),vA*(.42+h*.75)*smoothstep(.5,.25,r));}' }));
  pts.frustumCulled = false; S.add(pts);
  const cur = new T.CatmullRomCurve3(P3.filter((_, i) => i % 2 === 0 || i === n - 1), false, 'centripetal'); cur.arcLengthDivisions = 1500;
  let orden = 0; const tubo = (r, frag, add) => { const m = new T.Mesh(new T.TubeGeometry(cur, 1400, r, 6), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { uA: { value: 0 }, uB: { value: 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vU;uniform float uA,uB;void main(){${frag}}` })); m.renderOrder = 2 + (orden++) * .1; S.add(m); return m.material.uniforms; };
  const base = tubo(.009, 'if(vU.x>uA)discard;gl_FragColor=vec4(.62,.58,.55,.75);'), halo = tubo(.05, 'if(vU.x>uB)discard;float c=smoothstep(uB-.22,uB,vU.x);gl_FragColor=vec4(1.,.36,.06,.12+.25*c);', 1), vivo = tubo(.017, 'if(vU.x>uB)discard;gl_FragColor=vec4(1.,.45,.12,1.);');
  const luz = c => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, c + 'cc'); gr.addColorStop(1, c + '00'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); x.beginPath(); x.arc(64, 64, 17, 0, 7); x.fillStyle = c; x.fill(); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke();
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.renderOrder = 5; S.add(s); return s; };
  const rival = luz('#ff4a3d'), yo = luz('#3ddc84'), c = new T.Vector3(), foco = new T.Vector3();
  return { S, cam, dpr(p) { U.uP.value = p; },
    mover({ v, traza, a, b, giro, cerca, t, asp }) {
      U.uT.value = t; U.uV.value = v; base.uA.value = traza; vivo.uB.value = halo.uB.value = a;
      yo.position.copy(enRuta(a)); rival.position.copy(enRuta(b)); yo.visible = rival.visible = a > .0005; const es = R0(asp) * .062 * (1 - cerca * .4); yo.scale.setScalar(es * (1 + .06 * Math.sin(t * 4))); rival.scale.setScalar(es * .92);
      foco.set(0, .1, 0).lerp(c.copy(yo.position), cerca * .8); const R = R0(asp) * (1 - cerca * .4), h = .62 - cerca * .1;
      cam.aspect = asp; cam.position.set(foco.x + Math.sin(giro) * R * Math.cos(h), foco.y + Math.sin(h) * R, foco.z + Math.cos(giro) * R * Math.cos(h)); cam.lookAt(foco); cam.updateProjectionMatrix(); },
    proyecta(q, w, h) { const p = q.clone().project(cam); return [(p.x * .5 + .5) * w, (-p.y * .5 + .5) * h]; }, yo, rival };
}
