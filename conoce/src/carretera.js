// Carretera de montaña de noche, vista desde la moto. Todo es geometría y shaders propios.
import * as T from 'three';
const N = 1500;
export const SALIDA = 300, META = 1130;
const curvas = [[60, 40, -.006], [385, 34, .0175], [500, 36, -.0165], [610, 30, .019], [715, 38, -.0175], [840, 36, .0165], [955, 32, -.019], [1060, 30, .012], [1240, 50, .008], [1390, 40, -.01]];
export const kappa = d => curvas.reduce((a, [c, w, k]) => a + k * Math.exp(-(((d - c) / w) ** 2)), 0);
const px = new Float32Array(N + 1), py = new Float32Array(N + 1), pz = new Float32Array(N + 1), th = new Float32Array(N + 1);
for (let i = 1; i <= N; i++) { th[i] = th[i - 1] + kappa(i); px[i] = px[i - 1] + Math.sin(th[i]); pz[i] = pz[i - 1] - Math.cos(th[i]); py[i] = py[i - 1] - .042 - .02 * Math.sin(i / 70); }
const at = (a, d) => { d = Math.max(0, Math.min(N - 1.001, d)); const i = Math.floor(d), f = d - i; return a[i] + (a[i + 1] - a[i]) * f; };
export const punto = (d, lat = 0, up = 0) => { const h = at(th, d); return new T.Vector3(at(px, d) + Math.cos(h) * lat, at(py, d) + up, at(pz, d) + Math.sin(h) * lat); };
export const rumbo = d => at(th, d);
const RUIDO = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return ns(p)*.5+ns(p*2.1+7.)*.27+ns(p*4.3+3.)*.15+ns(p*9.1)*.08;}`;
// luz de la farola: cono delante de la cámara, en espacio de cámara
const FARO = `float faro(vec3 v){float z=max(-v.z,.01);float hx=v.x/(1.6+z*.34);float hy=(v.y+.5+z*.012)/(.9+z*.13);return exp(-hx*hx*.95)*exp(-max(hy,0.)*max(hy,0.)*1.1)*(1./(1.+z*z*.0011))*smoothstep(.5,5.,z);}
vec3 niebla(vec3 c,vec3 v){float z=length(v);float f=1.-exp(-z*z*.0000055);return mix(c,vec3(.1,.045,.03),f);}`;
const malla = (filas, lats, alt, uv) => { // une perfiles transversales en una tira
  const P = [], U = [], X = []; const n = lats.length;
  filas.forEach((d, r) => lats.forEach((l, c) => { const p = punto(d, l, alt(d, l, c)); P.push(p.x, p.y, p.z); U.push(...uv(d, l)); if (r && c) { const a = (r - 1) * n + c - 1, b = a + 1, e = a + n, f = e + 1; X.push(a, b, e, b, f, e); } }));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(X); g.computeVertexNormals(); return g; };
const VS = `varying vec2 vU;varying vec3 vV;varying vec3 vN;varying vec3 vW;void main(){vU=uv;vW=position;vec4 v=modelViewMatrix*vec4(position,1.);vV=v.xyz;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*v;}`;
const mat = (frag, o = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 vU;varying vec3 vV;varying vec3 vN;varying vec3 vW;${RUIDO}${FARO}${o.u || ''}void main(){${frag}}`, side: T.DoubleSide, transparent: !!o.t, depthWrite: !o.t, uniforms: o.uniforms || {}, blending: o.add ? T.AdditiveBlending : T.NormalBlending });
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export default function carretera() {
  const S = new T.Scene(), U = { uT: { value: 0 } };
  const cam = new T.PerspectiveCamera(58, 1, .1, 3000);
  const filas = []; for (let d = 0; d <= N - 2; d += 2) filas.push(d);
  // asfalto
  S.add(new T.Mesh(malla(filas, [-4.6, -2, 0, 2, 4.6], () => 0, (d, l) => [l, d]), mat(`
    float l=faro(vV);float g=fbm(vU*vec2(5.,1.2))*.6+ns(vU*vec2(26.,22.))*.4;
    float rod=exp(-pow(abs(abs(vU.x)-1.9)-.75,2.)*5.)*.25;
    vec3 c=vec3(.2,.19,.185)*(.55+g*.7-rod*.35);
    float w=fwidth(vU.x)*.8+.004;
    float bl=1.-smoothstep(.07,.07+w,abs(abs(vU.x)-3.75));
    float am=1.-smoothstep(.055,.055+w,abs(abs(vU.x)-.16));
    float gas=.72+.28*ns(vU*vec2(14.,5.));
    float z=length(vV);
    vec3 o=c*l*1.9+vec3(.03,.018,.014)+vec3(.95,.93,.88)*bl*gas*(l*1.6+.02/(1.+z*.02))+vec3(1.,.62,.08)*am*gas*(l*1.7+.03/(1.+z*.02));
    float tac=(1.-smoothstep(.05,.09,abs(vU.x)))*(1.-smoothstep(.1,.16,abs(mod(vU.y,12.)-6.)));
    o+=vec3(1.,.55,.1)*tac*(l*5.+.15);
    o+=vec3(.05,.02,.008)*pow(1.-clamp(-vV.y/max(z,.1)*6.,0.,1.),2.);
    gl_FragColor=vec4(niebla(o,vV),1.);`)));
  // montaña (izquierda) y ladera hacia el valle (derecha)
  const izq = [-4.5, -5.6, -7.5, -11, -17, -26, -38], hi = [0, -.15, 1.6, 5.2, 11, 19, 30], der = [4.5, 5.8, 8.5, 13, 20, 30, 44], hd = [0, -.25, -1.8, -5, -10, -17, -27];
  const f3 = filas.filter((_, i) => i % 2 === 0);
  const tierra = mat(`float l=faro(vV);float n=fbm(vW.xz*.55+vW.y*.4);float m=fbm(vW.xz*2.7+vW.y);
    float lam=.35+.65*clamp(abs(dot(vN,normalize(vV))),0.,1.);
    vec3 c=mix(vec3(.05,.075,.03),vec3(.2,.17,.11),smoothstep(.35,.7,n))*(.4+m*1.1);
    vec3 o=c*l*4.2*lam+vec3(.034,.021,.018)*(.4+m);gl_FragColor=vec4(niebla(o,vV),1.);`);
  const bump = (d, c, s) => c < 2 ? 0 : (rnd(Math.floor(d / 4) * 7 + c * 31 + s) - .5) * c * (s ? .5 : .95);
  S.add(new T.Mesh(malla(f3, izq, (d, l, c) => hi[c] + bump(d, c, 0), (d, l) => [l, d]), tierra), new T.Mesh(malla(f3, der, (d, l, c) => hd[c] + bump(d, c, 5), (d, l) => [l, d]), tierra));
  // baranda metálica del lado del valle
  const bar = new T.BufferGeometry(); { const P = [], Q = [], X = []; filas.forEach((d, i) => { [.42, .52, .63, .74].forEach((h, k) => { const p = punto(d, 5.05 + (k % 3 ? .06 : 0), h); P.push(p.x, p.y, p.z); Q.push(d, k / 3); if (i && k) { const a = (i - 1) * 4 + k - 1; X.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } }); }); bar.setAttribute('position', new T.Float32BufferAttribute(P, 3)); bar.setAttribute('uv', new T.Float32BufferAttribute(Q, 2)); bar.setIndex(X); bar.computeVertexNormals(); }
  S.add(new T.Mesh(bar, mat(`float l=faro(vV);float o=.35+.65*abs(cos(vU.y*6.28));vec3 c=vec3(.62,.64,.66)*o*(l*1.25+.015);
    float r=(1.-smoothstep(.09,.14,abs(mod(vU.x,8.)-4.)))*(1.-smoothstep(.2,.3,abs(vU.y-.5)));c+=vec3(1.,.42,.08)*r*(l*7.+.25);gl_FragColor=vec4(niebla(c,vV),1.);`)));
  const post = new T.InstancedMesh(new T.BoxGeometry(.1, .75, .1), mat(`float l=faro(vV);gl_FragColor=vec4(niebla(vec3(.4)*(l+.01),vV),1.);`), 370), mm = new T.Matrix4();
  { const vs = post.material; vs.vertexShader = VS.replace('vec4(position,1.)', 'instanceMatrix*vec4(position,1.)'); for (let i = 0; i < 370; i++) { mm.setPosition(punto(i * 4 + 2, 5.16, .32)); post.setMatrixAt(i, mm); } post.frustumCulled = false; S.add(post); }
  // señales de curva
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 160; const x = cv.getContext('2d'); x.fillStyle = '#ffb400'; x.fillRect(0, 0, 128, 160); x.strokeStyle = '#111'; x.lineWidth = 34; x.beginPath(); x.moveTo(36, 8); x.lineTo(88, 80); x.lineTo(36, 152); x.stroke();
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
  const senal = (flip) => mat(`vec2 u=vU;${flip ? 'u.x=1.-u.x;' : ''}vec3 c=texture2D(uM,u).rgb;float l=faro(vV);gl_FragColor=vec4(niebla(c*(l*3.4+.05),vV),1.);`, { u: 'uniform sampler2D uM;', uniforms: { uM: { value: tx } } });
  const mD = senal(false), mI = senal(true), gS = new T.PlaneGeometry(.85, 1.05);
  curvas.slice(1, 8).forEach(([c, w, k]) => { for (let j = -2; j <= 3; j++) { const d = c + j * 11, lado = k > 0 ? -5.6 : 5.75, m = new T.Mesh(gS, k > 0 ? mD : mI); m.position.copy(punto(d, lado, 1.35)); m.lookAt(punto(d - 24, 0, 1.2)); S.add(m); } });
  // pórticos de salida y llegada
  const portico = (d, t, col) => {
    const g = new T.Group(), c = document.createElement('canvas'); c.width = 1024; c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#0b0b0b'; q.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { q.fillStyle = '#f2f2f2'; q.fillRect(i * 32, j * 32, 32, 32); q.fillRect(1024 - 32 - i * 32, j * 32, 32, 32); }
    q.fillStyle = col; q.font = '400 74px Michroma,Inter,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.letterSpacing = '14px'; q.fillText(t, 519, 68);
    const tt = new T.CanvasTexture(c); tt.colorSpace = T.SRGBColorSpace; tt.anisotropy = 4;
    const b = new T.Mesh(new T.PlaneGeometry(10.6, 1.32), new T.MeshBasicMaterial({ map: tt, toneMapped: false })); b.position.y = 5.1; g.add(b);
    const mp = new T.MeshBasicMaterial({ color: 0x161616 }), ml = new T.MeshBasicMaterial({ color: col, toneMapped: false });
    [-5.3, 5.3].forEach(X => { const p = new T.Mesh(new T.BoxGeometry(.34, 5.8, .34), mp); p.position.set(X, 2.6, 0); const l = new T.Mesh(new T.BoxGeometry(.07, 5.7, .05), ml); l.position.set(X - Math.sign(X) * .15, 2.6, .19); g.add(p, l); });
    const cortina = new T.Mesh(new T.PlaneGeometry(10.2, 4.4), mat(`float y=vU.y;float r=.6+.4*sin(vU.x*180.);float a=pow(1.-y,2.4)*.5*r;gl_FragColor=vec4(uC,a);`, { t: 1, add: 1, u: 'uniform vec3 uC;', uniforms: { uC: { value: new T.Color(col) } } })); cortina.position.y = 2.2; g.add(cortina);
    const p = document.createElement('canvas'); p.width = 256; p.height = 64; const z = p.getContext('2d'); for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { z.fillStyle = (i + j) % 2 ? '#fff' : '#111'; z.fillRect(i * 16, j * 16, 16, 16); } const pt = new T.CanvasTexture(p); pt.magFilter = T.NearestFilter; pt.anisotropy = 8;
    const s = new T.Mesh(new T.PlaneGeometry(9.2, 2.3), mat(`vec3 c=texture2D(uM,vU).rgb;gl_FragColor=vec4(niebla(c*(faro(vV)*1.5+.06),vV),1.);`, { u: 'uniform sampler2D uM;', uniforms: { uM: { value: pt } } })); s.rotation.x = -Math.PI / 2; s.position.y = .02; g.add(s);
    g.position.copy(punto(d)); g.rotation.y = -rumbo(d); S.add(g); };
  portico(SALIDA, 'SALIDA', '#ff6b1a'); portico(META, 'META', '#3ddc84');
  // cielo: brasa en el horizonte, cordillera y estrellas
  const cielo = new T.Mesh(new T.SphereGeometry(1500, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vD;uniform float uT;${RUIDO}
    float cresta(float a,float f,float s){return (ns(vec2(a*f+s,s))*.55+ns(vec2(a*f*2.7+s,s*2.))*.28+ns(vec2(a*f*7.1,s))*.12+ns(vec2(a*f*19.,s))*.05);}
    void main(){vec3 d=normalize(vD);float a=atan(d.x,-d.z),e=d.y;float foco=exp(-a*a*.55);
    vec3 c=mix(vec3(.006,.007,.011),vec3(.03,.018,.026),exp(-max(e,0.)*3.5));
    c+=vec3(1.,.46,.12)*foco*exp(-max(e-.02,0.)*9.)*1.5+vec3(.6,.13,.09)*foco*exp(-max(e,0.)*3.6)*.75+vec3(.05,.03,.06)*exp(-max(e,0.)*1.6);
    float nb=fbm(vec2(a*3.,e*16.+uT*.004));c*=.72+nb*.55;
    vec2 g=vec2(a*170.,e*210.);vec2 id=floor(g);float r=h21(id);vec2 q=fract(g)-.5;c+=vec3(.8,.85,1.)*step(.986,r)*smoothstep(.22,.0,length(q))*smoothstep(.1,.42,e)*(.55+.45*sin(uT*1.6+r*400.));
    float k1=.02+cresta(a,2.2,3.)*.16,k2=-.01+cresta(a,3.1,9.)*.13,k3=-.05+cresta(a,4.3,17.)*.12;
    c=mix(c,vec3(.3,.1,.06)*(.3+foco),smoothstep(.0025,-.0025,e-k1));c=mix(c,vec3(.115,.045,.034)*(.4+foco),smoothstep(.002,-.002,e-k2));c=mix(c,vec3(.03,.017,.016),smoothstep(.002,-.002,e-k3));
    gl_FragColor=vec4(c,1.);}` }));
  cielo.renderOrder = -1; S.add(cielo);
  // luces del pueblo en el valle
  const V = [], C = []; for (let i = 0; i < 520; i++) { const a = -.15 + (rnd(i) - .5) * .95 * (.4 + rnd(i + 900)), r = 900 + rnd(i + 50) * 420, y = -78 - rnd(i + 77) * 95; V.push(Math.sin(a) * r, y, -Math.cos(a) * r); const w = rnd(i + 5); C.push(1, .55 + w * .35, .2 + w * .45); }
  const gl = new T.BufferGeometry(); gl.setAttribute('position', new T.Float32BufferAttribute(V, 3)); gl.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  const pueblo = new T.Points(gl, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, uP: { value: 1 } }, vertexShader: 'attribute vec3 color;varying vec3 vC;varying float vS;uniform float uT,uP;void main(){vC=color;vS=.65+.35*sin(uT*2.+position.x);vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=uP*4.;}', fragmentShader: 'varying vec3 vC;varying float vS;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*vS,smoothstep(.5,.0,r)*.8);}' })); S.add(pueblo);
  // polvo en el haz de luz
  const D = []; for (let i = 0; i < 260; i++) D.push((rnd(i) - .5) * 9, rnd(i + 300) * 3.2 - .9, -rnd(i + 600) * 40);
  const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.Float32BufferAttribute(D, 3));
  const uD = { value: 0 }, polvo = new T.Points(gp, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...U, uD, uP: pueblo.material.uniforms.uP }, vertexShader: 'uniform float uT,uD,uP;varying float vA;void main(){vec3 p=position;p.z=-mod(-p.z-uD*1.-uT*.8,40.);p.x+=sin(uT*.5+position.y*9.)*.25;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=uP*(26./(-v.z+1.));vA=smoothstep(40.,22.,-v.z)*smoothstep(.4,3.,-v.z);}', fragmentShader: 'varying float vA;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.86,.7,smoothstep(.5,.0,r)*vA*.2);}' }));
  cam.add(polvo); polvo.frustumCulled = false; S.add(cam);
  const mira = new T.Vector3();
  return { S, cam, dpr(p) { pueblo.material.uniforms.uP.value = p; },
    mover(d, t, lean, mx, my, asp, alza = 0) {
      U.uT.value = t; uD.value = d; cam.aspect = asp; cam.fov = asp < .8 ? 74 : 56;
      cam.position.copy(punto(d, -1.7 - lean * .012, 1.28 + alza)); mira.copy(punto(d + 17, -1.7, 1.18 - (asp < .8 ? 1.6 : 1.1))); mira.x += mx * .5; mira.y += my * .3;
      cam.up.set(0, 1, 0); cam.lookAt(mira); cam.rotateZ(-lean * Math.PI / 180 * .55); cam.updateProjectionMatrix();
      cielo.position.copy(cam.position); pueblo.position.copy(cam.position); } };
}
