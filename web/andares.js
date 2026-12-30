// Andares do cafe: salao, mezanino e terraco. Uma escada no salao liga todos.
import { r, rr, por, tela, peca, elipse, sorteador, madeira, blocos, mistura, folhas, vaso, caneca, MADEIRA as M, TRACO } from './arte.js';
import { T, COLS, LINS, LARG, ALT, PISOS, ehMesa, mesasDe, luzDasMesas, bloqueios, pecas, ocuparPecas, desenharPeca, luzDasPecas, tapa, coberta, fundo, moveis, paredeFundo, lateral, pisoSala, luz, clima, lugaresDe, mesasEm, enfeitar, mapaDeLuz, raios, janela, paisagem, arandela, guardar, sombra, dobrar, canto, curvaFrente, estiloMesa } from './mapa.js';

export const PASSAGEM = { tx: 27, ty: 5, x: 664, y: 137 }; // pe da escada, no salao

function ocupar(faixas) {
  const b = new Uint8Array(COLS * LINS), area = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) b[j * COLS + i] = 1; };
  faixas.forEach(f => area(...f)); area(0, 22, 19, 3); area(21, 22, 19, 3); // a escada fica no meio
  return b;
}
function degraus(g, y, tom) { // escada descendo, vista de cima
  r(g, 452, y - 2, 56, ALT - y + 2, TRACO);
  for (let j = 0, k = 0; y + j < ALT; j += 9, k++) { const c = mistura(tom, '#12060a', Math.min(.75, k * .11)); r(g, 455, y + j, 50, 8, c); r(g, 455, y + j, 50, 2, mistura(c, '#ffd9a0', .3)); }
}

