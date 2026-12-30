// Planta do cafe: 40 x 25 blocos de 24 px, 31 lugares. Entrada pela rua, embaixo.
import { r, rr, por, meio, forma, fio, ferro, degrade, tela, peca, elipse, sorteador, madeira, blocos, moldura, mistura, folhas, vaso, caneca, CASAS, emblema, estandarte, quitute, pote, vela, vasoFlor, palavra, larguraPalavra, MADEIRA as M, TRACO } from './arte.js';

export const T = 24, COLS = 40, LINS = 25, LARG = COLS * T, ALT = LINS * T;
export const PORTA = { tx: 19, ty: 24, x: 480, y: 598 };
const FRENTE = 504, RUA = 552; // muro da frente e calcada
export const PAREDE = 120; // altura da parede do fundo
const PEDRA = { k: '#3a332d', d: '#6d6358', m: '#94897a', l: '#b3a896', h: '#e0d6c4' };
const LATAO = '#d9a441', LATAO_L = '#ffe09a', LATAO_D = '#8f6224';

// A sala nao e um retangulo: as paredes fazem curva nos quatro cantos.
export const canto = (x, larg, prof) => { const d = Math.max(0, larg - Math.min(x, LARG - 1 - x)) / larg; return meio(prof * (1 - Math.sqrt(1 - Math.min(1, d) ** 2))); };
export const curvaFundo = x => canto(x, 130, 50);
export const curvaFrente = x => canto(x, 180, 88);
export function dobrar(g, w, h, y, curva, sinal, d) { // desenha uma faixa e entorta coluna por coluna
  const f = tela(w, h, d); for (let x = 0; x < w; x++) por(g, f, x, 0, 1, h, x, y + sinal * curva(x), 1, h);
}



export const topoBalcao = x => 132 + meio(36 * Math.sqrt(Math.max(0, 1 - ((x - 480) / 152) ** 2))); // meia-lua

// Mesas sao pecas como as outras: { id: 'mesa_solo' ou 'mesa_grupo', x: centro, y: base }.
import { sprite, quadroDe, W as SW } from './sprites.js';

export const ehMesa = p => p.id === 'mesa_solo' || p.id === 'mesa_grupo';
export const mesasDe = (uso, cena) => (uso.pecas?.[cena] || []).filter(ehMesa);
// Lugares: x,y = ponto dos pes; note = canto do notebook; frente = de cara para a tela.
export function lugaresDe(uso, cena) {
  const l = [], novo = (mesa, tipo, i, x, y, frente, ny) => l.push({ cena, mesa, tipo, i, x, y, tx: x / T | 0, ty: (y - 1) / T | 0, frente, note: [x - 9, ny] });
  for (const p of mesasDe(uso, cena)) {
    const g = p.id === 'mesa_grupo', topo = p.y - (g ? 2 : 1) * T;
    if (!g) novo(p.uid, 'solo', p.uid * 8, p.x, topo, true, topo);
    else [-48, 0, 48].forEach((dx, k) => { novo(p.uid, 'grupo', p.uid * 8 + k * 2, p.x + dx, topo, true, topo - 1); novo(p.uid, 'grupo', p.uid * 8 + k * 2 + 1, p.x + dx, p.y + T, false, topo + 13); });
  }
  if (cena === 'salao') [372, 426, 480, 534, 588].forEach((x, k) => { const y = topoBalcao(x); l.push({ cena, mesa: 'balcao', tipo: 'balcao', i: 1e5 + k, tx: x / T | 0, ty: 9, x, y: y + 66, frente: false, note: [x - 9, y - 5] }); });
  return l;
}

export const JANELAS = [[120, 48], [210, 48]];
export const SALA = [768, 824]; // porta da Sala Precisa, na parede do fundo
const ESTANDARTES = [[52, 0], [285, 1], [701, 2], [874, 3]]; // x e casa
const LUSTRES = [[290, 196], [716, 196]];
const ARANDELAS = [106, 198, 664, 756, 844];
const temEscada = uso => uso.has('mezanino') || uso.has('terraco');
const arandelas = uso => ARANDELAS.filter(x => !(x === 664 && temEscada(uso)) && !tapa(uso, 'salao', x, 4)); // lugar ja ocupado

// ---------- pecas compradas por unidade ----------
// Cada uma tem lugar proprio: { uid, id, x: centro, y: base, virado }, em uso.pecas[andar].
const FIXOS = new Set(['toldos', 'letreiro', 'gato', 'espresso_ouro']), ZONAS = { quadros: 'parede', bandeirinhas: 'parede', tapetes: 'tapete' };
export const porUnidade = id => id in ENFEITES && !FIXOS.has(id);
export const zona = id => ZONAS[id] || 'chao';
export const pecas = (uso, cena, z) => (uso.pecas?.[cena] || []).filter(p => zona(p.id) === z);
// Movel alto encostado na parede do fundo cobre o que esta atras.
export const tapa = (uso, cena, x, folga, y = 0) => pecas(uso, cena, 'chao').some(p => { const e = ENFEITES[p.id]; return !ehMesa(p) && p.y < 176 && e.h > 45 && Math.abs(p.x - x) < e.w / 2 + folga && p.y - e.h < (y || 80); });
export function pegada(p) { // blocos do chao que a peca ocupa
  const ty = Math.min(LINS - 1, (p.y - 1) / T | 0), l = [];
  if (ehMesa(p)) { // com as cadeiras em volta
    const g = p.id === 'mesa_grupo', m = g ? 58 : 21; for (let y = ty - (g ? 2 : 1); y <= Math.min(LINS - 1, ty + (g ? 1 : 0)); y++) for (let x = Math.max(0, (p.x - m) / T | 0); x <= Math.min(COLS - 1, (p.x + m - 1) / T | 0); x++) l.push(y * COLS + x);
    return l;
  }
  const m = ENFEITES[p.id].w * .4;
  for (let tx = Math.max(0, (p.x - m) / T | 0); tx <= Math.min(COLS - 1, (p.x + m - 1) / T | 0); tx++) l.push(ty * COLS + tx);
  return l;
}
export function ocuparPecas(b, uso, cena) { for (const p of pecas(uso, cena, 'chao')) for (const n of pegada(p)) b[n] = 1; return b; }
export function desenharPeca(g, p, t) { const e = ENFEITES[p.id], x = Math.round(p.x - e.w / 2); g.save(); if (p.virado) { g.translate(x + e.w, p.y - e.h); g.scale(-1, 1); } else g.translate(x, p.y - e.h); e.d(g, t); g.restore(); }
const LUZES = { chapeu_seletor: [70, 110, '255,215,140', .9], jukebox: [38, 84, '130,210,255', .8], arcade: [40, 80, '190,200,255', .6], luminarias: [42, 120, '255,205,130', .9], lareira: [14, 170, '255,140,60', 1], arvore_natal: [40, 96, '255,215,140', .8], aquario: [20, 76, '110,210,255', .65] };
export const luzDasPecas = (uso, cena) => pecas(uso, cena, 'chao').filter(p => LUZES[p.id]).map(p => { const [h, ...l] = LUZES[p.id]; return [p.x, p.y - h, ...l]; });

export function contornoSala(b) { // paredes curvas; so o portao liga a rua ao salao
  for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++) { const px = x * T + 12, pe = (y + 1) * T; if (pe - 6 < PAREDE + curvaFundo(px) || (pe > FRENTE + 2 - curvaFrente(px) && !(pe > FRENTE && (x === 19 || x === 20)))) b[y * COLS + x] = 1; }
}
const vazio = new Set();
export function bloqueios(uso) {
  const b = new Uint8Array(COLS * LINS);
  const area = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) b[j * COLS + i] = 1; };
  contornoSala(b); area(13, 5, 14, 4); // balcao
  for (const l of lugaresDe(vazio, 'salao')) area(l.tx, l.ty, 1, 1);
  return ocuparPecas(b, uso, 'salao');
}

// Busca em largura. O destino pode ser uma cadeira (bloqueada para os demais).
export function caminho(b, de, para) {
  const ini = de.ty * COLS + de.tx, fim = para.ty * COLS + para.tx;
  const antes = new Int32Array(COLS * LINS).fill(-1);
  antes[ini] = ini;
  const fila = [ini];
  for (let k = 0; k < fila.length; k++) {
    const n = fila[k];
    if (n === fim) break;
    const x = n % COLS;
    for (const v of [n - COLS, x < COLS - 1 ? n + 1 : -1, x ? n - 1 : -1, n + COLS]) {
      if (v < 0 || v >= COLS * LINS || antes[v] !== -1 || (b[v] && v !== fim)) continue;
      antes[v] = n; fila.push(v);
    }
  }
  if (antes[fim] === -1) return null;
  const rota = [];
  for (let n = fim; n !== ini; n = antes[n]) rota.unshift({ tx: n % COLS, ty: n / COLS | 0 });
  return rota;
}

// ---------- pisos ----------
function ladrilho(g, w, h, t, cor, junta, semente) {
  const s = sorteador(semente); r(g, 0, 0, w, h, junta);
  for (let y = 0; y < h; y += t) for (let x = 0; x < w; x += t) {
    const c = cor(x / t, y / t, s); r(g, x, y, t - 1, t - 1, c); r(g, x, y, t - 1, 1, mistura(c, '#ffffff', .13)); r(g, x, y + t - 2, t - 1, 1, mistura(c, '#000000', .16));
    for (let k = 0; k < t * t / 26; k++) r(g, x + s() * (t - 2), y + 1 + s() * (t - 4), 1 + s() * 3, 1, mistura(c, s() > .5 ? '#ffffff' : '#000000', .09));
  }
}
export const PISOS = {
  piso_madeira(g, w, h) { // lajes de pedra gastas do castelo
    const s = sorteador(5), tons = ['#8d8172', '#85796a', '#968a7a', '#7d7264', '#9c8f7d'], a = 28; r(g, 0, 0, w, h, '#453c34');
    for (let y = 0, l = 0; y < h; y += a, l++) for (let x = -(l % 2) * 22; x < w; ) {
      const n = [34, 44, 54][s() * 3 | 0], c = tons[s() * 5 | 0]; rr(g, x, y, n - 1, a - 1, c, 1); r(g, x + 1, y, n - 3, 1, mistura(c, '#fff0d0', .3)); r(g, x, y + 1, 1, a - 3, mistura(c, '#fff0d0', .16)); r(g, x + 1, y + a - 2, n - 3, 1, mistura(c, '#1a100c', .3));
      for (let k = 0; k < 9; k++) r(g, x + 2 + s() * (n - 8), y + 2 + s() * (a - 6), 1 + s() * 5, 1, mistura(c, s() > .5 ? '#fff0d0' : '#2a1c14', .12)); if (s() > .8) { let X = x + 6 + s() * (n - 14), Y = y + 3; for (let k = 0; k < 9; k++) { r(g, X, Y, 1, 2, mistura(c, '#1a100c', .4)); Y += 2; X += s() * 3 - 1.5; } } x += n;
    }
  },
  piso_xadrez(g, w, h) { ladrilho(g, w, h, 24, (x, y, s) => (x + y) % 2 ? ['#a5774d', '#9b6d45', '#ad8056'][s() * 3 | 0] : ['#e3cba2', '#d9bf95', '#ead5b0'][s() * 3 | 0], '#6d4a30', 8); },
  piso_terracota(g, w, h) {
    ladrilho(g, w, h, 24, (x, y, s) => ['#b0704c', '#a86845', '#b87a55', '#a16140'][s() * 4 | 0], '#70432c', 11);
    for (let y = 0; y <= h; y += 24) for (let x = 0; x <= w; x += 24) if ((x + y) / 24 % 2 === 0) for (let k = 0; k < 5; k++) { r(g, x - k - 1, y - 5 + k, k * 2 + 1, 1, '#e0c79c'); r(g, x - k - 1, y + 4 - k, k * 2 + 1, 1, '#c9ab7c'); }
  },
  piso_marmore(g, w, h) { // losangos preto e branco com veios
    const s = sorteador(21), n = 24; r(g, 0, 0, w, h, '#e9e4da');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x += 1) { const a = Math.floor((x + y) / n), b = Math.floor((x - y + 4800) / n); if ((a + b) % 2) r(g, x, y, 1, 1, (x + y) % n === 0 || (x - y + 4800) % n === 0 ? '#5b5666' : '#2c2a36'); else if ((x + y) % n === 0) r(g, x, y, 1, 1, '#ffffff'); }
    for (let i = 0; i < w * h / 900; i++) { let x = s() * w, y = s() * h; g.globalAlpha = .16; for (let k = 0; k < 16; k++) { x += 1; y += s() - .45; r(g, x, y, 1, 1, '#8d8896'); } g.globalAlpha = 1; }
  },
  piso_hidraulico(g, w, h) { // ladrilho hidraulico com flor em cada quatro pecas
    const t = guardar('hidraulico', () => tela(48, 48, q => { r(q, 0, 0, 48, 48, '#e6dcc4'); for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const X = x - 23.5, Y = y - 23.5, d = Math.hypot(X, Y), a = Math.atan2(Y, X), p = 9 + 8 * Math.abs(Math.cos(a * 2)), c = Math.hypot(24 - Math.abs(X), 24 - Math.abs(Y)); let k = d < 4 ? '#c99a3a' : d < p ? '#2f5a6b' : d < p + 2 ? '#8fb3b0' : c < 7 ? '#a8503a' : c < 9 ? '#e6dcc4' : c < 11 ? '#2f5a6b' : null; if (k) r(q, x, y, 1, 1, k); } for (const k of [0, 24]) { r(q, k, 0, 1, 48, '#b5a98c'); r(q, 0, k, 48, 1, '#b5a98c'); } }));
    for (let y = 0; y < h; y += 48) for (let x = 0; x < w; x += 48) por(g, t, x, y); const s = sorteador(12); for (let i = 0; i < w * h / 700; i++) { g.globalAlpha = .1; r(g, s() * w, s() * h, 4 + s() * 12, 1, s() > .5 ? '#ffffff' : '#3a2418'); } g.globalAlpha = 1;
  },
  piso_neon(g, w, h) {
    ladrilho(g, w, h, 24, (x, y, s) => ['#252b4d', '#212645', '#2b3259', '#1e2340'][s() * 4 | 0], '#141830', 3);
    const s = sorteador(9);
    for (let i = 0; i < w * h / 5200; i++) { const x = s() * w, y = s() * h, c = ['#ff5a7a', '#3fd8ff', '#ffd84a'][i % 3], n = 10 + s() * 26; g.globalAlpha = .28; r(g, x, y, n, 1, c); r(g, x + 3, y + 2, n * .7, 1, c); r(g, x + 1, y + 4, n * .5, 1, c); g.globalAlpha = 1; }
  },
};

