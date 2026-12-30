// Personagens desenhados por codigo: esqueleto articulado, volume em tres tons e contorno.
import { contornar, pronta, mistura } from './arte.js';
export const W = 56, H = 78, CHAO = 72, QUADRIL = 58; // pes em CHAO; quadril em QUADRIL
const CX = 28, OMBRO = 45, CAB = 33;

// Quadros por animacao e duracao de cada um, em ms.
export const ANIM = { parado: [6, 420], andar: [8, 85], digitar: [6, 130], pensar: [4, 650], acenar: [6, 130], beber: [8, 300], espreguicar: [8, 230], comemorar: [8, 95], dormir: [4, 800], servir: [8, 95], tocar: [6, 170], feitico: [8, 150], guarda: [8, 85], abrigo: [6, 420] }; // guarda e abrigo: andando e parado com guarda-chuva

// Casas: [cor principal, cor da listra]
export const CASAS = { grifinoria: ['#9c1c2c', '#e8b23a'], sonserina: ['#1f6b43', '#c3cdd2'], corvinal: ['#274b8f', '#c08a4a'], lufa: ['#e0b02c', '#2a2420'] };
const GRIF = CASAS.grifinoria, SONS = CASAS.sonserina, CORV = CASAS.corvinal, LUFA = CASAS.lufa, CAPA = '#2b2836';

// roupa 'uniforme': capa preta aberta, forro e gravata da casa. cachecol: listrado, por cima. varinha: na mao que fica solta.
export const LOOKS = {
  av_ana: { pele: '#f2c09a', cabelo: '#7a4526', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'volumoso', roupa: 'uniforme', casa: GRIF, larg: 14, varinha: true },
  av_leo: { pele: '#f2c6a0', cabelo: '#1d181c', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'arrepiado', roupa: 'uniforme', casa: GRIF, oculos: '#2a2420', cicatriz: true, larg: 14, varinha: true },
  av_bia: { pele: '#f6d8bc', cabelo: '#ecd9a0', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'longo', roupa: 'uniforme', casa: CORV, rosa: '#e0563f', larg: 14, varinha: true },
  av_rui: { pele: '#f6cda8', cabelo: '#d2602a', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'curto', roupa: 'uniforme', casa: GRIF, cachecol: true, larg: 15 },
  av_hacker: { pele: '#f4d8c4', cabelo: '#efe6c4', camisa: CAPA, calca: '#2c2a34', sub: '#6f7480', corte: 'curto', roupa: 'uniforme', casa: SONS, larg: 14, varinha: true },
  av_gato: { pele: '#dc8a3e', cabelo: '#a85a24', camisa: '#c97a34', calca: '#a85a24', sub: '#f7e3c4', cabeca: 'gato', roupa: 'barriga', casa: GRIF, cachecol: true },
  av_ninja: { pele: '#cfd4da', cabelo: '#1a1820', camisa: '#1f1c26', calca: '#17151c', sub: '#3a3646', cabeca: 'comensal', roupa: 'manto', luva: '#1a1820', varinha: true },
  av_robo: { pele: '#a9b2bd', cabelo: '#75808f', camisa: '#97a1ad', calca: '#66707e', sub: '#c9a24a', cabeca: 'armadura', roupa: 'couraca', larg: 17, luva: '#75808f' },
  av_astro: { pele: '#f6cda8', cabelo: '#c44e22', camisa: '#9c1c2c', calca: '#efe2c4', sub: '#e8b23a', corte: 'longo', roupa: 'quadribol', casa: GRIF, larg: 14, luvas: '#6b4028', goles: true },
  av_mago: { pele: '#f2c6a0', cabelo: '#ecebf2', camisa: '#5a4a94', calca: '#43366f', sub: '#e8c65a', corte: 'longo', roupa: 'manto', barbao: true, oculos: '#e8c65a', chapeu: 'mago', brilho: '#cfc2ff', varinha: true },
  av_fantasma: { pele: '#dfeaf6', cabelo: '#b9cbe2', camisa: '#dfeaf6', calca: '#c5d6ea', cabeca: 'fantasma', roupa: 'lencol', larg: 17, gola: '#f6fbff' },
  av_dino: { pele: '#8a3a2a', cabelo: '#e0a03a', camisa: '#8a3a2a', calca: '#6b2a20', sub: '#e6b87a', cabeca: 'dino', roupa: 'barriga', larg: 17, asas: '#5a1f1a' },
  av_raposa: { pele: '#a9d6f2', cabelo: '#7fb6dc', camisa: '#b9e0f6', calca: '#8fc4e6', sub: '#f0fbff', cabeca: 'gato', raposa: true, roupa: 'barriga', brilho: '#ffffff' },
  av_rei: { pele: '#e8b48c', cabelo: '#a8502a', camisa: '#a3243b', calca: '#5a1c22', sub: '#f0dca8', corte: 'curto', roupa: 'manto', barba: true, chapeu: 'coroa', larg: 17, brilho: '#f0c14a' },
  av_chef: { pele: '#f0c09a', cabelo: '#4a3020', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'topete', roupa: 'uniforme', casa: GRIF, cachecol: true, larg: 16 },
  av_pirata: { pele: '#d8a47c', cabelo: '#8f8a86', camisa: '#6e4a2c', calca: '#3a2f2a', sub: '#a8804a', corte: 'arrepiado', roupa: 'sobretudo', barba: true, olhoTonto: true, larg: 16 },
  av_detetive: { pele: '#f0c8a4', cabelo: '#9a6234', camisa: '#2f5a78', calca: '#4a3a30', sub: '#8a5a34', corte: 'cacheado', roupa: 'sobretudo', casa: LUFA, cachecol: true, varinha: true },
  av_vampira: { pele: '#efdfe0', cabelo: '#1f1a22', camisa: '#2a2030', calca: '#1a1620', sub: '#6b5a78', corte: 'volumoso', roupa: 'manto', larg: 14, varinha: true },
  av_viking: { pele: '#dba27c', cabelo: '#3a2a22', camisa: '#6b4c34', calca: '#4a3a30', sub: '#8f7048', corte: 'volumoso', roupa: 'pele', barbao: true, larg: 20 },
  av_alien: { pele: '#c9ab84', cabelo: '#a88a66', camisa: '#d9d0bc', calca: '#c9ab84', sub: '#8d9c3a', cabeca: 'elfo', roupa: 'fronha', larg: 11 },
  av_panda: { pele: '#efeae0', cabelo: '#2a2624', camisa: '#3a3532', calca: '#2a2624', sub: '#e0b02c', cabeca: 'panda', roupa: 'jaqueta', larg: 16, luva: '#2a2624', casa: LUFA, cachecol: true },
  av_sapo: { pele: '#7a4a28', cabelo: '#5a3218', camisa: '#7a4a28', calca: '#5a3218', sub: '#a8703e', cabeca: 'sapo', roupa: 'barriga', larg: 16 },
  av_cientista: { pele: '#f0c8a8', cabelo: '#4a4244', camisa: '#1f5a44', calca: '#163f30', sub: '#c9a24a', corte: 'coque', roupa: 'manto', oculos: '#c9a24a', chapeu: 'mago', larg: 14, varinha: true },
  av_punk: { pele: '#f4cdb0', cabelo: '#ef6aa8', camisa: '#4a3a5e', calca: '#46506a', sub: '#c9c2d8', corte: 'arrepiado', roupa: 'jaqueta', larg: 14, varinha: true },
  // visitas do castelo, conforme o nivel
  escritora: { pele: '#f3cfae', cabelo: '#e8cf7a', camisa: '#4f9a52', calca: '#2f6a3a', sub: '#d8f0c0', corte: 'cacheado', roupa: 'jaqueta', oculos: '#c2305a', larg: 14 },
  violinista: { pele: '#d8b08c', cabelo: '#8a7f78', camisa: '#5a4c40', calca: '#3a322c', sub: '#8f7a5c', corte: 'longo', roupa: 'sobretudo', bigode: true, larg: 14 },
  capitao: { pele: '#dba884', cabelo: '#2a2022', camisa: '#8a1c24', calca: '#4a2a24', sub: '#e6c878', corte: 'curto', roupa: 'pele', barba: true, larg: 18 },
  duquesa: { pele: '#f8dcc4', cabelo: '#f0e0a8', camisa: '#7fb0d8', calca: '#5a8ab8', sub: '#dceefa', corte: 'longo', roupa: 'manto', chapeu: 'mago', larg: 13 },
  inventor: { pele: '#efcfae', cabelo: '#e4e2e0', camisa: '#4a4458', calca: '#35303f', sub: '#c9a24a', corte: 'arrepiado', roupa: 'manto', larg: 13, varinha: true },
  cantora: { pele: '#8d5a3b', cabelo: '#2a1a1c', camisa: '#7a3a8c', calca: '#4f2460', sub: '#f0c95a', corte: 'cacheado', roupa: 'manto', chapeu: 'mago', larg: 16, brilho: '#ffe39a' },
  embaixador: { pele: '#efc09a', cabelo: '#a8a09a', camisa: '#3f5a4a', calca: '#2f3a36', sub: '#d8dcc8', corte: 'curto', roupa: 'capa', chapeu: 'cartola', larg: 17 },
  imperatriz: { pele: '#c9dcf0', cabelo: '#9ab4d2', camisa: '#a9c4e2', calca: '#8aa8cc', sub: '#eaf5ff', corte: 'longo', roupa: 'manto', chapeu: 'coroa', larg: 13, brilho: '#ffffff' },
  barista: { pele: '#ecd2b4', cabelo: '#17141a', camisa: '#25222c', calca: '#1a1820', sub: '#3a3644', corte: 'longo', roupa: 'manto', larg: 15 },
  garcom: { pele: '#c9ab84', cabelo: '#a88a66', camisa: '#efe6d2', calca: '#c9ab84', sub: '#c23b46', cabeca: 'elfo', roupa: 'fronha', larg: 11 },
  aluno0: { pele: '#8d5a3b', cabelo: '#2a1a1c', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'cacheado', roupa: 'uniforme', casa: GRIF, larg: 13 },
  aluno1: { pele: '#f3cfae', cabelo: '#5a3a24', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'curto', roupa: 'uniforme', casa: SONS, larg: 13 },
  aluno2: { pele: '#c98d62', cabelo: '#1f1518', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'tranca', roupa: 'uniforme', casa: CORV, larg: 13 },
  aluno3: { pele: '#f6d0b0', cabelo: '#d9a04a', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'longo', roupa: 'uniforme', casa: LUFA, larg: 13 },
  pianista: { pele: '#cfdff0', cabelo: '#a9c0da', camisa: '#b9cde4', calca: '#a9c0da', sub: '#eef6ff', corte: 'longo', roupa: 'manto', larg: 14 },
  rua0: { pele: '#e8b48c', cabelo: '#4a3020', camisa: '#4a4060', calca: '#363044', sub: '#b89a5a', corte: 'curto', roupa: 'manto', chapeu: 'mago' },
  rua1: { pele: '#c98d62', cabelo: '#2a1a1c', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'longo', roupa: 'uniforme', casa: CORV, cachecol: true, larg: 13 },
  rua2: { pele: '#8d5a3b', cabelo: '#1f1518', camisa: CAPA, calca: '#3a3844', sub: '#8d8f9c', corte: 'cacheado', roupa: 'uniforme', casa: SONS, cachecol: true },
  rua3: { pele: '#f3cfae', cabelo: '#cfc9d2', camisa: '#6b3a52', calca: '#4a2a3c', sub: '#d9b45c', corte: 'coque', roupa: 'manto', chapeu: 'mago', oculos: '#4a4038', larg: 14 },
};

