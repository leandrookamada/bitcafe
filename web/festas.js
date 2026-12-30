// Datas especiais: Reveillon, festas juninas e Dia das Bruxas. Segue o relogio, ou o que for escolhido em Ajustes.
import { r, por, tela, peca, elipse, forma, fio, folhas, sorteador, mistura, palavra, larguraPalavra } from './arte.js';
import { LARG, guardar, fogo, topoBalcao, curvaFundo } from './mapa.js';

export const FESTAS = { nenhuma: 'nenhuma', reveillon: 'Réveillon', junina: 'festa junina', bruxas: 'Dia das Bruxas' };
export function festaDe(d) { const m = d.getMonth() + 1, dia = d.getDate(); return (m === 12 && dia >= 30) || (m === 1 && dia === 1) ? 'reveillon' : m === 6 ? 'junina' : m === 10 ? 'bruxas' : 'nenhuma'; }
// Quanto de fogos agora: 0 nada, 1 a virada. Escolhido em Ajustes, mostra sempre.
export function fogosDe(d, escolhida) {
  if (escolhida) return .8; const m = d.getMonth() + 1, dia = d.getDate(), h = d.getHours() + d.getMinutes() / 60;
  if (m === 12 && dia === 31) return h >= 23.8 ? .6 : h >= 19 ? .3 : 0; return m === 1 && dia === 1 ? h < .5 ? 1 : h < 4 ? .35 : 0 : 0;
}
export const faltaVirada = d => d.getMonth() === 11 && d.getDate() === 31 ? 86400 - (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) : Infinity;
export const virou = d => d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() < 10;
const anoNovo = d => d.getFullYear() + (d.getMonth() > 5 ? 1 : 0);

// ---------- pecas ----------
const OURO = ['#8f6224', '#d9a441', '#ffe09a'];
const abobora = k => guardar(`abobora${k}`, () => peca(26, 24, g => {
  for (const [x, w, c] of [[6, 5.5, '#a8501c'], [20, 5.5, '#a8501c'], [9, 5.5, '#c9682a'], [17, 5.5, '#c9682a'], [13, 5.5, '#dd8236']]) { elipse(g, x, 15, w, 8.5, c); elipse(g, x - 1.5, 13, w * .35, 5, mistura(c, '#ffd9a0', .3)); }
  fio(g, '#4f6b34', 2.4, g => { g.moveTo(13, 7); g.quadraticCurveTo(12, 3, 16, 1.5); }); fio(g, '#7f9a4c', .8, g => { g.moveTo(12.6, 6); g.quadraticCurveTo(12, 3, 15.4, 1.6); });
  const luz = '#ffd977'; for (const s of [-1, 1]) forma(g, luz, g => { g.moveTo(13 + s * 6.5, 13.5); g.lineTo(13 + s * 2, 14); g.lineTo(13 + s * 4.6, 9.8 + k * .6); }); forma(g, luz, g => { g.moveTo(13, 14.5); g.lineTo(11.8, 16.5); g.lineTo(14.2, 16.5); });
  forma(g, luz, g => { g.moveTo(6.5, 17.5); g.quadraticCurveTo(13, 20, 19.5, 17.5); g.quadraticCurveTo(17, 22.5, 13, 22.3); g.quadraticCurveTo(9, 22.5, 6.5, 17.5); }); r(g, 10.5, 18.5, 2, 1.5, '#c9682a'); r(g, 14, 20.5, 1.5, 1.5, '#c9682a');
}));
const brilho = cor => guardar(`festa${cor}`, () => tela(80, 80, g => { const h = g.createRadialGradient(40, 40, 1, 40, 40, 40); h.addColorStop(0, `rgba(${cor},.5)`); h.addColorStop(.4, `rgba(${cor},.17)`); h.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = h; g.fillRect(0, 0, 80, 80); }));
const balao = i => guardar(`bexiga${i}`, () => peca(16, 20, g => { const c = ['#e6bf62', '#f3ead2', '#c9a24a', '#d8d3c8'][i % 4]; elipse(g, 8, 8.5, 7.5, 8.5, mistura(c, '#3a1a10', .28)); elipse(g, 7.5, 8, 7, 8, c); elipse(g, 5, 5, 2, 2.5, mistura(c, '#ffffff', .65)); forma(g, mistura(c, '#3a1a10', .3), g => { g.moveTo(8, 16); g.lineTo(6, 19.5); g.lineTo(10, 19.5); }); }));
const balaoJunino = () => guardar('balaoJunino', () => peca(26, 38, g => { // balao de papel de seda
  const c = ['#b5483c', '#e6bf62', '#3f7a6b', '#efe2c4']; for (let k = 0; k < 4; k++) forma(g, c[k], g => { const a = 2 + k * 5.5, b = a + 5.5; g.moveTo(13, 1); g.lineTo(a, 14); g.lineTo(9 + k * 2, 29); g.lineTo(11 + k * 2, 29); g.lineTo(b, 14); });
  r(g, 8, 29, 10, 2, '#7a4a2c'); for (let i = 0; i < 5; i++) r(g, 8.5 + i * 2, 31, 1, 4 + i % 2 * 2, c[i % 4]);
}));
const numeros = ano => guardar(`ano${ano}`, () => peca(96, 34, g => { // bexigas douradas em forma de numero, em pixel cheio
  const t = String(ano), x = 48 - larguraPalavra(t, 4) / 2; for (const [d, c] of [[2, OURO[0]], [0, OURO[1]]]) palavra(g, t, x + d / 2, 2 + d, c, 4); g.globalCompositeOperation = 'source-atop'; r(g, 0, 2, 96, 5, OURO[2]); r(g, 0, 26, 96, 4, mistura(OURO[0], OURO[1], .4)); g.globalCompositeOperation = 'source-over';
}));