// ---------- paredes ----------
function lambri(g, w, h, p) { // almofadas com friso de latao
  const y = Math.round(h * .64); r(g, 0, y, w, h - y, p.d);
  for (let x = 4; x < w; x += 36) { r(g, x - 1, y + 7, 30, h - y - 16, p.k); r(g, x, y + 8, 28, h - y - 18, p.m); r(g, x, y + 8, 28, 1, p.k); r(g, x + 3, y + 11, 22, h - y - 24, p.l); r(g, x + 3, y + 11, 22, 1, p.h); r(g, x + 3, h - 14, 22, 1, p.d); }
  r(g, 0, y - 1, w, 1, TRACO); r(g, 0, y, w, 4, p.l); r(g, 0, y, w, 1, p.h); r(g, 0, y + 4, w, 1, LATAO); r(g, 0, y + 5, w, 1, p.k);
  r(g, 0, h - 7, w, 7, p.m); r(g, 0, h - 7, w, 1, p.h); r(g, 0, h - 1, w, 1, TRACO);
}
export const PAREDES = {
  parede_creme(g, w, h) { // blocos de pedra do castelo
    blocos(g, 0, 0, w, h, 26, 13, ['#8a8076', '#81776d', '#948a7f', '#786e65', '#8f8479'], '#4a423c', 9);
    lambri(g, w, h, M.escura);
  },
  parede_tijolo(g, w, h) { blocos(g, 0, 0, w, h, 16, 8, ['#a04a36', '#8f3f2e', '#b15640', '#853a2b'], '#4a2019', 4, true); lambri(g, w, h, M.escura); },
  parede_verde(g, w, h) {
    r(g, 0, 0, w, h, '#4d7257');
    for (let x = 0; x < w; x += 24) { r(g, x, 0, 12, h, '#557c5f'); for (let y = 6; y < h; y += 16) { const X = x + 5, Y = y + (x / 24 % 2) * 8; r(g, X, Y, 2, 6, '#83a57e'); r(g, X - 2, Y + 2, 6, 2, '#83a57e'); r(g, X, Y + 2, 2, 2, '#d9c67e'); } }
    lambri(g, w, h, M.media);
  },
  parede_damasco(g, w, h) { // damasco azul-petroleo
    r(g, 0, 0, w, h, '#1f4854'); const m = guardar('damasco', () => tela(28, 36, q => { const c = '#2f6470', l = '#c9a24a'; for (let j = 0; j < 30; j++) { const n = Math.round(9 * Math.sin(j / 29 * Math.PI) ** 1.4); r(q, 13 - n, 3 + j, 1, 1, l); r(q, 13 + n, 3 + j, 1, 1, l); r(q, 14 - n, 3 + j, Math.max(0, n * 2 - 1), 1, c); } elipse(q, 13, 18, 3, 6, l); elipse(q, 13, 18, 2, 4, '#1f4854'); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) r(q, 13 + s * (3 + i), 24 - i, 1, 2, l); }));
    for (let x = 0, k = 0; x < w; x += 28, k++) for (let y = -18 * (k % 2); y < h; y += 36) por(g, m, x, y); lambri(g, w, h, M.escura);
  },
  parede_azulejo(g, w, h) { // azulejo portugues azul e branco
    const t = guardar('azulejo', () => tela(20, 20, q => { r(q, 0, 0, 20, 20, '#eef2f4'); for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const X = x - 9.5, Y = y - 9.5, d = Math.hypot(X, Y), a = Math.atan2(Y, X), c = Math.hypot(10 - Math.abs(X), 10 - Math.abs(Y)); if (Math.abs(d - 7) < .7 || c < 3.2) r(q, x, y, 1, 1, '#3f6fa8'); else if (d < 5.5 * Math.abs(Math.cos(a * 2)) + 1) r(q, x, y, 1, 1, '#2a4f86'); } r(q, 0, 0, 20, 1, '#c3ced8'); r(q, 0, 0, 1, 20, '#c3ced8'); }));
    for (let y = 0; y < h; y += 20) for (let x = 0; x < w; x += 20) por(g, t, x, y); lambri(g, w, h, M.media);
  },
  parede_synth(g, w, h) { blocos(g, 0, 0, w, h, 24, 12, ['#2b3358', '#262d50', '#313a63', '#232947'], '#161a33', 6, true); lambri(g, w, h, M.noite); r(g, 0, Math.round(h * .66) - 4, w, 2, '#3fd8ff'); r(g, 0, 14, w, 2, '#ff4d6d'); },
};

// ---------- mesas e assentos ----------
export const MESAS = { mesa_carvalho: M.media, mesa_branca: M.laca, mesa_nogueira: M.escura, mesa_gamer: M.noite, mesa_marmore: { k: '#4a4652', d: '#8d8794', m: '#c9c3c4', l: '#ebe6e0', h: '#ffffff' }, mesa_ebano: { k: '#0c0810', d: '#17121c', m: '#241d2b', l: '#352b3e', h: '#6d5f7a' } };
const prontos = new Map();
export const guardar = (k, f) => { let c = prontos.get(k); if (!c) prontos.set(k, c = f()); return c; };
const mesaRet = (w, h, est) => guardar(`r${w}x${h}${est}`, () => peca(w, h + 9, g => { // tampo oval sobre dois pes torneados
  const p = MESAS[est], R = Math.min(24, h - 6 >> 1), rec = (j, H) => { const k = Math.min(j, H - 1 - j); return k >= R ? 0 : Math.round(R * 1.15 * (1 - Math.sqrt(1 - ((R - k) / R) ** 2))); };
  for (const x of w > 60 ? [26, w - 34] : [w / 2 - 4]) { r(g, x, h - 4, 8, 9, p.d); r(g, x + 1, h - 4, 2, 9, p.l); r(g, x - 5, h + 4, 18, 4, p.d); r(g, x - 5, h + 4, 18, 1, p.m); }
  const H = h - 4; for (let j = 0; j < H; j++) { const i = rec(j, H); r(g, i, j + 6, w - 2 * i, 1, p.d); r(g, i, j + 4, w - 2 * i, 1, j > H / 2 ? p.m : p.d); }
  const topo = tela(w, H, q => { madeira(q, 0, 0, w, H, p, w + h, 9); q.globalCompositeOperation = 'destination-in'; por(q, tela(w, H, m => { for (let j = 0; j < H; j++) { const i = rec(j, H); r(m, i, j, w - 2 * i, 1, '#fff'); } }), 0, 0); }); por(g, topo, 0, 0);
  for (let j = 0; j < H; j++) { const i = rec(j, H), n = j ? Math.max(1, Math.abs(rec(j - 1, H) - i)) : w - 2 * i, c = j < H / 2 ? p.h : LATAO_D; r(g, i, j, n, 1, c); r(g, w - i - n, j, n, 1, c); } r(g, rec(H - 1, H), H - 1, w - 2 * rec(H - 1, H), 1, LATAO);
}));
const mesaRed = est => guardar(`o${est}`, () => peca(54, 42, g => { // bistro: tampo redondo e pe de ferro fundido
  const p = MESAS[est], F = '#26222c', f = '#5b5666';
  r(g, 24, 24, 6, 12, F); r(g, 25, 24, 1, 12, f); r(g, 22, 29, 10, 2, F); for (const [x, y, w] of [[10, 38, 12], [32, 38, 12], [17, 35, 20]]) { r(g, x, y, w, 3, F); r(g, x, y, w, 1, f); }
  elipse(g, 27, 18, 27, 13, p.d); elipse(g, 27, 16, 27, 13, LATAO_D); elipse(g, 27, 15, 27, 13, LATAO); elipse(g, 27, 14, 27, 13, p.l);
  g.save(); g.beginPath(); g.ellipse(27, 14, 25, 12, 0, 0, 7); g.clip(); const s = sorteador(3);
  for (let i = 0; i < 44; i++) r(g, s() * 48, 1 + s() * 25, 4 + s() * 9, 1, s() > .5 ? p.m : p.h); g.restore();
  elipse(g, 27, 4, 17, 2, p.h);
}));
function led(g, x, y, w, t) { r(g, x, y, w, 2, `hsl(${t / 20 % 360} 95% 62%)`); }
export function mesa(g, x, y, w, h, est, t = 0) { por(g, mesaRet(w, h, est), x - 1, y - 1); if (est === 'mesa_gamer') led(g, x, y + h - 3, w, t); }

const cadeira = () => guardar('cadeira', () => peca(28, 42, g => { // madeira curvada com assento de palhinha
  const p = M.media, aro = (cx, y0, R, A, e, c, l) => { for (let j = 0; j < A; j++) { const f = k => k <= 0 ? 0 : Math.round(k * Math.sqrt(Math.max(0, 1 - Math.max(0, (k - j - .5) / k) ** 2))), a = Math.max(e, f(R)), b = j < e ? 0 : Math.max(0, Math.round((R - e) * Math.sqrt(Math.max(0, 1 - Math.max(0, (R - j - .5) / (R - e)) ** 2)))); r(g, cx - a, y0 + j, a - b, 1, c); r(g, cx + b, y0 + j, a - b, 1, c); r(g, cx - a, y0 + j, 1, 1, l); } };
  for (const x of [3, 22]) { r(g, x, 28, 3, 14, p.d); r(g, x, 28, 1, 14, p.l); }
  aro(14, 0, 13, 30, 3, p.m, p.h); aro(14, 7, 7, 22, 2, p.l, p.h);
  elipse(g, 14, 29, 13, 5, p.d); elipse(g, 14, 27, 13, 5, p.l); elipse(g, 14, 27, 10, 3, '#dcb878'); for (let i = 0; i < 9; i++) r(g, 6 + i * 2, 25 + i % 2 * 2, 1, 1, '#a87f45');
}));
const banqueta = cor => guardar(`capitone${cor}`, () => peca(164, 60, g => { // sofa capitone abracando a mesa
  const [k, m, l, h] = [['#3d0f18', '#6e1f2b', '#8f2d39', '#cf6a68'], ['#0b2417', '#17492e', '#246844', '#6fb08c'], ['#0f1c38', '#1d3768', '#2d5090', '#7f9fd0'], ['#4a3408', '#8f6a14', '#b98c20', '#f0cf72']][cor];
  for (const x of [0, 152]) { rr(g, x, 10, 12, 48, m, 4); r(g, x + 2, 12, 3, 42, l); r(g, x + 2, 12, 1, 40, h); r(g, x, 56, 12, 4, M.media.d); }
  rr(g, 4, 2, 156, 36, m, 8); rr(g, 6, 4, 152, 28, l, 7); r(g, 14, 4, 136, 1, h);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 14; i++) { const x = 13 + i * 10 + j % 2 * 5, y = 9 + j * 8; if (x > 152) continue; r(g, x, y, 2, 2, k); r(g, x, y, 1, 1, LATAO); for (let q = 1; q < 5; q++) { r(g, x + q, y + q * .8, 1, 1, m); r(g, x - q, y + q * .8, 1, 1, m); } r(g, x + 3, y - 1, 3, 1, h); }
  r(g, 12, 32, 140, 9, m); r(g, 12, 32, 140, 1, h); r(g, 12, 39, 140, 2, k);
  r(g, 14, 0, 136, 3, M.media.m); r(g, 14, 0, 136, 1, M.media.h); rr(g, 70, -1, 24, 5, M.media.l, 2); elipse(g, 82, 2, 3, 2, LATAO);
}));
const banco = alto => guardar(`banco${alto}`, () => peca(22, alto + 10, g => {
  const p = M.media;
  for (const x of [3, 16]) { r(g, x, 7, 3, alto + 2, p.d); r(g, x, 7, 1, alto + 2, p.m); }
  r(g, 5, alto, 12, 2, p.d); elipse(g, 11, 7, 11, 5, p.d); elipse(g, 11, 5, 11, 5, p.l); elipse(g, 11, 4, 8, 3, p.h); r(g, 7, 4, 8, 1, p.l);
}));
export function sombra(g, cx, y, w, h = 5) { g.globalAlpha = .34; elipse(g, cx, y, w / 2, h, '#12060a'); g.globalAlpha = 1; }

