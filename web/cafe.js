// Simulacao visual: porta, escolha de mesa, caminhada e poses. Sem IA, sem tokens.
import { sprite, quadroDe, NOMES, ANIM, W as SW, CHAO } from './sprites.js';
import { T, LARG, ALT, COLS, PORTA, cantos, caminho, porta, iluminar, guardaChuva, gato, gatoDorme, sono, acenderVelas, pecas, porUnidade, desenharPeca, sombra, zona, curvaFundo, ENFEITES, ehMesa, mesasEm, vidros } from './mapa.js';
import { por, meio } from './arte.js';
import { CENAS, PASSAGEM, ligada, vidrosMez } from './andares.js';
import { ambiente } from './tempo.js';
import { enfeitesDaFesta, ceuDaFesta, festaDe, fogosDe, virou } from './festas.js';

const VELOCIDADE = 92; // px por segundo
const NOTE = { traco: '#1a0d0b', corpo: '#59616f', claro: '#98a2b2', escuro: '#383e4a', tela: '#10222f' };
const BALCAO = { tx: 27, ty: 8, x: 660, y: 216 }; // onde o garcom espera
const SONO = 4 * 60e3; // parado ha tanto tempo, cochila
const TRANSICAO = 4; // segundos entre um clima e outro
// Clientes ilustres: [nivel do cafe, visual, nome]
export const VISITAS = [[2, 'escritora', 'Rita Skeeter, repórter'], [3, 'violinista', 'Argo Filch, zelador'], [4, 'capitao', 'Viktor Krum, apanhador'], [5, 'duquesa', 'Fleur Delacour, campeã'], [6, 'inventor', 'Olivaras, fabricante de varinhas'], [7, 'cantora', 'Celestina Warbeck, cantora'], [8, 'embaixador', 'Cornélio Fudge, ministro'], [9, 'imperatriz', 'Helena Ravenclaw, fantasma']];
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const silhuetas = new WeakMap();
const sorteio = l => l[Math.random() * l.length | 0];

export class Cafe {
  constructor(canvas) {
    this.canvas = canvas; this.g = canvas.getContext('2d');
    this.agentes = new Map(); this.fila = []; this.ganhos = [];
    this.uso = new Set(); this.inicio = true; this.proxima = 0; this.foco = null; this.t = 0;
    this.vista = 'salao'; this.pintados = new Map();
    this.amb = ambiente('noite', 'chuva'); this.troca = 0;
    this.gato = { x: 26 * T + 12, y: 16 * T, tx: 26, ty: 15, rota: [], pausa: 2, direita: true };
    this.barista = { x: 460, alvo: 460, pausa: 1 };
    this.garcom = { d: { id: 'garcom' }, cena: 'salao', ...BALCAO, dir: 'baixo', rota: [], fase: 'livre', espera: 0 };
    this.pedidos = []; this.rua = []; this.passante = 3;
    this.nivel = 0; this.visita = null; this.proximaVisita = 25; this.festaFixa = '';
  }

  decorar(lista, moveis) {
    const chave = lista.filter(i => !porUnidade(i)).join(), chaveM = JSON.stringify(moveis);
    if (chave === this.chaveUso) { if (chaveM !== this.chaveMoveis) this.mobiliar(moveis, chaveM); return; }
    this.chaveUso = chave; this.chaveMoveis = chaveM; this.uso = new Set(lista); this.uso.pecas = Object.groupBy(moveis.filter(m => m.cena), m => m.cena); this.uso.solto = !!this.edicao;
    this.livre = {}; this.moveis = {};
    for (const [id, c] of Object.entries(CENAS)) if (ligada(id, this.uso)) { this.livre[id] = c.bloqueios(this.uso); this.moveis[id] = c.moveis(this.uso); }
    if (!ligada(this.vista, this.uso)) this.vista = 'salao';
    this.pintados.clear(); this.velho = null; this.troca = 0; this.pintar();
    for (const a of this.agentes.values()) if (a.fase === 'dentro') { // andar aberto ou fechado
      if (!ligada(a.cena, this.uso)) Object.assign(a, { cena: 'salao', ...PASSAGEM, rota: [], sentado: false });
      if (a.saindo) this.sair(a.d.id, a);
    }
    this.reassentar();
    for (const a of this.agentes.values()) if (a.rota.length) this.rotear(a, a.destino); // um movel novo pode estar no caminho
    this.gato.rota = []; Object.assign(this.garcom, { cena: 'salao', ...BALCAO, rota: [], salto: null, fase: 'livre', cliente: null });
  }

  mobiliar(moveis, chave) { // uma peca mudou de lugar: ninguem perde a mesa, so desvia
    this.chaveMoveis = chave; this.uso.pecas = Object.groupBy(moveis.filter(m => m.cena), m => m.cena);
    for (const id of Object.keys(this.livre)) { this.livre[id] = CENAS[id].bloqueios(this.uso); this.moveis[id] = CENAS[id].moveis(this.uso); }
    this.reassentar();
    const refazer = () => { this.pintados.clear(); this.velho = null; this.troca = 0; this.pintar(); };
    clearTimeout(this.adiado); if (this.edicao) this.adiado = setTimeout(refazer, 250); else refazer(); // arrumando, luz e parede esperam a mao parar
    for (const a of [...this.agentes.values(), this.garcom, ...(this.visita ? [this.visita] : [])]) if (a.rota.length && a.destino) this.rotear(a, a.lugar || a.salto || a.destino);
    this.gato.rota = [];
  }