// Cordao com barriga entre dois pontos; d(x, y, i) pinta cada coisa pendurada.
function cordao(g, x0, y0, x1, y1, barriga, passo, cor, d) {
  fio(g, cor, 1, g => { g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + barriga * 2, x1, y1); });
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / passo)); for (let i = 0; i < n; i++) { const v = (i + .5) / n, u = 1 - v; d(u * u * x0 + 2 * u * v * (x0 + x1) / 2 + v * v * x1, u * u * y0 + 2 * u * v * ((y0 + y1) / 2 + barriga * 2) + v * v * y1, i); }
}
const guirlanda = (x0, x1, h) => guardar(`guirlanda${x0}-${x1}`, () => tela(LARG, 60, g => cordao(g, x0, 15 + curvaFundo(x0), x1, 15 + curvaFundo(x1), h, 5, OURO[0], (x, y, i) => { elipse(g, x, y + 1, 2.5, 2, i % 3 ? '#b98a35' : '#efe2c4'); elipse(g, x - .5, y + .5, 1.2, 1, i % 3 ? OURO[2] : '#ffffff'); if (i % 8 === 4) { fio(g, OURO[1], .6, g => { g.moveTo(x, y + 2); g.lineTo(x, y + 8); }); elipse(g, x, y + 10, 2.5, 2.5, OURO[1]); elipse(g, x - 1, y + 9, 1, 1, OURO[2]); } })));
const CORES_JUNHO = ['#b5483c', '#e0b04a', '#3f7a6b', '#3f6285', '#efe2c4', '#c9742c'];
const bandeirinhas = (x0, y0, x1, y1, h, k) => guardar(`junho${x0},${y0},${x1}`, () => tela(LARG, 240, g => cordao(g, x0, y0, x1, y1, h, 12, '#d8c49a', (x, y, i) => { const c = CORES_JUNHO[(i + k) % 6]; forma(g, c, g => { g.moveTo(x - 4.5, y); g.lineTo(x + 4.5, y); g.lineTo(x + 4.5, y + 11); g.lineTo(x, y + 7.5); g.lineTo(x - 4.5, y + 11); }); r(g, x - 4.5, y, 9, 1, mistura(c, '#ffffff', .4)); r(g, x + 3.5, y + 1, 1, 9, mistura(c, '#2a1210', .25)); })));
const teia = () => guardar('teia', () => tela(70, 60, g => { const c = 'rgba(235,230,220,.55)', a = [.05, .4, .8, 1.2, 1.52]; for (const k of a) fio(g, c, .5, g => { g.moveTo(0, 0); g.lineTo(Math.cos(k) * 62, Math.sin(k) * 54); }); for (let q = 12; q < 60; q += 11) for (let i = 0; i < 4; i++) fio(g, c, .5, g => { const p = k => [Math.cos(k) * q, Math.sin(k) * q * .88], [x, y] = p(a[i]), [X, Y] = p(a[i + 1]); g.moveTo(x, y); g.quadraticCurveTo((x + X) / 2 * .86, (y + Y) / 2 * .86, X, Y); }); }));

