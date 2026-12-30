// Caixa de ferramentas de pixel art: materiais com varios tons e objetos com contorno.
export const TRACO = '#1a0d0b';
export const r = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export function sorteador(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const nova = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const meio = Math.round; // tudo cai na grade: um ponto do desenho e um quadrado na tela
export const por = (g, img, ...a) => g.drawImage(img, ...a);
export function tela(w, h, d) { const c = nova(w, h); d(c.getContext('2d', { willReadFrequently: true })); return pronta(c); }
// Copia para um canvas comum, que o navegador mantem na placa de video.
export function pronta(c) { const f = nova(c.width, c.height); f.getContext('2d').drawImage(c, 0, 0); return f; }

// Contorno escuro de 1 px em volta de tudo que foi pintado.
export function contornar(g, cor = [26, 13, 11]) {
  const { width: W, height: H } = g.canvas, img = g.getImageData(0, 0, W, H), o = img.data, a = new Uint8Array(W * H);
  for (let i = 0; i < a.length; i++) a[i] = o[i * 4 + 3] > 120 ? 1 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!a[i] && ((x && a[i - 1]) || (x < W - 1 && a[i + 1]) || (y && a[i - W]) || (y < H - 1 && a[i + W]))) o.set([...cor, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
}
export const peca = (w, h, d) => tela(w + 2, h + 2, g => { g.translate(1, 1); d(g); contornar(g); });

export function elipse(g, cx, cy, rx, ry, c) {
  g.fillStyle = c; ry = Math.max(1, Math.round(ry));
  for (let y = -ry; y < ry; y++) { const m = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y + .5) / ry) ** 2))); if (m) g.fillRect(Math.round(cx) - m, Math.round(cy) + y, m * 2, 1); }
}
// Retangulo de cantos cortados
export function rr(g, x, y, w, h, c, k = 1) { g.fillStyle = c; [x, y, w, h, k] = [x, y, w, h, k].map(Math.round); for (let i = 0; i < k; i++) { g.fillRect(x + k - i, y + i, w - 2 * (k - i), 1); g.fillRect(x + k - i, y + h - 1 - i, w - 2 * (k - i), 1); } g.fillRect(x, y + k, w, h - 2 * k); }

// Curvas em pixel cheio: cada ponto da grade esta dentro ou fora, sem meio-tom na borda.
const prancheta = nova(1, 1).getContext('2d');
function riscar(d) {
  const p = new Path2D(), k = [1e9, 1e9, -1e9, -1e9], v = (...n) => { for (let i = 0; i < n.length; i += 2) { k[0] = Math.min(k[0], n[i]); k[1] = Math.min(k[1], n[i + 1]); k[2] = Math.max(k[2], n[i]); k[3] = Math.max(k[3], n[i + 1]); } }, q = {};
  for (const f of ['moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo']) q[f] = (...n) => { v(...n); p[f](...n); };
  q.arc = (x, y, R, ...n) => { v(x - R, y - R, x + R, y + R); p.arc(x, y, R, ...n); }; q.ellipse = (x, y, A, B, ...n) => { const R = Math.max(A, B); v(x - R, y - R, x + R, y + R); p.ellipse(x, y, A, B, ...n); };
  d(q); return [p, k];
}
function pontilhar(g, [x0, y0, x1, y1], folga, dentro) {
  for (let y = Math.floor(y0 - folga); y <= y1 + folga; y++) for (let x = Math.floor(x0 - folga), i = null; x <= x1 + folga + 1; x++) { const s = x <= x1 + folga && dentro(x + .5, y + .5); if (s && i === null) i = x; else if (!s && i !== null) { g.fillRect(i, y, x - i, 1); i = null; } }
}
export function forma(g, c, d) { const [p, k] = riscar(d); g.fillStyle = c; pontilhar(g, k, 0, (x, y) => prancheta.isPointInPath(p, x, y)); }
export function fio(g, c, w, d) { const [p, k] = riscar(d); w = Math.max(1.1, w); prancheta.lineWidth = w; prancheta.lineCap = prancheta.lineJoin = 'round'; g.fillStyle = c; pontilhar(g, k, w, (x, y) => prancheta.isPointInStroke(p, x, y)); }
export function ferro(g, d, w = 2, [, m, l] = ['', '#34303a', '#7d7688']) { fio(g, m, w + 1, d); g.save(); g.translate(-1, 0); fio(g, l, 1, d); g.restore(); }
export const degrade = (g, x0, y0, x1, y1, ...cs) => { const h = g.createLinearGradient(x0, y0, x1, y1), n = cs.length * 2 - 1, cor = i => i % 2 ? mistura(cs[i >> 1], cs[(i >> 1) + 1], .5) : cs[i >> 1]; for (let i = 0; i < n; i++) { h.addColorStop(i / n, cor(i)); h.addColorStop((i + 1) / n, cor(i)); } return h; }; // em degraus, como na paleta