// Nome curto de cada um, para a etiqueta no salao e o painel.
export const NOMES = { av_ana: 'Hermione', av_leo: 'Harry', av_bia: 'Luna', av_rui: 'Rony', av_hacker: 'Draco', av_punk: 'Tonks', av_gato: 'Bichento', av_cientista: 'McGonagall', av_chef: 'Neville', av_detetive: 'Newt', av_robo: 'Armadura', av_sapo: 'Sapo', av_ninja: 'Comensal', av_panda: 'Texugo', av_astro: 'Gina', av_pirata: 'Moody', av_mago: 'Dumbledore', av_viking: 'Hagrid', av_vampira: 'Belatriz', av_fantasma: 'Nick', av_alien: 'Dobby', av_dino: 'Dragão', av_raposa: 'Patrono', av_rei: 'Godrico', barista: 'Snape', garcom: 'Winky', pianista: 'Barão Sangrento' };

const cache = new Map();
// dir: baixo | cima | esq | dir   anim: chave de ANIM   q: quadro
export function sprite(id, dir = 'baixo', anim = 'parado', q = 0, sentado = false) {
  q %= ANIM[anim][0];
  const chave = `${id}|${dir}|${anim}|${q}|${sentado}`;
  let c = cache.get(chave);
  if (!c) {
    c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (dir === 'esq') { g.translate(W, 0); g.scale(-1, 1); }
    figura(g, LOOKS[id] || LOOKS.av_leo, dir === 'esq' ? 'dir' : dir, anim, q, sentado);
    g.setTransform(1, 0, 0, 1, 0, 0); contornar(g);
    const com = anim === 'guarda' || anim === 'abrigo'; let topo = 0;
    if (com) { const d = g.getImageData(0, 0, W, H).data; while (topo < H * W && !d[topo * 4 + 3]) topo++; topo = topo / W | 0; }
    c = pronta(c); if (com) { c.mao = [dir === 'esq' ? W - punho[0] : punho[0], punho[1]]; c.topo = topo; } // onde o cabo encaixa e ate onde vai o chapeu
    cache.set(chave, c);
  }
  return c;
}
export const quadroDe = (anim, ms) => (ms / ANIM[anim][1] | 0) % ANIM[anim][0];

// ---------- formas ----------
const esc = (c, f = .3) => mistura(c, '#1a0a1c', f), cla = (c, f = .25) => mistura(c, '#fff0cc', f);
const O = (cx, cy, rx, ry) => { const l = []; for (let j = 0; j < ry * 2; j++) { const m = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((j + .5 - ry) / ry) ** 2))); if (m) l.push([Math.round(cy - ry) + j, Math.round(cx) - m, m * 2]); } return l; };
const B = (x, y, w, h, k = 1) => { const l = []; for (let j = 0; j < h; j++) { const n = Math.min(j, h - 1 - j), i = n < k ? Math.round(k - Math.sqrt(k * k - (k - n - .5) ** 2)) : 0; l.push([y + j, x + i, w - 2 * i]); } return l; };
const Z = (y, h, x0, w0, x1, w1) => { const l = []; for (let j = 0; j < h; j++) { const f = h > 1 ? j / (h - 1) : 0; l.push([y + j, Math.round(x0 + (x1 - x0) * f), Math.round(w0 + (w1 - w0) * f)]); } return l; };

const TAU = Math.PI * 2, MAO = 0; let punho = [0, 0]; // mao direita do ultimo boneco desenhado
// Posicoes do corpo em cada quadro. maos: [x, y] a partir do centro; pes: [x, sobe].
function postura(anim, q, lado, sentado) {
  const f = q / ANIM[anim][0] * TAU, s = Math.sin(f), c = Math.cos(f);
  const p = { b: 0, cx: 0, cab: [0, 0], pes: lado ? [[-1, 0], [1, 0]] : [[-4, 0], [4, 0]], maos: lado ? [[0, 61], [1, 61]] : [[-10.5, 61], [10.5, 61]], olho: 'aberto', boca: 'reta' };
  if (anim === 'parado' || anim === 'abrigo') { p.b = q === 2 || q === 3 ? 1 : 0; if (q === 5) p.olho = 'fechado'; }
  if (anim === 'andar' || anim === 'servir' || anim === 'guarda') {
    p.b = -Math.round(Math.abs(c) * 1.4);
    if (lado) { p.pes = [[s * 7, Math.max(0, c) * 4], [-s * 7, Math.max(0, -c) * 4]]; p.maos = [[-s * 8 + 1, 59 - Math.abs(s) * 2], [s * 8 + 1, 59 - Math.abs(s) * 2]]; }
    else { p.pes = [[-4, Math.max(0, s) * 4], [4, Math.max(0, -s) * 4]]; p.maos = [[-10.5, 59 + s * 2], [10.5, 59 - s * 2]]; p.cx = Math.round(s * .8); }
    if (anim === 'servir') p.maos[1] = lado ? [9, 42] : [13, 40];
  }
  if (anim === 'guarda' || anim === 'abrigo') p.maos[1] = lado ? [13, 47] : [13.5, 47];
  if (anim === 'digitar') { const a = [0, 2, 0, 1, 2, 0][q], b = [2, 0, 1, 2, 0, 1][q]; p.maos = lado ? [[9, 54 - a], [11, 54 - b]] : [[-5, 55 - a], [5, 55 - b]]; p.cab = [0, q === 4 ? 1 : 0]; p.olho = 'baixo'; }
  if (anim === 'tocar') { p.maos = [[-7 + s * 4, 53 - (q & 1)], [7 + c * 3, 53 - (q + 1 & 1)]]; p.cx = Math.round(s); p.cab = [Math.round(s), 0]; }
  if (anim === 'feitico') { p.b = -Math.round(Math.abs(s)); p.maos = lado ? [[-3, 57], [13, 42 + s * 3]] : [[-10, 58], [12 + c * 2, 40 + s * 3]]; p.boca = q > 3 ? 'aberta' : 'reta'; }
  if (anim === 'pensar') { p.maos[1] = lado ? [7, 43] : [4, 43]; p.maos[0] = lado ? [5, 55] : [-4, 55]; p.olho = q === 3 ? 'fechado' : 'cima'; p.cab = [q > 1 ? 1 : 0, 0]; }
  if (anim === 'acenar') { p.maos[1] = lado ? [17, 41 + s * 2] : [15.5 + s * 2.2, 32.5 + Math.abs(s) * .8]; p.boca = 'aberta'; p.b = q & 1 ? 0 : -1; }
  if (anim === 'beber') { const alto = q > 2 && q < 7; p.maos[1] = lado ? [alto ? 9 : 10, alto ? 41 : 53] : [alto ? 3 : 7, alto ? 42 : 54]; p.xicara = true; p.olho = alto ? 'fechado' : 'aberto'; p.boca = 'riso'; }
  if (anim === 'espreguicar') { const k = [0, .5, 1, 1, 1, 1, .5, 0][q]; p.maos = lado ? [[-1 - 11 * k, 60 - 24 * k], [2 + 11 * k, 60 - 24 * k]] : [[-10 - k * 6, 60 - 27 * k], [10 + k * 6, 60 - 27 * k]]; p.b = -Math.round(k); p.olho = k > .4 ? 'fechado' : 'aberto'; p.boca = k > .9 ? 'aberta' : 'reta'; }
  if (anim === 'comemorar') { const k = Math.abs(s); p.b = -Math.round(k * 6); p.pulo = p.b; p.maos = lado ? [[-12, 37], [13, 36]] : [[-15.5 - (q & 1), 32], [15.5 + (q & 1), 32]]; p.olho = 'feliz'; p.boca = 'aberta'; }
  if (anim === 'dormir') { p.cab = [0, 4 + (q > 1 ? 1 : 0)]; p.olho = 'fechado'; p.maos = lado ? [[7, 55], [8, 55]] : [[-6, 55], [6, 55]]; p.boca = 'nada'; }
  if (sentado) p.pulo = 0;
  return p;
}