const ABOBORAS = { salao: [[418, 566, 0], [542, 567, 1], [250, 584, 1], [714, 582, 0], [76, 168, 0], [888, 168, 1]], mezanino: [[64, 500, 0], [896, 500, 1], [560, 150, 1]], terraco: [[90, 190, 0], [870, 190, 1], [420, 508, 1], [540, 508, 0]] };
const FOGUEIRA = [246, 594];
// Coisas com profundidade, na mesma ordenacao dos moveis.
export function enfeitesDaFesta(l, festa, vista, vs, data) {
  const alto = 4990, topo = vista === 'terraco' ? null : vista === 'salao' ? [[102, 330], [330, 630], [630, 856]] : [[100, 386], [386, 574], [574, 860]];
  if (festa === 'reveillon') {
    if (topo) for (const [a, b] of topo) l.push({ y: 121, d: g => por(g, guirlanda(a, b, (b - a) / 26), 0, 0) });
    const [x, y] = vista === 'salao' ? [432, 102] : vista === 'mezanino' ? [432, 118] : [432, 92]; l.push({ y: y + 2, d(g, t) { const v = Math.sin(t / 1100) * 1.5; for (const k of [12, 36, 60, 84]) fio(g, '#e9d9a8', .5, g => { g.moveTo(x + k, y - 10 + v); g.lineTo(x + 48, y + 6); }); por(g, numeros(anoNovo(data)), x, y - 40 + v); } });
    for (const [bx, by, k] of vista === 'terraco' ? [[80, 196, 0], [880, 196, 2]] : [[84, 178, 0], [876, 178, 2]]) l.push({ y: by, d(g, t) { for (let i = 0; i < 5; i++) { const px = bx + [-9, 8, 0, -4, 5][i], py = by - [44, 46, 58, 34, 33][i] + Math.sin(t / 900 + i * 1.7) * 1.5; fio(g, '#cbb98c', .5, g => { g.moveTo(px, py + 10); g.quadraticCurveTo(px, by - 14, bx, by - 3); }); por(g, balao(i + k), px - 9, py - 10); } elipse(g, bx, by - 2, 4, 2.5, OURO[1]); } });
  } else if (festa === 'junina') {
    if (topo) topo.forEach(([a, b], k) => l.push({ y: 121, d: g => por(g, bandeirinhas(a, 15 + curvaFundo(a), b, 15 + curvaFundo(b), (b - a) / 24, k), 0, 0) }));
    const longas = vista === 'terraco' ? [[36, 92, 332, 92, 18], [332, 92, 628, 92, 18], [628, 92, 924, 92, 18]] : [[12, 158, 344, 126, 15], [616, 126, 948, 158, 15]]; longas.forEach(([a, b, c, d, h], k) => l.push({ y: alto, d: g => por(g, bandeirinhas(a, b, c, d, h, k * 2), 0, 0) }));
    for (const [x, y] of vista === 'terraco' ? [[332, 96], [628, 96]] : [[178, 158], [782, 158]]) l.push({ y: alto + 1, d(g, t) { const v = Math.sin(t / 1300 + x) * 2; por(g, balaoJunino(), x - 14 + v, y); } });
    if (vista === 'salao') l.push({ y: FOGUEIRA[1], d(g, t) { const [x, y] = FOGUEIRA; elipse(g, x, y, 24, 5, 'rgba(18,6,10,.4)'); por(g, guardar('lenha', () => peca(44, 16, g => { for (const [a, b, c, d] of [[3, 13, 40, 9], [4, 8, 41, 13], [9, 4, 34, 5]]) { fio(g, '#3a1c10', 5, g => { g.moveTo(a, b); g.lineTo(c, d); }); fio(g, '#8a5530', 2.5, g => { g.moveTo(a, b - .7); g.lineTo(c, d - .7); }); elipse(g, c, d, 2, 2.2, '#c99a62'); } })), x - 23, y - 15); fogo(g, x - 15, y - 9, 30, t); } });
  } else if (festa === 'bruxas') {
    for (const [x, y, k] of ABOBORAS[vista]) l.push({ y, d(g) { elipse(g, x, y - 1, 14, 3, 'rgba(18,6,10,.4)'); por(g, abobora(k), x - 14, y - 25); } });
    if (vista === 'salao') l.push({ y: 189.2, d: g => por(g, abobora(1), 602 - 14, topoBalcao(602) - 21) });
    if (vista !== 'terraco') { for (const [x, y] of vs) l.push({ y: 121, d(g) { g.save(); g.translate(x + 48, y + 26); g.scale(.62, .62); por(g, abobora(0), 0, 0); g.restore(); } }); l.push({ y: 122, d(g) { for (const s of [1, -1]) { g.save(); g.translate(s > 0 ? 132 : LARG - 132, 14); g.scale(s, 1); por(g, teia(), 0, 0); g.restore(); } } }); }
  }
}