// ---------- enfeites da loja ----------
let estiloVigente = 'mesa_carvalho'; // o tampo escolhido na loja vale para todas
const enfeite = (id, w, h, base, anim) => ({ w, h, d(g, t = 0) { por(g, guardar(`e:${id}`, () => peca(w, h, base)), -1, -1); anim?.(g, t); } });
const LIVROS = ['#9b3a32', '#3d6485', '#c39a3f', '#4a7a4b', '#74477f', '#d8c8a4', '#b5652f', '#2f4a5c'];
export function fogo(g, x, y, w, t) {
  for (let i = 0; i < w; i += 2) { const m = 1 - Math.abs(i / w - .5) * 1.7, h = Math.max(2, m * 17 + Math.sin(t / 110 + i * 1.3) * 4 + Math.sin(t / 63 + i) * 2);
    r(g, x + i, y - h, 2, h, '#d9481c'); r(g, x + i, y - h * .72, 2, h * .72, '#f58a27'); r(g, x + i, y - h * .42, 2, h * .42, '#ffd65a'); r(g, x + i, y - h * .15, 2, h * .15, '#fff6c9'); }
}
export const ENFEITES = {
  mesa_solo: { w: 56, h: 60, d(g, t) { conjunto(g, { uid: 0, id: 'mesa_solo', x: 28, y: 53 }, t); } },
  mesa_grupo: { w: 164, h: 112, d(g, t) { conjunto(g, { uid: 0, id: 'mesa_grupo', x: 82, y: 88 }, t); } },
  plantas: enfeite('plantas', 30, 44, g => { vaso(g, 15, 44, 20, 16); folhas(g, 15, 15, 14, 14, 46, 12, ['#e0563f', '#f0a07a']); }),
  quadros: enfeite('quadros', 40, 36, g => {
    moldura(g, 0, 2, 20, 26, M.media); r(g, 3, 5, 14, 20, '#e6d6b2'); r(g, 6, 16, 9, 9, '#5a3a6e'); r(g, 8, 11, 5, 6, '#e8b48c'); r(g, 7, 9, 7, 2, '#3a2a48'); r(g, 9, 6, 3, 3, '#3a2a48'); r(g, 9, 13, 1, 1, '#2a1420'); r(g, 11, 13, 1, 1, '#2a1420');
    moldura(g, 24, 0, 16, 15, M.clara); r(g, 26, 2, 12, 11, '#33567a'); r(g, 26, 8, 12, 5, '#3f6b46'); r(g, 33, 3, 3, 3, '#f4d77a');
    moldura(g, 24, 19, 16, 16, M.media); r(g, 26, 21, 12, 12, '#caa36a'); folhas(g, 32, 26, 4, 4, 8, 3, ['#d8424f']);
  }),
  tapetes: enfeite('tapetes', 190, 128, g => {
    for (const [a, b, c] of [[95, 64, '#4a1420'], [92, 62, '#d9a441'], [90, 60, '#6b1f2b'], [78, 50, '#d9a441'], [76, 49, '#1d3b38'], [70, 44, '#24504a']]) elipse(g, 95, 64, a, b, c);
    for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, x = 95 + Math.cos(a) * 84, y = 64 + Math.sin(a) * 55; r(g, x - 1, y, 3, 1, '#f0c98a'); r(g, x, y - 1, 1, 3, '#f0c98a'); r(g, 95 + Math.cos(a) * 95, 64 + Math.sin(a) * 64, 2, 1, '#e9dcc0'); }
    const s = sorteador(4); for (let i = 0; i < 500; i++) { const a = s() * 6.28, d = Math.sqrt(s()); r(g, 95 + Math.cos(a) * 68 * d, 64 + Math.sin(a) * 42 * d, 2, 1, s() > .5 ? '#2c5e56' : '#1c433e'); }
  }),
  luminarias: enfeite('luminarias', 24, 56, g => {
    r(g, 11, 18, 3, 34, '#5b3a1c'); r(g, 11, 18, 1, 34, '#b98a45'); elipse(g, 12, 53, 8, 3, '#7a4f25'); elipse(g, 12, 52, 7, 2, '#b98a45');
    for (let j = 0; j < 17; j++) { const m = 6 + j * 5 / 16 | 0; r(g, 12 - m, 1 + j, m * 2, 1, j > 14 ? '#c8883a' : '#f5cf84'); r(g, 12 - m + 2, 1 + j, 4, 1, '#fff0bd'); r(g, 12 + m - 3, 1 + j, 3, 1, '#d79a4b'); }
  }),
  toldos: enfeite('toldos', 80, 22, g => {
    for (let i = 0; i < 8; i++) { const c = i % 2 ? '#e9dcc0' : '#4b6b2f', d = i % 2 ? '#bba988' : '#304a20', l = i % 2 ? '#fff6e0' : '#6b8f43'; r(g, i * 10, 0, 10, 16, c); r(g, i * 10, 0, 1, 16, l); r(g, i * 10 + 8, 2, 2, 14, d); rr(g, i * 10, 14, 10, 7, c, 2); r(g, i * 10 + 2, 19, 6, 1, d); }
    r(g, 0, 0, 80, 2, '#6b8f43');
  }),
  sofas: enfeite('sofas', 70, 40, g => {
    rr(g, 5, 0, 60, 24, '#8e2f2a', 3); r(g, 8, 1, 54, 2, '#c4574a'); r(g, 35, 3, 1, 18, '#5a1a1a'); r(g, 9, 20, 52, 2, '#6b2220');
    for (const x of [9, 36]) { rr(g, x, 20, 26, 11, '#a63b33', 2); r(g, x + 2, 20, 22, 2, '#d2685a'); }
    r(g, 8, 31, 54, 5, '#6b2220'); for (const x of [0, 60]) { rr(g, x, 12, 10, 25, '#8e2f2a', 3); r(g, x + 2, 12, 6, 2, '#d2685a'); r(g, x + 8, 16, 1, 18, '#5a1a1a'); }
    rr(g, 44, 11, 13, 12, '#d9b45c', 2); r(g, 46, 12, 8, 1, '#f3d98c'); for (const x of [3, 63]) r(g, x, 37, 4, 3, '#45230f');
  }),
  estante: enfeite('estante', 48, 84, g => {
    const p = M.media, s = sorteador(31); madeira(g, 0, 0, 48, 84, p, 2, 12); r(g, 0, 0, 48, 4, p.h);
    for (let a = 0; a < 4; a++) {
      const y = 7 + a * 19; r(g, 4, y, 40, 15, '#24110b'); r(g, 4, y + 15, 40, 2, p.h);
      for (let x = 5; x < 41; ) { const w = 3 + s() * 3 | 0, h = 9 + s() * 5 | 0, c = LIVROS[s() * 8 | 0]; if (s() > .88) { pote(g, x, y + 5, 7, 10, '#8b5a2b'); x += 9; continue; } if (x + w > 43) break; r(g, x, y + 15 - h, w, h, c); r(g, x, y + 15 - h, 1, h, mistura(c, '#ffffff', .3)); r(g, x + 1, y + 17 - h, w - 1, 1, '#e2c47c'); x += w + (s() > .8 ? 1 : 0); }
    }
  }),
  letreiro: enfeite('letreiro', 92, 28, g => { rr(g, 0, 0, 92, 28, '#1a1c30', 2); r(g, 2, 1, 88, 1, '#3a3f63'); }, (g, t) => {
    const liga = t % 6100 < 5900, a = liga ? '#8fb8ff' : '#2a3a5a', b = liga ? '#ffc65a' : '#64502a', c = liga ? '#fff3cf' : b;
    r(g, 4, 3, 84, 1, a); r(g, 4, 24, 84, 1, a); r(g, 3, 4, 1, 20, a); r(g, 88, 4, 1, 20, a);
    const x = 46 - larguraPalavra('HOGWARTS', 2) / 2; palavra(g, 'HOGWARTS', x, 9, b, 2); if (liga) { g.globalAlpha = .55; palavra(g, 'HOGWARTS', x, 9, c, 2); g.globalAlpha = 1; }
  }),
  aquario: enfeite('aquario', 48, 50, g => {
    madeira(g, 1, 34, 46, 16, M.escura, 4, 8); r(g, 1, 34, 46, 2, M.escura.h); r(g, 0, 3, 48, 31, '#7f99a5'); r(g, 0, 0, 48, 4, '#4a3a34'); r(g, 0, 0, 48, 1, '#8a7468');
    for (let j = 0; j < 26; j++) r(g, 2, 5 + j, 44, 1, mistura('#5fc0dc', '#17466f', j / 26));
    const s = sorteador(8); for (let i = 0; i < 90; i++) r(g, 2 + s() * 43, 28 + s() * 5, 2, 1, ['#d8b878', '#b8935a', '#f0dca8'][s() * 3 | 0]);
    for (const [x, h] of [[6, 14], [9, 19], [12, 11], [37, 16], [41, 12]]) for (let k = 0; k < h; k++) r(g, x + (Math.sin(k / 2 + x) * 1.4), 30 - k, 2, 1, k % 3 ? '#3f8f4b' : '#6dbb58');
    rr(g, 21, 24, 10, 7, '#7c7282', 2); r(g, 23, 24, 5, 1, '#aaa0b0'); r(g, 24, 27, 4, 4, '#2a2534');
  }, (g, t) => {
    [['#ff9a3c', 0, 10], ['#ffe06a', 26, 17], ['#ff6f9c', 13, 22]].forEach(([c, o, y], i) => { const f = (t / (80 + i * 22) + o) % 68, vai = f < 34, x = 5 + (vai ? f : 68 - f), Y = y + Math.sin(t / 400 + i) * 1.5; r(g, x, Y, 6, 3, c); r(g, x + 1, Y - 1, 3, 1, c); r(g, vai ? x - 2 : x + 6, Y - 1, 2, 5, c); r(g, vai ? x + 4 : x + 1, Y + 1, 1, 1, '#1a0d0b'); });
    for (let i = 0; i < 3; i++) r(g, 26 + i, 23 - (t / 70 + i * 8) % 18, 1, 1, '#dff6ff'); r(g, 3, 6, 1, 20, 'rgba(255,255,255,.45)');
  }),
  jukebox: enfeite('jukebox', 36, 50, g => { // penseira: bacia de pedra com runas
    const c = '#a39a8e', l = '#cfc6b8', d = '#6f675d'; r(g, 13, 24, 10, 20, c); r(g, 13, 24, 3, 20, l); r(g, 20, 24, 3, 20, d); rr(g, 6, 42, 24, 8, c, 2); r(g, 7, 42, 22, 1, l); r(g, 7, 48, 22, 2, d);
    for (let j = 0; j < 13; j++) { const n = Math.round(18 * Math.sqrt(1 - (j / 13.5) ** 2)); r(g, 18 - n, 13 + j, n * 2, 1, j > 9 ? d : c); r(g, 18 - n, 13 + j, 3, 1, l); } for (let i = 0; i < 6; i++) r(g, 5 + i * 5, 17 + i % 2, 2, 3, d); elipse(g, 18, 12, 18, 5, l); elipse(g, 18, 12, 15, 4, '#2c5a86');
  }, (g, t) => {
    for (let i = 0; i < 26; i++) { const a = i / 26 * 12.5 + t / 700, d = i / 26; r(g, 18 + Math.cos(a) * 13 * d, 12 + Math.sin(a) * 3 * d, 2, 1, i % 3 ? '#9fdcff' : '#ffffff'); }
    for (let i = 0; i < 7; i++) { const f = (t / 2400 + i / 7) % 1; g.globalAlpha = 1 - f; r(g, 18 + Math.sin(f * 7 + i * 2) * (4 + f * 7), 10 - f * 20, 2, 1, '#cfeeff'); } g.globalAlpha = 1;
  }),
  gato: { w: 28, h: 22, d(g, t) { gato(g, 0, 0, true, false, t); } },
  arcade: enfeite('arcade', 34, 70, g => { // espelho alto, com moldura dourada e pes em garra
    for (let j = 0; j < 62; j++) { const n = j < 16 ? Math.round(17 * Math.sqrt(1 - ((16 - j) / 16) ** 2)) : 17; r(g, 17 - n, 4 + j, n * 2, 1, LATAO_D); if (n > 2) r(g, 17 - n + 1, 4 + j, n * 2 - 3, 1, LATAO); r(g, 17 - n, 4 + j, 1, 1, LATAO_L); }
    for (let j = 0; j < 52; j++) { const n = j < 12 ? Math.round(12 * Math.sqrt(1 - ((12 - j) / 12) ** 2)) : 12; r(g, 17 - n, 9 + j, n * 2, 1, mistura('#8fa6cf', '#38456e', j / 52)); } elipse(g, 17, 4, 4, 4, LATAO); elipse(g, 17, 3, 2, 2, '#a3243b'); for (let i = 0; i < 6; i++) r(g, 1, 20 + i * 7, 2, 3, LATAO_L); for (const x of [0, 27]) { r(g, x, 65, 7, 5, LATAO_D); r(g, x, 65, 7, 1, LATAO_L); }
  }, (g, t) => { const f = t / 5200 % 1; g.globalAlpha = .4; for (let j = 0; j < 46; j++) { const x = 6 + ((f * 60 + j * .5) % 60); if (x < 27) r(g, x, 58 - j, 2, 1, '#ffffff'); } g.globalAlpha = .5 + Math.sin(t / 900) * .2; elipse(g, 13, 34, 3, 3, '#f3d7b8'); r(g, 10, 37, 6, 14, '#6e2a3c'); elipse(g, 21, 32, 3, 3, '#f3d7b8'); r(g, 18, 35, 6, 16, '#3f5a7a'); g.globalAlpha = 1; }), // o que cada um mais deseja
  lareira: enfeite('lareira', 88, 96, g => {
    const t = ['#a04a34', '#8d3e2b', '#b35a41', '#7d3625'];
    blocos(g, 18, 0, 52, 34, 14, 7, t, '#3d1812', 3, true); blocos(g, 6, 30, 76, 60, 14, 7, t, '#3d1812', 5, true);
    r(g, 0, 32, 88, 7, M.media.l); r(g, 0, 32, 88, 1, M.media.h); r(g, 0, 38, 88, 2, M.media.k); r(g, 0, 86, 88, 10, '#6d5f58'); blocos(g, 0, 86, 88, 9, 18, 9, ['#8d7f74', '#7d6f65', '#9b8c80'], '#40342f', 2, true);
    elipse(g, 44, 66, 26, 20, '#c9b89c'); r(g, 18, 66, 52, 21, '#a89980'); elipse(g, 44, 67, 21, 16, '#170a08'); r(g, 23, 67, 42, 20, '#170a08');
    for (let a = -1.45; a < 1.5; a += .32) r(g, 44 + Math.sin(a) * 23, 66 - Math.cos(a) * 18, 1, 3, '#6d5f4c');
    r(g, 28, 82, 32, 4, '#4a2413'); r(g, 32, 79, 24, 4, '#6b3a1f'); r(g, 28, 82, 32, 1, '#8a5030');
    vela(g, 10, 22); pote(g, 66, 21, 8, 11, '#9c5a34'); vasoFlor(g, 74, 18, '#e0563f');
  }, (g, t) => fogo(g, 30, 82, 28, t)),
  bandeirinhas: enfeite('bandeirinhas', 160, 20, g => { for (let i = 0; i < 160; i++) r(g, i, 3 + Math.sin(i / 160 * Math.PI) * 6, 1, 1, '#e9dcc0'); for (let i = 0; i < 12; i++) { const x = 4 + i * 13, y = 4 + Math.sin((x + 5) / 160 * Math.PI) * 6 | 0, [c, d] = CASAS[i % 4]; for (let j = 0; j < 10; j++) r(g, x + j / 2, y + j, 10 - (j | 1) + 1, 1, j === 2 || j === 3 ? d : c); } }), // flamulas das casas
  trofeu: enfeite('trofeu', 46, 50, g => {
    const p = M.escura; madeira(g, 0, 0, 46, 50, p, 7, 12); r(g, 0, 0, 46, 3, M.media.h); for (const y of [6, 28]) { r(g, 4, y, 38, 18, '#2b1720'); r(g, 4, y + 17, 38, 2, M.media.h); }
    const taca = (x, y, a, b, c) => { r(g, x, y, 8, 5, a); r(g, x, y, 8, 1, b); r(g, x + 1, y + 5, 6, 2, a); r(g, x + 3, y + 7, 2, 3, c); r(g, x + 1, y + 10, 6, 2, c); r(g, x - 2, y + 1, 1, 3, a); r(g, x + 9, y + 1, 1, 3, a); r(g, x + 1, y + 1, 1, 4, b); };
    taca(19, 10, '#e2ac2f', '#fff0a8', '#a87a1c'); taca(8, 11, '#b8c2cc', '#f4fbff', '#7d8894'); taca(31, 11, '#c07a42', '#eab27e', '#7d4a22'); r(g, 8, 34, 11, 9, '#e6d6b2'); r(g, 10, 36, 7, 1, '#8a5526'); r(g, 10, 38, 5, 1, '#8a5526'); elipse(g, 31, 38, 5, 5, '#e2ac2f'); elipse(g, 31, 38, 3, 3, '#fff0a8');
  }),
  relogio_pe: enfeite('relogio_pe', 24, 74, g => { const p = M.escura; rr(g, 2, 0, 20, 24, p.m, 5); r(g, 4, 1, 16, 1, p.h); elipse(g, 12, 13, 8, 8, LATAO); elipse(g, 12, 13, 7, 7, '#fff6dd'); madeira(g, 4, 23, 16, 40, p, 6, 40); r(g, 4, 23, 16, 2, LATAO); r(g, 7, 28, 10, 30, '#160a0c'); r(g, 7, 28, 1, 30, LATAO_D); madeira(g, 1, 62, 22, 12, p, 9, 12); r(g, 1, 62, 22, 1, p.h); },
    (g, t) => { const h = new Date(), k = (f, n) => { const a = f * 6.283 - 1.571; for (let i = 0; i <= n; i++) r(g, 12 + Math.cos(a) * i - .5, 13 + Math.sin(a) * i - .5, 1, 1, '#2a1420'); }; k((h.getHours() % 12 + h.getMinutes() / 60) / 12, 3); k(h.getMinutes() / 60, 5); const x = Math.sin(t / 480) * 3; for (let j = 0; j < 20; j++) r(g, 12 + x * j / 20, 29 + j, 1, 1, LATAO); elipse(g, 12 + x, 51, 3, 3, LATAO_L); }),
  gramofone: enfeite('gramofone', 36, 56, g => { const p = M.media; for (const x of [8, 25]) r(g, x, 44, 3, 12, p.d); madeira(g, 5, 32, 26, 13, p, 4, 13); r(g, 5, 32, 26, 1, p.h); elipse(g, 18, 31, 11, 3, '#1a1018'); elipse(g, 18, 30, 3, 1, '#c23b46'); r(g, 24, 18, 2, 13, LATAO_D); for (let i = 0; i < 17; i++) { const n = 2 + i * i / 24 | 0; r(g, 24 - i, 18 - i * .5 - n / 2, 1, n + 2, i % 4 === 3 ? LATAO_D : LATAO); r(g, 24 - i, 18 - i * .5 - n / 2, 1, 1, LATAO_L); } elipse(g, 7, 10, 4, 9, LATAO_L); elipse(g, 7, 10, 3, 7, '#8f4a1c'); },
    (g, t) => { for (let i = 0; i < 2; i++) { const f = (t / 2600 + i / 2) % 1, x = 2 - f * 10 + Math.sin(f * 8) * 2, y = 4 - f * 18; g.globalAlpha = 1 - f; r(g, x, y, 3, 3, '#ffd35a'); r(g, x + 2, y - 6, 1, 7, '#ffd35a'); g.globalAlpha = 1; } }),
  cachorro: enfeite('cachorro', 38, 22, g => { const c = '#c98a4a', l = '#e8b878', e = '#8a5526'; elipse(g, 19, 17, 19, 5, '#7a2f3a'); elipse(g, 19, 15, 18, 5, '#a3464f'); elipse(g, 20, 11, 13, 7, c); elipse(g, 21, 8, 9, 3, l); elipse(g, 8, 11, 7, 6, c); rr(g, 0, 11, 8, 5, '#f3e2c4', 2); r(g, 0, 11, 2, 2, '#2a1420'); r(g, 6, 9, 3, 1, '#2a1420'); rr(g, 10, 6, 4, 9, e, 2); r(g, 30, 13, 6, 3, c); r(g, 12, 16, 8, 2, l); }, (g, t) => sono(g, 8, 0, t)),
  carrinho_doces: enfeite('carrinho_doces', 54, 58, g => { const p = M.clara; for (let i = 0; i < 6; i++) { r(g, i * 9, 0, 9, 8, i % 2 ? '#fbeedd' : '#d86a86'); rr(g, i * 9, 6, 9, 5, i % 2 ? '#fbeedd' : '#d86a86', 2); } r(g, 0, 0, 54, 1, '#ffffff'); for (const x of [2, 50]) { r(g, x, 10, 2, 38, LATAO); r(g, x, 10, 1, 38, LATAO_L); } for (const y of [26, 42]) { madeira(g, 1, y, 52, 4, p, y, 4); r(g, 1, y, 52, 1, p.h); } for (const [i, c] of ['#e59aa0', '#6b3a1f', '#f3d27a'].entries()) { r(g, 6 + i * 16, 18, 11, 8, c); r(g, 6 + i * 16, 18, 11, 2, '#fff8ea'); r(g, 11 + i * 16, 15, 2, 3, '#d8343c'); } for (let i = 0; i < 3; i++) quitute(g, 5 + i * 16, 33, i); for (const x of [11, 43]) { elipse(g, x, 52, 6, 6, '#3a2a22'); elipse(g, x, 52, 4, 4, LATAO); r(g, x, 47, 1, 11, '#3a2a22'); } }),
  bicicleta: enfeite('bicicleta', 60, 38, g => { const li = (x1, y1, x2, y2, w, c) => { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); for (let i = 0; i <= n; i++) r(g, x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, w, w, c); }; for (const x of [12, 44]) { li(x, 37, x + 5, 24, 2, '#54241a'); li(x + 9, 37, x + 4, 24, 2, '#743420'); } r(g, 8, 23, 46, 3, '#95492a'); r(g, 8, 23, 46, 1, '#c67d48'); li(20, 17, 57, 5, 3, '#5e3216'); li(20, 17, 57, 5, 1, '#c98a4a'); for (let i = 0; i < 13; i++) li(20, 17 + i % 3, 1 + i % 4, 14 + i * .8, 1, ['#b8863a', '#d9ae5a', '#8a5f22'][i % 3]); r(g, 17, 15, 3, 7, '#d9a441'); r(g, 21, 15, 2, 5, '#d9a441'); r(g, 48, 7, 5, 2, '#ffe09a'); elipse(g, 32, 28, 4, 4, '#e2ac2f'); elipse(g, 31, 27, 2, 2, '#fff0a8'); r(g, 24, 26, 5, 1, '#f3ead6'); r(g, 36, 26, 5, 1, '#f3ead6'); }), // vassoura no cavalete e pomo de ouro
  arvore_natal: enfeite('arvore_natal', 50, 84, g => { r(g, 22, 70, 6, 9, '#5e3216'); rr(g, 15, 75, 20, 9, '#a3303c', 2); r(g, 15, 77, 20, 2, LATAO); const s = sorteador(5); for (const [y, h, w] of [[8, 24, 28], [24, 26, 38], [44, 28, 50]]) for (let j = 0; j < h; j++) { const n = Math.round(w * (j + 3) / (h + 3)); r(g, 25 - n / 2, y + j, n, 1, j > h - 4 ? '#143d2a' : '#1f5c3c'); for (let k = 0; k < n / 7; k++) r(g, 25 - n / 2 + s() * (n - 3), y + j, 3, 1, s() > .5 ? '#2f7d50' : '#174a30'); } for (let k = 0; k < 9; k++) elipse(g, 25 + Math.sin(k * 2.3) * (4 + k * 1.9), 20 + k * 6, 2, 2, ['#d8343c', '#ffd35a', '#dfe6ea'][k % 3]); for (const [x, y, w] of [[25, 0, 2], [22, 3, 8], [23, 5, 6], [24, 7, 4]]) r(g, x, y, w, 2, '#ffe08a'); for (const [x, c, f] of [[1, '#3d6fa5', '#ffd65a'], [36, '#7a4fa0', '#f3e6c4']]) { r(g, x, 74, 13, 10, c); r(g, x + 5, 74, 3, 10, f); r(g, x, 77, 13, 2, f); } },
    (g, t) => { for (let k = 0; k < 14; k++) if ((t / 450 + k | 0) % 3) r(g, 25 + Math.sin(k * 1.9) * (3 + k * 1.35), 17 + k * 3.8, 2, 2, ['#ff6a5a', '#ffe08a', '#6fd0ff', '#8ff0a0'][k % 4]); }),
  gaiola: enfeite('gaiola', 30, 66, g => { // gaiola de latao num pedestal de ferro
    ferro(g, g => { g.moveTo(15, 40); g.lineTo(15, 60); }, 2); ferro(g, g => { g.moveTo(5, 64); g.quadraticCurveTo(15, 54, 25, 64); }, 1.6); elipse(g, 15, 39, 12, 3, LATAO_D); elipse(g, 15, 38, 12, 3, LATAO); r(g, 14, 0, 2, 5, LATAO_D);
    forma(g, 'rgba(255,240,200,.14)', g => { g.moveTo(4, 38); g.lineTo(4, 20); g.bezierCurveTo(4, 2, 26, 2, 26, 20); g.lineTo(26, 38); });
    for (const x of [4, 8.4, 12.8, 17.2, 21.6, 26]) fio(g, x < 13 ? LATAO_L : LATAO, .8, g => { g.moveTo(x, 38); g.lineTo(x, 20); g.quadraticCurveTo(x, 8, 15, 4); }); fio(g, LATAO, 1, g => { g.moveTo(4, 22); g.quadraticCurveTo(15, 26, 26, 22); }); fio(g, '#7a4a2c', 1, g => { g.moveTo(8, 32); g.lineTo(22, 32); });
  }, (g, t) => { // coruja-das-neves
    const pisca = t / 260 % 17 < 1, vira = t / 1400 % 5 < 1 ? 1 : 0; elipse(g, 15, 26, 6, 7, '#f4f1ea'); elipse(g, 13, 27, 2, 5, '#dcd6ca'); elipse(g, 15 + vira, 17, 5, 5, '#ffffff'); for (const x of [12, 16]) { r(g, x + vira, 16, 3, 3, '#ffd23a'); if (pisca) r(g, x + vira, 16, 3, 2, '#e6e0d4'); else r(g, x + 1 + vira, 17, 1, 1, '#1a1420'); } r(g, 14.5 + vira, 19, 1, 2, '#3a3036');
    for (const [x, y] of [[13, 23], [17, 24], [14, 27], [16, 29]]) r(g, x, y, 1, 1, '#8a8078'); for (const x of [12, 16]) r(g, x, 32, 2, 1, '#c9973a'); }),
  globo: enfeite('globo', 34, 52, g => { const p = M.media;
    ferro(g, g => { g.moveTo(7, 50); g.quadraticCurveTo(12, 40, 17, 36); g.quadraticCurveTo(22, 40, 27, 50); }, 2.4, [p.k, p.m, p.h]); r(g, 15.5, 34, 3, 12, p.m); elipse(g, 17, 45, 5, 2, p.l); elipse(g, 17, 18, 14, 14, '#7f8f7c'); g.save(); g.beginPath(); g.ellipse(17, 18, 13.5, 13.5, 0, 0, 7); g.clip();
    g.fillStyle = degrade(g, 5, 4, 28, 32, '#c4c7a4', '#8fa08e', '#54675f'); g.fillRect(0, 0, 34, 34); const terra = '#b98f52'; forma(g, terra, g => { g.moveTo(8, 6); g.bezierCurveTo(16, 5, 17, 12, 13, 14); g.bezierCurveTo(17, 18, 14, 27, 11, 30); g.bezierCurveTo(8, 24, 11, 19, 7, 15); }); forma(g, terra, g => { g.moveTo(21, 7); g.bezierCurveTo(31, 6, 32, 14, 26, 15); g.bezierCurveTo(29, 21, 24, 26, 22, 24); g.bezierCurveTo(22, 18, 18, 14, 21, 7); });
    for (const x of [-8, 0, 8]) fio(g, 'rgba(74,52,32,.4)', .5, g => { g.ellipse(17, 18, Math.abs(x) + .1, 13.5, 0, 0, 7); }); fio(g, 'rgba(74,52,32,.4)', .5, g => { g.moveTo(3, 18); g.quadraticCurveTo(17, 22, 31, 18); }); g.restore(); elipse(g, 12, 11, 3, 2, 'rgba(255,250,225,.5)');
    fio(g, LATAO_D, 2.4, g => g.arc(17, 18, 15.5, -1.2, 1.9)); fio(g, LATAO_L, 1, g => g.arc(17, 18, 15.5, -1.2, 1.9)); elipse(g, 17, 33.5, 9, 2, p.l); elipse(g, 22.5, 3.5, 1.5, 1.5, LATAO_L); }),
  biombo: enfeite('biombo', 78, 74, g => { const p = M.escura;
    for (let k = 0; k < 3; k++) { const x = k * 26, y = k % 2 ? 0 : 3; for (const q of [x + 1, x + 22]) r(g, q, y + 60, 3, 11, p.d); forma(g, p.m, g => { g.moveTo(x, y + 64); g.lineTo(x, y + 10); g.bezierCurveTo(x + 4, y + 8, x + 8, y, x + 13, y); g.bezierCurveTo(x + 18, y, x + 22, y + 8, x + 26, y + 10); g.lineTo(x + 26, y + 64); });
      g.save(); g.beginPath(); g.moveTo(x + 3, y + 61); g.lineTo(x + 3, y + 12); g.bezierCurveTo(x + 8, y + 9, x + 9, y + 3, x + 13, y + 3); g.bezierCurveTo(x + 17, y + 3, x + 18, y + 9, x + 23, y + 12); g.lineTo(x + 23, y + 61); g.clip(); g.fillStyle = degrade(g, 0, y, 0, y + 62, '#e8d6a8', '#d9bd86', '#b98f5c'); g.fillRect(x, y, 26, 64);
      fio(g, '#5b6b3f', 1.2, g => { g.moveTo(x + 6 + k * 4, y + 62); g.bezierCurveTo(x + 22 - k * 5, y + 46, x + 2 + k * 6, y + 34, x + 14, y + 14); }); folhas(g, x + 13, y + 40, 8, 10, 9, 60 + k); for (const [a, b, c] of [[9, 22, '#b5483c'], [17, 31, '#d98a5a'], [10, 47, '#c4604c']]) { elipse(g, x + a, y + b, 3.5, 3, c); elipse(g, x + a, y + b - .5, 2, 1.5, mistura(c, '#fff0d0', .45)); } g.restore(); fio(g, p.h, .6, g => { g.moveTo(x + 1, y + 62); g.lineTo(x + 1, y + 11); }); } for (const x of [26, 52]) for (const y of [20, 50]) r(g, x - 1, y, 2, 3, LATAO); }),
  busto: enfeite('busto', 28, 66, g => { const a = '#efe6d4', b = '#cfc2aa', c = '#9c8e78';
    forma(g, degrade(g, 5, 0, 23, 0, '#e6dac2', b, '#8d7f6a'), g => { g.moveTo(8, 34); g.lineTo(20, 34); g.lineTo(21.5, 60); g.lineTo(6.5, 60); }); for (const x of [10, 13, 16]) r(g, x, 37, .5, 21, c); rr(g, 4, 60, 20, 6, b, 1); r(g, 5, 60, 18, 1, a); rr(g, 5, 31, 18, 4, b, 1); r(g, 6, 31, 16, 1, a);
    forma(g, degrade(g, 4, 18, 24, 30, a, b, c), g => { g.moveTo(3, 30); g.bezierCurveTo(4, 21, 9, 21, 11, 19); g.lineTo(17, 19); g.bezierCurveTo(19, 21, 24, 21, 25, 30); g.quadraticCurveTo(14, 34, 3, 30); }); forma(g, degrade(g, 8, 2, 20, 18, '#fbf5e6', a, c), g => { g.moveTo(9, 9); g.bezierCurveTo(8, 1, 20, 0, 20, 8); g.bezierCurveTo(20, 13, 18, 15, 17, 17); g.lineTo(16.5, 21); g.lineTo(11.5, 21); g.lineTo(11.5, 17); g.bezierCurveTo(9, 15, 9, 13, 9, 9); });
    for (const [x, y] of [[9, 5], [11, 2.5], [14.5, 1.5], [18, 3], [20, 6], [8.5, 8.5], [20, 9.5]]) { elipse(g, x, y, 2, 2, b); elipse(g, x - .5, y - .5, 1.2, 1.2, a); } for (const x of [11, 15.5]) { r(g, x, 9, 2, .5, c); r(g, x + .5, 10, 1, 1, b); } r(g, 14, 9.5, .5, 3, c); r(g, 12.5, 14, 3, .5, c); fio(g, c, .7, g => { g.moveTo(6, 27); g.quadraticCurveTo(14, 31, 22, 25); }); }),
  harpa: enfeite('harpa', 46, 76, g => { const o = [LATAO_D, LATAO, LATAO_L], mold = d => { fio(g, '#5e3d14', 5, d); fio(g, o[1], 3.6, d); g.save(); g.translate(-.7, -.7); fio(g, o[2], 1, d); g.restore(); };
    for (let i = 0; i < 11; i++) { const v = i / 10; fio(g, i % 4 ? '#f6ecd2' : '#c9564a', .5, g => { g.moveTo(11 + v * 26, 13 - Math.sin(v * 2.6) * 6 + v * 7); g.lineTo(13 + v * 24, 66 - v * 41); }); }
    mold(g => { g.moveTo(8, 68); g.lineTo(8, 12); }); mold(g => { g.moveTo(10, 68); g.quadraticCurveTo(30, 48, 41, 20); }); mold(g => { g.moveTo(8, 12); g.bezierCurveTo(12, -4, 24, 6, 28, 10); g.bezierCurveTo(34, 16, 40, 12, 41, 19); }); fio(g, o[2], 1.4, g => { g.moveTo(8, 11); g.bezierCurveTo(0, 8, 2, 0, 8, 2); g.bezierCurveTo(12, 4, 9, 8, 7, 6); }); rr(g, 2, 67, 20, 6, LATAO_D, 2); rr(g, 3, 67, 18, 3, LATAO, 1); for (const y of [20, 36, 52]) { r(g, 5.5, y, 5, 2, LATAO_L); r(g, 5.5, y + 2, 5, .5, LATAO_D); } for (const x of [3, 18]) r(g, x, 72, 3, 3, LATAO_D); }),
  chapeu_seletor: enfeite('chapeu_seletor', 92, 116, g => { // estrado de pedra com o banquinho
    elipse(g, 46, 104, 45, 11, '#3a332d'); r(g, 1, 97, 90, 7, '#3a332d'); elipse(g, 46, 102, 45, 11, '#6d6358'); r(g, 1, 96, 90, 6, '#6d6358'); for (let i = 0; i < 12; i++) { const u = (i + .5) / 12 * Math.PI; r(g, 46 - Math.cos(u) * 44, 98 + Math.sin(u) * 10, 1, 6, '#3a332d'); }
    elipse(g, 46, 95, 45, 11, '#b3a896'); elipse(g, 46, 95, 43, 10, '#94897a'); elipse(g, 46, 94, 32, 7, LATAO_D); elipse(g, 46, 94, 31, 7, '#7a1c2c'); elipse(g, 46, 94, 26, 5, '#8f2838');
    for (const x of [36, 53]) { r(g, x, 78, 3, 17, M.media.d); r(g, x, 78, 1, 17, M.media.h); } r(g, 37, 87, 18, 2, M.media.m); elipse(g, 46, 78, 12, 4, M.media.d); elipse(g, 46, 76, 12, 4, M.media.l);
  }, (g, t) => {
    const ciclo = 14e3, n = Math.floor(t / ciclo), f = t % ciclo / ciclo, casa = (n * 7 + 3) % 4, y = 80, decidiu = f > .62, [c, d] = CASAS[casa]; // pensa, pensa e grita a casa
    const fala = decidiu ? f < .8 && (t / 130 & 1) : t / 420 % 5 < 1.4 && t / 140 & 1, anim = decidiu ? 'comemorar' : 'parado', b = decidiu ? -Math.abs(Math.sin(t / 95 / 8 * 6.283)) * 2 | 0 : 0;
    por(g, sprite(`aluno${casa}`, 'baixo', anim, quadroDe(anim, t), true), 46 - SW / 2, y - 60);
    const H = '#6b4c30', L = '#8f6a44', E = '#452e1c', v = Math.round(Math.sin(t / 700)), T = y - 38 + b, linha = (x, y, w, k) => { r(g, 46 + x, T + y, w, 1, k); }; // chapeu velho e remendado
    for (let j = 0; j < 23; j++) { const m = 2 + Math.round(j * .46), o = j < 8 ? Math.round((8 - j) * .9) + (j < 5 ? v : 0) : 0; r(g, 46 - m + o - 1, T - 21 + j, m * 2 + 2, 1, TRACO); r(g, 46 - m + o, T - 21 + j, m * 2, 1, H); r(g, 46 - m + o, T - 21 + j, 2, 1, L); r(g, 46 + m + o - 2, T - 21 + j, 2, 1, E); }
    elipse(g, 46, T + 3, 19, 4, TRACO); elipse(g, 46, T + 3, 18, 3, H); linha(-14, 1, 24, L); linha(-8, -10, 14, E); linha(-9, -2, 18, E); // dobras
    for (const s of [-6, 2]) { r(g, 46 + s, T - 9, 4, 2, '#1a100c'); r(g, 46 + s + (s < 0 ? 0 : 1), T - 10, 3, 1, E); } if (fala) { r(g, 41, T - 5, 10, 4, '#1a100c'); r(g, 43, T - 3, 6, 1, '#5a2a20'); } else r(g, 40, T - 4, 12, 1, '#1a100c');
    r(g, 50, T - 15, 4, 4, '#8a7a4a'); r(g, 49, T - 15, 1, 1, '#e9dcc0'); r(g, 54, T - 12, 1, 1, '#e9dcc0');
    if (decidiu) { // brasao da casa e faiscas
      const k = Math.min(1, (f - .62) * 14), Y = Math.round(T - 30 - k * 12); g.globalAlpha = Math.min(1, (1 - f) * 8); rr(g, 36, Y - 8, 20, 20, TRACO, 3); rr(g, 37, Y - 7, 18, 18, c, 3); emblema(g, casa, 39, Y - 5, 2, d);
      for (let i = 0; i < 18; i++) { const q = (t / 1500 + i / 18) % 1, a = i * 2.4; r(g, 46 + Math.cos(a) * (10 + q * 34), Y + 8 + Math.sin(a) * 12 + q * 34, 2, 2, i % 2 ? c : d); } g.globalAlpha = 1;
    }
  }),
  espresso_ouro: enfeite('espresso_ouro', 44, 34, g => espresso(g, ['#c8922c', '#f7d778', '#7d5414']), vapor),
};
function espresso(g, [a, b, c]) { // caldeirao no fogo; o metal vem da loja
  for (const x of [8, 32]) { r(g, x, 27, 4, 7, c); r(g, x, 27, 1, 7, a); } for (let j = 0; j < 22; j++) { const n = Math.round(19 * Math.sqrt(Math.max(0, 1 - ((j - 9) / 13.5) ** 2))); r(g, 22 - n, 8 + j, n * 2, 1, j > 16 ? c : a); r(g, 22 - n + 3, 8 + j, 3, 1, b); r(g, 22 + n - 5, 8 + j, 4, 1, c); }
  elipse(g, 22, 8, 19, 4, c); elipse(g, 22, 7, 19, 4, b); elipse(g, 22, 7, 16, 3, '#2f7a3a'); elipse(g, 20, 7, 10, 2, '#5fd06a'); r(g, 0, 11, 3, 6, c); r(g, 41, 11, 3, 6, c); r(g, 14, 30, 16, 2, '#6b3a1f'); r(g, 16, 28, 4, 2, '#f58a27'); r(g, 22, 27, 4, 3, '#ffd65a');
}
function vapor(g, t) { // bolhas e fumaca verde
  for (let i = 0; i < 5; i++) { const f = (t / 900 + i / 5) % 1; if (f < .8) { const n = 1 + (f * 3 | 0); r(g, 9 + i * 6, 6 - f * 2, n, n, '#b8f7b0'); } }
  for (let i = 0; i < 9; i++) { const f = (t / 3200 + i / 9) % 1; g.globalAlpha = (1 - f) * .5; elipse(g, 22 + Math.sin(f * 6 + i * 2) * 7, 3 - f * 26, 3 + f * 4, 2 + f * 3, i % 2 ? '#8fe08a' : '#c9f5c0'); } g.globalAlpha = 1;
}
const spriteGato = (q) => guardar(`gato${q}`, () => peca(28, 20, g => {
  const c = '#4a3f4c', l = '#6d5f70', e = '#30283a';
  r(g, 1, q === 3 ? 4 : 2, 3, 8, c); r(g, 2, 8, 4, 3, c); rr(g, 5, 7, 15, 8, c, 2); r(g, 7, 7, 11, 1, l); for (const x of [9, 13]) r(g, x, 7, 2, 5, e);
  rr(g, 16, 3, 11, 9, c, 2); r(g, 17, 0, 3, 4, c); r(g, 23, 0, 3, 4, c); r(g, 18, 1, 1, 2, '#c9808a'); r(g, 24, 1, 1, 2, '#c9808a'); r(g, 19, 6, 2, 2, '#c9ec6a'); r(g, 24, 6, 2, 2, '#c9ec6a'); r(g, 22, 9, 1, 1, '#e59aa0'); r(g, 17, 12, 7, 2, '#efe4d2');
  const p = q === 1 ? [6, 10, 15, 19] : q === 2 ? [8, 9, 17, 18] : [6, 9, 15, 18]; for (const x of p) r(g, x, 14, 2, 5, c); for (const x of p) r(g, x, 18, 2, 1, '#efe4d2');
}));
export function gato(g, x, y, direita, andando, t) { g.save(); g.translate(x, y); if (!direita) { g.translate(28, 0); g.scale(-1, 1); } por(g, spriteGato(andando ? 1 + (t / 130 & 1) : t / 500 & 1 ? 3 : 0), -1, 0); g.restore(); }