// ---------- materiais ----------
export const MADEIRA = {
  escura: { k: '#1f0d0a', d: '#38170f', m: '#4f2116', l: '#6b2f1e', h: '#94492c' },
  media: { k: '#2e120c', d: '#54241a', m: '#743420', l: '#95492a', h: '#c67d48' },
  clara: { k: '#5b3517', d: '#8a5526', m: '#b37a3b', l: '#d19a55', h: '#eec07e' },
  garrafa: { k: '#0d231b', d: '#143428', m: '#1d4a38', l: '#2a624b', h: '#569377' },
  laca: { k: '#6d6258', d: '#a09384', m: '#cfc4b2', l: '#e9e1d2', h: '#fffaf0' },
  noite: { k: '#0b0c16', d: '#171927', m: '#242738', l: '#33374d', h: '#4b5170' },
};
export function madeira(g, x, y, w, h, p, semente = 1, tabua = 8) {
  const s = sorteador(semente * 977 + w * 13 + h);
  r(g, x, y, w, h, p.l);
  for (let j = 0; j < h; j += tabua) {
    if (s() > .5) r(g, x, y + j, w, Math.min(tabua, h - j), s() > .5 ? mistura(p.l, p.h, .22) : mistura(p.l, p.m, .3));
    for (let i = 0; i < w / 7; i++) { const c = 3 + s() * 12 | 0, a = s() * (w - c) | 0, b = s() * Math.min(tabua, h - j) | 0; r(g, x + a, y + j + b, c, 1, s() > .45 ? p.m : p.h); }
    if (j) r(g, x, y + j, w, 1, p.d);
  }
}
export function mistura(a, b, f) { const n = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = n(a), B = n(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * f).toString(16).padStart(2, '0')).join(''); }
export function blocos(g, x, y, w, h, bw, bh, tons, rejunte, semente = 1, liso = false) {
  const s = sorteador(semente * 7919); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  r(g, x, y, w, h, rejunte);
  for (let j = 0, l = 0; j < h; j += bh, l++) for (let i = -(l % 2) * (bw >> 1); i < w; ) {
    const lw = liso ? bw : bw + (s() * 5 - 2 | 0), c = tons[s() * tons.length | 0], X = x + i, Y = y + j;
    rr(g, X, Y, lw - 1, bh - 1, c); r(g, X + 1, Y, lw - 3, 1, mistura(c, '#ffffff', .2)); r(g, X + 1, Y + bh - 2, lw - 3, 1, mistura(c, '#000000', .28));
    for (let k = 0; k < bw * bh / 28; k++) r(g, X + 1 + s() * (lw - 3), Y + 1 + s() * (bh - 3), 1, 1, mistura(c, s() > .5 ? '#ffffff' : '#000000', .16));
    i += lw;
  }
  g.restore();
}
export function moldura(g, x, y, w, h, p) { r(g, x - 1, y - 1, w + 2, h + 2, TRACO); r(g, x, y, w, h, p.m); r(g, x, y, w, 1, p.h); r(g, x, y, 1, h, p.l); r(g, x, y + h - 1, w, 1, p.d); r(g, x + w - 1, y, 1, h, p.d); }