// ---------- fogos ----------
const PALETA = [['#ffd98a', '#fff4cf'], ['#ff9a7a', '#ffe0c8'], ['#a8d8c4', '#f0fff4'], ['#c9b0f0', '#f4ecff'], ['#ffc060', '#fff0c0'], ['#9cc8f0', '#eef8ff']];
function rojao(g, n, f, x0, larg, chao, alto, raio) { // sobe, abre em dois aneis e cai apagando
  const s = sorteador(n * 131 + 7), x = x0 + s() * larg, y = alto[0] + s() * (alto[1] - alto[0]), [a, b] = PALETA[s() * 6 | 0], salgueiro = s() > .6; raio *= .7 + s() * .5;
  if (f < .22) { const v = f / .22, Y = chao + (y - chao) * (1 - (1 - v) ** 2); for (let k = 0; k < 7; k++) { g.globalAlpha = (1 - k / 7) * .9; r(g, x + Math.sin(Y / 6 + k) * .6, Y + k * 2.5, 1, 2, k ? a : '#ffffff'); } g.globalAlpha = 1; return null; }
  const v = (f - .22) / .78, abre = 1 - (1 - Math.min(1, v * 1.7)) ** 3, vida = Math.max(0, 1 - v) ** 1.2;
  for (const [n2, q, c] of [[26, 1, a], [14, .55, b]]) for (let i = 0; i < n2; i++) { const ang = i / n2 * 6.283 + n, d = raio * q * abre * (.86 + (i * 7 % 5) * .05); for (let k = 0; k < (salgueiro ? 5 : 3); k++) { const e = d * (1 - k * .09), queda = v * v * raio * (salgueiro ? .9 : .45) * (1 - k * .06); g.globalAlpha = vida * (1 - k * .22) * (v > .55 && (i + (f * 40 | 0)) % 3 === 0 ? .35 : 1); r(g, x + Math.cos(ang) * e, y + Math.sin(ang) * e * .92 + queda, k ? .5 : 1, k ? .5 : 1, k ? a : c); } }
  if (v < .12) { g.globalAlpha = 1 - v / .12; elipse(g, x, y, 3, 3, '#ffffff'); } g.globalAlpha = 1; return [x, y, a, vida];
}
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join();
export function ceuDaFesta(g, festa, vista, t, amb, vs, forca, calmo, data) { // depois da luz: o que tem brilho proprio
  if (festa === 'reveillon' && forca > 0) {
    const dura = calmo ? 5200 : 2700, filas = Math.max(1, Math.round(forca * (vista === 'terraco' ? 7 : 3))), clarao = [];
    const soltar = (x, larg, chao, alto, raio, k0) => { for (let q = 0; q < filas; q++) { const T = t + q * 911 + k0 * 377, n = Math.floor(T / dura) * 17 + q * 5 + k0; if ((n * 7919 % 100) / 100 > .45 + forca * .55) continue; const z = rojao(g, n, T % dura / dura, x, larg, chao, alto, raio); if (z) clarao.push(z); } };
    if (vista === 'terraco') { g.save(); g.beginPath(); g.rect(0, 0, LARG, 132); g.clip(); soltar(70, 820, 128, [16, 70], 40, 0); g.restore(); }
    else vs.forEach(([x, y], k) => { g.save(); g.beginPath(); g.rect(x + 6, y + 6, 27, 28); g.rect(x + 36, y + 6, 26, 28); g.clip(); soltar(x + 12, 44, y + 34, [y + 11, y + 20], 12, k + 1); g.restore(); });
    if (!calmo) { g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, y, c, v] of clarao) { const R = vista === 'terraco' ? 190 : 80; g.globalAlpha = v * .32; const Y = vista === 'terraco' ? y + 60 : y + 78; por(g, brilho(rgb(c)), x - R, Y - R * .8, R * 2, R * 1.6); } if (vista === 'salao') clarao.forEach(([, , c, v], i) => { g.globalAlpha = v * .28; por(g, brilho(rgb(c)), 90 + i * 290, 500, 320, 150); }); g.restore(); }
  }
  if (festa === 'reveillon' && virou(data)) for (let i = 0; i < 150; i++) { const y = (t * (.03 + i % 5 * .008) + i * 61) % 620 - 10, x = (i * 97.3 + Math.sin(t / 600 + i) * 14) % LARG, w = Math.abs(Math.sin(t / 180 + i)) * 2.5 + .5; r(g, x, y, w, 2, ['#e6bf62', '#f6ecd2', '#c9a24a', '#d98a7a', '#9cc0b0'][i % 5]); }
  if (festa === 'reveillon' && faltaVirada(data) <= 60) { const n = String(faltaVirada(data)), x = LARG / 2 - larguraPalavra(n, 8) / 2; g.globalAlpha = .85; palavra(g, n, x + 2, 272, '#2a120c', 8); palavra(g, n, x, 270, '#ffe09a', 8); g.globalAlpha = 1; }
  if (festa === 'bruxas') {
    g.save(); g.globalCompositeOperation = 'lighter'; const l = [...ABOBORAS[vista].map(([x, y]) => [x, y - 10, 1]), ...(vista === 'salao' ? [[602, topoBalcao(602) - 8, 1]] : []), ...(vista === 'terraco' ? [] : vs.map(([x, y]) => [x + 57, y + 35, .6]))];
    l.forEach(([x, y, k], i) => { const f = 1 + Math.sin(t / 130 + i * 3) * .07 + Math.sin(t / 47 + i) * .05, R = 34 * k * f; g.globalAlpha = amb.claro ? .4 : .95; por(g, brilho('255,150,50'), x - R, y - R, R * 2, R * 2); }); g.restore();
    if (!amb.claro) for (let i = 0; i < 5; i++) { const x = (t * (.03 + i * .007) + i * 260) % (LARG + 80) - 40, y = (vista === 'terraco' ? 40 : 150) + Math.sin(t / 700 + i * 2) * 26 + i * 9, a = Math.sin(t / 70 + i * 2) * 3.5; forma(g, '#1a1018', g => { g.moveTo(x, y - 1.5); g.quadraticCurveTo(x - 4, y - 3 - a, x - 9, y - a); g.quadraticCurveTo(x - 6, y - a * .3, x - 4.5, y + 1.5); g.quadraticCurveTo(x - 2, y + .5, x, y + 3); g.quadraticCurveTo(x + 2, y + .5, x + 4.5, y + 1.5); g.quadraticCurveTo(x + 6, y - a * .3, x + 9, y - a); g.quadraticCurveTo(x + 4, y - 3 - a, x, y - 1.5); }); } // morcegos
  }
  if (festa === 'junina' && vista === 'salao') { g.save(); g.globalCompositeOperation = 'lighter'; const R = 74 + Math.sin(t / 110) * 5; g.globalAlpha = amb.claro ? .4 : .95; por(g, brilho('255,140,50'), FOGUEIRA[0] - R, FOGUEIRA[1] - 18 - R * .8, R * 2, R * 1.6); g.restore(); for (let i = 0; i < 6; i++) { const f = (t / 1500 + i / 6) % 1; g.globalAlpha = 1 - f; r(g, FOGUEIRA[0] + Math.sin(f * 7 + i * 2) * 10, FOGUEIRA[1] - 22 - f * 34, 1, 1, '#ffc060'); } g.globalAlpha = 1; }
}