// ---------- mezanino ----------
const MJ = [[140, 48], [300, 48], [592, 48], [752, 48]], MA = [400, 480, 560];
export const vidrosMez = uso => MJ.filter(([x]) => !coberta(uso, 'mezanino', x)), vidros = vidrosMez, arandelas = uso => MA.filter(x => !tapa(uso, 'mezanino', x, 4));
const piano = () => guardar('piano', () => peca(92, 66, g => {
  const c = '#3a2430', l = '#6b4656', e = '#24141d';
  for (const x of [8, 78]) { r(g, x, 48, 6, 18, e); r(g, x + 1, 48, 1, 18, l); }
  rr(g, 12, 0, 70, 12, c, 5); r(g, 16, 0, 60, 2, l); // tampa aberta
  rr(g, 2, 10, 88, 30, c, 3); r(g, 5, 10, 82, 1, l); r(g, 9, 14, 74, 16, '#7a4f25'); r(g, 9, 14, 74, 1, '#e2bd5a'); for (let i = 0; i < 24; i++) r(g, 12 + i * 3, 16, 1, 6 + i % 12, '#e2bd5a');
  r(g, 0, 34, 92, 18, c); r(g, 0, 34, 92, 1, l); r(g, 7, 38, 78, 9, '#fff8ea'); for (let i = 0; i < 26; i++) { r(g, 9 + i * 3, 38, 1, 9, '#cdbfae'); if (![2, 6].includes(i % 7)) r(g, 9 + i * 3, 38, 2, 5, '#1a0d0b'); }
  r(g, 0, 48, 92, 4, e); r(g, 34, 26, 24, 9, '#f3e9da'); r(g, 46, 26, 1, 9, '#a9a296'); for (const x of [37, 49]) for (let i = 0; i < 3; i++) r(g, x, 28 + i * 2, 7, 1, '#6d6258');
}));
const banqueta = () => guardar('banqueta', () => peca(36, 18, g => { for (const x of [3, 29]) r(g, x, 6, 4, 12, '#24141d'); rr(g, 0, 0, 36, 9, '#8d2f2b', 2); r(g, 2, 0, 32, 2, '#c4574a'); }));
const mezanino = {
  nome: 'Biblioteca', lugares: uso => lugaresDe(uso, 'mezanino'),
  bloqueios: uso => ocuparPecas(ocupar([[0, 0, COLS, 5], [0, 5, 3, 2], [37, 5, 3, 2], [18, 11, 4, 3]]), uso, 'mezanino'),
  moveis(uso) {
    const l = []; mesasEm(l, uso, 'mezanino');
    for (const p of pecas(uso, 'mezanino', 'chao')) if (!ehMesa(p)) enfeitar(l, p);
    l.push({ y: 330, d(g) { sombra(g, 480, 328, 100, 7); por(g, piano(), 433, 263); } }, { y: 348, d(g) { por(g, banqueta(), 461, 334); } });
    return l;
  },
  fundo(uso, amb) {
    const piso = PISOS[Object.keys(PISOS).find(k => uso.has(k)) || 'piso_madeira'];
    return tela(LARG, ALT, g => {
      // o salao la embaixo, na penumbra
      g.save(); g.translate(0, 528); g.scale(.5, .5); piso(g, LARG * 2, 150); g.restore(); r(g, 0, 528, LARG, 72, 'rgba(20,8,14,.58)');
      const p = estiloMesa(uso) === 'mesa_branca' ? M.laca : M.media; for (const x of [90, 210, 340, 610, 740, 870]) { elipse(g, x, 580, 26, 8, '#1a0d12'); elipse(g, x, 576, 26, 8, mistura(p.l, '#2a1218', .45)); elipse(g, x - 6, 574, 5, 2, '#e9c98a'); }
      g.save(); g.beginPath(); g.rect(0, 0, LARG, 516); g.clip(); pisoSala(g, uso); g.restore();
      paredeFundo(g, uso, [100, 226, 386, 574, 734, 860], q => {
        for (const [x, y] of vidros(uso)) janela(q, x, y, amb);
        if (!uso.solto) for (const p of pecas(uso, 'mezanino', 'parede')) desenharPeca(q, p, 0);
      });
      for (const x of arandelas(uso)) por(g, arandela(), x - 6, 44);
      if (!uso.solto) for (const p of pecas(uso, 'mezanino', 'tapete')) desenharPeca(g, p, 0);
      elipse(g, 480, 322, 92, 44, '#c08a45'); elipse(g, 480, 322, 89, 42, '#2f4a5c'); elipse(g, 480, 322, 78, 35, '#c08a45'); elipse(g, 480, 322, 76, 34, '#3d6485');
      for (const x of [0, LARG - 9]) lateral(g, x, 60, 456);
      r(g, 0, 514, LARG, 14, TRACO); madeira(g, 0, 515, LARG, 12, M.escura, 4, 12);
      degraus(g, 520, M.media.l);
      for (const [a, b] of [[0, 446], [514, LARG]]) { // guarda-corpo
        for (let x = a + 6; x < b - 4; x += 12) { r(g, x - 1, 508, 6, 28, TRACO); r(g, x, 508, 4, 28, M.media.m); r(g, x, 508, 1, 28, M.media.h); r(g, x, 518, 4, 5, M.media.l); }
        r(g, a, 502, b - a, 9, TRACO); madeira(g, a, 503, b - a, 7, M.media, 6 + a, 7); r(g, a, 503, b - a, 1, M.media.h); r(g, a, 535, b - a, 5, TRACO); r(g, a, 536, b - a, 3, M.media.d);
      }
      for (const x of [442, 506]) { r(g, x - 1, 492, 14, 50, TRACO); madeira(g, x, 493, 12, 48, M.media, x, 48); r(g, x, 493, 1, 48, M.media.h); elipse(g, x + 6, 490, 7, 5, M.media.l); r(g, x + 2, 486, 5, 1, M.media.h); }
    });
  },
  luz(uso, amb) {
    const f = arandelas(uso).map(x => [x, 60, 96, '255,190,110', .75]), frio = uso.has('parede_synth') || uso.has('piso_neon');
    f.push(...luzDasMesas(uso, 'mezanino'));
    f.push([480, 300, 120, '255,205,140', .7], ...luzDasPecas(uso, 'mezanino')); for (const x of [150, 480, 810]) f.push([x, 590, 130, '255,170,90', .5]);
    return mapaDeLuz(f, amb, g => r(g, 0, 0, LARG, ALT, frio ? mistura(amb.dentro, '#6a6cae', .5) : amb.dentro), () => ALT, (g, k) => raios(g, vidros(uso), amb, k));
  },
  clima: (g, uso, amb, t, calmo) => clima(g, uso, amb, t, calmo, vidros(uso), false),
};

