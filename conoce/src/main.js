import * as T from 'three';
import carretera, { SALIDA, META, kappa } from './carretera.js';
import mapa, { enRuta } from './mapa.js';
import celular from './celular.js';
import tablerillo from './tablerillo.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], raiz = document.documentElement;
const lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sv = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mez = (a, b, t) => a + (b - a) * t;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, movil = matchMedia('(max-width:760px)').matches || matchMedia('(pointer:coarse)').matches;
const frase = $('#frase'); frase.innerHTML = frase.textContent.trim().split(/\s+/).map(w => `<i>${w}</i>`).join(' '); const pal = [...frase.children];
tablerillo($('#tab'), quieto);

// metros de carretera según el scroll: la salida y la meta caen justo con su texto
const AV = [[0, 24, 14], [1, 78, 95], [2.85, SALIDA, 190], [5.6, META, 240], [7.2, 1380, 60]];
const avance = r => { r = lim(r, 0, 7.2); let i = 0; while (i < AV.length - 2 && r > AV[i + 1][0]) i++; const [a, p, m] = AV[i], [b, q, n] = AV[i + 1], h = b - a, t = (r - a) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * h * m + (3 * t2 - 2 * t3) * q + (t3 - t2) * h * n; };
if (/iPhone|iPad|iPod/.test(navigator.userAgent)) $$('#ini div, .bs').forEach(b => { const [an, ip] = b.children; an.classList.add('l'); ip.classList.remove('l'); b.prepend(ip); });

