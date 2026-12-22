// Tablero de solapas del ranking, como los de aeropuerto.
const F = [['1', 'CAMILO', '20:49.3'], ['2', 'SANTIAGO', '21:18.0', 1], ['3', 'ANDRÉS', '21:36.8'], ['4', 'VALENTINA', '22:02.4'], ['5', 'JUAN PABLO', '23:11.7']], M = ['YAMAHA MT-09', 'KOVE 450 RR', 'KOVE 450 RR', 'KTM 390 DUKE', 'GSX-R150'], AB = 'ABCDEFGHIJKLMNOPRSTUVY0123456789';
export default function (el, quieto) {
  const ancho = innerWidth > 900; const g = (t, n, c = '') => `<span class="g ${c}" role="cell" aria-label="${t}">` + [...t.padEnd(n)].map(x => `<i aria-hidden="true" data-c="${x}"${x === ' ' ? ' class="v"' : ''}>${x === ' ' ? '·' : x}</i>`).join('') + '</span>';
  el.innerHTML = F.map((f, i) => `<div class="fila" role="row">${g(f[0], 1, 'r')}${ancho ? `<span style="display:flex;gap:inherit;min-width:0">${g(f[1], 10, f[3] ? 'yo' : '')}${g(M[i], 12)}</span>` : g(f[1], 10, f[3] ? 'yo' : '')}${g(f[2], 7, f[3] ? 'yo' : '')}</div>`).join('');
  if (quieto) return; const L = [...el.querySelectorAll('.g i')], filas = [...el.children];
  const pon = (i, c) => { i.textContent = c === ' ' ? '·' : c; i.classList.toggle('v', c === ' '); }; L.forEach(i => pon(i, ' '));
  let ya = 0; new IntersectionObserver((e, ob) => { if (!e[0].isIntersecting || ya) return; ya = 1; ob.disconnect();
    filas.forEach((f, r) => [...f.querySelectorAll('.g i')].forEach((i, k) => { let n = 5 + (k * 7 + r * 5) % 9; setTimeout(function gira() { if (n-- <= 0) return pon(i, i.dataset.c); if (i.dataset.c !== ' ') pon(i, AB[Math.random() * AB.length | 0]); i.animate([{ transform: 'rotateX(70deg)', filter: 'brightness(.5)' }, { transform: 'none', filter: 'none' }], 70); setTimeout(gira, 62); }, r * 170 + k * 26); }));
  }, { threshold: .35 }).observe(el);
}