// ---------- terraco ----------
const guardaSol = i => guardar(`sol${i % 3}`, () => peca(76, 84, g => {
  const [c, e] = [['#c23b46', '#8a2430'], ['#3f8f6b', '#2a6349'], ['#e2ac2f', '#a87a1c']][i % 3];
  r(g, 58, 26, 3, 58, '#8a5526'); r(g, 58, 26, 1, 58, '#d19a55');
  for (let j = 0; j < 30; j++) { const m = Math.round(38 * Math.sqrt(1 - ((29 - j) / 30) ** 2)); for (let k = -4; k < 4; k++) { const a = 38 + m * k / 4, b = 38 + m * (k + 1) / 4, cor = k & 1 ? '#fbeedd' : c; r(g, a, 2 + j, b - a + 1, 1, k > 1 ? mistura(cor, k & 1 ? '#c9a98f' : e, .7) : j < 6 ? mistura(cor, '#ffffff', .25) : cor); } }
  for (let k = 0; k < 8; k++) rr(g, k * 9.5, 30, 9, 5, k & 1 ? e : '#d9c2a0', 1); r(g, 36, 0, 4, 3, '#fff0a8');
}));
const carrinho = () => guardar('carrinho', () => peca(92, 66, g => {
  for (const x of [4, 85]) { r(g, x, 14, 3, 36, M.media.m); r(g, x, 14, 1, 36, M.media.h); }
  for (let i = 0; i < 9; i++) { const c = i % 2 ? '#fbeedd' : '#c23b46'; r(g, 1 + i * 10, 0, 10, 13, c); rr(g, 1 + i * 10, 11, 10, 7, c, 2); r(g, 1 + i * 10, 0, 1, 13, mistura(c, '#ffffff', .4)); } r(g, 0, 0, 92, 2, '#8a2430');
  madeira(g, 0, 36, 92, 6, M.clara, 3, 6); r(g, 0, 36, 92, 1, M.clara.h); madeira(g, 3, 42, 86, 18, M.media, 12, 9); rr(g, 30, 45, 32, 12, '#1f2a28'); caneca(g, 40, 46);
  rr(g, 12, 22, 20, 14, '#8b95a2', 2); r(g, 14, 23, 16, 2, '#d5dde4'); r(g, 17, 30, 10, 4, '#3a3f48'); for (let i = 0; i < 4; i++) { r(g, 42 + i * 10, 31, 7, 5, '#fff8ea'); r(g, 43 + i * 10, 31, 5, 1, '#4a2413'); }
  for (const x of [16, 76]) { elipse(g, x, 58, 8, 8, '#3a2a22'); elipse(g, x, 58, 5, 5, '#a9642c'); r(g, x - 1, 51, 2, 14, '#3a2a22'); r(g, x - 7, 57, 14, 2, '#3a2a22'); }
}));
const fonte = () => guardar('fonte', () => peca(116, 78, g => { // fonte de pedra em dois pratos
  const c = '#b9ae98', l = '#e0d6c0', d = '#857a68', k = '#5d5448', a = ['#2f7f9c', '#4fa6bf', '#9fdbe6'];
  elipse(g, 58, 60, 58, 17, k); elipse(g, 58, 56, 58, 17, d); elipse(g, 58, 53, 58, 17, c); elipse(g, 58, 51, 57, 16, l); elipse(g, 58, 52, 50, 13, k); elipse(g, 58, 54, 49, 12, a[0]); elipse(g, 58, 56, 40, 8, a[1]);
  const s = sorteador(3); for (let i = 0; i < 26; i++) { const x = 4 + i * 4.3, y = 60 + Math.sin(Math.acos(Math.max(-1, Math.min(1, (x - 58) / 57)))) * 10; r(g, x, y - 3, 1, 6, d); if (s() > .6) r(g, x + 1, y - 2, 2, 1, '#7d9a5a'); }
  r(g, 52, 28, 12, 26, c); r(g, 52, 28, 3, 26, l); r(g, 61, 28, 3, 26, d); elipse(g, 58, 53, 11, 4, d); elipse(g, 58, 30, 27, 7, d); elipse(g, 58, 27, 27, 7, c); elipse(g, 58, 26, 25, 6, l); elipse(g, 58, 27, 22, 4, a[1]);
  r(g, 55, 10, 6, 17, c); r(g, 55, 10, 2, 17, l); elipse(g, 58, 11, 8, 3, l); elipse(g, 58, 7, 4, 4, c); r(g, 57, 1, 2, 4, l);
}));
function agua(g, t, amb) { // jatos, quedas e ondas (gelo quando neva)
  if (amb.nevado) { for (const [x, y, w] of [[433, 386, 94], [456, 362, 48]]) for (let i = 0; i < w; i += 6) g.fillRect(x + i, y - (i % 4), 0, 0); g.fillStyle = '#eef5ff'; g.fillRect(436, 385, 88, 3); g.fillRect(459, 359, 42, 2); for (let i = 0; i < 9; i++) g.fillRect(456 + i * 6, 364, 1, 3 + i * 5 % 6); return; }
  for (let i = 0; i < 40; i++) { const f = (t / 900 + i / 40) % 1, k = i % 2 ? 1 : -1, n = 4 + i % 5 * 3.4; g.fillStyle = i % 3 ? 'rgba(200,238,248,.85)' : 'rgba(255,255,255,.95)'; g.fillRect(480 + k * f * n | 0, 338 - Math.sin(f * Math.PI) * 15 + f * 22 | 0, 1, 2); }
  for (let i = 0; i < 46; i++) { const f = (t / 620 + i * .213) % 1, a = i / 46 * Math.PI, x = 480 + Math.cos(a) * 26, y = 364 + Math.sin(a) * 5; g.fillStyle = `rgba(210,242,250,${.8 - f * .3})`; g.fillRect(x + Math.cos(a) * f * 5 | 0, y + f * f * 26 | 0, 1, 3); }
  for (let i = 0; i < 6; i++) { const f = (t / 1600 + i / 6) % 1; g.strokeStyle = `rgba(225,248,255,${.55 - f * .55})`; g.beginPath(); g.ellipse(480 + (i % 3 - 1) * 24, 390, 4 + f * 18, 1 + f * 5, 0, 0, 7); g.stroke(); }
}
const arvore = (k, neve) => guardar(`arv${k}${neve}`, () => peca(70, 96, g => { // buganvilia ou oliveira em vaso de barro
  vaso(g, 35, 96, 30, 22); for (let j = 0; j < 40; j++) r(g, 33 + Math.sin(j / 8) * 2, 38 + j, 5, 1, j % 5 ? '#6b4a34' : '#8a6547'); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) r(g, 35 + s * i, 46 - i, 3, 2, '#6b4a34');
  for (const [x, y, w] of [[35, 20, 22], [18, 30, 16], [52, 30, 16], [35, 34, 20]]) folhas(g, x, y, w, w * .72, 90, k * 50 + x, neve ? ['#f2f6ff', '#ffffff', '#dbe5f6'] : k % 2 ? ['#d64f8a', '#f08ab4', '#b53a78'] : ['#d9c27a', '#f3e6c4']);
}));
const postes = [36, 332, 628, 924], cordao = x => { for (let i = 0; i < 3; i++) if (x >= postes[i] && x <= postes[i + 1]) { const u = (x - postes[i]) / 296; return 50 + 4 * 30 * u * (1 - u); } };
const ARV = [[12, 8], [26, 8], [13, 13], [25, 13]], arco = x => canto(x, 230, 40);
const terraco = {
  nome: 'Torre de Astronomia', lugares: uso => lugaresDe(uso, 'terraco'),
  bloqueios: uso => { const b = ocupar([[0, 0, COLS, 6], [0, 6, 1, 16], [39, 6, 1, 16], [18, 6, 4, 1], [17, 15, 6, 2], ...ARV.map(([x, y]) => [x, y, 2, 1])]); for (let y = 0; y < LINS; y++) for (let x = 0; x < COLS; x++) { const px = x * T + 12, pe = (y + 1) * T; if (pe - 6 < 138 + arco(px) || pe > 530 - curvaFrente(px)) if (x !== 19 && x !== 20 || y < 8) b[y * COLS + x] = 1; } return ocuparPecas(b, uso, 'terraco'); },
  moveis(uso) {
    const l = []; mesasEm(l, uso, 'terraco');
    for (const p of mesasDe(uso, 'terraco')) if (p.id === 'mesa_solo') l.push({ y: p.y - T - 2, uid: p.uid, d: g => por(g, guardaSol(p.uid), p.x - 39, p.y - T - 83) });
    l.push({ y: 166, d(g) { sombra(g, 480, 165, 96, 5); por(g, carrinho(), 433, 102); } });
    l.push({ y: 404, d(g, t, amb) { sombra(g, 480, 402, 128, 10); por(g, fonte(), 421, 327); agua(g, t, amb); } });
    for (const p of pecas(uso, 'terraco', 'chao')) if (!ehMesa(p)) enfeitar(l, p);
    ARV.forEach(([x, y], k) => l.push({ y: (y + 1) * T - 1, d(g, t, amb) { const X = (x + 1) * T; sombra(g, X, (y + 1) * T - 2, 44, 5); por(g, arvore(k, !!amb.nevado), X - 36, (y + 1) * T - 98); } }));
    return l;
  },
  fundo(uso, amb) {
    return tela(LARG, ALT, g => {
      const s = sorteador(88), H = 134;
      for (let j = 0; j < H; j++) r(g, 0, j, LARG, 1, mistura(amb.ceu[0], amb.ceu[1], j / H));
      if (amb.clima === 'limpo') {
        if (amb.noite) { for (let i = 0; i < 130; i++) r(g, s() * LARG, s() * 80, 1 + (s() > .9), 1, s() > .3 ? '#f4f0ff' : '#9fb0e0'); elipse(g, 760, 30, 15, 15, '#f7efc9'); elipse(g, 767, 26, 13, 13, mistura(amb.ceu[0], amb.ceu[1], .2)); }
        else { const y = amb.claro ? 28 : 62, c = amb.claro ? '#fff3b0' : '#ffd08a'; for (const [n, a] of [[34, .12], [26, .2]]) { g.globalAlpha = a; elipse(g, 760, y, n, n, c); } g.globalAlpha = 1; elipse(g, 760, y, 16, 16, c); }
      }
      paisagem(g, 0, H, LARG, 3, amb, s); // montanhas e torres
      const pedra = ['#b5a389', '#a8967c', '#c0af95', '#9d8b72', '#b09a7c'].map(c => mistura(amb.molhado ? mistura(c, '#33302f', .4) : c, '#8f8a86', .15)), junta = amb.molhado ? '#4a4138' : '#75674f';
      g.save(); g.beginPath(); g.moveTo(0, ALT); for (let x = 0; x <= LARG; x += 2) g.lineTo(x, H + arco(Math.min(LARG - 1, x))); g.lineTo(LARG, ALT); g.clip();
      r(g, 0, H, LARG, ALT - H, junta);
      for (let y = H - 4, n = 0; y < ALT; y += 17, n++) for (let x = -(n * 37 % 40); x < LARG; ) { const w = 22 + s() * 26 | 0, c = pedra[s() * 5 | 0]; rr(g, x, y, w - 2, 15, c, 3); r(g, x + 2, y, w - 7, 1, mistura(c, '#fff3d6', .32)); r(g, x + 2, y + 14, w - 7, 1, mistura(c, '#2a1a10', .22)); for (let i = 0; i < 4; i++) r(g, x + 2 + s() * (w - 8), y + 3 + s() * 9, 1 + s() * 4, 1, mistura(c, s() > .5 ? '#3a2a1c' : '#fff3d6', .14)); if (s() > .9 && !amb.nevado) for (let i = 0; i < 4; i++) r(g, x + w - 3 + s() * 3, y + s() * 14, 2, 2, s() > .5 ? '#6f8f4a' : '#567a3c'); x += w; }
      for (let q = 0; q < 5; q++) { const R = 78 + q * 17; for (let i = 0, n = 26 + q * 6; i < n; i++) { const a = i / n * 6.283 + q * .13, c = q === 1 || q === 4 ? ['#a8503a', '#94442f', '#b8604a'][s() * 3 | 0] : pedra[s() * 5 | 0], x = 480 + Math.cos(a) * R, y = 396 + Math.sin(a) * R * .56; if (y > 522) continue; rr(g, x - 9, y - 5, 17, 9, junta, 2); rr(g, x - 8, y - 5, 15, 8, amb.molhado ? mistura(c, '#33302f', .35) : c, 2); r(g, x - 6, y - 5, 10, 1, mistura(c, '#fff3d6', .3)); } } // aneis em volta da fonte
      g.restore();
      if (amb.molhado) for (let i = 0; i < 30; i++) { const x = 30 + s() * 900, y = 170 + s() * 360, w = 12 + s() * 26; elipse(g, x, y, w, 4, mistura('#2a3150', amb.ceu[0], .3)); r(g, x - w * .4, y - 1, w * .7, 1, i % 3 ? '#8fa6d0' : '#ffb45a'); }
      if (amb.nevado) for (let i = 0; i < 130; i++) { const x = s() * LARG, y = H + 8 + s() * 400; if (Math.abs(x - 480) < 40 && s() > .3) continue; elipse(g, x, y, 10 + s() * 24, 2 + s() * 4 | 0, s() > .4 ? '#eef3fc' : '#d2ddf0'); }
      dobrar(g, LARG, 48, 96, arco, 1, q => { q.translate(0, -96); r(q, 0, 104, LARG, 34, mistura(amb.noite ? '#171d3b' : '#6f6a62', '#8d8474', .35));
        for (let x = 4; x < LARG; x += 13) { r(q, x - 1, 107, 9, 26, TRACO); for (let j = 0; j < 24; j++) { const n = Math.round(2 + 1.6 * Math.sin(j / 23 * Math.PI)); r(q, x + 3 - n, 108 + j, n * 2, 1, '#cfc4ad'); r(q, x + 3 - n, 108 + j, 1, 1, '#f3ead6'); r(q, x + 2 + n, 108 + j, 1, 1, '#94897a'); } }
        r(q, 0, 99, LARG, 10, TRACO); r(q, 0, 100, LARG, 8, '#d8cdb6'); r(q, 0, 100, LARG, 2, amb.nevado ? '#ffffff' : '#f6eedb'); r(q, 0, 106, LARG, 2, '#a1967f'); r(q, 0, 132, LARG, 8, TRACO); r(q, 0, 133, LARG, 6, '#c2b69e'); r(q, 0, 133, LARG, 1, '#efe5ce'); });
      if (!uso.solto) for (const p of pecas(uso, 'terraco', 'tapete')) desenharPeca(g, p, 0);
      for (const x of postes) { const b = arco(x); r(g, x - 4, 44, 9, 98 + b, TRACO); r(g, x - 3, 45, 7, 96 + b, '#cfc4ad'); r(g, x - 3, 45, 2, 96 + b, '#f3ead6'); r(g, x + 3, 45, 1, 96 + b, '#94897a'); for (let j = 0; j < 40 + b; j++) for (let k = 0; k < 2; k++) if (!amb.nevado) r(g, x + Math.sin(j / 5 + k * 3.1) * 6 - 1, 62 + j * 2, 3, 3, ['#3f7a42', '#5f9a4a', '#2f6338', '#d64f8a'][(j * 7 + k * 5) % 9 > 7 ? 3 : (j + k) % 3]); }
      dobrar(g, LARG, 154, 536, curvaFrente, -1, q => { q.translate(0, -536); r(q, 0, 536, LARG, 154, TRACO); blocos(q, 0, 549, LARG, 141, 22, 11, ['#a89a82', '#9c8e76', '#b3a58d', '#8f8169'], '#5d5344', 13); r(q, 0, 537, LARG, 11, '#d8cdb6'); r(q, 0, 537, LARG, amb.nevado ? 4 : 2, amb.nevado ? '#ffffff' : '#f6eedb'); r(q, 0, 546, LARG, 2, '#a1967f'); });
      degraus(g, 532, M.media.l); for (const x of [440, 508]) { r(g, x - 1, 517, 14, 83, TRACO); madeira(g, x, 518, 12, 82, M.media, x, 82); r(g, x, 518, 1, 82, M.media.h); }
      const canteiro = (x, y, w, k) => { y += y > 500 ? -curvaFrente(x + w / 2) : 0; r(g, x - 1, y - 1, w + 2, 18, TRACO); madeira(g, x, y, w, 16, M.escura, k, 8); for (let i = 6; i < w; i += 13) folhas(g, x + i, y - 3, 11, 9, 24, k * 31 + i, amb.nevado ? ['#f2f6ff'] : [['#e0563f', '#f0a07a'], ['#f3e6c4', '#c77ad0'], ['#ffd65a', '#f0a07a']][k % 3]); };
      for (let i = 1; i < 5; i++) { canteiro(0, 172 + i * 56, 22, i); canteiro(LARG - 22, 172 + i * 56, 22, i + 7); }
      for (const [x, k] of [[70, 15], [130, 16], [190, 17], [250, 18], [310, 19], [370, 20], [536, 21], [596, 22], [656, 23], [716, 24], [776, 25], [836, 26]]) canteiro(x, 552, 54, k);
    });
  },
  luz(uso, amb) {
    const f = []; for (const [x, y, r, c] of luzDasMesas(uso, 'terraco')) f.push([x, y, r + 8, c, amb.claro ? .25 : .8]);
    if (amb.acesas) for (let x = 60; x < LARG; x += 74) f.push([x, cordao(Math.min(923, x)) + 60, 110, '255,205,130', .5]);
    if (amb.noite && amb.clima === 'limpo') f.push([757, 30, 46, '235,235,255', 1]);
    f.push(...luzDasPecas(uso, 'terraco').map(([x, y, r, c, a]) => [x, y, r, c, amb.claro ? a * .25 : a]));
    f.push([480, 145, 90, '255,205,140', .6], [480, 570, 80, '255,180,100', .5]); f.push([480, 372, 130, '150,220,255', amb.claro ? .2 : .75]); for (const [x, y] of ARV) f.push([(x + 1) * T, y * T - 30, 70, '255,205,130', amb.claro ? .1 : .5]);
    return mapaDeLuz(f, { ...amb, sol: 0 }, g => r(g, 0, 0, LARG, ALT, amb.noite ? '#7a83ad' : amb.fora), () => ALT);
  },
  clima(g, uso, amb, t, calmo) {
    g.fillStyle = '#2a1a16'; for (let x = postes[0]; x < postes[3]; x += 2) g.fillRect(x, cordao(x) | 0, 2, 1);
    for (let x = postes[0] + 14, i = 0; x < postes[3]; x += 20, i++) { const y = cordao(x) | 0; g.fillStyle = '#2a1a16'; g.fillRect(x - 1, y, 3, 2); if (amb.acesas) { g.fillStyle = 'rgba(255,205,120,.25)'; g.fillRect(x - 4, y, 9, 10); } g.fillStyle = amb.acesas ? '#ffe9a8' : '#d9c79a'; g.fillRect(x - 1, y + 2, 3, 4); g.fillStyle = amb.acesas ? '#ffc04a' : '#a8956a'; g.fillRect(x - 1, y + 5, 3, 1); }
    const c = amb.clima;
    if (!amb.noite && (c === 'limpo' || c === 'nublado')) for (let i = 0; i < (c === 'nublado' ? 12 : 5); i++) { const x = (i * 197 + t * .005 * (1 + i % 3 * .4)) % (LARG + 120) - 110, y = 8 + i * 17 % 38; g.fillStyle = c === 'nublado' ? 'rgba(200,208,220,.85)' : 'rgba(255,255,255,.85)'; g.fillRect(x | 0, y + 6, 78, 7); g.fillRect(x + 12 | 0, y + 2, 44, 5); g.fillRect(x + 22 | 0, y - 2, 22, 5); }
    if (amb.molhado) {
      const forte = c === 'tempestade', v = forte ? -.35 : -.12; g.fillStyle = forte ? 'rgba(185,210,255,.5)' : 'rgba(170,200,255,.42)';
      for (let i = 0; i < (forte ? 420 : 230); i++) { const y = (t * (.34 + i % 5 * .05) * (forte ? 1.4 : 1) + i * 83) % ALT, x = ((i * 71.3 + y * v) % LARG + LARG) % LARG; g.fillRect(x | 0, y | 0, 1, 7); }
      for (let i = 0; i < 70; i++) { const f = (t / 420 + i * .37) % 1, x = i * 137 % LARG, y = 150 + i * 89 % 380; g.fillStyle = `rgba(200,220,255,${.45 - f * .45})`; g.fillRect(x - f * 5 | 0, y, 2, 1); g.fillRect(x + f * 5 | 0, y, 2, 1); }
    } else if (amb.nevado) { g.fillStyle = '#f4f8ff'; for (let i = 0; i < 260; i++) { const y = (t * (.022 + i % 4 * .008) + i * 47) % ALT, x = (i * 73.7 + Math.sin(t / 900 + i) * 9 + LARG) % LARG, k = i % 3 ? 1 : 2; g.fillRect(x | 0, y | 0, k, k); } }
    else if (c === 'neblina') for (let i = 0; i < 14; i++) { const w = 380 + i * 30, x = (i * 173 + t * (.008 + i % 3 * .004)) % (LARG + w) - w, h = g.createLinearGradient(x, 0, x + w, 0); h.addColorStop(0, 'rgba(205,214,230,0)'); h.addColorStop(.5, `rgba(205,214,230,${amb.noite ? .14 : .22})`); h.addColorStop(1, 'rgba(205,214,230,0)'); g.fillStyle = h; g.fillRect(x, 20 + i * 40, w, 50 + i % 3 * 14); }
    if (c === 'tempestade' && !calmo) { const f = t % 11000, a = f < 90 ? f / 90 : f < 900 ? 1 - (f - 90) / 810 : 0; if (a > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(150,175,255,${a * .22})`; g.fillRect(0, 0, LARG, ALT); g.restore(); if (f < 420) { const s = sorteador(t / 11000 | 0); let x = 120 + s() * 700, y = 0; g.fillStyle = '#f4f7ff'; while (y < 86) { g.fillRect(x | 0, y, 2, 5); y += 4; x += s() * 12 - 6; } } } }
  },
};

export const CENAS = { salao: { nome: 'Salão Principal', lugares: uso => lugaresDe(uso, 'salao'), bloqueios, moveis, fundo, luz, clima }, mezanino, terraco };
export const ligada = (cena, uso) => cena === 'salao' || uso.has(cena);
const miniaturas = new Map();
export function miniatura(id, amb, mobilia = []) { // para a loja
  if (!miniaturas.has(id)) miniaturas.set(id, tela(LARG, ALT, g => { const uso = new Set(); uso.pecas = { [id]: mobilia.map(([id, x, y], uid) => ({ uid, id, x, y })) }; por(g, CENAS[id].fundo(uso, amb), 0, 0); CENAS[id].moveis(uso).sort((a, b) => a.y - b.y).forEach(m => m.d(g, 1000, amb)); }));
  return miniaturas.get(id);
}