function figura(g, L, dir, anim, q, sentado) {
  const lado = dir === 'dir', costas = dir === 'cima', frente = !lado && !costas, P = postura(anim, q, lado, sentado);
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const V = (l, c, so = .26, lu = .2) => { // volume: luz em cima e a esquerda, sombra embaixo e a direita
    const a = esc(c, so), b = cla(c, lu), n = l.length;
    l.forEach(([y, x, w], i) => { if (w < 1) return; const k = w > 11 ? 3 : w > 5 ? 2 : w > 3 ? 1 : 0; px(x, y, w, 1, i >= n - 1 && n > 3 ? a : c); if (k) px(x + w - k, y, k, 1, a); if (w > 3 && i < n - 2) px(x + (i < 2 ? 1 : 0), y, i === 0 && w > 5 ? w - 3 : 1, 1, b); });
  };
  const membro = (x1, y1, x2, y2, w, c) => { const n = Math.max(1, Math.round(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)))), a = esc(c, .26), b = cla(c, .14); for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n - w / 2, y = y1 + (y2 - y1) * i / n - w / 2; px(x, y, w, w, c); px(x + w - 1, y, 1, w, a); if (w > 3) px(x, y, 1, w - 1, b); } };
  const junta = ([ax, ay], [bx, by], a, b, sinal) => { const dx = bx - ax, dy = by - ay, d = Math.max(.1, Math.min(a + b - .1, Math.hypot(dx, dy))), k = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k)), m = Math.hypot(dx, dy) || 1; return [ax + dx / m * k - dy / m * h * sinal, ay + dy / m * k + dx / m * h * sinal]; };

  const S = L.camisa, C = L.cabelo, U = L.sub || '#fff1dc', K = L.pele, larg = L.larg || 15, cx = CX + P.cx, b = P.b, hx = cx + P.cab[0], hy = CAB + b + P.cab[1];
  const manga = ['colete', 'suspensorio', 'garcom'].includes(L.roupa) || L.roupa !== 'pele' ? S : K, cabo = L.cabeca, tronco = ['colete', 'garcom'].includes(L.roupa) ? U : S;
  const sapato = L.luva ? esc(L.calca, .3) : ['dino', 'sapo', 'alien'].includes(cabo) ? esc(K, .2) : '#4a2c20';

  // ---------- atras do corpo ----------
  if (['capa', 'manto'].includes(L.roupa) && !costas) V(Z(OMBRO + b - 2, 22, cx - larg / 2 - (lado ? 5 : 3), larg + (lado ? 3 : 6), cx - larg / 2 - (lado ? 9 : 5), larg + (lado ? 4 : 10)), L.roupa === 'capa' ? '#241420' : esc(S, .22));
  if (cabo === 'gato' && !costas && !sentado) { const r = Math.round(Math.sin(q * 1.1) * 2), x = lado ? cx - 13 : cx + 9; if (L.raposa) { V(O(x + 1, 58 + b + r, 5, 8), K); V(O(x, 52 + b + r, 4, 4), U); } else { V(B(x, 50 + b + r, 4, 13, 2), K); px(x, 50 + b + r, 4, 3, C); } }
  if (cabo === 'dino' && lado) { V(Z(56 + b, 10, cx - 12, 8, cx - 20, 16), K); for (const i of [0, 1, 2]) V(B(cx - 9 - i * 2, 47 + b + i * 5, 4, 4, 1), C); }
  if (L.asas && !costas && !lado) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) V(B(s < 0 ? cx - 12 - i : cx + 10 + i, 44 + b - i + (i > 5 ? (i - 5) * 3 : 0), 3, 15 - i, 1), L.asas); // asas de couro abertas
  const cabeloAtras = () => { if (L.corte === 'longo') V(lado ? B(hx - 11, hy - 6, 11, 25, 4) : B(hx - 12, hy - 8, 24, 27, 6), esc(C, .16)); if (L.corte === 'tranca' && !costas) for (const x of lado ? [hx - 8] : [hx - 12, hx + 8]) for (let i = 0; i < 4; i++) V(O(x + 2, hy + 8 + i * 4, 3, 2), C); };
  if (!costas) cabeloAtras();

  // ---------- pernas ----------
  const alvo = i => [cx + P.pes[i][0], CHAO - 3 - P.pes[i][1] + (P.pulo || 0)];
  const perna = i => {
    const [fx, fy] = alvo(i), qx = cx + (lado ? 0 : i ? 4 : -4), qy = QUADRIL + b - 1, c = i === 0 && lado ? esc(L.calca, .2) : L.calca, [jx, jy] = junta([qx, qy], [fx, fy], 6, 6.5, lado ? -1 : 0);
    membro(qx, qy, jx, jy, 6, c); membro(jx, jy, fx, fy - 1, 5, c); V(B(Math.round(fx) - (lado ? 3 : 4), Math.round(fy), lado ? 9 : 7, 4, 2), sapato);
  };
  if (L.roupa === 'lencol') { const o = [0, 1, 2, 1][q & 3]; V(Z(QUADRIL + b - 4, 10, cx - 9, 18, cx - 10, 20), S); for (let i = 0; i < 4; i++) V(O(cx - 8 + i * 5 + (o === 1 ? 1 : 0), QUADRIL + b + 7 + (i + o) % 2, 3, 3), S); }
  else if (!sentado) { perna(0); perna(1); } else V(B(cx - larg / 2 | 0, QUADRIL + b - 4, larg, 6, 2), L.calca);

  // ---------- bracos ----------
  const ombro = i => lado ? [cx + (i ? 0 : 1), OMBRO + b + 2] : [cx + (i ? 1 : -1) * (larg / 2 + 1), OMBRO + b + 2];
  // Braco curto e macio: uma curva so, do ombro ao punho, sem cotovelo marcado nem esticar.
  const BRACO = 17, braco = i => {
    const s = ombro(i), alvo = [cx + P.maos[i][0], P.maos[i][1] + b], d0 = Math.hypot(alvo[0] - s[0], alvo[1] - s[1]) || 1, k = Math.min(1, BRACO / d0), M = [s[0] + (alvo[0] - s[0]) * k, s[1] + (alvo[1] - s[1]) * k], d = d0 * k;
    const fora = lado ? -1 : i ? 1 : -1, folga = Math.sqrt(Math.max(0, (BRACO / 2) ** 2 - (d / 2) ** 2)) * .4, ux = (M[0] - s[0]) / d, uy = (M[1] - s[1]) / d, sinal = (lado ? uy >= 0 ? -1 : 1 : (uy * fora >= 0 ? 1 : -1)) , C1 = [(s[0] + M[0]) / 2 + uy * folga * 2 * sinal, (s[1] + M[1]) / 2 - ux * folga * 2 * sinal];
    const c = i === 0 && lado ? esc(manga, .2) : manga, curta = L.roupa === 'suspensorio' || (L.roupa === 'camisa' && !cabo), pts = [];
    for (let n = 0; n <= 18; n++) { const v = n / 18, w = 1 - v; pts.push([w * w * s[0] + 2 * w * v * C1[0] + v * v * M[0], w * w * s[1] + 2 * w * v * C1[1] + v * v * M[1], v]); }
    const cor = v => L.luvas && v > .45 ? L.luvas : curta && v > .45 ? K : c, disco = (x, y, r, k) => { for (const [Y, X, W2] of O(x, y, r, r)) px(X, Y, W2, 1, k); }, dentro = lado ? 1 : -fora;
    for (const [x, y, v] of pts) disco(x + dentro, y + (v > .9 ? 0 : .4), 3, esc(cor(v), .36)); // contorno do lado do corpo
    for (const [x, y, v] of pts) disco(x, y, v < .5 ? 3 : 2.5, esc(cor(v), .2));
    for (const [x, y, v] of pts) disco(x - .7, y - .4, v < .5 ? 2.3 : 1.9, cor(v));
    for (const [x, y, v] of pts) if (v > .12 && v < .8) px(x - 1.6, y - .8, 1, 1, cla(cor(v), .2));
    if (!curta && L.roupa !== 'lencol') for (const [x, y, v] of pts) if (v > .8 && v < .9) disco(x, y, 2.6, cla(L.luvas || c, .24)); // punho
    if (i === 1) punho = [Math.round(M[0]), Math.round(M[1])];
    const m = L.luvas || L.luva || K, aberta = P.maos[i][1] < 38 && !P.xicara;
    if (aberta) { V(B(Math.round(M[0]) - 3, Math.round(M[1]) - 4, 6, 6, 2), m, .16, .2); for (const x of [-2, 0, 2]) px(M[0] + x - .5, M[1] - 6 + (x ? 1 : 0), 1, 2, m); px(M[0] + (lado ? -4 : -fora * 3 - (fora > 0 ? 1 : 0)), M[1] - 2, 1, 2, m); } // palma e dedos
    else V(O(M[0], M[1], 3, 3), m, .18, .2);
    const taca = (x, y) => { px(x, y, 6, 2, '#fff8ea'); px(x, y + 2, 5, 5, '#d98a2c'); px(x, y + 2, 1, 5, '#f7c56a'); px(x + 5, y + 3, 2, 1, '#8a5a2c'); px(x + 6, y + 4, 1, 2, '#8a5a2c'); px(x + 5, y + 5, 1, 1, '#8a5a2c'); px(x, y + 6, 5, 1, '#8a5a2c'); };
    if (i === 1 && P.xicara && !costas) taca(M[0] - 1, M[1] - 8);
    if (i === 1 && anim === 'servir') { px(M[0] - 9, M[1] - 4, 19, 2, '#dfe6ea'); px(M[0] - 9, M[1] - 3, 19, 1, '#8b95a2'); taca(M[0] - 7, M[1] - 11); taca(M[0] + 2, M[1] - 11); }
  };
  const varinha = () => { // sai da mao direita; a ponta brilha
    if (!L.varinha && anim !== 'feitico' || costas || !['acenar', 'pensar', 'comemorar', 'feitico'].includes(anim)) return;
    const [x, y] = punho, dx = lado ? .7 : .55; for (let i = 0; i < 11; i++) px(x + i * dx, y - 1 - i, i < 3 ? 2 : 1, 1, i < 3 ? '#5e3216' : '#a8703e');
    const X = x + 11 * dx, Y = y - 13, k = q & 1; px(X, Y, 1, 1, '#ffffff'); px(X - 1 - k, Y, 1, 1, '#ffe9a0'); px(X + 1 + k, Y, 1, 1, '#ffe9a0'); px(X, Y - 1 - k, 1, 1, '#ffe9a0'); px(X, Y + 1 + k, 1, 1, '#ffe9a0');
  };
  const alta = i => P.maos[i][1] < 48 && !costas || P.maos[i][1] < 38;
  if (lado) braco(0); else if (costas) for (const i of [0, 1]) if (!alta(i)) braco(i);

  // ---------- tronco ----------
  const tx = cx - (larg >> 1), ty = OMBRO + b - 2, w = lado ? Math.round(larg * .82) : larg, x0 = lado ? cx - (w >> 1) : tx;
  if (!cabo || cabo === 'gato' || cabo === 'panda') V(B(cx - 3, ty - 3, 6, 5, 1), esc(K, .18));
  if (L.roupa === 'fronha') V(Z(ty, sentado ? 14 : 17, x0, w, x0 - 1, w + 2), S);
  else if (['sobretudo', 'manto', 'uniforme', 'quadribol'].includes(L.roupa)) V(Z(ty, sentado ? 16 : 21, x0, w, x0 - 2, w + 4), S);
  else V([...B(x0, ty, w, 5, 3).slice(0, 4), ...Z(ty + 4, 13, x0, w, x0 + 1, w - 2)], tronco);
  if (L.brilho) for (let j = 2; j < (sentado ? 13 : 19); j++) for (let i = 1; i < w - 1; i++) if ((i * 7 + j * 5 + q * 3) % 29 === 0) px(x0 + i, ty + j, 1, 1, L.brilho); // estrelas bordadas
  const meio = x0 + (w >> 1);
  if (frente) {
    if (L.roupa === 'uniforme') { const [p, d] = L.casa, h = sentado ? 15 : 20; // sueter, camisa branca, gravata listrada, forro da casa e brasao
      px(cx - 3, ty, 6, h - 4, U); px(cx - 3, ty + h - 4, 6, 4, L.calca); for (let j = 0; j < 5; j++) px(cx - 3 + (j >> 1), ty + j, 6 - (j >> 1) * 2, 1, '#f6f2ea'); for (let j = 1; j < 11; j++) px(cx - 1, ty + j, 2, 1, j % 3 === 2 ? d : p);
      px(cx - 5, ty, 2, h, p); px(cx + 3, ty, 2, h, p); px(cx - 5, ty + 1, 1, h - 1, esc(p, .3)); px(cx + 5, ty + 5, 2, 3, p); px(cx + 5, ty + 5, 1, 1, d); px(cx + 6, ty + 7, 1, 1, d); }
    if (L.roupa === 'quadribol') { px(cx - 3, ty, 6, 5, U); px(cx - 1, ty + 1, 2, 3, '#f6f2ea'); px(x0, ty + 11, w, 2, U); px(cx + 2, ty + 5, 4, 4, U); px(cx + 3, ty + 6, 2, 2, S); }
    if (L.roupa === 'couraca') { px(cx, ty + 1, 1, 14, esc(S, .35)); V(B(cx - 7, ty + 1, 14, 9, 3), cla(S, .22), .3, .5); px(cx, ty + 2, 1, 7, esc(S, .25)); px(x0, ty + 11, w, 2, U); for (const x of [-6, -2, 2]) px(cx + x, ty + 13, 3, 3, esc(S, .18)); }
    if (L.roupa === 'fronha') { px(cx - 3, ty, 6, 1, K); px(cx - 2, ty + 1, 4, 1, K); px(x0, ty + 10, w, 1, U); px(cx - 2, ty + 5, 4, 3, U); px(cx - 1, ty + 6, 2, 1, cla(U, .5)); }
    if (L.roupa === 'jaqueta') { px(cx - 3, ty, 6, 17, U); px(cx + 1, ty + 1, 2, 16, esc(U, .14)); for (const [x, k] of [[cx - 6, 1], [cx + 3, -1]]) for (let j = 0; j < 7; j++) px(x + (k > 0 ? 0 : Math.max(0, j - 4)), ty + j, 3 + (j < 4 ? 1 : 0), 1, cla(S, .16)); px(cx - 4, ty + 7, 1, 9, esc(S, .4)); px(cx + 3, ty + 7, 1, 9, esc(S, .4)); }
    if (L.roupa === 'cachecol') { V(B(cx - 7, ty - 2, 14, 5, 2), U); V(B(cx + 1, ty + 2, 4, 9, 1), U); px(cx + 1, ty + 9, 4, 1, esc(U, .3)); }
    if (L.roupa === 'suspensorio') { for (const x of [cx - 5, cx + 3]) { px(x, ty, 2, 15, U); px(x, ty + 11, 2, 2, '#e9c46a'); } px(cx, ty + 4, 1, 1, esc(S, .4)); px(cx, ty + 8, 1, 1, esc(S, .4)); }
    if (L.roupa === 'camisa') { px(cx - 4, ty, 3, 3, cla(S, .4)); px(cx + 1, ty, 3, 3, cla(S, .4)); for (const j of [4, 8, 12]) px(cx, ty + j, 1, 1, cla(S, .6)); }
    if (L.roupa === 'colete') { px(cx - 3, ty, 6, 17, S); for (const j of [2, 5, 8]) { px(cx - 2, ty + j, 1, 1, '#8a6a42'); px(cx + 1, ty + j, 1, 1, '#8a6a42'); } px(x0, ty + 13, w, 3, '#d9a441'); px(cx - 2, ty + 13, 4, 3, '#fff0a8'); }
    if (L.roupa === 'garcom') { px(cx - 3, ty, 6, 8, S); px(cx - 3, ty, 6, 2, '#1a0d0b'); px(cx - 1, ty, 2, 2, '#c23b46'); px(cx - 5, ty + 2, 1, 8, cla(U, .2)); px(cx + 4, ty + 2, 1, 8, cla(U, .2)); }
    if (L.roupa === 'capuz') { px(cx - 4, ty + 1, 1, 6, '#d5dbe6'); px(cx + 3, ty + 1, 1, 5, '#d5dbe6'); V(B(cx - 5, ty + 9, 10, 5, 1), cla(S, .1)); px(cx - 2, ty + 5, 4, 2, L.fone); }
    if (L.roupa === 'faixa') { for (let j = 0; j < 8; j++) px(cx - 4 + j * .5, ty + j, 2, 1, cla(S, .3)); px(x0, ty + 12, w, 3, U); px(cx + 2, ty + 12, 3, 7, esc(U, .15)); }
    if (L.roupa === 'painel') { V(B(cx - 5, ty + 4, 10, 8, 1), U, .1, .1); const p = q % 3; px(cx - 3, ty + 6 + p % 2, 1, 4 - p % 2, '#6ff4ff'); px(cx - 1, ty + 7, 1, 3, '#ffd65a'); px(cx + 1, ty + 6 + (p === 1), 1, 4, '#ff6f7c'); px(cx + 3, ty + 8, 1, 2, '#8ff0a0'); }
    if (L.roupa === 'traje') { V(B(cx - 5, ty + 4, 10, 7, 1), esc(S, .16)); px(cx - 3, ty + 6, 3, 3, U); px(cx + 1, ty + 6, 3, 3, '#4fd0f0'); px(x0, ty + 14, w, 1, esc(S, .35)); }
    if (L.roupa === 'manto') { if (L.chapeu === 'coroa') { px(cx - 1, ty + 4, 2, 15, U); px(cx, ty + 4, 1, 15, esc(U, .25)); V(B(cx - 9, ty - 2, 18, 5, 2), U); for (const x of [-6, -1, 4]) px(cx + x, ty, 1, 2, '#2a1420'); } else { px(cx, ty + 3, 1, sentado ? 12 : 17, esc(S, .45)); for (let j = 0; j < 4; j++) { px(cx - 5 + j, ty + j, 2, 1, U); px(cx + 3 - j, ty + j, 2, 1, U); } px(cx - 1, ty + 3, 2, 2, U); px(x0 - 1, ty + (sentado ? 15 : 20), w + 2, 1, U); } } // gola em V, fecho e barra
    if (L.roupa === 'barriga') { V(O(cx, ty + 10, 6, 8), U); for (const j of [6, 10, 14]) px(cx - 4, ty + j, 8, 1, esc(U, .16)); }
    if (L.roupa === 'dolma') { for (const j of [3, 7, 11]) for (const x of [-3, 2]) px(cx + x, ty + j, 1, 1, '#4a4f5c'); V(B(cx - 5, ty - 2, 10, 4, 1), U); }
    if (L.roupa === 'sobretudo') { px(cx - 2, ty, 4, 8, L.oculos ? U : '#f0e6d2'); if (!L.oculos) px(cx - 1, ty + 1, 2, 6, '#7a2430'); px(cx, ty + 8, 1, 13, esc(S, .3)); for (const x of [cx - 5, cx + 2]) for (let j = 0; j < 6; j++) px(x, ty + j, 3, 1, cla(S, .2)); if (!L.oculos) { px(x0 - 1, ty + 12, w + 2, 2, U); px(cx - 1, ty + 12, 3, 2, '#e9c46a'); } else px(cx + 3, ty + 9, 3, 3, U); }
    if (L.roupa === 'capa') { for (let j = 0; j < 8; j++) px(cx - 3 + (j >> 2), ty + j, 6 - (j >> 1), 1, '#f0e6ee'); px(cx - 1, ty + 1, 2, 3, U); for (const [x, k] of [[cx - 9, 1], [cx + 5, -1]]) for (let j = 0; j < 9; j++) px(x + (k > 0 ? 0 : j >> 1), ty - 4 + j, 4 - (j >> 1), 1, U); }
    if (L.roupa === 'pele') { for (let i = 0; i < 6; i++) V(O(cx - 8 + i * 3.2, ty + 1 + i % 2, 3, 3), U); px(x0, ty + 12, w, 3, '#3a2418'); px(cx - 2, ty + 12, 4, 3, '#d9a441'); }
  } else if (costas) {
    if (L.roupa === 'uniforme' || L.roupa === 'quadribol') { const c = L.casa[0]; px(cx - 5, ty, 10, 3, c); for (let j = 0; j < 5; j++) px(cx - 4 + j, ty + 3 + j, 8 - j * 2, 1, c); if (L.roupa === 'quadribol') { px(cx - 2, ty + 9, 4, 1, U); px(cx + 1, ty + 10, 1, 5, U); } } // capuz caido, com o forro
    if (L.roupa === 'suspensorio') for (let j = 0; j < 15; j++) { px(cx - 5 + j * .3, ty + j, 2, 1, U); px(cx + 4 - j * .3, ty + j, 2, 1, U); }
    if (['capa', 'manto'].includes(L.roupa)) V(Z(ty - 1, sentado ? 19 : 24, cx - larg / 2 - 1, larg + 2, cx - larg / 2 - 5, larg + 10), L.roupa === 'capa' ? '#241420' : esc(S, .1));
    if (L.roupa === 'cachecol') V(B(cx - 7, ty - 2, 14, 5, 2), U);
    if (L.roupa === 'traje') { V(B(cx - 6, ty + 1, 12, 14, 2), '#98a6b8'); px(cx - 4, ty + 4, 3, 6, '#c6d1de'); px(cx + 1, ty + 4, 3, 6, '#6f7f94'); }
    if (L.roupa === 'faixa' || L.roupa === 'colete') px(x0, ty + 12, w, 3, L.roupa === 'faixa' ? U : '#d9a441');
    if (L.roupa === 'pele') for (let i = 0; i < 6; i++) V(O(cx - 8 + i * 3.2, ty + 1 + i % 2, 3, 3), U);
    if (cabo === 'dino') for (let i = 0; i < 4; i++) V(Z(ty - 2 + i * 5, 4, cx, 1, cx - 2, 5), C);
    if (cabo === 'gato' && !sentado) { if (L.raposa) { V(O(cx, 60 + b, 5, 9), K); V(O(cx, 67 + b, 4, 4), U); } else V(B(cx - 2, 52 + b, 4, 14, 2), C); }
    if (L.roupa === 'garcom') px(cx - 1, ty + 9, 3, 2, '#e9c46a');
  } else {
    if (['jaqueta', 'sobretudo', 'colete', 'garcom'].includes(L.roupa)) px(x0 + w - 3, ty + 1, 3, 15, L.roupa === 'jaqueta' ? U : L.roupa === 'sobretudo' ? cla(S, .2) : S);
    if (L.roupa === 'cachecol') { V(B(cx - 6, ty - 2, 12, 5, 2), U); V(B(cx - 9, ty + 1, 4, 9, 1), U); }
    if (L.roupa === 'uniforme') { px(x0 + w - 3, ty + 1, 3, sentado ? 13 : 18, U); px(x0 + w - 4, ty, 1, sentado ? 14 : 20, L.casa[0]); px(x0 + w - 2, ty + 1, 1, 9, L.casa[0]); }
    if (L.roupa === 'suspensorio') px(meio + 1, ty, 2, 15, U);
    if (L.roupa === 'traje') V(B(x0 - 6, ty + 1, 7, 14, 2), '#98a6b8');
    if (['faixa', 'colete', 'pele'].includes(L.roupa)) px(x0, ty + 12, w, 3, L.roupa === 'faixa' ? U : '#d9a441');
    if (L.roupa === 'pele') for (let i = 0; i < 4; i++) V(O(cx - 5 + i * 3.2, ty + 1 + i % 2, 3, 3), U);
    if (L.roupa === 'barriga') V(B(x0 + w - 4, ty + 3, 4, 13, 2), U);
  }
  if (L.avental && !costas) { V(Z(ty + 10, sentado ? 6 : 13, x0 + (lado ? 3 : 1), w - (lado ? 3 : 2), x0 + (lado ? 3 : 0), w - (lado ? 2 : 0)), L.avental); px(x0, ty + 10, w, 1, esc(L.avental, .25)); }
  if (!costas && !lado) for (const i of [0, 1]) if (!alta(i)) braco(i);

  if (L.gola && frente) for (let i = 0; i < 6; i++) V(O(cx - 9 + i * 3.6, ty + 1 + i % 2, 3, 2), L.gola); // rufo do fantasma
  if (L.cachecol) { // listras da casa
    const [p, d] = L.casa, n = lado ? 12 : 16, x = cx - (n >> 1); V(B(x, ty - 2, n, 5, 2), p); for (let i = 2; i < n - 1; i += 4) px(x + i, ty - 1, 2, 3, d);
    if (!costas) { const a = lado ? cx + 1 : cx + 2; V(B(a, ty + 2, 5, 12, 1), p); for (const j of [4, 8]) px(a, ty + 2 + j, 5, 2, d); px(a, ty + 14, 1, 1, d); px(a + 2, ty + 14, 1, 1, d); px(a + 4, ty + 14, 1, 1, d); }
  }

  cabeca();
  if (lado) braco(1); else for (const i of [0, 1]) if (alta(i)) braco(i);
  varinha();

  // ---------- cabeca ----------
  function olhos(cor = '#2a1420', y = hy + 1, abre = 5) {
    const um = x => { if (P.olho === 'fechado') px(x - 1, y + 2, 4, 1, cor); else if (P.olho === 'feliz') { px(x - 1, y + 2, 1, 1, cor); px(x, y + 1, 2, 1, cor); px(x + 2, y + 2, 1, 1, cor); } else { const d = P.olho === 'cima' ? -1 : P.olho === 'baixo' ? 1 : 0; px(x - 1, y - 1, 4, 5, '#fffaf0'); px(x, y + d, 3, 4, cor); px(x, y + d, 1, 2, '#ffffff'); px(x - 1, y - 2, 4, 1, esc(K, .55)); } };
    if (lado) um(hx + 5); else { um(hx - abre - 1); um(hx + abre - 2); }
  }
  function boca(y = hy + 7, x = lado ? hx + 6 : hx - 2) { const c = esc(K, .5); if (P.boca === 'reta') px(x, y, lado ? 3 : 4, 1, c); else if (P.boca === 'riso') { px(x, y, 4, 1, c); px(x - 1, y - 1, 1, 1, c); if (!lado) px(x + 4, y - 1, 1, 1, c); } else if (P.boca === 'aberta') { px(x, y - 1, 4, 3, '#7a2430'); px(x, y - 1, 4, 1, '#fff8ea'); } }
  function cabeca() {
    if (cabo) return bicho();
    // rosto
    V(B(hx - (lado ? 9 : 10), hy - 9, lado ? 18 : 20, 20, 6), K, .16, .22);
    if (!costas) {
      if (lado) { px(hx + 9, hy + 3, 2, 3, K); px(hx + 9, hy + 5, 2, 1, esc(K, .2)); V(B(hx - 4, hy + 1, 4, 5, 1), esc(K, .1)); }
      else { for (const x of [hx - 12, hx + 9]) V(B(x, hy + 1, 3, 5, 1), K); px(hx - 1, hy + 4, 2, 1, esc(K, .22)); }
      olhos(L.olho); const rosa = mistura(K, '#e0505a', .3); if (lado) px(hx + 3, hy + 5, 3, 2, rosa); else { px(hx - 9, hy + 5, 3, 2, rosa); px(hx + 6, hy + 5, 3, 2, rosa); }
      if (L.barba) { V(lado ? B(hx - 2, hy + 4, 11, 8, 3) : [...B(hx - 10, hy + 4, 20, 8, 5)], C); if (!lado) V(B(hx - 5, hy + 1, 10, 5, 2), K, .1, .05); px(lado ? hx + 4 : hx - 4, hy + 5, lado ? 6 : 8, 2, esc(C, .12)); if (!lado) olhos(L.olho); }
      if (L.barbao) { V(lado ? Z(hy + 4, 17, hx - 3, 13, hx + 2, 5) : Z(hy + 4, 18, hx - 10, 20, hx - 3, 6), C); px(lado ? hx + 3 : hx - 5, hy + 5, lado ? 7 : 10, 2, cla(C, .25)); for (const x of lado ? [2] : [-4, 1]) px(hx + x, hy + 9, 1, 8, esc(C, .2)); }
      boca();
      if (L.bigode) { const y = hy + 5; px(lado ? hx + 4 : hx - 5, y, lado ? 6 : 10, 2, C); if (!lado) { px(hx - 6, y - 1, 2, 2, C); px(hx + 4, y - 1, 2, 2, C); } }
      if (L.oculos) { const y = hy - 1, aro = x => { px(x, y - 1, 7, 1, L.oculos); px(x, y + 5, 7, 1, L.oculos); px(x, y, 1, 5, L.oculos); px(x + 6, y, 1, 5, L.oculos); g.globalAlpha = .28; px(x + 1, y, 5, 5, '#dff6ff'); g.globalAlpha = 1; }; if (lado) { aro(hx + 3); px(hx - 4, y + 1, 7, 1, L.oculos); } else { aro(hx - 8); aro(hx + 1); px(hx - 1, y + 1, 2, 1, L.oculos); } }
      if (L.olhoTonto) { const x = lado ? hx + 4 : hx + 2; px(hx - 10, hy, lado ? 16 : 20, 1, '#5e3216'); V(B(x - 1, hy - 2, 7, 7, 2), '#c9a24a'); px(x, hy - 1, 5, 5, '#f4fbff'); const d = [0, 1, 2, 2, 1, 0][q % 6]; px(x + d, hy, 3, 3, '#3fa8e8'); px(x + d + 1, hy + 1, 1, 1, '#12202c'); }
    }
    cabelo(); chapeu(); flor();
    if (L.cicatriz && !costas) { const x = lado ? hx + 6 : hx + 3, y = hy - 5; px(x + 1, y, 1, 1, '#b8323a'); px(x, y + 1, 1, 1, '#b8323a'); px(x + 1, y + 2, 1, 1, '#b8323a'); }
  }
  function flor() { if (L.rosa && !costas) { const x = lado ? hx - 3 : hx + 8, y = hy - 7; px(x + 2, y + 2, 3, 2, '#3f7a4a'); V(O(x, y, 3, 3), L.rosa); px(x - 1, y - 1, 2, 2, esc(L.rosa, .35)); } }
  function cabelo() {
    const k = L.corte, x = hx, y = hy; if (L.roupa === 'capuz') { capuz(); return; }
    if (k === 'volumoso') { // cheio e ondulado ate os ombros
      const n = costas ? [[-9, -6], [0, -9], [9, -6], [-11, 2], [0, 0], [11, 2], [-10, 10], [0, 10], [10, 10]] : lado ? [[-8, 8], [-10, 1], [-9, -6], [-3, -10], [4, -9], [8, -7]] : [[-12, 9], [12, 9], [-12, 2], [12, 2], [-10, -5], [10, -5], [-4, -9], [4, -9]];
      for (const [a, d] of n) V(O(x + a, y + d, 6 - (Math.abs(a) > 10 && !costas ? 2 : 0), 5), C); return;
    }
    const calota = () => V(O(x, y - 4, lado ? 11 : 12, 9).filter(l => l[0] < y - 3), C);
    if (costas) {
      if (k === 'moicano') { V(B(x - 10, y - 9, 20, 20, 6), esc(K, .08)); V(B(x - 3, y - 17, 6, 24, 2), C); return; }
      V(B(x - 12, y - 12, 24, 22, 8), C); px(x - 6, y - 9, 8, 1, cla(C, .4)); if (k === 'longo') { V(B(x - 13, y - 5, 26, 25, 6), C); for (const i of [-7, -1, 5]) px(x + i, y + 2, 1, 14, esc(C, .22)); }
      if (k === 'cacheado') for (let i = 0; i < 9; i++) V(O(x + Math.cos(i * .7) * 9, y - 2 + Math.sin(i * .7) * 9, 5, 5), C);
      if (k === 'coque') V(O(x, y - 13, 6, 5), C); if (k === 'topete') V(B(x - 7, y - 15, 15, 6, 3), C); if (k === 'tranca') for (let i = 0; i < 5; i++) V(O(x, y + 9 + i * 4, 4, 3), C); if (k === 'arrepiado') for (const i of [-10, -4, 2, 8]) V(Z(y - 17 + Math.abs(i) / 3, 8, x + i, 1, x + i - 3, 7), C);
      return;
    }
    if (k === 'moicano') { px(x - 9, y - 6, lado ? 14 : 18, 3, mistura(K, C, .18)); V(lado ? B(x - 9, y - 18, 19, 10, 4) : B(x - 3, y - 19, 6, 13, 2), C); return; }
    if (k === 'cacheado') { const n = lado ? [[-8, 2], [-10, -4], [-6, -10], [0, -12], [6, -10], [9, -6], [-4, -5], [3, -7]] : [[-11, 0], [-11, -6], [-7, -11], [0, -13], [7, -11], [11, -6], [11, 0], [-4, -8], [4, -8]]; for (const [a, d] of n) V(O(x + a, y + d, 5, 5), C); return; }
    calota();
    if (lado) { V(B(x - 11, y - 8, 9, k === 'longo' ? 26 : 13, 3), C); V(B(x + 1, y - 9, 9, 5, 2), C); }
    else { V(B(x - 12, y - 7, 4, k === 'longo' ? 22 : 8, 1), C); V(B(x + 8, y - 7, 4, k === 'longo' ? 22 : 8, 1), C); V(B(x - 9, y - 8, 11, 5, 2), C); V(B(x + 1, y - 8, 8, 4, 2), C); }
    px(x - 6, y - 10, 7, 1, cla(C, .42));
    if (k === 'topete') { V(lado ? B(x - 2, y - 17, 13, 9, 4) : B(x - 8, y - 17, 17, 9, 4), C); px(x - 3, y - 15, 8, 1, cla(C, .42)); }
    if (k === 'coque') { V(O(lado ? x - 7 : x, y - 14, 6, 5), C); px((lado ? x - 7 : x) - 4, y - 10, 8, 1, U); }
    if (k === 'arrepiado') for (const i of lado ? [-11, -5, 1] : [-12, -6, 0, 6]) V(Z(y - 18 + (i & 1), 10, x + i + 1, 1, x + i, 7), C);
  }
  function capuz() {
    const x = hx, y = hy;
    if (costas) { V(B(x - 13, y - 12, 26, 26, 9), S); px(x, y - 6, 1, 14, esc(S, .2)); return; }
    if (lado) { V(B(x - 12, y - 12, 19, 9, 6), S); V(B(x - 12, y - 8, 11, 21, 4), S); } else { V(O(x, y - 4, 13, 10).filter(l => l[0] < y - 4), S); V(B(x - 13, y - 5, 5, 18, 2), S); V(B(x + 8, y - 5, 5, 18, 2), S); V(B(x - 8, y - 6, 9, 3, 1), '#5b3a2a'); }
    if (L.fone) { if (lado) { V(B(x - 6, y - 1, 6, 8, 2), '#2a2f3d'); px(x - 4, y + 1, 2, 4, L.fone); } else for (const a of [x - 15, x + 11]) { V(B(a, y - 1, 4, 8, 1), '#2a2f3d'); px(a + 1, y + 1, 2, 4, L.fone); } }
  }
  function chapeu() {
    const x = hx, y = hy, t = L.chapeu, d = lado ? 1 : 0;
    if (t === 'cartola') { V(Z(y - 24, 16, x - 9, 18, x - 8, 16), '#2a2630'); px(x - 8, y - 11, 16, 3, '#7a2f3a'); V(O(x, y - 8, 14, 2.5), '#2a2630'); }
    if (t === 'quepe') { V(O(x, y - 13, 13, 5), '#f0ead8'); V(B(x - 11, y - 11, 22, 4, 1), S); px(x - 11, y - 9, 22, 1, U); V(O(x + (lado ? 7 : 0), y - 6.5, lado ? 7 : 10, 1.5), '#1a1420'); if (!costas) V(O(x + d * 6, y - 11, 2, 2), U); }
    if (t === 'flores') { V(O(x, y - 13, 9, 6), S); V(O(x, y - 9, 18, 3.5), cla(S, .12)); px(x - 9, y - 11.5, 18, 2, U); if (!costas) for (const [a, e, c] of [[-9, -12, '#e8b0a0'], [-5, -14, '#f3e0c0'], [-6, -10.5, '#c9606a']]) { V(O(x + a, y + e, 2.8, 2.6), c); px(x + a - .5, y + e - .5, 1, 1, '#ffe9a0'); } }
    if (t === 'mago') { const u = L.chapeuCor || S; V(Z(y - 26, 6, x + 6, 3, x + 2, 6), u); V(Z(y - 21, 6, x + 1, 7, x - 4, 11), u); V(Z(y - 15, 8, x - 6, 13, x - 9, 18), u); V(B(x - 9, y - 10, 18, 3, 1), U); V(O(x, y - 6.5, 17, 2.5), esc(u, .12)); px(x - 2, y - 10, 4, 3, cla(U, .5)); }
    if (t === 'coroa') { V(B(x - 9, y - 13, 18, 6, 1), '#e2ac2f', .3, .5); for (const i of [-9, -3, 2, 7]) { px(x + i, y - 17, 2, 5, '#ffd65a'); px(x + i, y - 18, 2, 1, '#fff0a8'); } px(x - 5, y - 11, 2, 2, '#d8344a'); px(x + 3, y - 11, 2, 2, '#3fa0d8'); px(x - 1, y - 11, 2, 2, '#4fc07a'); }
    if (t === 'chef') { V(B(x - 9, y - 13, 18, 7, 1), '#f3ede0'); for (const [a, e, r] of [[-7, -17, 6], [7, -17, 6], [0, -20, 7]]) V(O(x + a, y + e, r, r - 1), '#fffaf0', .14); }
    if (t === 'pirata') { V(lado ? Z(y - 17, 9, x - 4, 9, x - 13, 27) : Z(y - 18, 10, x - 6, 12, x - 15, 30), '#2a2230'); px(x - 13, y - 9, 27, 1, '#d9a441'); if (!costas) { px(x - 2 + d * 3, y - 15, 5, 4, '#f3ead6'); px(x - 1 + d * 3, y - 14, 1, 1, '#2a2230'); px(x + 1 + d * 3, y - 14, 1, 1, '#2a2230'); } }
    if (t === 'detetive') { V(B(x - 9, y - 16, 18, 9, 4), S); px(x - 9, y - 9, 18, 2, esc(S, .5)); V(O(x + d * 2, y - 6, 15, 2), S); px(x - 1, y - 16, 2, 4, esc(S, .25)); }
    if (t === 'viking') { V(O(x, y - 7, 12, 8).filter(l => l[0] < y - 5), '#98a2b2'); V(B(x - 12, y - 7, 24, 3, 1), '#d9a441'); px(x - 1, y - 15, 2, 9, '#d9a441'); for (const k of lado ? [-1] : [-1, 1]) for (let i = 0; i < 9; i++) px(x + k * (11 + Math.min(5, i)) - (k > 0 ? 0 : 3) + (lado ? 12 : 0), y - 9 - i, 4 - (i >> 2), 1, i > 5 ? '#c9b08a' : '#f6ecd2'); }
    if (t === 'palha') { V(B(x - 8, y - 17, 16, 7, 3), '#e6c878'); px(x - 8, y - 12, 16, 2, '#a3303c'); V(O(x, y - 9, 16, 3), '#e6c878'); }
  }
  function bicho() {
    const x = hx, y = hy, olho = '#2a1420';
    if (cabo === 'gato' || cabo === 'panda') {
      const orelha = cabo === 'panda' ? i => V(O(x + i * 9 - (lado ? 2 : 0), y - 10, 5, 5), C) : i => { const a = x + i * 8 - (lado ? 1 : 0); V(Z(y - 17, 9, a, 1, a - 4, 8), i > 0 ? esc(K, .1) : K); if (!costas) px(a - 1, y - 12, 3, 4, '#e8a0a0'); };
      orelha(-1); orelha(1); V(B(x - 11, y - 10, lado ? 21 : 22, 21, 8), K, .16);
      if (cabo === 'gato' && !L.raposa) for (const i of [-5, -1, 3]) px(x + i, y - 9, 2, i === -1 ? 6 : 4, C);
      if (costas) { if (cabo === 'gato' && !L.raposa) for (const j of [0, 4]) { px(x - 9, y + j, 5, 1, C); px(x + 4, y + j, 5, 1, C); } return; }
      if (cabo === 'panda') for (const a of lado ? [6] : [-6, 6]) V(B(x + a - 3, y - 9, 6, 16, 2), C); if (L.raposa) { if (lado) V(B(x + 1, y + 3, 10, 7, 3), U); else { V(O(x - 7, y + 6, 5, 5), U); V(O(x + 7, y + 6, 5, 5), U); } }
      V(lado ? B(x + 4, y + 4, 9, 6, 3) : O(x, y + 6, 6, 4), cabo === 'panda' ? K : U, .1, .1); if (cabo === 'panda') { for (const a of lado ? [6] : [-6, 5]) { if (P.olho === 'aberto' || P.olho === 'baixo' || P.olho === 'cima') { px(x + a - 1, y + 1, 3, 3, '#0f0c12'); px(x + a - 1, y + 1, 1, 1, '#fff'); } else px(x + a - 1, y + 2, 4, 1, '#f4f1ea'); } } else olhos(olho, y);
      px(lado ? x + 11 : x - 1, y + 4, 3, 2, cabo === 'panda' ? '#2a2630' : '#c9565f'); px(lado ? x + 9 : x - 2, y + 7, 2, 1, '#8a4a30'); px(lado ? x + 8 : x + 1, y + 7, lado ? 1 : 2, 1, '#8a4a30'); if (P.boca === 'aberta') px(lado ? x + 8 : x - 1, y + 7, 3, 3, '#7a2430');
      if (!lado && cabo === 'gato') for (const j of [4, 6]) { px(x - 14, y + j, 5, 1, cla(U, .3)); px(x + 9, y + j, 5, 1, cla(U, .3)); }
    } else if (cabo === 'ninja') {
      if (costas || lado) { const o = q % 2; px(x - 15, y - 1 + o, 5, 3, U); px(x - 17, y + 1 + o, 4, 6, esc(U, .2)); }
      V(B(x - 11, y - 11, 22, 23, 8), S); if (!costas) { px(lado ? x : x - 9, y - 1, lado ? 10 : 18, 6, K); olhos(olho, y); } px(x - 11, y - 5, 22, 3, U); px(x - 10, y - 5, 20, 1, cla(U, .3)); if (frente) { V(B(x - 4, y - 6, 8, 5, 1), '#98a2b2'); px(x - 1, y - 5, 2, 2, '#4a5262'); }
    } else if (cabo === 'elfo') { // orelhas de morcego e olhos enormes
      for (const s of lado ? [-1] : [-1, 1]) for (let i = 0; i < 9; i++) V(B(s < 0 ? x - 11 - i : x + 9 + i, y - 4 + (i >> 1) - (i > 5 ? i - 5 : 0), 3, Math.max(2, 9 - i), 1), i > 1 && i < 6 && !costas ? mistura(K, '#d88a80', .3) : K);
      V(B(x - 10, y - 9, 20, 19, 7), K, .16); if (costas) return;
      const f = P.olho === 'fechado' || P.olho === 'feliz'; for (const a of lado ? [5] : [-5, 5]) if (f) px(x + a - 3, y + 1, 6, 1, esc(K, .6)); else { V(O(x + a, y, 4, 4), '#fffaf0', .08, .1); V(O(x + a, y + (P.olho === 'cima' ? -1 : P.olho === 'baixo' ? 1 : 0), 3, 3), U === '#c23b46' ? '#4f8fc0' : '#6fae3a', .1, .1); px(x + a - 1, y - 1, 2, 3, '#1a1420'); px(x + a - 1, y - 1, 1, 1, '#ffffff'); }
      V(lado ? B(x + 8, y + 2, 6, 3, 1) : B(x - 1, y + 3, 3, 4, 1), cla(K, .12), .2, .2); if (P.boca === 'aberta') px(lado ? x + 4 : x - 2, y + 7, 4, 2, '#7a2430'); else px(lado ? x + 4 : x - 2, y + 8, 4, 1, esc(K, .45));
    } else if (cabo === 'comensal') { // capuz pontudo e mascara de prata
      V(Z(y - 17, 8, x, 2, x - 7, 15), S); V(B(x - 12, y - 11, 24, 24, 8), S); if (costas) { px(x, y - 8, 1, 18, esc(S, .4)); return; }
      const a = lado ? x : x - 8, n = lado ? 10 : 16; V(B(a, y - 6, n, 16, 5), K, .3, .5); for (const e of lado ? [x + 5] : [x - 6, x + 3]) { px(e, y - 1, 3, P.olho === 'fechado' ? 1 : 3, '#17141a'); } for (const e of lado ? [x + 3, x + 7] : [x - 4, x, x + 3]) px(e, y + 5, 1, 4, '#6b7280'); px(a + 2, y - 4, n - 4, 1, '#8b93a0');
    } else if (cabo === 'armadura') { // elmo com viseira e pluma
      V(O(x - (lado ? 6 : 0), y - 15, lado ? 7 : 3, 5), '#a3243b'); V(B(x - 11, y - 11, 22, 23, 8), K, .3, .4); px(x - 1, y - 11, 2, 7, cla(K, .5)); if (costas) { px(x - 8, y + 7, 16, 1, C); return; }
      const a = lado ? x - 1 : x - 10, n = lado ? 13 : 20; V(B(a, y - 4, n, 5, 1), '#17141a', .1, .05); for (const e of lado ? [x + 5] : [x - 6, x + 3]) px(e, y - 3 + (P.olho === 'fechado' ? 1 : 0), 3, P.olho === 'fechado' ? 1 : 3, P.olho === 'feliz' ? '#ffe9a0' : '#ffc65a'); for (let i = 0; i < (lado ? 3 : 5); i++) px((lado ? x + 2 : x - 6) + i * 3, y + 4, 1, 5, C); px(a, y + 1, n, 1, cla(K, .6));
    } else if (cabo === 'robo') {
      const pisca = q % 3 === 0; px(x - 1, y - 16, 2, 6, C); V(O(x, y - 17, 3, 3), pisca ? '#ffb0a0' : '#ff5d5d'); for (const a of lado ? [-2] : [-13, 10]) V(B(x + a, y - 2, 3, 7, 1), C); V(B(x - 11, y - 11, 22, 21, 4), K); px(x - 8, y - 9, 13, 1, '#eef4fa'); px(x - 9, y + 8, 18, 1, C); if (costas) { for (const j of [-4, -1, 2]) px(x - 5, y + j, 10, 1, C); return; }
      const a = lado ? x - 1 : x - 9, w = lado ? 12 : 18; V(B(a, y - 6, w, 12, 3), U, .1, .06); const cor = '#6ff4ff'; for (const e of lado ? [x + 5] : [x - 6, x + 3]) { if (P.olho === 'fechado') px(e, y - 1, 3, 1, cor); else if (P.olho === 'feliz') { px(e, y - 1, 1, 1, cor); px(e + 1, y - 2, 1, 1, cor); px(e + 2, y - 1, 1, 1, cor); } else { px(e, y - 3, 3, 4, cor); px(e, y - 3, 1, 1, '#fff'); } } px(lado ? x + 4 : x - 3, y + 3, 5, 1, cor);
    } else if (cabo === 'astro') {
      V(O(x, y, 14, 13), K, .16); px(x - 8, y - 9, 6, 2, '#ffffff'); if (costas) { px(x - 7, y + 9, 14, 2, esc(K, .3)); return; }
      const a = lado ? x - 1 : x - 10, w = lado ? 14 : 20; V(B(a, y - 6, w, 13, 6), '#e2ac2f'); V(B(a + 1, y - 5, w - 2, 11, 5), '#1f3560', .3, .1); px(a + 4, y - 4, 6, 1, '#9fd4ff'); px(a + 3, y - 3, 2, 4, '#5f98da'); px(a + w - 6, y + 3, 3, 1, '#ffb45a'); if (P.olho === 'feliz') { px(x - 4, y + 1, 3, 1, '#fff'); px(x + 2, y + 1, 3, 1, '#fff'); }
    } else if (cabo === 'fantasma') {
      V(B(x - 11, y - 12, 22, 30, 10), K, .14, .4); if (costas) return; const e = lado ? [x + 4] : [x - 7, x + 3]; for (const a of e) P.olho === 'aberto' || P.olho === 'baixo' || P.olho === 'cima' ? (V(O(a + 2, y + 1, 2, 3), '#3a3a5c'), px(a + 1, y - 1, 1, 1, '#fff')) : px(a, y + 1, 4, 1, '#3a3a5c'); px(lado ? x + 4 : x - 1, y + 6, 3, P.boca === 'aberta' ? 4 : 2, '#5a5a80'); for (const a of lado ? [x + 1] : [x - 9, x + 6]) px(a, y + 4, 3, 1, '#f0b8cc');
    } else if (cabo === 'dino') {
      if (lado) for (const [a, j] of [[-12, 4], [-13, -2], [-10, -9], [-4, -14]]) V(B(x + a, y + j, 5, 5, 1), C); V(B(x - 11, y - 11, 21, 21, 8), K); if (costas) { for (let i = 0; i < 4; i++) V(Z(y - 15 + i * 6, 5, x, 1, x - 3, 6), C); return; }
      if (lado) { V(B(x + 1, y, 14, 10, 4), K); px(x + 12, y + 2, 1, 2, '#285022'); px(x + 4, y + 7, 11, 1, '#285022'); for (const a of [6, 10]) px(x + a, y + 8, 2, 1, '#fff'); olhos(olho, y - 4); } else { for (const a of [-6, 0, 6]) V(Z(y - 15, 5, x + a, 1, x + a - 2, 5), C); V(B(x - 9, y + 2, 18, 9, 4), cla(K, .12)); olhos(olho, y - 4); px(x - 3, y + 4, 1, 1, '#285022'); px(x + 2, y + 4, 1, 1, '#285022'); px(x - 6, y + 7, 12, 1, '#285022'); px(x - 4, y + 8, 2, 1, '#fff'); px(x + 2, y + 8, 2, 1, '#fff'); if (P.boca === 'aberta') px(x - 3, y + 8, 6, 2, '#a3303c'); }
    } else if (cabo === 'alien') {
      for (const i of lado ? [2] : [-6, 6]) { for (let j = 0; j < 6; j++) px(x + i + Math.sign(i) * j * .4, y - 11 - j, 1, 1, C); V(O(x + i + Math.sign(i) * 2, y - 18, 2, 2), U); } V([...O(x, y - 2, 13, 11).slice(0, 12), ...Z(y + 1, 10, x - 13, 26, x - 5, 10)], K, .16); if (costas) return; const f = P.olho === 'fechado' || P.olho === 'feliz'; for (const i of lado ? [1] : [-1, 1]) { const a = x + i * (lado ? 7 : 6); if (f) px(a - 3, y + 1, 6, 1, '#1a1030'); else { V(O(a, y, 4, 5), '#1a1030', .1, .1); px(a - 2, y - 3, 2, 2, '#fff'); } } px(lado ? x + 4 : x - 1, y + 8, 3, 1, esc(K, .5));
    } else if (cabo === 'sapo') {
      for (const i of lado ? [3] : [-7, 7]) V(O(x + i, y - 8, 6, 6), K); V(B(x - 12, y - 7, 24, 18, 8), K); if (costas) { chapeu(); return; } V(lado ? B(x, y + 4, 12, 6, 3) : B(x - 9, y + 4, 18, 6, 3), U, .1); const f = P.olho === 'fechado' || P.olho === 'feliz'; for (const i of lado ? [4] : [-7, 7]) if (f) px(x + i - 3, y - 8, 6, 1, olho); else { V(O(x + i, y - 8, 4, 4), '#fff6c0', .1); px(x + i - 1, y - 9, 3, 4, olho); } px(lado ? x : x - 8, y + 4, lado ? 12 : 16, 1, esc(K, .5)); if (P.boca === 'aberta') px(x - 3, y + 5, 7, 2, '#a3303c');
      if (L.chapeu) { V(B(x - 5, y - 20, 10, 6, 2), '#e6c878'); px(x - 5, y - 16, 10, 2, '#a3303c'); V(O(x, y - 14, 10, 2), '#e6c878'); }
    }
  }
}