  reassentar() { // mesas mudaram: quem estava nelas vai junto; quem ficou sem lugar procura outro
    this.lugares = Object.keys(this.livre).flatMap(id => CENAS[id].lugares(this.uso)); const novos = new Map(this.lugares.map(l => [l.i, l])), dentro = [...this.agentes.values()].filter(a => a.fase === 'dentro' && !a.saindo);
    for (const a of dentro) if (a.lugar) {
      const l = novos.get(a.lugar.i), v = a.lugar; a.lugar = l || null; if (!l || (l.x === v.x && l.y === v.y && l.cena === v.cena)) continue;
      if (a.sentado && l.cena === a.cena) this.chegar(a); else { a.sentado = false; this.rotear(a, l); }
    }
    const v = this.visita, l = v?.lugar && novos.get(v.lugar.i);
    if (v?.lugar && !l) this.despedir(); else if (l && (l.x !== v.lugar.x || l.y !== v.lugar.y || l.cena !== 'salao')) { v.lugar = l; if (l.cena !== 'salao') this.despedir(); else if (v.sentado) this.chegar(v); else this.rotear(v, l); }
    for (const a of dentro) if (!a.lugar && (a.sentado || a.destino === undefined || this.escolher(a))) this.sentar(a);
  }

  // ---------- arrumar ----------
  arrumar(sim) { clearTimeout(this.adiado); this.edicao = sim ? { sel: null, foco: null, pega: null } : null; this.uso.solto = sim; this.pintados.clear(); this.velho = null; this.troca = 0; this.pintar(); }
  ponto(px, py) { return [px / this.escala, py / this.escala]; }
  desvio(p) { return this.vista === 'salao' && zona(p.id) === 'parede' ? curvaFundo(p.x) : 0; } // a parede faz curva nos cantos
  pecaEm(x, y) {
    const dentro = p => { const e = ENFEITES[p.id], d = this.desvio(p); return Math.abs(x - p.x) <= Math.max(12, e.w / 2) && y <= p.y + d + 4 && y >= p.y + d - Math.max(20, e.h); };
    return pecas(this.uso, this.vista, 'chao').filter(dentro).sort((a, b) => b.y - a.y)[0] || ['parede', 'tapete'].flatMap(z => pecas(this.uso, this.vista, z).filter(dentro))[0] || null;
  }
  soltas(g, t, z) { const p = this.edicao.pega; for (const q of [...pecas(this.uso, this.vista, z).filter(q => q.uid !== p?.uid), ...(p && zona(p.id) === z ? [p] : [])]) { g.save(); g.translate(0, this.desvio(q)); desenharPeca(g, q, t); g.restore(); } }
  marcar(g, p, cor) {
    const e = ENFEITES[p.id], x = Math.round(p.x - e.w / 2) - 4, y = p.y - e.h - 4 + this.desvio(p), w = e.w + 8, h = e.h + 8, q = (c, d) => { g.fillStyle = c; for (const [i, j, k, l] of [[0, 0, 8, 2], [0, 0, 2, 8], [w - 8, 0, 8, 2], [w - 2, 0, 2, 8], [0, h - 2, 8, 2], [0, h - 8, 2, 8], [w - 8, h - 2, 8, 2], [w - 2, h - 8, 2, 8]]) g.fillRect(x + i - d, y + j - d, k + d * 2, l + d * 2); };
    q('#1a0d0b', 1); q(cor, 0);
  }

  ambientar(fase, tempo) {
    if (this.amb.fase === fase && this.amb.clima === tempo) return;
    if (this.fundo) { this.velho = { fundo: this.fundo, luz: this.luz }; this.troca = TRANSICAO; }
    this.amb = ambiente(fase, tempo);
    this.pintados.clear(); if (this.fundo) this.pintar();
    if (!this.bomTempo) for (const a of this.agentes.values()) if (a.lugar?.cena === 'terraco' && this.escolher(a)?.cena !== 'terraco') this.sentar(a); // corre para dentro
  }

  pintar() {
    const c = CENAS[this.vista];
    if (!this.pintados.has(this.vista)) this.pintados.set(this.vista, { fundo: c.fundo(this.uso, this.amb), luz: c.luz(this.uso, this.amb) });
    Object.assign(this, this.pintados.get(this.vista));
  }

  get bomTempo() { return this.amb.clima === 'limpo' || this.amb.clima === 'nublado'; }
  ver(cena) { if (cena === this.vista || !ligada(cena, this.uso)) return; this.vista = cena; this.velho = null; this.troca = 0; this.pintar(); }
  verAgente(id) { const a = this.agentes.get(id); if (a) this.ver(a.cena); }
  andares() { return Object.entries(CENAS).filter(([id]) => ligada(id, this.uso)).map(([id, c]) => { const l = [...this.agentes.values()].filter(a => a.cena === id && a.fase === 'dentro'); return { id, nome: c.nome, n: l.length, chama: l.filter(a => a.d.estado === 'waiting').length }; }); }