const gatoEnrolado = () => guardar('gatoZ', () => peca(26, 14, g => { const c = '#4a3f4c', l = '#6d5f70', e = '#30283a'; elipse(g, 13, 8, 12, 6, c); elipse(g, 14, 6, 9, 3, l); for (const x of [10, 15, 19]) r(g, x, 3, 2, 4, e); elipse(g, 6, 8, 6, 5, c); r(g, 2, 1, 3, 4, c); r(g, 8, 1, 3, 4, c); r(g, 3, 8, 2, 1, e); r(g, 7, 8, 2, 1, e); r(g, 5, 10, 1, 1, '#e59aa0'); r(g, 6, 12, 17, 2, e); r(g, 4, 11, 4, 2, '#efe4d2'); }));
export function gatoDorme(g, x, y, t) { por(g, gatoEnrolado(), x, y + (t / 900 & 1 ? 0 : 1)); sono(g, x + 6, y - 2, t); }
export function sono(g, x, y, t) { for (let i = 0; i < 3; i++) { const f = (t / 2600 + i / 3) % 1, k = 2 + (f * 3 | 0), X = x + f * 9 + Math.sin(f * 6) * 2 | 0, Y = y - f * 18 | 0; g.globalAlpha = Math.min(1, (1 - f) * 1.6); r(g, X, Y, k + 1, 1, '#fff3d6'); for (let j = 1; j < k; j++) r(g, X + k - j, Y + j, 1, 1, '#fff3d6'); r(g, X, Y + k, k + 1, 1, '#fff3d6'); } g.globalAlpha = 1; }