// ---------- objetos pequenos ----------
export function folhas(g, cx, cy, rx, ry, n, semente, flores) {
  const s = sorteador(semente), l = [];
  for (let i = 0; i < n; i++) { const a = s() * 6.283, d = Math.sqrt(s()); l.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, Math.cos(a)]); }
  l.sort((a, b) => b[1] - a[1]);
  elipse(g, cx, cy, rx - 1, ry - 1, '#1f4422');
  for (const [x, y, lado] of l) {
    const v = (y - cy) / ry + (x - cx) / rx * .5, c = v < -.45 ? ['#5d9a3c', '#8cc255'] : v < .25 ? ['#3b7a33', '#62a140'] : ['#25552a', '#3b7a33'];
    r(g, x - 2, y - 1, 5, 3, c[0]); r(g, x - 1, y - 2, 3, 5, c[0]); r(g, lado > 0 ? x : x - 2, y - 1, 3, 1, c[1]); r(g, x, y - 2, 1, 1, c[1]);
  }
  if (flores) for (let i = 0; i < n / 4; i++) { const a = s() * 6.283, d = Math.sqrt(s()) * .85, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d, c = flores[i % flores.length]; r(g, x - 1, y, 3, 1, c); r(g, x, y - 1, 1, 3, c); r(g, x, y, 1, 1, '#ffe9a0'); }
}
export function vaso(g, cx, base, w, h) {
  const x = cx - (w >> 1);
  for (let j = 0; j < h - 4; j++) { const k = j * 3 / h | 0; r(g, x + 2 + k, base - h + 4 + j, w - 4 - 2 * k, 1, '#a4532f'); r(g, x + 3 + k, base - h + 4 + j, 3, 1, '#cf7b4b'); r(g, x + w - 6 - k, base - h + 4 + j, 4, 1, '#74351e'); }
  r(g, x, base - h, w, 5, '#b9633a'); r(g, x, base - h, w, 1, '#e09660'); r(g, x, base - h + 4, w, 1, '#7a3a20');
}
export function caneca(g, x, y) { r(g, x + 1, y, 7, 9, '#d98a2c'); r(g, x + 1, y, 2, 9, '#f7c56a'); r(g, x + 1, y + 3, 7, 1, '#8a5a2c'); r(g, x + 1, y + 7, 7, 1, '#8a5a2c'); r(g, x + 8, y + 2, 2, 1, '#8a5a2c'); r(g, x + 9, y + 2, 1, 5, '#8a5a2c'); r(g, x + 8, y + 6, 2, 1, '#8a5a2c'); r(g, x, y - 1, 9, 2, '#fff8ea'); r(g, x + 2, y - 2, 5, 1, '#fff8ea'); r(g, x + 2, y + 1, 1, 2, '#fff8ea'); } // cerveja amanteigada
export const CASAS = [['#9c1c2c', '#e8b23a', '#64101c'], ['#1f6b43', '#c3cdd2', '#12442a'], ['#274b8f', '#c08a4a', '#182f5e'], ['#e0b02c', '#2a2420', '#a87c14']]; // Grifinoria, Sonserina, Corvinal, Lufa-Lufa
const BICHOS = [['0110000', '1111011', '1101111', '0111110', '0011110', '0110011', '0100001'], ['0111100', '1000010', '1011000', '0100000', '0011110', '0000001', '0111110'], ['0001100', '0011110', '1111100', '0111111', '0011110', '0001000', '0011100'], ['0000000', '1100000', '1111110', '0111111', '0111111', '0100101', '1101101']]; // leao, serpente, aguia e texugo
export function emblema(g, casa, x, y, k = 1, cor = CASAS[casa][1]) { BICHOS[casa].forEach((l, j) => [...l].forEach((b, i) => { if (b === '1') r(g, x + i * k, y + j * k, k, k, cor); })); }
export function estandarte(g, casa, x, y, w = 34, h = 62) { // pano pendurado, com ponta em V e franja
  const [c, d, e] = CASAS[casa]; r(g, x - 3, y, w + 6, 3, '#8f6224'); r(g, x - 3, y, w + 6, 1, '#ffe09a'); r(g, x - 4, y - 1, 2, 5, '#d9a441'); r(g, x + w + 2, y - 1, 2, 5, '#d9a441');
  for (let i = 0; i < w; i++) { const n = h - Math.round(Math.abs(i - (w - 1) / 2) * .55), dobra = Math.sin(i / w * 9) > .55; r(g, x + i, y + 3, 1, n - 3, dobra ? mistura(c, '#ffffff', .12) : Math.sin(i / w * 9) < -.6 ? e : c); r(g, x + i, y + n - 4, 1, 2, d); r(g, x + i, y + n, 1, i % 2 ? 2 : 1, d); }
  for (const i of [2, w - 3]) r(g, x + i, y + 3, 1, h - 12, d); elipse(g, x + w / 2, y + h * .42, 11, 12, e); emblema(g, casa, Math.round(x + w / 2 - 7), Math.round(y + h * .42 - 7), 2);
}
export function quitute(g, x, y, tipo) {
  elipse(g, x + 6, y + 7, 7, 3, '#cfc3b2'); elipse(g, x + 6, y + 6, 7, 3, '#fff8ea');
  if (tipo === 0) { rr(g, x + 1, y + 1, 10, 5, '#c97f33'); r(g, x + 2, y + 1, 7, 1, '#f0b65e'); for (const i of [3, 6, 9]) r(g, x + i, y + 2, 1, 3, '#8f5220'); }
  else if (tipo === 1) { r(g, x + 2, y, 8, 6, '#7a3b22'); r(g, x + 2, y, 8, 2, '#f6d9dd'); r(g, x + 2, y + 3, 8, 1, '#f3e3c4'); r(g, x + 5, y - 2, 2, 2, '#d8344a'); }
  else { elipse(g, x + 6, y + 3, 5, 3, '#d99a4b'); elipse(g, x + 6, y + 2, 4, 2, '#e06f8e'); r(g, x + 5, y + 2, 2, 1, '#7a3b22'); }
}
export function pote(g, x, y, w, h, c) { r(g, x, y + 2, w, h - 2, '#b8ccd0'); r(g, x + 1, y + 4, w - 2, h - 5, c); r(g, x + 1, y + 3, 1, h - 5, '#f4ffff'); r(g, x - (w > 5 ? 0 : 0), y, w, 3, '#8a5a2c'); r(g, x, y, w, 1, '#c08a4a'); }
export function vela(g, x, y) { elipse(g, x + 2, y + 9, 5, 2, '#8a5a2c'); r(g, x, y + 2, 4, 7, '#f3e3bd'); r(g, x + 3, y + 2, 1, 7, '#cdb27c'); }
export function vasoFlor(g, x, y, cor) { r(g, x + 1, y + 7, 6, 7, '#e9e4da'); r(g, x + 6, y + 7, 1, 7, '#a9a296'); folhas(g, x + 4, y + 4, 5, 4, 10, x + y, [cor]); }