  receber(estado) {
    this.nivel = estado.nivel?.n || 0; this.decorar(estado.em_uso, estado.moveis || []);
    const vivos = new Set(estado.agentes.map(a => a.id));
    this.comSubs = new Set(estado.agentes.filter(a => a.sub).map(a => a.session));
    for (const d of [...estado.agentes].sort((a, b) => a.sub - b.sub)) {
      let a = this.agentes.get(d.id);
      if (a && a.saindo) { this.agentes.delete(d.id); a = null; } // voltou antes de sair
      if (a) { if (a.d.estado === 'working' && d.estado === 'idle' && d.pronto) this.terminou(a); a.d = d; if (a.fase !== 'fora') this.juntar(a); continue; }
      a = { d, cena: 'salao', x: PORTA.x, y: PORTA.y, tx: PORTA.tx, ty: PORTA.ty, dir: 'cima', rota: [], lugar: null, fase: 'fora', passo: 0 };
      this.agentes.set(d.id, a);
      if (this.inicio) { // ja estava aqui quando a pagina abriu
        a.fase = 'dentro'; a.cafe = d.estado === 'idle'; this.sentar(a);
        if (a.lugar) this.chegar(a);
      } else this.fila.push(d.id);
    }
    for (const [id, a] of this.agentes) if (!vivos.has(id) && !a.saindo) this.sair(id, a);
    this.inicio = false;
  }

  terminou(a) { // comemora e pede um cafe
    a.festa = 1.7; a.cafe = false; if (this.pedidos.push(a.d.id) > 4) { const b = this.agentes.get(this.pedidos.shift()); if (b) b.cafe = true; }
  }