// ---------- cenario fixo ----------
// Montanhas, torres com telhado em ponta e o lago la fora.
export function paisagem(g, x, base, w, k, amb, s) {
  const longe = amb.noite ? '#1c2444' : mistura(amb.ceu[1], '#54698a', .5), perto = amb.noite ? '#121830' : mistura(amb.ceu[1], '#3d5248', .68), pedra = amb.noite ? '#262a48' : mistura(amb.ceu[1], '#6a6470', .72), a = s() * 9, telhado = amb.noite ? '#151833' : mistura(amb.ceu[1], '#3a4460', .75);
  for (let i = 0; i < w; i++) { const n = i / k, h = Math.round(k * (11 + Math.abs((n + a * 9) % 34 - 17) * .42 + Math.sin(n / 3 + a) * 1.2)); r(g, x + i, base - h, 1, h, longe); if (h > 15 * k || amb.nevado) r(g, x + i, base - h, 1, Math.max(1, Math.min(4 * k, h - 13 * k)), amb.noite ? '#8fa0c8' : '#f2f6ff'); }
  for (let X = x + s() * 14 * k; X < x + w - 9 * k; X += (14 + s() * 22) * k) { const l = Math.round((5 + s() * 4) * k), h = Math.round((8 + s() * 9) * k), c = Math.round(l * .9); if (X + l + k > x + w) break;
    r(g, X, base - h, l, h, pedra); r(g, X, base - h, 1, h, mistura(pedra, '#ffffff', .14)); for (let j = 0; j < c; j++) { const n = Math.max(1, Math.round((l + 2 * k) * (j + 1) / c)); r(g, X + l / 2 - n / 2, base - h - c + j, n, 1, amb.nevado && j < c / 2 ? '#eef3fc' : telhado); }
    for (let j = 3 * k; j < h - 2 * k; j += 4 * k) if (s() > (amb.claro ? .6 : .25)) r(g, X + Math.round(l * (s() > .5 ? .25 : .6)), base - h + j, Math.max(1, Math.round(k * 1.2)), Math.round(2 * k), amb.claro && !amb.acesas ? mistura(pedra, '#1a1420', .4) : '#ffc65a'); }
  for (let i = 0; i < w; i++) { const h = Math.round(k * (3 + Math.sin((i / k + a * 5) / 5) * 1.6 + (i / k * 7 % 3) * .6)); r(g, x + i, base - h, 1, h, amb.nevado ? mistura(perto, '#eef3fc', .6) : perto); }
}
export function janela(g, x, y, amb) {
  for (let j = 0; j < 36; j++) for (let i = -37; i < 37; i++) { // vitral em leque
    const dx = i + .5, dy = 36 - j, q = Math.hypot(dx, dy); if (q > 37) continue;
    const X = x + 34 + i, Y = y - 34 + j, a = Math.atan2(dy, dx) / Math.PI * 7, k = a | 0;
    if (q > 36) r(g, X, Y, 1, 1, TRACO); else if (q > 31) r(g, X, Y, 1, 1, q > 35 ? PEDRA.h : q > 32 ? PEDRA.l : PEDRA.d);
    else { const chumbo = Math.abs(a - Math.round(a)) * q < .32 * 7 / 3.14 || Math.abs(q - 12) < .8 || Math.abs(q - 23) < .7, c = q < 12 ? '#f0c04a' : q < 23 ? ['#a3303c', '#2f7d5b', '#d98a2c', '#3a6ea5', '#d98a2c', '#2f7d5b', '#a3303c'][k] : ['#e9d9a8', '#c9e0c8'][k % 2]; r(g, X, Y, 1, 1, chumbo ? '#2a1a16' : mistura(c, amb.noite ? '#141b3a' : '#ffffff', amb.noite ? .42 : .12)); }
  }
  moldura(g, x, y, 68, 40, PEDRA); r(g, x + 5, y + 5, 58, 30, TRACO);
  for (let j = 0; j < 28; j++) r(g, x + 6, y + 6 + j, 56, 1, mistura(amb.ceu[0], amb.ceu[1], j / 28));
  const s = sorteador(x);
  if (amb.clima === 'limpo') { if (amb.noite) { for (let i = 0; i < 9; i++) r(g, x + 7 + s() * 53, y + 7 + s() * 9, 1, 1, '#f4f0ff'); if (x === 600) { elipse(g, x + 50, y + 12, 4, 4, '#f7efc9'); elipse(g, x + 52, y + 11, 3, 3, amb.ceu[0]); } } else if (x === 600) elipse(g, x + 50, y + (amb.claro ? 12 : 16), 4, 4, amb.claro ? '#fff3b0' : '#ffd08a'); }
  paisagem(g, x + 6, y + 34, 56, 1, amb, s);
  r(g, x + 33, y + 5, 3, 30, M.media.m); r(g, x + 33, y + 5, 1, 30, M.media.h); r(g, x + 5, y + 18, 58, 2, M.media.m);
  if (amb.nevado) for (const X of [x + 6, x + 36]) { r(g, X, y + 32, 26, 2, '#f4f8ff'); r(g, X + 2, y + 31, 9, 1, '#f4f8ff'); }
  r(g, x - 3, y + 39, 74, 5, TRACO); r(g, x - 2, y + 39, 72, 4, PEDRA.l); r(g, x - 2, y + 39, 72, 1, PEDRA.h);
}
export const arandela = () => guardar('arandela', () => peca(10, 24, g => { r(g, 4, 0, 2, 5, '#3a2a22'); r(g, 1, 4, 8, 2, '#3a2a22'); r(g, 1, 6, 8, 11, '#ffd27a'); r(g, 3, 8, 4, 8, '#fff6cf'); r(g, 1, 6, 1, 11, '#3a2a22'); r(g, 8, 6, 1, 11, '#3a2a22'); r(g, 0, 17, 10, 2, '#3a2a22'); r(g, 3, 19, 4, 3, '#3a2a22'); }));

const moinho = () => guardar('moinho', () => peca(16, 30, g => { r(g, 5, 0, 6, 3, '#a87845'); r(g, 6, 3, 4, 8, '#d5e4ea'); r(g, 6, 3, 1, 8, '#ffffff'); elipse(g, 8, 20, 8, 9, '#d5e4ea'); elipse(g, 8, 21, 7, 7, '#8a3fc0'); elipse(g, 8, 17, 6, 2, '#c98af0'); r(g, 3, 16, 2, 6, '#f0dcff'); for (const [x, y] of [[9, 22], [6, 25], [11, 19]]) r(g, x, y, 1, 1, '#f0dcff'); })); // balao de pocao
const caixaReg = () => guardar('caixa', () => peca(24, 22, g => { r(g, 4, 0, 16, 9, '#4a5560'); r(g, 6, 2, 12, 5, '#8fe0b0'); r(g, 0, 9, 24, 13, '#7a4a2c'); r(g, 0, 9, 24, 1, '#c08a4a'); for (let i = 0; i < 8; i++) r(g, 4 + i % 4 * 4, 12 + (i >> 2) * 3, 3, 2, '#e9dcc0'); r(g, 9, 19, 6, 1, '#e2bd5a'); }));
const cavalete = () => guardar('cavalete', () => peca(28, 38, g => { r(g, 3, 3, 3, 35, M.media.m); r(g, 22, 3, 3, 35, M.media.m); moldura(g, 3, 2, 22, 27, M.media); r(g, 6, 5, 16, 21, '#1f2a28'); palavra(g, '9', 7, 9, '#ffd97a', 2); palavra(g, '3', 17, 6, '#ffd97a'); r(g, 17, 14, 5, 1, '#ffd97a'); palavra(g, '4', 17, 16, '#ffd97a'); }));
const poste = aceso => guardar(`poste${aceso}`, () => peca(18, 58, g => { r(g, 7, 16, 4, 38, '#2a2f3d'); r(g, 7, 16, 1, 38, '#5a647c'); r(g, 4, 53, 10, 5, '#2a2f3d'); r(g, 3, 1, 12, 3, '#2a2f3d'); r(g, 4, 4, 10, 10, aceso ? '#ffd27a' : '#9fb0ba'); r(g, 6, 5, 6, 8, aceso ? '#fff6cf' : '#cfdbe0'); r(g, 4, 4, 1, 10, '#2a2f3d'); r(g, 13, 4, 1, 10, '#2a2f3d'); r(g, 5, 14, 8, 3, '#2a2f3d'); }));