// ---------- letras ----------
const LETRAS = {
  B: ['1110', '1001', '1001', '1110', '1001', '1001', '1110'], I: ['111', '010', '010', '010', '010', '010', '111'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  C: ['0111', '1000', '1000', '1000', '1000', '1000', '0111'], A: ['0110', '1001', '1001', '1111', '1001', '1001', '1001'], F: ['1111', '1000', '1000', '1110', '1000', '1000', '1000'],
  'É': 0, E: ['1111', '1000', '1000', '1110', '1000', '1000', '1111'], M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'],
  0: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'], 2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'], 4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'], 6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'], 8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  N: ['1001', '1101', '1101', '1011', '1011', '1001', '1001'], U: ['1001', '1001', '1001', '1001', '1001', '1001', '0110'], ' ': ['0', '0', '0', '0', '0', '0', '0'],
  H: ['1001', '1001', '1001', '1111', '1001', '1001', '1001'], G: ['0111', '1000', '1000', '1011', '1001', '1001', '0111'], W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], P: ['1110', '1001', '1001', '1110', '1000', '1000', '1000'],
  Q: ['0110', '1001', '1001', '1001', '1011', '0110', '0001'], S: ['0111', '1000', '1000', '0110', '0001', '0001', '1110'],
  O: ['0110', '1001', '1001', '1001', '1001', '1001', '0110'], R: ['1110', '1001', '1001', '1110', '1010', '1001', '1001'], D: ['1110', '1001', '1001', '1001', '1001', '1001', '1110'], L: ['1000', '1000', '1000', '1000', '1000', '1000', '1111'],
};
LETRAS['É'] = LETRAS.E;
export function palavra(g, texto, x, y, cor, k = 1, passo = 1) { for (const l of texto) { const m = LETRAS[l]; if (l === 'É') { r(g, x + 2 * k, y - 2 * k, k, k, cor); r(g, x + k, y - k - (k > 1 ? 1 : 0), k, k > 1 ? k - 1 : 1, cor); } m.forEach((lin, j) => [...lin].forEach((b, i) => { if (b === '1') r(g, x + i * k, y + j * k, k, k, cor); })); x += (m[0].length + passo) * k; } return x; }
export const larguraPalavra = (t, k = 1, passo = 1) => [...t].reduce((n, l) => n + (LETRAS[l][0].length + passo) * k, -passo * k);