  servir(dt) { // barista prepara, garcom leva
    const c = this.garcom, b = this.barista, vai = destino => { this.rotear(c, destino); c.fase = destino === BALCAO ? 'volta' : 'leva'; };
    if (c.rota.length) { c.passo = (c.passo || 0) + dt; if (!this.mover(c, dt, 80) && c.salto) this.atravessar(c); return; }
    if ((c.espera -= dt) > 0) return;
    const a = this.agentes.get(c.cliente), serve = a && !a.saindo && a.lugar && a.sentado;
    if (c.fase === 'livre') {
      while (this.pedidos.length && !this.agentes.has(this.pedidos[0])) this.pedidos.shift();
      c.dir = 'baixo'; if (!this.pedidos.length) return;
      c.cliente = this.pedidos.shift(); c.fase = 'espera'; c.espera = 3.2; c.dir = 'esq'; b.alvo = 571; b.preparo = 3;
    } else if (c.fase === 'espera') {
      const l = serve && a.lugar, vaga = l && [[1, 0], [-1, 0], [0, 1], [2, 0], [0, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ tx: l.tx + x, ty: l.ty + y, cena: l.cena })).find(p => p.tx > 0 && p.tx < COLS && !this.livre[l.cena][p.ty * COLS + p.tx] && caminho(this.livre[l.cena], l.cena === 'salao' ? BALCAO : PORTA, p));
      if (vaga) vai({ ...vaga, x: vaga.tx * T + T / 2, y: (vaga.ty + 1) * T }); else { if (a) a.cafe = true; c.fase = 'livre'; }
    } else if (c.fase === 'leva') { if (serve) { a.cafe = true; c.dir = a.x > c.x ? 'dir' : 'esq'; } c.fase = 'entregue'; c.espera = .7; }
    else if (c.fase === 'entregue') vai(BALCAO);
    else { c.fase = 'livre'; c.cliente = null; }
  }

  // ---------- clientes ilustres ----------
  visitar(dt) { // entram de vez em quando, tomam um cafe e dao a vez se um agente precisar da mesa
    const v = this.visita;
    if (!v) {
      if (this.nivel < 2 || (this.proximaVisita -= dt) > 0) return; this.proximaVisita = 60;
      const usados = new Set([...this.agentes.values()].map(a => a.lugar?.i)), l = this.lugares.filter(l => l.cena === 'salao' && l.tipo !== 'grupo' && !usados.has(l.i)); if (l.length < 4 || this.edicao) return;
      const [, avatar, nome] = sorteio(VISITAS.filter(([n, a]) => n <= this.nivel && a !== this.ultimaVisita).concat(this.nivel === 2 ? [VISITAS[0]] : [])); this.ultimaVisita = avatar;
      this.visita = { visita: true, d: { id: 'visita', session: 'visita', nome, avatar, estado: 'idle', desde: Date.now() }, cena: 'salao', x: PORTA.x, y: PORTA.y, tx: PORTA.tx, ty: PORTA.ty, dir: 'cima', rota: [], fase: 'dentro', passo: 0, festa: 0, tempo: 80 + Math.random() * 130, lugar: sorteio(l) };
      return this.rotear(this.visita, this.visita.lugar);
    }
    if (v.rota.length) { v.passo += dt; if (this.mover(v, dt, 66)) return; if (v.saindo) { this.visita = null; this.proximaVisita = 150 + Math.random() * 300; } else { this.chegar(v); v.d.desde = Date.now(); } return; }
    if ((v.tempo -= dt) < 0) this.despedir(); else if (v.tempo < 200 && !v.cafe && v.sentado) v.cafe = Date.now() - v.d.desde > 5000;
  }
  despedir() { const v = this.visita; if (!v || v.saindo) return; Object.assign(v, { saindo: true, lugar: null, sentado: false, cafe: false }); this.rotear(v, { tx: PORTA.tx, ty: PORTA.ty, x: PORTA.x, y: PORTA.y }); }

  celebrar(escolhida) { this.festaFixa = escolhida; }

  passear(dt) { // gente na calcada
    if ((this.passante -= dt) < 0 && this.rua.length < 4) {
      const direita = Math.random() < .5; this.passante = 3 + Math.random() * (this.amb.noite || this.amb.molhado ? 14 : 8);
      this.rua.push({ id: `rua${Math.random() * 4 | 0}`, direita, x: direita ? -30 : LARG + 30, y: 586 + Math.random() * 12, vel: 32 + Math.random() * 22, cor: Math.random() * 90 | 0 });
    }
    for (const p of this.rua) p.x += (p.direita ? 1 : -1) * p.vel * dt;
    this.rua = this.rua.filter(p => p.x > -40 && p.x < LARG + 40);
  }

  sair(id, a) {
    if (a.fase === 'fora') { this.agentes.delete(id); this.fila = this.fila.filter(f => f !== id); return; }
    a.saindo = true; a.lugar = null; a.sentado = false;
    this.rotear(a, { tx: PORTA.tx, ty: PORTA.ty, x: PORTA.x, y: PORTA.y });
    for (const o of this.agentes.values()) if (o.fase === 'dentro' && !o.lugar && !o.saindo) this.sentar(o);
  }

  // ---------- mesas ----------
  escolher(a) {
    const ocupados = new Set(), porMesa = new Map();
    for (const o of this.agentes.values()) if (o.lugar && o !== a) {
      ocupados.add(o.lugar.i);
      if (!porMesa.has(o.lugar.mesa)) porMesa.set(o.lugar.mesa, new Set());
      porMesa.get(o.lugar.mesa).add(o.d.session);
    }
    const v = this.visita?.lugar?.i, todos = this.lugares.filter(l => !ocupados.has(l.i)), semVisita = todos.filter(l => l.i !== v), livres = semVisita.length ? semVisita : todos, coberto = l => l.cena !== 'terraco' || this.bomTempo;
    const vagos = tipo => livres.filter(l => l.tipo === tipo && coberto(l));
    const grupo = vagos('grupo');
    if (a.d.sub || this.comSubs.has(a.d.session)) {
      const daTurma = grupo.filter(l => porMesa.get(l.mesa)?.has(a.d.session));
      const vazias = grupo.filter(l => !porMesa.has(l.mesa));
      if (daTurma.length) return sorteio(daTurma);
      if (vazias.length) return sorteio(vazias);
      if (grupo.length) return sorteio(grupo);
    }
    for (const op of [vagos('solo'), vagos('balcao'), grupo, livres]) if (op.length) return sorteio(op);
    return null;
  }

  sentar(a) {
    const l = this.escolher(a);
    if (l && l.i === this.visita?.lugar?.i) this.despedir();
    a.lugar = l; a.sentado = false;
    // Casa cheia: espera em pe perto da porta ate vagar.
    const [ex, ey] = [15 + (a.d.id.length * 7 + a.d.desde) % 9, 18];
    this.rotear(a, l || { tx: ex, ty: ey, x: ex * T + T / 2, y: (ey + 1) * T });
  }

  juntar(a) { // quem ganhou subagentes muda para uma mesa de grupo
    if (a.d.sub || a.saindo || !this.comSubs.has(a.d.session) || a.lugar?.tipo === 'grupo') return;
    if (this.escolher(a)?.tipo === 'grupo') this.sentar(a);
  }

  rotear(a, destino) {
    a.destino = destino; a.salto = null;
    if (a.cena !== (destino.cena || 'salao')) { a.salto = destino; destino = a.cena === 'salao' ? PASSAGEM : PORTA; } // vai pela escada
    const c = caminho(this.livre[a.cena], a, destino) || [{ tx: destino.tx, ty: destino.ty }];
    a.rota = c.map(p => ({ ...p, x: p.tx * T + T / 2, y: (p.ty + 1) * T }));
    a.rota.push({ tx: destino.tx, ty: destino.ty, x: destino.x, y: destino.y });
  }

  atravessar(a) {
    const p = a.cena === 'salao' ? PORTA : PASSAGEM;
    Object.assign(a, { cena: a.cena === 'salao' ? a.salto.cena : 'salao', x: p.x, y: p.y, tx: p.tx, ty: p.ty });
    this.rotear(a, a.salto);
  }

  chegar(a) {
    a.rota = []; a.salto = null; a.cena = a.lugar?.cena || 'salao';
    if (a.lugar) Object.assign(a, { x: a.lugar.x, y: a.lugar.y, tx: a.lugar.tx, ty: a.lugar.ty, sentado: true, dir: a.lugar.frente ? 'baixo' : 'cima' });
    else a.dir = 'baixo';
  }

  // ---------- quadro ----------
  mover(o, dt, vel) {
    let resto = vel * dt;
    while (o.rota.length && resto > 0) {
      const p = o.rota[0], dx = p.x - o.x, dy = p.y - o.y, dist = Math.hypot(dx, dy);
      if (dist > .5) o.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'dir' : 'esq') : (dy > 0 ? 'baixo' : 'cima');
      if (dist <= resto) { o.x = p.x; o.y = p.y; o.tx = p.tx; o.ty = p.ty; o.rota.shift(); resto -= dist; }
      else { o.x += dx / dist * resto; o.y += dy / dist * resto; resto = 0; }
    }
    return o.rota.length > 0;
  }

  atualizar(dt) {
    this.t += dt * 1000; this.troca = Math.max(0, this.troca - dt);
    if (this.fila.length && this.t > this.proxima) {
      const a = this.agentes.get(this.fila.shift());
      if (a) { a.fase = 'dentro'; this.sentar(a); this.proxima = this.t + 550; }
    }
    this.servir(dt); this.passear(dt); this.visitar(dt);
    for (const [id, a] of this.agentes) {
      a.festa = Math.max(0, (a.festa || 0) - dt);
      if (a.fase === 'fora' || !a.rota.length) continue;
      a.passo += dt;
      if (this.mover(a, dt, VELOCIDADE)) continue;
      if (a.salto) this.atravessar(a); else if (a.saindo) this.agentes.delete(id); else this.chegar(a);
    }
    this.ganhos = this.ganhos.filter(k => (k.v += dt) < 1.6);
    const c = this.gato;
    if (this.uso.has('gato')) {
      if (this.mover(c, dt, 38)) c.direita = c.dir === 'dir' || (c.dir !== 'esq' && c.direita);
      else if ((c.pausa -= dt) < 0) {
        c.dorme = !c.dorme && Math.random() < .4; c.pausa = c.dorme ? 25 + Math.random() * 35 : 3 + Math.random() * 9; if (c.dorme) return this.atender(dt);
        const p = { tx: Math.random() * COLS | 0, ty: 5 + Math.random() * 16 | 0 };
        if (!this.livre.salao[p.ty * COLS + p.tx]) c.rota = (caminho(this.livre.salao, c, p) || []).map(q => ({ ...q, x: q.tx * T + T / 2, y: (q.ty + 1) * T }));
      }
    }
    this.atender(dt);
  }

  atender(dt) {
    const b = this.barista;
    if (Math.abs(b.alvo - b.x) > 1) b.x += Math.sign(b.alvo - b.x) * 40 * dt;
    else if (b.preparo > 0) b.preparo -= dt;
    else if ((b.pausa -= dt) < 0) { b.pausa = 2 + Math.random() * 5; b.alvo = 385 + Math.random() * 190; }
  }

  ganho(k) {
    const a = this.agentes.get(k.id);
    if (a && a.fase !== 'fora') this.ganhos.push({ cena: a.cena, x: a.x, y: this.topo(a) - 4, v: 0, texto: `+${k.bits}${k.graos ? ` e +${k.graos} galeão` : ''}`, graos: k.graos });
  }

  redimensionar(largura, altura) {
    const escala = Math.max(.5, Math.min(largura / LARG, altura / ALT));
    this.escala = escala; this.s = globalThis.RASCUNHO ? 1 : Math.max(1, Math.ceil(escala * devicePixelRatio));
    this.canvas.width = LARG * this.s; this.canvas.height = ALT * this.s;
    this.canvas.style.width = `${LARG * escala}px`; this.canvas.style.height = `${ALT * escala}px`;
  }

  desenhar() {
    if (!this.fundo) return;
    const g = this.g, t = this.t;
    g.setTransform(this.s, 0, 0, this.s, 0, 0); g.imageSmoothingEnabled = false;
    const k = 1 - this.troca / TRANSICAO; // cena antiga dissolvendo na nova
    if (k < 1) por(g, this.velho.fundo, 0, 0); else this.velho = null;
    g.globalAlpha = k; por(g, this.fundo, 0, 0); g.globalAlpha = 1;
    const dentro = [...this.agentes.values()].filter(a => a.fase === 'dentro' && a.cena === this.vista), salao = this.vista === 'salao', agora = new Date(), festa = this.festaFixa || festaDe(agora), vs = salao ? vidros(this.uso) : this.vista === 'mezanino' ? vidrosMez(this.uso) : [];
    if (salao && this.visita) dentro.push(this.visita); this.virada = festa === 'reveillon' && virou(agora);
    if (salao) porta(g, dentro.some(a => a.rota.length && Math.abs(a.x - PORTA.x) < 30 && a.y > 490));

    const ed = this.edicao, pega = ed?.pega; if (ed) { this.soltas(g, t, 'tapete'); this.soltas(g, t, 'parede'); }
    const itens = this.moveis[this.vista].filter(i => !pega || i.uid === undefined || i.uid !== pega.uid);
    if (pega && ehMesa(pega)) mesasEm(itens, Object.assign(new Set(this.uso), { pecas: { [this.vista]: [pega] } }), this.vista); else if (pega && zona(pega.id) === 'chao') itens.push({ y: pega.y, d: () => { sombra(g, pega.x, pega.y - 1, ENFEITES[pega.id].w + 6, 4); desenharPeca(g, pega, t); } });
    const levado = a => pega && a.sentado && a.lugar.mesa === pega.uid ? [pega.x - pega.origem.x, pega.y - pega.origem.y] : null, junto = (a, f) => { const v = levado(a); if (!v) return f(); g.save(); g.translate(...v); f(); g.restore(); }; // a mesa leva quem esta sentado
    for (const a of dentro) {
      const dy = levado(a)?.[1] || 0; itens.push({ y: a.y + dy + (a.sentado && a.lugar.frente ? -.5 : .8), d: () => junto(a, () => this.avatar(g, a, t)) });
      if (a.sentado) itens.push({ y: dy + (a.lugar.tipo === 'balcao' ? 189.5 : a.lugar.frente ? a.y + 1.5 : a.y - 30), d: () => junto(a, () => this.notebook(g, a, t)) });
    }
    if (salao) itens.push({ y: 156, d: () => {
      const b = this.barista, anda = Math.abs(b.alvo - b.x) > 1;
      const anim = anda ? 'andar' : b.preparo > 0 ? 'digitar' : 'parado';
      por(g, sprite('barista', anda ? (b.alvo > b.x ? 'dir' : 'esq') : b.preparo > 0 ? 'cima' : 'baixo', anim, quadroDe(anim, t)), Math.round(b.x) - SW / 2, 172 - CHAO);
    } });
    const gc = this.garcom; if (gc.cena === this.vista) itens.push({ y: gc.y, d: () => {
      const anda = gc.rota.length > 0, leva = gc.fase === 'leva', anim = leva ? 'servir' : anda ? 'andar' : 'parado';
      this.emPe(g, sprite('garcom', gc.dir, anim, anda ? quadroDe('andar', gc.passo * 1000) : leva ? 0 : quadroDe('parado', t)), gc, gc.cena === 'terraco');
    } });
    if (salao) for (const p of this.rua) itens.push({ y: p.y, d: () => { const chove = this.amb.molhado || this.amb.nevado, img = sprite(p.id, p.direita ? 'dir' : 'esq', chove ? 'guarda' : 'andar', quadroDe('andar', t * p.vel / 60)); this.emPe(g, img, p, true); if (chove) guardaChuva(g, img, meio(p.x) - SW / 2, meio(p.y) - CHAO, p.cor); } });
    if (this.vista === 'mezanino') itens.push({ y: 349, d: () => {
      por(g, sprite('pianista', 'cima', 'tocar', quadroDe('tocar', t), true), 480 - SW / 2, 352 - CHAO);
      for (let i = 0; i < 3; i++) { const f = (t / 3200 + i / 3) % 1, x = 500 + i * 9 + Math.sin(f * 7 + i) * 5 | 0, y = 288 - f * 34 | 0; g.globalAlpha = Math.min(1, (1 - f) * 1.8); g.fillStyle = ['#ffd35a', '#bfe6f7', '#ffb0a0'][i]; g.fillRect(x, y, 3, 3); g.fillRect(x + 2, y - 6, 1, 7); g.fillRect(x + 3, y - 6, 2, 2); } g.globalAlpha = 1;
    } });
    if (salao && this.uso.has('gato')) { const c = this.gato; itens.push({ y: c.y, d: () => { g.fillStyle = 'rgba(18,6,10,.3)'; g.fillRect(Math.round(c.x) - 9, Math.round(c.y) - 2, 18, 3); if (c.dorme) gatoDorme(g, Math.round(c.x) - 14, Math.round(c.y) - 14, t); else gato(g, Math.round(c.x) - 14, Math.round(c.y) - 20, c.direita, c.rota.length > 0, t); } }); }
    enfeitesDaFesta(itens, festa, this.vista, vs, agora);
    itens.sort((a, b) => a.y - b.y).forEach(i => i.d(g, t, this.amb));
    if (k < 1) iluminar(g, this.velho.luz, t, 1 - k);
    iluminar(g, this.luz, t, ed ? k * .5 : k); // mais claro para enxergar os cantos
    acenderVelas(g, this.amb);
    CENAS[this.vista].clima(g, this.uso, this.amb, t, calmo.matches);
    ceuDaFesta(g, festa, this.vista, t, this.amb, vs, fogosDe(agora, this.festaFixa), calmo.matches, agora);
    if (this.vista !== 'terraco') por(g, cantos(), 0, 0);
    for (const a of dentro) if (a.sentado && a.d.estado !== 'idle') junto(a, () => this.brilhoTela(g, a, t));
    for (const a of dentro) junto(a, () => this.etiqueta(g, a));
    g.textAlign = 'center'; const equipe = (id, x, y) => this.texto(g, NOMES[id], Math.round(x), Math.round(y), '#c9f0c0'); // quem trabalha no castelo
    if (salao) equipe('barista', this.barista.x, 110); if (gc.cena === this.vista) equipe('garcom', gc.x, Math.min(ALT - 4, gc.y + 9)); if (this.vista === 'mezanino') equipe('pianista', 480, 362);
    for (const a of dentro) if (!a.saindo) junto(a, () => this.balao(g, a, t));
    if (ed) { const l = pecas(this.uso, this.vista, 'chao').concat(pecas(this.uso, this.vista, 'parede'), pecas(this.uso, this.vista, 'tapete')); for (const p of l) if (!pega && (p.uid === ed.sel || p.uid === ed.foco)) this.marcar(g, p, p.uid === ed.sel ? '#ffd35a' : '#fff3d6'); if (pega) this.marcar(g, pega, pega.motivo ? '#ff6b57' : '#8ad07a'); }
    g.textAlign = 'center';
    for (const k of this.ganhos) if (k.cena === this.vista) { g.globalAlpha = Math.min(1, 2.4 - k.v * 1.5); this.texto(g, k.texto, k.x, k.y - k.v * 20, k.graos ? '#ffd35a' : '#d8ffb0', 10); }
    g.globalAlpha = 1;
  }

  // Quanto o sprite desce ou sobe para casar com a cadeira
  ajuste(a) { return !a.sentado ? 0 : a.lugar.tipo === 'balcao' ? -5 : a.lugar.frente ? 10 : 3; }
  topo(a) { return a.y - 54 + this.ajuste(a); }

  // Sombra projetada: a silhueta deitada no chao, comprida de manha e a tarde.
  projetar(g, img, x, y, fora) {
    const a = this.amb, sol = a.sol > 0 && (fora || y < 330), dir = a.fase === 'amanhecer' ? 1 : -1, comprida = a.claro ? .42 : .8;
    if (!sol && !(fora && a.acesas)) return;
    let s = silhuetas.get(img); if (!s) { s = document.createElement('canvas'); s.width = img.width; s.height = img.height; const q = s.getContext('2d'); q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#12060a'; q.fillRect(0, 0, s.width, s.height); silhuetas.set(img, s); }
    g.save(); g.globalAlpha = sol ? .26 : .16; g.translate(x, y - 1); g.transform(1, 0, -dir * comprida, sol ? .36 : .22, 0, 0); por(g, s, -SW / 2, -CHAO); g.restore();
  }
  refletir(g, img, x, y) { g.save(); g.beginPath(); g.rect(x - 20, y, 40, 17); g.clip(); g.globalAlpha = .13; g.translate(x, y); g.scale(1, -1); por(g, img, -SW / 2, -CHAO); g.restore(); } // piso encerado
  emPe(g, img, o, fora) { const x = meio(o.x), y = meio(o.y); if (!fora || this.amb.molhado) this.refletir(g, img, x, y); this.projetar(g, img, x, y, fora); this.pisar(g, o); por(g, img, x - SW / 2, y - CHAO); }

  pisar(g, o) { g.fillStyle = 'rgba(18,6,10,.34)'; g.fillRect(Math.round(o.x) - 12, Math.round(o.y) - 3, 24, 4); g.fillRect(Math.round(o.x) - 9, Math.round(o.y) - 4, 18, 6); }

  gesto(a, t) {
    if (a.rota.length) return 'andar';
    if (a.d.estado === 'waiting' && !a.saindo) return 'acenar';
    if (a.festa > 0 || (this.virada && a.d.estado === 'idle' && (t / 1000 + a.x) % 9 < 1.4)) return 'comemorar';
    const n = a.lugar ? a.lugar.i * 1.7 : 0, s = t / 1000 + n;
    if (a.d.estado === 'working') return a.sentado ? s % 17 > 14 ? 'pensar' : 'digitar' : 'parado';
    if (Date.now() - a.d.desde > SONO && a.sentado) return 'dormir';
    return a.cafe && s % 13 < 2.4 ? 'beber' : s % 39 > 37.1 ? 'espreguicar' : 'parado';
  }

  avatar(g, a, t) {
    const chuva = (a.cena === 'terraco' ? !a.sentado : a.cena === 'salao' && a.y > 515) && (this.amb.molhado || this.amb.nevado);
    const anim = chuva ? a.rota.length ? 'guarda' : 'abrigo' : this.gesto(a, t), [n, ms] = ANIM[anim], x = meio(a.x), y = meio(a.y) - CHAO + this.ajuste(a);
    if (anim !== a.anim) { a.anim = anim; a.anim0 = t; }
    const q = anim === 'andar' || anim === 'guarda' ? quadroDe('andar', a.passo * 1000) : anim === 'comemorar' ? quadroDe(anim, (1.7 - a.festa) * 1000) : ((t - a.anim0) / ms | 0) % n;
    if (a.d.id === this.foco) { g.fillStyle = 'rgba(255,232,130,.8)'; g.fillRect(x - 15, Math.round(a.y) - 1, 30, 2); }
    const img = sprite(a.d.avatar, a.dir, anim, q, a.sentado); if (a.sentado) por(g, img, x - SW / 2, y); else this.emPe(g, img, a, a.cena === 'terraco' || (a.cena === 'salao' && a.y > 515));
    if (anim === 'dormir') sono(g, x + 9, y + 20, t);
    if (chuva) guardaChuva(g, img, x - SW / 2, y, a.d.id.charCodeAt(a.d.id.length - 1));
  }

  notebook(g, a, t) {
    const [x, y] = a.lugar.note, q = (dx, dy, w, h, c) => { g.fillStyle = c; g.fillRect(x + dx, y + dy, w, h); };
    if (a.visita) ; else if (a.d.estado === 'idle') { // pausa para o cafe
      q(-1, 7, 20, 7, NOTE.traco); q(0, 8, 18, 5, NOTE.corpo); q(0, 8, 18, 1, NOTE.claro); q(0, 12, 18, 1, NOTE.escuro);
    } else if (a.lugar.frente) { // tampa virada para nos
      q(-1, -1, 20, 14, NOTE.traco); q(0, 0, 18, 12, NOTE.corpo); q(0, 0, 18, 1, NOTE.claro); q(0, 0, 1, 11, NOTE.claro); q(0, 10, 18, 2, NOTE.escuro); q(7, 4, 4, 3, '#ffd27a'); q(8, 3, 2, 1, '#ffd27a');
    } else {
      q(-1, -1, 20, 13, NOTE.traco); q(0, 0, 18, 11, NOTE.corpo); q(1, 1, 16, 9, NOTE.tela); q(-2, 11, 22, 4, NOTE.traco); q(-1, 12, 20, 2, NOTE.claro);
      for (let i = 0; i < 4; i++) { const n = (t / 260 + i * 5 + a.lugar.i * 3 | 0) % 9; q(2 + i % 2 * 2, 2 + i * 2, a.d.estado === 'waiting' ? 4 : 3 + n, 1, ['#7dff8a', '#5ff0ff', '#ffd35a', '#ff8fb0'][i]); }
    }
    if (a.cafe && a.anim !== 'beber') { // a caneca que o elfo trouxe
      const cx = 20; q(cx, 3, 8, 11, NOTE.traco); q(cx + 7, 6, 4, 6, NOTE.traco); q(cx + 8, 7, 2, 4, '#8a5a2c'); q(cx + 1, 4, 6, 9, '#d98a2c'); q(cx + 1, 6, 1, 7, '#f7c56a'); q(cx + 1, 4, 6, 2, '#fff8ea'); q(cx + 2, 6, 2, 1, '#fff8ea'); q(cx + 1, 11, 6, 1, '#8a5a2c');
    }
  }

  brilhoTela(g, a, t) { // a tela ilumina quem trabalha
    const [x, y] = a.lugar.note, cy = a.lugar.frente ? y - 6 : y + 5, h = g.createRadialGradient(x + 9, cy, 1, x + 9, cy, 17);
    const f = a.d.estado === 'waiting' ? .2 : .24 + Math.sin(t / 170 + a.lugar.i) * .05;
    h.addColorStop(0, `rgba(120,220,255,${f})`); h.addColorStop(1, 'rgba(120,220,255,0)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = h; g.fillRect(x - 8, cy - 17, 34, 34); g.restore();
  }

  balao(g, a, t) {
    if (a.rota.length && a.d.estado !== 'waiting') return;
    const x = Math.round(a.x), y = Math.round(this.topo(a)), q = (dx, dy, w, h, c) => { g.fillStyle = c; g.fillRect(x + dx, dy, w, h); }, K = '#1a0d0b';
    if (a.d.estado === 'waiting') {
      const k = y - 30 - Math.round(Math.abs(Math.sin(t / 240)) * 4);
      q(-9, k + 1, 18, 20, K); q(-10, k + 2, 20, 18, K); q(-3, k + 21, 6, 2, K); q(-2, k + 23, 4, 2, K);
      q(-8, k + 2, 16, 18, '#ffc83a'); q(-9, k + 3, 18, 16, '#ffc83a'); q(-8, k + 2, 16, 2, '#fff0a8'); q(-9, k + 16, 18, 3, '#dd8f22'); q(-2, k + 19, 4, 3, '#dd8f22'); q(-1, k + 22, 2, 2, '#dd8f22');
      q(-2, k + 5, 4, 8, '#a3202a'); q(-2, k + 5, 2, 8, '#d8343c'); q(-2, k + 15, 4, 3, '#a3202a');
    } else if (a.d.estado === 'working') {
      if (a.sentado && !a.lugar.frente) return; // de costas, a tela do notebook ja mostra o trabalho
      const n = t / 300 % 4 | 0;
      q(-10, y - 13, 20, 9, K); q(-9, y - 14, 18, 11, K); q(-2, y - 3, 4, 2, K); q(-9, y - 13, 18, 9, '#fff3dc'); q(-8, y - 5, 16, 1, '#d9c2a0'); q(-1, y - 4, 2, 2, '#fff3dc');
      for (let i = 0; i < 3; i++) q(-6 + i * 5, y - 10, 3, 3, i < n ? '#8a4f2c' : '#e6d3b4');
    } else if (a.d.pronto) {
      q(-8, y - 15, 16, 13, K); q(-7, y - 14, 14, 11, '#4a9a4e'); q(-7, y - 14, 14, 2, '#8ad07a'); q(-7, y - 5, 14, 2, '#2f6d3a');
      for (const [i, j] of [[-5, -9], [-4, -8], [-3, -7], [-2, -7], [-1, -8], [0, -9], [1, -10], [2, -11], [3, -12]]) q(i, y + j, 2, 2, '#fff');
    }
  }

  texto(g, s, x, y, cor, tam = 8) {
    g.font = `bold ${tam}px Consolas, "Courier New", monospace`;
    g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(26,13,11,.92)'; g.strokeText(s, x, y); g.fillStyle = cor; g.fillText(s, x, y);
  }

  etiqueta(g, a) {
    const max = a.visita ? 40 : a.sentado && a.lugar.tipo !== 'solo' ? 10 : 20; // nas mesas de grupo os vizinhos ficam perto
    const foco = a.d.id === this.foco, n = a.d.nome;
    g.textAlign = 'center';
    // Quem esta de frente tem a mesa abaixo: o nome vai na borda dela.
    const quem = NOMES[a.d.avatar], y = !a.sentado ? Math.min(ALT - (quem ? 12 : 4), a.y + 9) : a.lugar.frente ? a.y + (a.lugar.tipo === 'solo' ? 32 : 19) : a.y + 9;
    if (quem) this.texto(g, quem, a.x, y, '#ffd97a', foco ? 10 : 8); // personagem em cima, projeto embaixo
    this.texto(g, foco || n.length <= max ? n : `${n.slice(0, max - 1).trim()}…`, a.x, y + (quem ? foco ? 10 : 8 : 0), a.visita ? '#ffd98a' : a.d.sub ? '#bfe6f7' : '#fff3d6', foco ? 10 : 8);
  }

  em(px, py) { // agente sob o ponteiro, em pixels da tela
    const x = px / this.escala, y = py / this.escala;
    let melhor = null;
    for (const a of this.agentes.values()) if (a.fase === 'dentro' && a.cena === this.vista && !a.saindo && Math.abs(x - a.x) < 15 && y < a.y + 5 && y > this.topo(a) - 28 && (!melhor || a.y > melhor.y)) melhor = a;
    return melhor?.d.id ?? null;
  }
}