function balcaoFundo(g, uso) { // armario espelhado de mogno, relogio e lousa
  const p = M.media, e = M.escura, col = x => { r(g, x - 1, 18, 12, 102, TRACO); madeira(g, x, 20, 10, 100, p, x, 100); r(g, x, 20, 1, 100, p.h); for (const y of [20, 96]) { r(g, x - 2, y, 14, 4, LATAO_D); r(g, x - 2, y, 14, 2, LATAO); r(g, x - 2, y, 14, 1, LATAO_L); } for (const k of [3, 6]) r(g, x + k, 28, 1, 64, p.d); };
  r(g, 335, 12, 290, 108, TRACO); madeira(g, 336, 13, 288, 107, e, 31, 12);
  // lousa
  r(g, 349, 27, 72, 42, LATAO_D); r(g, 350, 28, 70, 40, LATAO); r(g, 350, 28, 70, 1, LATAO_L); r(g, 353, 31, 64, 34, '#1d2a27'); for (const [x, y] of [[348, 26], [418, 26], [348, 67], [418, 67]]) r(g, x, y, 4, 4, LATAO_L);
  palavra(g, 'LUMOS', 371, 34, '#f3e6c4'); const s = sorteador(6); for (let i = 0; i < 4; i++) { r(g, 358, 45 + i * 5, 14 + s() * 18, 1, '#cfd8c4'); r(g, 386, 45 + i * 5, 6 + s() * 8, 1, '#8fa595'); r(g, 406, 45 + i * 5, 6, 1, '#f0c14a'); }
  // espelho em arco
  for (const [folga, y0, cor] of [[4, 21, LATAO_D], [3, 22, LATAO], [0, 25, null]]) for (let j = 0; j < 75; j++) { const m = j < 40 ? Math.round(42 * Math.sqrt(1 - ((40 - j) / 40) ** 2)) : 42; r(g, 480 - m - folga, y0 + j, (m + folga) * 2, 1, cor || mistura('#4f7672', '#cfd0ae', j / 75)); }
  g.save(); g.globalAlpha = .28; for (let k = 0; k < 9; k++) { r(g, 452 + k, 96 - 0, 1, 1, '#fff'); for (let j = 0; j < 46; j++) { r(g, 448 + k + j * .5, 94 - j, 1, 1, '#ffffff'); r(g, 486 + k * .5 + j * .5, 94 - j, 1, 1, '#ffffff'); } } g.restore();
  // prateleiras
  const prat = (x, y, w) => { r(g, x - 1, y - 1, w + 2, 6, TRACO); r(g, x, y, w, 4, p.l); r(g, x, y, w, 1, p.h); r(g, x, y + 3, w, 1, LATAO_D); };
  const garrafa = (x, y, c, a) => { r(g, x, y - a, 5, a, c); r(g, x, y - a, 1, a, mistura(c, '#ffffff', .45)); r(g, x + 1, y - a - 5, 3, 5, c); r(g, x + 1, y - a - 6, 3, 2, '#d9c08a'); r(g, x, y - a / 2 - 2 | 0, 5, 3, '#f0e2c0'); };
  for (const y of [44, 66]) { for (let x = 541, k = 0; x < 614; x += 8, k++) garrafa(x, y, ['#3fae6a', '#c2304a', '#e0a030', '#3f8fd0', '#8a4fc0', '#5fd0c0'][(k * 5 + y) % 6], 9 + (k * 7 + y) % 4); prat(538, y, 78); }
  for (let x = 350, k = 0; x < 416; x += 11, k++) pote(g, x, 76, 8, 13, ['#6b3a1f', '#c9974a', '#8f3f2e', '#d8c8a4', '#4a7a4b', '#a8622d'][k]); prat(346, 89, 76);
  for (let x = 443, k = 0; x < 516; x += 8, k++) garrafa(x, 97, ['#e0a030', '#3fae6a', '#c2304a', '#8a4fc0'][k % 4], 8 + k * 5 % 4);
  for (const x of [336, 426, 526, 614]) col(x);
  // cornija, bancada e relogio
  r(g, 328, 11, 304, 9, TRACO); r(g, 329, 11, 302, 8, p.l); r(g, 329, 11, 302, 1, p.h); r(g, 329, 17, 302, 2, LATAO); for (let x = 333; x < 628; x += 8) r(g, x, 14, 4, 3, p.d);
  r(g, 336, 100, 288, 1, TRACO); r(g, 336, 101, 288, 5, '#efe9df'); r(g, 336, 101, 288, 1, '#ffffff'); r(g, 336, 105, 288, 1, '#b3a99b'); r(g, 336, 106, 288, 14, p.d); for (let x = 340; x < 620; x += 28) { r(g, x, 108, 24, 10, p.m); r(g, x, 108, 24, 1, p.h); r(g, x + 10, 112, 4, 2, LATAO); }
  if (!uso.has('espresso_ouro')) por(g, guardar('espresso', () => peca(44, 34, q => espresso(q, ['#8b95a2', '#d5dde4', '#4e5763']))), 549, 67);
  por(g, moinho(), 530, 70); por(g, moinho(), 598, 70); vasoFlor(g, 440, 87, '#f0a07a');
  for (let i = 0; i < 6; i++) for (let k = 0; k < 2 + i % 3; k++) { r(g, 352 + i * 11, 98 - k * 3, 9, 3, '#fff8ea'); r(g, 352 + i * 11, 100 - k * 3, 9, 1, '#b9aa98'); }
}
export function relogio(g, cx, cy) { // marca a hora do computador
  const h = new Date(), m = h.getMinutes() / 60, ponta = (f, n, c) => { const a = f * 6.283 - 1.571; for (let i = 0; i <= n; i++) r(g, cx + Math.cos(a) * i - .5, cy + Math.sin(a) * i - .5, 1, 1, c); };
  por(g, guardar('relogio', () => peca(38, 42, q => { elipse(q, 19, 21, 19, 19, LATAO_D); elipse(q, 19, 20, 19, 19, LATAO); elipse(q, 19, 20, 16, 16, M.media.d); elipse(q, 19, 20, 14, 14, '#fff6dd'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; r(q, 18.5 + Math.cos(a) * 12, 19.5 + Math.sin(a) * 12, i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#4a2413'); } rr(q, 13, 0, 12, 4, LATAO_L, 1); r(q, 8, 7, 5, 1, LATAO_L); })), cx - 20, cy - 21);
  ponta((h.getHours() % 12 + m) / 12, 6, '#2a1420'); ponta(m, 10, '#2a1420'); ponta(h.getSeconds() / 60, 10, '#c23b46'); r(g, cx - 1, cy - 1, 2, 2, LATAO_D);
}
const pilastra = () => guardar('pilastra', () => peca(16, 104, g => { r(g, 2, 8, 12, 88, '#e6d6b2'); r(g, 2, 8, 2, 88, '#fff6dd'); r(g, 12, 8, 2, 88, '#b89f6c'); for (const x of [6, 9]) r(g, x, 14, 1, 76, '#c9b384'); rr(g, 0, 0, 16, 5, LATAO, 1); r(g, 1, 0, 14, 1, LATAO_L); r(g, 1, 5, 14, 3, LATAO_D); for (const x of [0, 12]) elipse(g, x + 2, 7, 3, 2, LATAO); r(g, 0, 96, 16, 8, '#cdb98c'); r(g, 0, 96, 16, 2, '#fff6dd'); }));

function rua(g, uso, amb) {
  const s = sorteador(77);
  const seco = ['#8b8a90', '#7f7e86', '#97959a', '#75747d'].map(c => mistura(c, '#3b4567', amb.noite ? .85 : amb.molhado ? .4 : 0));
  blocos(g, 0, RUA - 100, LARG, ALT - RUA + 100, 18, 10, seco, mistura('#4a474e', '#1b2138', amb.noite ? 1 : .3), 15);
  if (amb.nevado) { for (let i = 0; i < 150; i++) { const x = s() * LARG, y = RUA + 3 + s() * 46; if (Math.abs(x - 480) < 34 && s() > .25) continue; elipse(g, x, y, 10 + s() * 26, 2 + s() * 4 | 0, s() > .4 ? '#e9f0fb' : '#d2ddf0'); } }
  if (!amb.molhado) return;
  const neon = uso.has('letreiro');
  for (let i = 0; i < 26; i++) { // pocas com reflexo
    const x = s() * LARG, y = RUA + 8 + s() * 38, rx = 12 + s() * 26, ry = 3 + s() * 4 | 0; elipse(g, x, y, rx, ry, mistura('#232c4d', amb.ceu[0], .25)); elipse(g, x, y - 1, rx - 2, ry - 1, mistura('#31406b', amb.ceu[1], amb.noite ? 0 : .5));
    const c = Math.abs(x - 480) < 90 ? '#ffc65a' : neon && x > 560 && x < 760 ? (i % 2 ? '#ffc65a' : '#8fb8ff') : '#5f7bb0'; g.globalAlpha = .6; r(g, x - rx * .5, y - 1, rx * .8, 1, c); r(g, x - rx * .2, y + 1, rx * .5, 1, c); g.globalAlpha = 1;
  }
}
function muro(g, uso, amb) { // fachada de madeira pintada com vitrines acesas
  const p = uso.has('parede_synth') ? M.noite : uso.has('parede_tijolo') ? { k: '#2b0b12', d: '#4a1420', m: '#6b1f2b', l: '#87303b', h: '#c0605f' } : { k: '#2f2a28', d: '#4a433e', m: '#6d645b', l: '#8a8074', h: '#b8ad9e' };
  r(g, 0, FRENTE - 1, LARG, 1, TRACO); r(g, 0, FRENTE, LARG, 11, '#e0cfa6'); r(g, 0, FRENTE, LARG, 2, '#fff6dd'); r(g, 0, FRENTE + 7, LARG, 1, LATAO); for (let x = 2; x < LARG; x += 7) r(g, x, FRENTE + 8, 4, 3, '#b89f6c'); r(g, 0, FRENTE + 11, LARG, 1, TRACO);
  blocos(g, 0, FRENTE + 12, LARG, RUA - FRENTE - 12, 24, 10, [p.m, mistura(p.m, p.l, .4), mistura(p.m, p.d, .35)], p.k, 27); r(g, 0, FRENTE + 12, LARG, 1, p.h); r(g, 0, RUA - 7, LARG, 5, '#8d8478'); r(g, 0, RUA - 7, LARG, 1, '#c4b9a8'); r(g, 0, RUA - 2, LARG, 2, TRACO);
  const vidro = amb.claro && !amb.acesas ? ['#9ab4c4', '#dcecf2'] : ['#e09a3a', '#ffdf94'];
  for (const x of [14, 100, 186, 302, 700, 786, 872]) { const w = 74; // vitrines
    r(g, x - 3, FRENTE + 14, w + 6, 27, p.l); r(g, x - 3, FRENTE + 14, w + 6, 1, p.h); r(g, x - 1, FRENTE + 16, w + 2, 23, TRACO); r(g, x, FRENTE + 17, w, 21, vidro[0]); r(g, x, FRENTE + 17, w, 9, mistura(vidro[0], vidro[1], .55)); r(g, x + 3, FRENTE + 18, w - 20, 2, vidro[1]);
    for (let k = 0; k < 5; k++) r(g, x + 6 + k * 14, FRENTE + 25 + k % 2 * 2, 7, 13, mistura(vidro[0], '#4a2413', .55)); for (const k of [24, 49]) { r(g, x + k, FRENTE + 16, 2, 23, p.d); r(g, x + k, FRENTE + 16, 1, 23, LATAO_D); }
  }
  // porta: colunas pintadas com globos de luz
  r(g, 455, FRENTE - 1, 50, RUA - FRENTE + 1, '#3a1a12'); blocos(g, 456, FRENTE, 48, RUA - FRENTE, 12, 12, ['#efe2c4', '#2a2f38'], '#8a7a5e', 3, true);
  for (const x of [432, 504]) { r(g, x - 1, FRENTE - 9, 26, RUA - FRENTE + 13, TRACO); r(g, x, FRENTE - 8, 24, RUA - FRENTE + 11, p.m); r(g, x, FRENTE - 8, 2, RUA - FRENTE + 11, p.h); r(g, x + 5, FRENTE, 14, 40, p.d); r(g, x + 6, FRENTE + 1, 12, 38, p.l); r(g, x + 6, FRENTE + 1, 12, 1, LATAO); r(g, x + 6, FRENTE + 38, 12, 1, LATAO); r(g, x - 3, FRENTE - 12, 30, 5, TRACO); r(g, x - 2, FRENTE - 11, 28, 3, LATAO); r(g, x - 2, FRENTE - 11, 28, 1, LATAO_L);
    r(g, x + 9, FRENTE - 16, 6, 5, LATAO_D); elipse(g, x + 12, FRENTE - 22, 8, 8, TRACO); elipse(g, x + 12, FRENTE - 22, 7, 7, amb.acesas ? '#ffd27a' : '#cfdbe0'); elipse(g, x + 10, FRENTE - 24, 3, 3, '#ffffff'); }
  for (const [x, w, k] of [[10, 82, 1], [98, 78, 2], [184, 78, 5], [698, 78, 3], [784, 78, 4], [870, 84, 6]]) for (let i = 0; i < w; i += 15) por(g, guardar(`moita${k}${i}`, () => peca(26, 18, q => folhas(q, 13, 9, 12, 8, 24, k * 100 + i, k % 2 ? ['#d8344a', '#f0a07a'] : ['#f3e6c4', '#c77ad0']))), x + i - 6, RUA - 13 + (i * 7 % 3));
  por(g, cavalete(), 390, RUA - 22); for (const x of [278, 668]) por(g, poste(amb.acesas), x, RUA - 30);
  const placa = guardar(`placa${p.m}`, () => peca(100, 28, q => { rr(q, 0, 0, 100, 28, LATAO_D, 4); rr(q, 1, 1, 98, 26, LATAO, 4); rr(q, 3, 3, 94, 22, p.k, 3); rr(q, 4, 4, 92, 20, p.d, 3); palavra(q, 'HOGWARTS', 50 - larguraPalavra('HOGWARTS', 2) / 2, 8, LATAO_D, 2); palavra(q, 'HOGWARTS', 50 - larguraPalavra('HOGWARTS', 2) / 2, 7, '#ffd97a', 2); }));
  if (!neon(uso)) por(g, placa, 547, FRENTE + 12);
  if (amb.nevado) { // neve acumulada em cima de tudo
    const s = sorteador(41), monte = (x, y, w) => { for (let i = 0; i < w; i += 5) { const h = 2 + (s() * 3 | 0); r(g, x + i, y - h, Math.min(5, w - i), h + 1, '#f2f6ff'); r(g, x + i, y + 1, Math.min(5, w - i), 1, '#c5d2ea'); } };
    monte(0, FRENTE + 3, 429); monte(531, FRENTE + 3, LARG - 531); monte(431, FRENTE - 10, 26); monte(503, FRENTE - 10, 26); monte(550, FRENTE + 14, 94); for (const x of [282, 672]) monte(x, RUA - 28, 12);
    for (const [x, w] of [[14, 92], [128, 112], [706, 88], [818, 126]]) for (let i = 0; i < w; i += 12) elipse(g, x + 6 + i, RUA - 16 + i * 7 % 4, 8, 3, i % 24 ? '#f2f6ff' : '#dbe5f6');
  }
}
const neon = uso => uso.has('letreiro');

// ---------- porta da Sala Precisa: so cenario ----------
function portaSala(g) {
  const [a, b] = SALA, m = (a + b) / 2, arco = (n0, y0, cor) => { for (let j = 0; j < 120 - y0; j++) { const n = j < 24 ? Math.round(n0 * Math.sqrt(1 - ((24 - j) / 24) ** 2)) : n0; r(g, m - n, y0 + j, n * 2, 1, typeof cor === 'function' ? cor(j) : cor); } };
  arco(28, 45, TRACO); arco(27, 46, j => (j + 3) % 11 < 1 ? PEDRA.d : j % 22 < 11 ? PEDRA.m : PEDRA.l); arco(22, 51, TRACO); arco(21, 52, M.escura.m);
  for (let j = 6; j < 68; j++) for (let k = -20; k < 20; k++) if (j > 20 || Math.abs(k) < 21 * Math.sqrt(1 - ((24 - j) / 24) ** 2) - 1) { if ((k + 40) % 7 === 0) r(g, m + k, 52 + j, 1, 1, M.escura.k); else if ((k * 13 + j * 7) % 31 === 0) r(g, m + k, 52 + j, 1, 3, M.escura.l); }
  r(g, m, 53, 1, 67, TRACO); for (const y of [72, 104]) { r(g, m - 20, y, 40, 4, '#2a2630'); r(g, m - 20, y, 40, 1, '#6d687a'); for (let k = -18; k < 19; k += 6) r(g, m + k, y + 1, 2, 2, '#98a2b2'); }
  for (const s of [-1, 1]) { const x = m + s * 6; for (let i = 0; i < 20; i++) { const u = i / 20 * 6.283; r(g, x + Math.cos(u) * 4 - .5, 91 + Math.sin(u) * 4, 1, 1, LATAO_L); } r(g, x - 1, 85, 2, 3, LATAO); } // argolas
  elipse(g, m, 62, 6, 5, LATAO_D); elipse(g, m, 62, 5, 4, '#8fc8ff'); r(g, m - 2, 60, 2, 1, '#ffffff'); r(g, m - 20, 118, 40, 2, '#ffe9a8'); // olho magico e luz por baixo
  r(g, m - 25, 31, 50, 22, TRACO); r(g, m - 24, 32, 48, 20, LATAO_D); r(g, m - 23, 33, 46, 18, '#1d1826'); for (const [s, y] of [['SALA', 34], ['PRECISA', 43]]) palavra(g, s, Math.round(m - larguraPalavra(s) / 2), y, '#ffd97a');
}

// ---------- escada no salao ----------
function escada(g) {
  r(g, 639, 38, 50, 83, TRACO); madeira(g, 640, 39, 48, 81, M.media, 9, 81); r(g, 640, 39, 48, 1, M.media.h); for (const [folga, y0, cor] of [[2, 43, LATAO], [0, 45, '#1a0d0b']]) for (let j = 0; j < 120 - y0; j++) { const m = j < 18 ? Math.round(18 * Math.sqrt(1 - ((18 - j) / 18) ** 2)) : 18; r(g, 664 - m - folga, y0 + j, (m + folga) * 2, 1, cor); }
  for (let k = 0; k < 8; k++) { const y = 113 - k * 7, c = mistura(M.clara.m, '#1a0d0b', k * .1); r(g, 647 + k * .8, y, 34 - k * 1.6, 6, c); r(g, 647 + k * .8, y, 34 - k * 1.6, 1, mistura(c, '#ffe0a0', .4)); }
  r(g, 655, 27, 18, 11, TRACO); r(g, 656, 28, 16, 9, '#2f6f4a'); for (const [x, y, w] of [[663, 29, 2], [662, 30, 4], [661, 31, 6], [663, 32, 2], [663, 33, 2], [663, 34, 2]]) r(g, x, y, w, 1, '#eaf5d8');
}

const estilo = (tab, uso, padrao) => tab[Object.keys(tab).find(k => uso.has(k)) || padrao];
// Parede do fundo com cornija, colunas e o que estiver pendurado nela, ja curvada nos cantos.
export function paredeFundo(g, uso, colunas, d) {
  dobrar(g, LARG, PAREDE + 16, 0, curvaFundo, 1, q => {
    q.save(); q.beginPath(); q.rect(0, 0, LARG, PAREDE); q.clip(); estilo(PAREDES, uso, 'parede_creme')(q, LARG, PAREDE); q.restore();
    for (const x of colunas) por(q, pilastra(), x - 9, 15);
    d(q);
    r(q, 0, 0, LARG, 14, TRACO); r(q, 0, 0, LARG, 13, '#e6d6b2'); r(q, 0, 0, LARG, 2, '#fff6dd'); r(q, 0, 4, LARG, 2, LATAO); r(q, 0, 6, LARG, 1, LATAO_D); for (let x = 1; x < LARG; x += 8) { r(q, x, 8, 5, 4, '#fff6dd'); r(q, x, 11, 5, 1, '#b89f6c'); }
    for (const [y, h, a] of [[PAREDE, 4, .42], [PAREDE + 4, 5, .26], [PAREDE + 9, 6, .13]]) { q.globalAlpha = a; r(q, 0, y, LARG, h, '#12060a'); } q.globalAlpha = 1;
  });
}
export function pisoSala(g, uso) {
  g.save(); g.translate(0, 96); estilo(PISOS, uso, 'piso_madeira')(g, LARG, FRENTE - 76); g.restore();
}
function filete(g, m, curva, y0, sinal) { // marchetaria acompanhando a parede
  let antes = null;
  for (let x = m; x < LARG - m; x++) { const y = y0 + sinal * curva((x - m) / (LARG - 2 * m) * LARG); const a = antes ?? y; for (const [k, h, c] of [[0, 3, '#3a1a10'], [1, 1, '#e2b060'], [6, 1, '#4a2413']]) r(g, x, Math.min(y, a) + k * sinal, 1, h + Math.abs(y - a), c); antes = y; }
}
function brasao(g, cx, cy) { // emblema do castelo: quatro casas e um H no meio
  for (let y = -42; y < 42; y++) for (let x = -50; x < 50; x++) {
    const X = x + .5, Y = (y + .5) * 1.19, q = Math.hypot(X, Y); if (q > 50) continue; const casa = CASAS[Y < 0 ? (X < 0 ? 0 : 1) : X < 0 ? 3 : 2];
    let c = q > 48.5 ? '#3a1a10' : q > 46 ? LATAO : q > 39 ? ((Math.atan2(Y, X) + 3.15) * 6.4 | 0) % 2 ? '#3a332d' : '#cdbf9f' : q > 37 ? LATAO : Math.abs(X) < 1.2 || Math.abs(Y) < 1.4 ? LATAO : q > 34 ? casa[2] : casa[0]; if (q < 11) c = q > 9.4 ? LATAO : '#2a2234'; r(g, cx + x, cy + y, 1, 1, c);
  }
  for (const [k, x, y] of [[0, -26, -23], [1, 12, -23], [3, -26, 9], [2, 12, 9]]) emblema(g, k, cx + x, cy + y, 2); palavra(g, 'H', cx - 4, cy - 7, '#ffe09a', 2);
}
export function lateral(g, x, y, h) { r(g, x ? x - 1 : 9, y, 1, h, TRACO); madeira(g, x, y, 9, h, M.media, 3 + x, 60); r(g, x, y, 2, h, M.media.h); r(g, x + 6, y, 1, h, LATAO_D); }
export function fundo(uso, amb) {
  return tela(LARG, ALT, g => {
    pisoSala(g, uso);
    filete(g, 22, curvaFundo, PAREDE + 22, 1); filete(g, 22, curvaFrente, FRENTE - 12, -1); for (const x of [22, LARG - 23]) r(g, x, 176, 1, 226, '#e2b060'); brasao(g, 480, 454);
    r(g, 331, PAREDE, 298, 50, TRACO); madeira(g, 332, PAREDE, 296, 49, M.escura, 21, 12); // estrado do barista
    paredeFundo(g, uso, [102, 330, 630, 856], q => {
      for (const [x, y] of vidros(uso)) janela(q, x, y, amb);
      balcaoFundo(q, uso); portaSala(q); if (temEscada(uso)) escada(q);
      for (const [x, casa] of ESTANDARTES) if (!tapa(uso, 'salao', x + 17, 6)) estandarte(q, casa, x, 18);
      if (uso.has('toldos')) for (const [x, y] of vidros(uso)) { q.save(); q.translate(x - 6, y - 5); ENFEITES.toldos.d(q); q.restore(); }
      if (!uso.solto) for (const p of pecas(uso, 'salao', 'parede')) desenharPeca(q, p, 0); // soltas enquanto a pessoa arruma
    });
    for (const x of arandelas(uso)) por(g, arandela(), x - 6, 44 + curvaFundo(x));
    if (!uso.solto) for (const p of pecas(uso, 'salao', 'tapete')) desenharPeca(g, p, 0);
    for (const x of [0, LARG - 9]) lateral(g, x, 60, 400);
    g.save(); g.beginPath(); g.moveTo(0, ALT); for (let x = 0; x <= LARG; x += 2) g.lineTo(x, RUA - 6 - curvaFrente(Math.min(LARG - 1, x))); g.lineTo(LARG, ALT); g.clip(); rua(g, uso, amb); g.restore();
    dobrar(g, LARG, ALT - FRENTE + 36, FRENTE - 36, curvaFrente, -1, q => { q.translate(0, 36 - FRENTE); muro(q, uso, amb); });
  });
}
// Por cima de tudo, fora da sala: os cantos de cima somem no fundo da pagina.
export const cantos = () => guardar('cantos', () => tela(LARG, 60, g => { for (let x = 0; x < LARG; x++) { const h = curvaFundo(x); if (h) r(g, x, 0, 1, h, '#2a1a13'); } }));

const folhaPortao = () => guardar('portao', () => peca(23, 40, g => {
  const p = M.media; madeira(g, 0, 4, 23, 36, p, 12, 40); r(g, 6, 0, 17, 5, p.l); r(g, 3, 2, 20, 4, p.l); r(g, 3, 1, 18, 1, p.h); r(g, 0, 4, 2, 36, p.h);
  r(g, 5, 8, 14, 13, TRACO); r(g, 6, 9, 12, 11, '#e9a34a'); r(g, 7, 10, 5, 4, '#ffdf94'); r(g, 11, 8, 2, 13, p.d); r(g, 5, 26, 14, 9, p.d); r(g, 6, 27, 12, 7, p.m); r(g, 19, 22, 2, 4, '#e2bd5a');
}));
export function porta(g, aberta) {
  const f = folhaPortao(), y = FRENTE + 5;
  if (aberta) { por(g, f, 0, 0, 25, 42, 455, y, 9, 42); g.save(); g.translate(505, y); g.scale(-1, 1); por(g, f, 0, 0, 25, 42, 0, 0, 9, 42); g.restore(); }
  else { por(g, f, 455, y); g.save(); g.translate(505, y); g.scale(-1, 1); por(g, f, 0, 0); g.restore(); }
}

// Moveis com profundidade: { y, d(g,t) }. Avatares entram na mesma ordenacao.
export const estiloMesa = uso => Object.keys(MESAS).find(k => uso.has(k)) || 'mesa_carvalho';
export function enfeitar(l, p) { l.push({ y: p.y, uid: p.uid, d(g, t) { sombra(g, p.x, p.y - 1, ENFEITES[p.id].w + 6, 4); desenharPeca(g, p, t); } }); }
const halo = () => guardar('halo', () => tela(56, 56, g => { const h = g.createRadialGradient(28, 28, 1, 28, 28, 28); h.addColorStop(0, 'rgba(255,190,90,.5)'); h.addColorStop(.35, 'rgba(255,150,60,.18)'); h.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = h; g.fillRect(0, 0, 56, 56); }));
const chamas = []; // velas acesas no quadro atual; a luz delas entra depois da penumbra
function chama(g, x, y, t, k) { chamas.push([x, y, t, k]); }
export function acenderVelas(g, amb) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [x, y, t, k] of chamas) { const f = Math.sin(t / 90 + k * 5) * .5 + Math.sin(t / 37 + k) * .3 + Math.sin(t / 410 + k * 2) * .4, n = 44 + f * 7; g.globalAlpha = (amb.claro ? .4 : .85) + f * .12; por(g, halo(), x - n / 2, y - n / 2, n, n); }
  g.restore(); for (const [x, y, t, k] of chamas) { const d = Math.sin(t / 120 + k * 3) > .4 ? 1 : 0; r(g, x + d - 1, y - 3, 1, 1, '#fff6cf'); r(g, x - 1, y - 2, 2, 3, '#ffd65a'); r(g, x - 1, y, 2, 1, '#f58a27'); } chamas.length = 0;
}
function conjunto(g, p, t) { const l = []; camadas(l, p, 'salao'); l.sort((a, b) => a.y - b.y).forEach(c => c.d(g, t)); chamas.length = 0; } // na loja e na mao
export function mesasEm(l, uso, cena) { estiloVigente = estiloMesa(uso); for (const p of mesasDe(uso, cena)) camadas(l, p, cena); }
function camadas(l, p, cena) { // a mesa, os assentos e o que esta em cima, cada um na sua profundidade
  const est = estiloVigente, k = p.uid % 3, cx = p.x, por_ = (y, d) => l.push({ y, d, uid: p.uid });
  if (p.id === 'mesa_solo') {
    const topo = p.y - T; por_(topo - 1, g => por(g, cadeira(), cx - 15, topo - 33));
    por_(topo + 1, (g, t) => { sombra(g, cx, topo + 30, 60, 6); if (k === 1) chama(g, cx - 19, topo + 3, t, p.uid); por(g, mesaRed(est), cx - 28, topo - 6); if (est === 'mesa_gamer') led(g, cx - 14, topo + 21, 28, t); por(g, mimo(k), cx - 27, topo - 6); });
    return;
  }
  const topo = p.y - 2 * T, x = cx - 65, y = topo - 5, sofa = cena !== 'terraco';
  if (sofa) por_(topo - 1.5, g => { g.globalAlpha = .34; r(g, x - 12, y + 22, 156, 8, '#12060a'); g.globalAlpha = 1; por(g, banqueta(p.uid % 4), x - 18, y - 32); });
  por_(topo + 1, (g, t) => { g.globalAlpha = .34; r(g, x + 2, y + 50, 128, 16, '#12060a'); g.globalAlpha = 1; mesa(g, x, y, 130, 54, est, t); por(g, guardar('centro', () => peca(76, 18, q => { vela(q, 11, 4); quitute(q, 54, 5, 0); })), cx - 45, y + 12); chama(g, cx - 31, y + 19, t, p.uid); por(g, guardar('centro2', () => peca(16, 18, q => vasoFlor(q, 3, 2, '#f0a07a'))), cx + 16, y + 2); });
  for (const dx of [-48, 0, 48]) { if (!sofa) por_(topo - 1, g => por(g, cadeira(), cx + dx - 15, topo - 33)); por_(p.y + T - 1, g => { sombra(g, cx + dx, p.y + T - 1, 24, 4); por(g, banco(7), cx + dx - 12, p.y + T - 19); }); }
}
const mimo = k => guardar(`mimo${k}`, () => peca(16, 18, q => k === 0 ? vasoFlor(q, 3, 2, '#e0563f') : k === 1 ? vela(q, 5, 4) : quitute(q, 1, 6, 1)));
const velaNoAr = i => guardar(`flut${i}`, () => peca(4, [11, 14, 9][i], g => { const h = [11, 14, 9][i]; r(g, 0, 0, 4, h, '#f3e6c8'); r(g, 0, 0, 1, h, '#fffaf0'); r(g, 3, 0, 1, h, '#c9b48a'); r(g, 1, 0, 1, 4, '#ffffff'); r(g, 0, 2 + i, 1, 4, '#fffaf0'); }));
// Velas do teto encantado: [x, y, tamanho], flutuando devagar.
const VELAS = LUSTRES.flatMap(([x, y], k) => [[-62, 12], [-40, -14], [-20, 16], [0, -6], [22, 18], [42, -12], [64, 8]].map(([a, b], i) => [x + a, y + b, (i + k) % 3])).concat([[414, 236, 0], [452, 258, 2], [508, 262, 1], [548, 234, 2], [60, 250, 1], [900, 250, 0], [130, 402, 2], [402, 330, 1], [690, 392, 0], [838, 404, 2]]);
export function moveis(uso) {
  const l = [];
  mesasEm(l, uso, 'salao');
  for (const s of lugaresDe(vazio, 'salao')) l.push({ y: s.y - 1, d(g) { sombra(g, s.x, s.y - 1, 24, 4); por(g, banco(14), s.x - 12, s.y - 26); } });
  const balcao = guardar('balcao', () => peca(302, 100, g => { // meia-lua de mogno com tampo de marmore
    const p = M.media, s = sorteador(8), y = x => topoBalcao(x + 330) - 118;
    for (let x = 0; x < 301; x++) {
      const a = y(x), b = y(Math.max(0, x - 1)), c = y(Math.min(300, x + 1)), i = Math.min(a, b, c), n = Math.max(a, b, c) + 13, u = Math.round((x - 150) * (1 + ((x - 150) / 150) ** 4 * .5)), k = ((u % 25) + 25) % 25, borda = Math.abs(x - 150) > 137;
      r(g, x, n, 1, 33, p.d); if (k > 2) { r(g, x, n + 6, 1, 22, k === 3 ? p.h : k === 24 ? p.k : p.m); if (k > 5 && k < 22) { r(g, x, n + 9, 1, 16, k === 6 ? p.k : p.l); r(g, x, n + 9, 1, 1, p.k); r(g, x, n + 24, 1, 1, p.h); } }
      r(g, x, n, 1, 3, p.k); r(g, x, n + 3, 1, 1, LATAO); r(g, x, n + 30, 1, 3, p.k); r(g, x, n + 27, 1, 1, LATAO_D);
      r(g, x, borda ? 0 : i, 1, n - (borda ? 0 : i), '#efe9df'); r(g, x, n - 3, 1, 3, '#c3b9aa'); r(g, x, n - 4, 1, 1, '#ffffff'); if (!borda) r(g, x, i, 1, 1, '#ffffff');
    }
    for (let i = 0; i < 26; i++) { let x = 8 + s() * 280, q = y(Math.min(300, x | 0)) + 2 + s() * 6; for (let k = 0; k < 12; k++) { x += 1; q += s() - .5; if (x < 292) r(g, x, Math.max(y(x | 0) + 1, Math.min(y(x | 0) + 9, q)), 1, 1, '#cdc4ba'); } }
  }));
  const redoma = i => guardar(`redoma${i}`, () => peca(22, 24, g => { elipse(g, 11, 21, 11, 3, LATAO_D); elipse(g, 11, 20, 11, 3, '#fff8ea'); quitute(g, 5, 12, i); g.globalAlpha = .34; for (let j = 0; j < 16; j++) { const m = Math.round(9 * Math.sqrt(1 - ((15 - j) / 16) ** 2)); r(g, 11 - m, 4 + j, m * 2, 1, '#dff3f5'); } g.globalAlpha = 1; r(g, 5, 9, 1, 8, '#ffffff'); r(g, 6, 7, 1, 2, '#ffffff'); elipse(g, 11, 3, 2, 2, LATAO); }));
  l.push({ y: 189, d(g, t) {
    g.save(); g.globalAlpha = .36; for (let x = 330; x < 632; x += 2) r(g, x, topoBalcao(x) + 44, 2, 6, '#12060a'); g.restore();
    g.save(); g.translate(550, 68); if (uso.has('espresso_ouro')) ENFEITES.espresso_ouro.d(g, t); else vapor(g, t); g.restore();
    por(g, balcao, 329, 117); por(g, caixaReg(), 334, 116); [399, 453, 507, 561].forEach((x, i) => por(g, redoma(i % 3), x - 12, topoBalcao(x) - 15));
  } });
  l.push({ y: 121, d(g) { relogio(g, 480, 38); } });
  VELAS.forEach(([x, y, k], i) => l.push({ y: 5000 + i, d(g, t) { const Y = y + Math.round(Math.sin(t / 1500 + i * 1.7) * 3); por(g, velaNoAr(k), x - 3, Y); chama(g, x, Y - 1, t, i); } }));
  for (const p of pecas(uso, 'salao', 'chao')) if (!ehMesa(p)) enfeitar(l, p);
  if (uso.has('letreiro')) l.push({ y: FRENTE + 41, d(g, t) { g.save(); g.translate(552, FRENTE + 13); ENFEITES.letreiro.d(g, t); g.restore(); } });
  return l;
}

// ---------- luz ----------
export const luzDasMesas = (uso, cena) => mesasDe(uso, cena).map(p => p.id === 'mesa_grupo' ? [p.x - 22, p.y - 34, 122, '255,190,110', .64] : [p.x, p.y - 24, 76, '255,190,110', p.uid % 3 === 1 ? .6 : .46]);
// Mapa de luz multiplicado sobre a cena: penumbra com pocas quentes, em degraus.
function focos(uso, amb) {
  const f = arandelas(uso).map(x => [x, 60, 96, '255,190,110', .8]);
  f.push(...luzDasMesas(uso, 'salao'));
  for (const [x, y] of LUSTRES) f.push([x, y + 24, 150, '255,205,130', .8]);
  f.push([400, 120, 110, '255,205,140', .6], [480, 130, 120, '255,215,160', .7], [560, 120, 110, '255,205,140', .6], [480, 466, 110, '255,190,110', .5]);
  f.push([597, 530, 70, '255,200,120', .8], [480, 552, 84, '255,205,120', .95]); if (amb.acesas) for (const x of [51, 137, 223, 339, 737, 823, 909]) f.push([x, FRENTE + 34 - curvaFrente(x), 58, '255,190,100', .7]);
  if (amb.acesas) f.push([282, 534, 74, '255,200,120', .95], [678, 534, 74, '255,200,120', .95]);
  f.push([796, 92, 66, '255,205,130', .7]);
  f.push(...luzDasPecas(uso, 'salao'));
  if (uso.has('letreiro')) f.push([598, 540, 110, '255,200,100', .8], [598, 580, 90, '130,170,255', .5]);
  return f;
}
// Sol entrando pelas janelas e desenhando o vidro no chao
export function raios(g, vs, amb, k) {
  const cor = amb.claro ? '255,240,200' : '255,176,110', incl = amb.fase === 'amanhecer' ? 60 : amb.claro ? 22 : -60;
  for (const [x, y] of vs) for (const [a, b] of [[6, 33], [36, 62]]) {
    const h = g.createLinearGradient(0, y + 34, 0, 270); h.addColorStop(0, `rgba(${cor},${amb.sol * k * .25})`); h.addColorStop(.45, `rgba(${cor},${amb.sol * k * .75})`); h.addColorStop(1, `rgba(${cor},0)`);
    g.fillStyle = h; g.beginPath(); g.moveTo(x + a, y + 34); g.lineTo(x + b, y + 34); g.lineTo(x + b + incl + 14, 270); g.lineTo(x + a + incl - 6, 270); g.fill();
  }
}
export function luz(uso, amb) {
  const frio = uso.has('parede_synth') || uso.has('piso_neon');
  const baixo = x => FRENTE + 12 - curvaFrente(Math.max(0, Math.min(LARG - 1, x)));
  return mapaDeLuz(focos(uso, amb), amb, g => { r(g, 0, 0, LARG, ALT, frio ? mistura(amb.dentro, '#6a6cae', .5) : amb.dentro); for (let x = 0; x < LARG; x++) r(g, x, baixo(x), 1, ALT, amb.fora); }, baixo, (g, k) => raios(g, vidros(uso), amb, k));
}
export function mapaDeLuz(lista, amb, base, divisa, sol) {
  const pintar = (g, forca) => { for (const [x, y, raio, cor, a] of lista) { const h = g.createRadialGradient(x, y, 0, x, y, raio); for (let i = 0; i <= 8; i++) h.addColorStop(i / 8, `rgba(${cor},${a * forca * (1 - i / 8) ** 1.7})`); const fora = y > divisa(x), fim = fora ? ALT : 0; g.save(); g.beginPath(); g.moveTo(0, fim); for (let X = 0; X <= LARG; X += 4) g.lineTo(X, divisa(X)); g.lineTo(LARG, fim); g.clip(); g.fillStyle = h; g.fillRect(x - raio, y - raio, raio * 2, raio * 2); g.restore(); } };
  return {
    sombra: tela(LARG, ALT, g => { base(g); g.globalCompositeOperation = 'lighter'; pintar(g, amb.forca); if (amb.sol) sol(g, 1); }),
    brilho: tela(LARG, ALT, g => { g.globalCompositeOperation = 'lighter'; pintar(g, .21 * amb.forca); if (amb.sol) sol(g, .3); }),
  };
}
export function iluminar(g, mapa, t, k = 1) {
  g.save(); g.globalAlpha = k; g.globalCompositeOperation = 'multiply'; por(g, mapa.sombra, 0, 0);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = k * (.9 + Math.sin(t / 190) * .06 + Math.sin(t / 83) * .04); por(g, mapa.brilho, 0, 0); g.restore();
}

// Janela inteira atras de um movel largo nem e desenhada.
export const coberta = (uso, cena, x) => pecas(uso, cena, 'chao').some(p => !ehMesa(p) && p.y < 176 && ENFEITES[p.id].w > 68 && Math.abs(p.x - x - 34) < 14);
// Neon de fora e o tempo la fora: na rua e atras dos vidros.
export const vidros = uso => JANELAS.filter(([x]) => !coberta(uso, 'salao', x));
const VENTO = { chuva: -.2, tempestade: -.55 };
export function clima(g, uso, amb, t, calmo, vs = vidros(uso), rua = true) { // rua: so o salao mostra a calcada
  if (rua && uso.has('letreiro')) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5; g.translate(552, FRENTE + 13); ENFEITES.letreiro.d(g, t); g.restore(); // so o brilho: a placa fica atras de quem passa
    if (amb.molhado && t % 6100 < 5900) { g.save(); g.globalAlpha = .3; g.translate(552, RUA + 40); g.scale(1, -1); for (let j = 0; j < 28; j += 2) por(g, espelho(), 0, j, 92, 1, Math.sin(t / 260 + j) * 2, j, 92, 1); g.restore(); }
  }
  const toldo = rua && uso.has('toldos') ? 7 : 0, c = amb.clima;
  if (amb.molhado) for (const [x, y] of vs) for (let i = 0; i < 9; i++) { // gotas que param e escorrem no vidro
    const p = 5200 + i * 830, f = (t + i * 1973 + x * 31) % p / p, d = f < .55 ? f * .25 : .1375 + (f - .55) * 1.9, X = x + 8 + (i * 23 + x) % 52, Y = y + 8 + toldo + d * (24 - toldo); if (Math.abs(X - x - 34) < 3 || Y > y + 33 || tapa(uso, rua ? 'salao' : 'mezanino', X, 1, Y)) continue;
    g.fillStyle = 'rgba(205,225,255,.3)'; if (f > .55) g.fillRect(X, y + 8 + toldo + 3, 1, Math.max(0, Y - y - 11 - toldo)); g.fillStyle = 'rgba(225,240,255,.85)'; g.fillRect(X, Y | 0, 1, 2);
  }
  if (amb.sol > 0) { g.fillStyle = amb.claro ? 'rgba(255,248,215,.55)' : 'rgba(255,205,150,.55)'; const v = amb.fase === 'amanhecer' ? .4 : amb.claro ? .15 : -.4; // poeira dancando no sol
    for (const [x, y] of vs) for (let i = 0; i < 9; i++) { const Y = y + 52 + ((i * 31 + t * .006 * (1 + i % 3 * .3)) % 128), X = x + 34 + (Y - y - 34) * v + Math.sin(t / 1300 + i * 2 + x) * 20; if (Math.sin(t / 700 + i * 1.7) > -.3) g.fillRect(X | 0, Y | 0, 1, 1); } }
  if (amb.molhado) {
    const forte = c === 'tempestade', v = VENTO[c];
    g.fillStyle = forte ? 'rgba(185,210,255,.6)' : 'rgba(170,200,255,.5)';
    if (rua) for (let i = 0; i < (forte ? 190 : 90); i++) { const y = (t * (.16 + i % 5 * .03) * (forte ? 1.5 : 1) + i * 53) % 96; if (y > 32) { const x = ((i * 71.3 + y * v) % LARG + LARG) % LARG; const Y = Math.round(y) - curvaFrente(Math.round(x)); g.fillRect(Math.round(x), RUA - 48 + Y, 1, 4); g.fillRect(Math.round(x + (forte ? 1 : 0)), RUA - 51 + Y, 1, 3); } }
    if (rua) for (let i = 0; i < (forte ? 50 : 26); i++) { const f = (t / 420 + i * .37) % 1, x = i * 137 % LARG, y = RUA + 6 + i * 29 % 40; g.fillStyle = `rgba(190,215,255,${.5 - f * .5})`; g.fillRect(x - f * 5 | 0, y, 2, 1); g.fillRect(x + f * 5 | 0, y, 2, 1); }
    g.fillStyle = 'rgba(180,208,255,.5)';
    for (const [x, y] of vs) for (let i = 0; i < (forte ? 16 : 9); i++) { const f = (t / (forte ? 18 : 28) + i * 11) % 25, X = x + 8 + i * 13 % 52; if (Math.abs(X - x - 34) > 2) g.fillRect(X, y + 6 + toldo + f * (toldo ? .6 : 1) | 0, 1, 3); }
  } else if (amb.nevado) {
    g.fillStyle = '#f4f8ff';
    if (rua) for (let i = 0; i < 130; i++) { const y = (t * (.014 + i % 4 * .005) + i * 37) % 92, x = (i * 73.7 + Math.sin(t / 900 + i) * 7 + LARG) % LARG, k = i % 3 ? 1 : 2; g.fillRect(Math.round(x), RUA - 46 + Math.round(y) - curvaFrente(Math.max(0, Math.min(LARG - 1, Math.round(x)))), k, k); }
    for (const [x, y] of vs) for (let i = 0; i < 12; i++) { const f = (t / 95 + i * 7) % 26, X = x + 8 + (i * 17 + Math.sin(t / 700 + i) * 3) % 50; if (Math.abs(X - x - 34) > 2) g.fillRect(X | 0, y + 6 + toldo + f * (toldo ? .6 : 1) | 0, 1 + i % 2, 1 + i % 2); }
  } else if (c === 'neblina') {
    if (rua) for (let i = 0; i < 9; i++) { const w = 300 + i * 40, x = (i * 173 + t * (.006 + i % 3 * .003)) % (LARG + w) - w; const h = g.createLinearGradient(x, 0, x + w, 0); h.addColorStop(0, 'rgba(205,214,230,0)'); h.addColorStop(.5, `rgba(205,214,230,${amb.noite ? .17 : .27})`); h.addColorStop(1, 'rgba(205,214,230,0)'); g.fillStyle = h; g.fillRect(x, FRENTE + 16 + i * 9, w, 16 + i % 3 * 5); }
    g.fillStyle = `rgba(205,214,230,${amb.noite ? .22 : .4})`; for (const [x, y] of vs) { g.fillRect(x + 6, y + 20 + toldo / 2, 27, 14 - toldo / 2); g.fillRect(x + 36, y + 20 + toldo / 2, 26, 14 - toldo / 2); }
  } else if (!amb.noite && !toldo) { // nuvens passando
    g.save(); g.beginPath(); for (const [x, y] of vs) { g.rect(x + 6, y + 6, 27, 11); g.rect(x + 36, y + 6, 26, 11); } g.clip();
    for (let i = 0; i < 11; i++) { const x = (i * 97 + t * .004 * (1 + i % 3 * .4)) % (LARG + 40) - 40, y = 31 + i * 5 % 7; g.fillStyle = c === 'nublado' ? '#c3cbd6' : '#ffffff'; g.fillRect(x | 0, y, 26, 4); g.fillRect(x + 5 | 0, y - 3, 13, 3); }
    g.restore();
  }
  if (c === 'tempestade' && !calmo) { // clarao suave, sem piscar rapido
    const f = t % 11000, a = f < 90 ? f / 90 : f < 900 ? 1 - (f - 90) / 810 : 0;
    if (a > 0) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(150,175,255,${a * .3})`; if (rua) g.fillRect(0, FRENTE + 12, LARG, ALT - FRENTE - 12);
      for (const [x, y] of vs) { g.fillStyle = `rgba(170,190,255,${a * .5})`; g.fillRect(x + 6, y + 6 + toldo * 2, 56, 28 - toldo * 2); g.fillStyle = `rgba(130,150,230,${a * .1})`; g.fillRect(x - 24, 66, 116, 150); }
      g.restore();
      if (f < 420) { const n = Math.floor(t / 11000), v = vs, [jx, jy] = v[n % v.length], s = sorteador(n); let x = jx + 14 + s() * 10, y = jy + 6 + toldo * 2; g.fillStyle = '#f4f7ff'; while (y < jy + 24) { g.fillRect(x | 0, y, 1, 4); y += 3; x += s() * 7 - 3; } }
    }
  }
}
const copa = i => guardar(`copa${i % 4}`, () => peca(50, 21, g => { // gomos, varetas e barra recortada
  const [c, l, e] = [['#b8353a', '#e46a5e', '#7d2028'], ['#2f6f9a', '#62a8cc', '#1d4766'], ['#d09a2c', '#f2cd6a', '#93681a'], ['#4a7a4b', '#7fb06f', '#2d5033']][i % 4];
  r(g, 24, 0, 2, 4, '#d9d2c4');
  for (let j = 0; j < 15; j++) { const m = 25 * Math.sqrt(1 - ((14.5 - j) / 14.5) ** 2); for (let x = Math.round(25 - m); x < Math.round(25 + m); x++) { const u = (x + .5 - 25) / Math.max(1, m), n = Math.abs(u); r(g, x, 3 + j, 1, 1, Math.abs(n - .34) * m < .6 || Math.abs(n - .76) * m < .6 ? e : u < -.34 ? l : u < .34 ? mistura(c, l, .35) : u < .76 ? c : mistura(c, e, .6)); } }
  for (let x = 0; x < 50; x++) { const u = Math.abs((x + .5 - 25) / 25), a = u < .34 ? u / .34 / 2 + .5 : u < .76 ? (u - .34) / .42 : (u - .76) / .24, h = Math.round(2.4 * (1 - Math.sin(a * Math.PI))); r(g, x, 18, 1, h, e); }
}));
// O cabo sai do punho; a copa fica logo acima da cabeca ou do chapeu de cada um. x, y: canto do boneco.
export function guardaChuva(g, img, x, y, cor) {
  const [mx, my] = img.mao, eixo = img.width / 2, hx = x + mx, hy = y + my, cx = Math.round(x + eixo + (mx - eixo) * .6), borda = y + img.topo + 5;
  for (let Y = borda - 6; Y < hy + 6; Y++) { const X = Math.round(hx + (cx - hx) * Math.max(0, hy - Y) / (hy - borda + 6)); r(g, X - 1, Y, 3, 1, TRACO); r(g, X, Y, 1, 1, Y > hy ? '#a86a3a' : '#d9d2c4'); }
  const v = mx < eixo ? -1 : 1; r(g, hx - 1 + v, hy + 5, 4, 3, TRACO); r(g, hx + v, hy + 5, 2, 1, '#a86a3a'); // gancho
  por(g, img, mx - 4, my - 4, 8, 8, hx - 4, hy - 4, 8, 8); // os dedos fecham por cima do cabo
  por(g, copa(cor), cx - 26, borda - 19);
}
const espelho = () => guardar('espelho', () => tela(92, 28, g => ENFEITES.letreiro.d(g, 1000)));