function iniciar() {
  const lienzo = $('#lienzo'), gl = new T.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'high-performance' });
  gl.autoClear = false; gl.setClearColor(0, 0); gl.outputColorSpace = T.SRGBColorSpace;
  const R = carretera(), M = mapa(movil), C = celular(gl, movil); C.letras(); ['feed', 'nav', 'rodada', 'stats', 'perfil'].forEach(C.pide); C.sube = t => gl.initTexture(t);
  const sec = {}; ['ruta', 'idea', 'tele', 'fan', 'rank', 'mas', 'baja'].forEach(i => sec[i] = { el: $('#' + i) });
  let vw, vh, dpr, claves, tope = 9;
  // poses del celular: [sección, desplazamiento en pantallas, pose]. x,y en -1..1; l = largo en px
  const armar = () => {
    const m = vw / vh < .8, alto = vh * (m ? .5 : .76), largo = Math.min(vw * (m ? .93 : .56), vh * .98), q = Math.PI / 2, dy = m ? -.52 : -.58;
    const v = { x: 0, y: m ? .1 : .03, l: alto, rx: 0, ry: -.42, rz: 0, h: 0, e: 0, w: 0, hay: 0, l0: alto }, tab = { ...v, y: dy, l: largo, rx: -.2, ry: 0, rz: q, h: 1, w: 1 };
    const lado = m ? { x: .0, y: -.72, l: vh * .62 } : { x: .72, y: -.04, l: vh * .8 };
    const iso = { ...tab, x: m ? 0 : .0, y: m ? .04 : .13, l: Math.min(vw * (m ? .82 : .54), vh * (m ? 1 : .84)), rx: -.92, ry: 0, rz: q + .5, e: 1 };
    const ps = m ? { x: 0, y: -.34, l: vh * .66 } : { x: .46, y: -.02, l: vh * .84 };
    const paso = (i, g) => ({ ...v, ...ps, w: 1, rx: .04, ry: -.3 + g * Math.PI * 2, rz: 0 });
    const K = [['ruta', 0, v], ['ruta', .12, { ...v, ry: -.3 }], ['ruta', 1.0, tab], ['ruta', 7.1, tab],
      ...(m ? [['idea', -.4, { ...tab, y: -1.5, rx: -.5 }], ['idea', .3, { ...v, w: 1, y: -1.75, l: vh * .62, ry: -.9, rz: .2 }], ['idea', .85, { ...v, w: 1, y: -.42, l: vh * .62, ry: -.4 }], ['idea', 1.45, { ...v, w: 1, y: -.1, l: vh * .62, ry: .35 }]] : [['idea', -.55, { ...tab, x: .5, y: 0, l: largo * .94, rx: -.5, ry: .35, rz: q * .6, h: 1 }], ['idea', .05, { ...v, ...lado, w: 1, ry: -.65, rz: .12, rx: .1 }], ['idea', 1.1, { ...v, ...lado, w: 1, ry: .5, rz: -.06, rx: -.05 }]]),
      ['tele', -.25, { ...tab, y: m ? -.05 : -.22, l: largo, rx: 0, ry: 0 }], ['tele', .75, { ...tab, y: m ? -.05 : -.22, rx: 0, l: largo * 1.02 }], ['tele', 1.6, iso], ['tele', 4.5, { ...iso, rz: q + .95 }], ['tele', 5.2, { ...tab, y: 0, rx: 0, e: 0 }], ['tele', 5.45, { ...tab, y: .05, rx: 0, ry: 0 }],
      ['tele', 6.2, { ...tab, y: 2.1, rx: .5 }], ['rank', 0, { ...tab, y: 2.1, rx: .5 }], ['rank', .02, { ...paso(0, 0), y: -2.2, ry: -1.6 }], ['mas', -.95, { ...paso(0, 0), y: -1.8, ry: -1.6 }], ['mas', 0, paso(0, 0)]];
    for (let i = 0; i < 4; i++) { K.push(['mas', i * 1.3 + .75, { ...paso(i, i), ry: paso(i, i).ry + .22 }]); if (i < 3) K.push(['mas', i * 1.3 + 1.3, paso(i + 1, i + 1)]); }
    const f = paso(3, 3); K.push(['mas', 5.2, { ...f, ry: f.ry + .3 }], ['baja', -.35, { ...v, w: 1, y: m ? -1.02 : -1.14, l: vh * (m ? .8 : 1.05), ry: -.1 + Math.PI * 6, rx: -.1 }], ['baja', 1.1, { ...v, w: 1, y: m ? -.94 : -1.07, l: vh * (m ? .8 : 1.05), ry: .22 + Math.PI * 6, rx: -.1 }]);
    claves = K.map(([s, o, p]) => [sec[s].y + o * vh, p]).sort((a, b) => a[0] - b[0]);
  };
  const medir = () => {
    vw = raiz.clientWidth; const alt = lienzo.clientHeight || innerHeight; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, movil ? 1.8 : 2); if (vw * alt * dpr * dpr > 5.2e6) dpr = Math.sqrt(5.2e6 / (vw * alt)); dpr = Math.min(dpr, tope);
    lz = alt; gl.setPixelRatio(dpr); gl.setSize(vw, alt, false); R.dpr(dpr); M.dpr(dpr * (movil ? .92 : 1.05));
    for (const k in sec) { const r = sec[k].el.getBoundingClientRect(); sec[k].y = r.top + scrollY; sec[k].h = r.height; } armar(); sucio = true; };
  let lz = innerHeight, sucio = true, anW = 0; medir(); anW = vw;
  addEventListener('resize', () => { if (raiz.clientWidth === anW && movil && Math.abs(innerHeight - vh) < 140) return; anW = raiz.clientWidth; medir(); });
  addEventListener('load', medir); new ResizeObserver(() => { for (const k in sec) { const r = sec[k].el.getBoundingClientRect(); if (Math.abs(r.top + scrollY - sec[k].y) > 2) { medir(); break; } } }).observe(document.body);
  let mx = 0, my = 0, tx = 0, ty = 0; if (!movil) addEventListener('pointermove', e => { tx = e.clientX / vw * 2 - 1; ty = 1 - e.clientY / vh * 2; }, { passive: true });
  const poseEn = y => { let i = 0; while (i < claves.length - 2 && y > claves[i + 1][0]) i++; const [a, p] = claves[i], [b, q] = claves[i + 1], t = sv(a, b, y), o = {}; for (const k in p) o[k] = mez(p[k], q[k], t); return o; };
  const caps = $$('#ruta .cap, #tele h2').map(el => { const [a, b] = el.dataset.v.split(',').map(Number); return { el, a, b, s: el.closest('section').id }; });
  const piezas = $$('.pieza').map((el, i) => ({ el, n: el.dataset.n, a: 1.45 + i * .64 })), pasos = $$('.paso'), brecha = $('#brecha'), bnum = brecha.firstElementChild, e1 = $('#e1'), e2 = $('#e2'), fh = $('#fan h2'), fs = $('#fan .sub'), barra = $('#barra'), claras = $$('.claro'), dts = $$('#idea dt');
  const ver = (el, o, y) => { el.style.opacity = o.toFixed(3); el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; el.style.visibility = o < .01 ? 'hidden' : ''; };
  const orden = ['feed', 'nav', 'rodada', 'stats', 'perfil'];
  let Y = scrollY, prev = 0, max = 0, vis = true, kA = 0; document.addEventListener('visibilitychange', () => { vis = !document.hidden; if (vis) requestAnimationFrame(cuadro); });
  // calentar: compila shaders y sube geometría y texturas antes de mostrar nada, para que el scroll no dé tirones
  M.mover({ v: 1, traza: 1, a: .5, b: .45, giro: 0, cerca: 0, t: 0, asp: 1 }); R.mover(20, 0, 0, 0, 0, 1); C.vivo(C.est); C.pose({ ...claves[0][1], h: .5, e: .5, foco: {}, img: 'feed' }, vw, vh);
  gl.setScissorTest(true); gl.setScissor(0, 0, 2, 2); [R, M, C].forEach(e => { e.S.traverse(o => { o.fc = o.frustumCulled; o.frustumCulled = false; }); gl.render(e.S, e.cam); e.S.traverse(o => { o.frustumCulled = o.fc; }); }); gl.setScissorTest(false);
  // si el equipo no alcanza, baja la resolución del 3D en vez de perder fluidez
  let lentos = 0, vistos = 0; const cuida = d => { if (d > .2) return; vistos++; if (d > .021) lentos++; if (vistos < 50) return; if (lentos > 22 && tope > .86) { tope = Math.max(.85, Math.min(tope, dpr) * .82); medir(); } vistos = lentos = 0; };
  const region = (s, esc) => { const top = lim(s.y - scrollY, 0, lz), bot = lim(s.y + s.h - scrollY, 0, lz); if (bot - top < 1) return; gl.setViewport(0, 0, vw, lz); gl.setScissor(0, lz - bot, vw, bot - top); gl.setScissorTest(true); gl.render(esc.S, esc.cam); };
  function cuadro(ms) {
    if (!vis) return; if (!window.__paso) requestAnimationFrame(cuadro); const t = ms / 1000, dt = Math.min(.05, t - prev || .016); if (prev && !window.__paso) cuida(t - prev); prev = t;
    const real = scrollY; Y = window.__paso || Math.abs(real - Y) > vh * 3 ? real : Y + (real - Y) * (1 - Math.exp(-dt * 9)); if (Math.abs(real - Y) < .1) Y = real; mx += (tx - mx) * .05; my += (ty - my) * .05;
    const o = k => (Y - sec[k].y) / vh, enV = k => sec[k].y < real + lz && sec[k].y + sec[k].h > real;
    // ---- carretera
    const r = o('ruta'); let d = avance(r); if (enV('baja')) d = 0;
    const lean = lim(Math.atan(kappa(d) * 24 * 24 / 9.81) * 180 / Math.PI, -44, 44);
    const pr = lim((d - SALIDA) / (META - SALIDA)), kmh = r < .9 ? 0 : mez(sv(.9, 1.8, r) * 58, 99 - Math.abs(lean) * .95 + 3 * Math.sin(d / 23), sv(SALIDA - 60, SALIDA + 90, d)) * (1 - sv(META + 60, 1370, d)); max = pr === 0 ? 0 : Math.max(max * (pr > .02 ? 1 : 0), kmh);
    if (r < 8.4 && r > .2) { const falta = SALIDA - d; C.vivo({ kmh, t: pr * 1278, lean: Math.round(lean), prog: pr, rpm: kmh ? 3600 + (kmh % 26) * 190 + kmh * 14 : 0, gear: kmh < 3 ? 'N' : kmh < 26 ? 2 : kmh < 52 ? 3 : kmh < 78 ? 4 : 5, dlt: pr > .02 ? (pr >= 1 ? -4.3 : -4.3 * pr - 1.6 * Math.sin(pr * 9) * (1 - pr)) : null, max, fin: pr >= 1, luces: d < SALIDA + 45 && r > 1.5 ? 2 + lim((150 - falta) / 45, 0, 3) : 0, verde: d >= SALIDA }); }
    else if (o('idea') > -.2 && o('fan') < 0) C.vivo(C.est);
    // ---- celular
    const p = poseEn(Y), te = o('tele'), pa = o('mas'), gi = (p.ry + .3) / (Math.PI * 2);
    p.ry += mx * .1 + (movil ? Math.sin(t * .6) * .03 : 0); p.rx -= my * .06; p.img = pa > -1 ? orden[1 + lim(Math.floor(gi + .5), 0, 3)] : 'feed'; if (o('baja') > -.6) p.img = Math.cos(p.ry) > .2 && o('baja') > -.45 ? 'feed' : p.img;
    if (o('baja') > -.62 && gi > 2.7) p.img = o('baja') > -.5 ? 'feed' : 'perfil';
    p.foco = {}; piezas.forEach((q, i) => { const a = sv(q.a, q.a + .16, te) * (1 - sv(q.a + .5, q.a + .66, te)); p.foco[q.n] = a; ver(q.el, a, (1 - a) * (te < q.a + .3 ? 26 : -26)); p.hay = Math.max(p.hay, a); });
    C.pose(p, vw, lz * 0 + vh); // la pose se calcula sobre la pantalla visible
    // ---- textos
    caps.forEach(c => { const x = o(c.s), a = c.a === 0 ? (c.s === 'ruta' ? 1 : sv(-.35, .05, x)) : sv(c.a, c.a + .28, x), z = 1 - sv(c.b - .28, c.b, x); ver(c.el, a * z, (1 - a) * 46 - (1 - z) * 46); });
    const id = lim((o('idea') + .72) / .85) * (pal.length + 3); pal.forEach((w, i) => { w.style.opacity = (.13 + .87 * lim((id - i) / 3)).toFixed(2); });
    pasos.forEach((el, i) => { const c = i * 1.3, a = i ? sv(c - .22, c + .12, pa) : sv(-.45, 0, pa), z = i < 3 ? 1 - sv(c + .82, c + 1.08, pa) : 1; el.style.opacity = (a * z).toFixed(3); el.style.visibility = a * z < .01 ? 'hidden' : ''; el.style.transform = `translate3d(0,calc(${vw > 760 ? '-50%' : '0px'} + ${((1 - a) * 50 - (1 - z) * 50).toFixed(1)}px),0)`; });
    const med = real + 34; barra.classList.toggle('osc', ['idea', 'tele', 'mas'].some(k => sec[k].y <= med && sec[k].y + sec[k].h > med));
    // ---- dibujo
    gl.setScissorTest(false); gl.setViewport(0, 0, vw, lz); gl.clear();
    if (enV('ruta') || enV('baja')) { const b = enV('baja') && real > sec.fan.y; R.mover(b ? 1180 + o('baja') * 26 : d, t, b ? 0 : lean, mx, my, vw / lz, b ? .5 : 0); region(b ? sec.baja : sec.ruta, R); }
    if (enV('fan')) {
      const f = o('fan'), a = sv(1.05, 4.35, f) * .55 + lim((f - 1.05) / 3.3) * .45, dif = .012 * Math.sin(a * 13) * (1 - a) + a * .013 - .004 * Math.sin(a * 31), b2 = lim(a - (a > 0 && a < 1 ? dif : a ? .0034 : 0));
      const cer = sv(1.1, 1.9, f) * (1 - sv(3.7, 4.5, f)); M.mover({ v: sv(-.5, .75, f), traza: sv(.25, 1.05, f), a, b: lim(a - (a - b2) * 4.5), giro: -.5 + f * .3, cerca: cer, t, asp: vw / lz }); region(sec.fan, M);
      const s = (a - b2) * 1278, va = sv(1.15, 1.45, f); bnum.textContent = (s >= 0 ? '−' : '+') + Math.abs(s).toFixed(1).replace('.', ',') + ' s'; bnum.style.color = s >= 0 ? '' : '#ff5a4f'; bnum.nextElementSibling.textContent = (s >= 0 ? 'Vas adelante' : 'Vas atrás') + '. Pasada de ejemplo.'; ver(brecha, va, (1 - va) * 30);
      const h = 1 - sv(1.05, 1.4, f); ver(fh, sv(-.35, .1, f), (1 - sv(-.35, .1, f)) * 50); ver(fs, sv(-.1, .25, f) * h, (1 - h) * -20);
      [[M.yo, e1, -34], [M.rival, e2, 16]].forEach(([l, el, dy]) => { const [x, y] = M.proyecta(l.position, vw, lz); el.style.opacity = va * (1 - sv(4.4, 4.7, f)); el.style.transform = `translate3d(${(x + 12).toFixed(1)}px,${(y + dy + Math.max(0, real > sec.fan.y ? 0 : 0) - lim(sec.fan.y - real, 0, vh)).toFixed(1)}px,0)`; });
    }
    gl.setScissorTest(false); gl.setViewport(0, lz - vh, vw, vh); gl.clearDepth(); gl.render(C.S, C.cam);
    if (!kA++) raiz.classList.add('listo');
  }
  window.__cuadro = cuadro; requestAnimationFrame(cuadro);
}
const plano = () => raiz.classList.add('plano');
if (quieto) plano();
else Promise.all([document.fonts.load('400 40px Michroma', 'TRACK'), document.fonts.load('200 40px Inter', '0')]).catch(() => {}).then(() => { try { iniciar(); } catch (e) { console.error(e); plano(); } });
