// Confere, com toda a decoracao ligada, que da para chegar a cada lugar e
// simula 40 agentes entrando e saindo. Abra /teste.html (tudo) ou
// /teste.html?parte=salao, mezanino, terraco, garcom, moveis ou chuva: cada parte e independente.
import { Cafe } from './cafe.js';
import { PORTA, caminho } from './mapa.js';
import { CENAS, PASSAGEM } from './andares.js';
import { motivo, perto } from './arrumar.js';
import { festaDe, fogosDe, faltaVirada } from './festas.js';
import { FASES, CLIMAS, faseDe } from './tempo.js';
const parte = new URLSearchParams(location.search).get('parte'), faz = p => !parte || parte === p;
const erros = [], ok = (c, m) => { if (!c) erros.push(m); };
const catalogo = await (await fetch('/catalogo.json')).json(), tudo = catalogo.map(i => i.id); let uid = 1;
const moveis = catalogo.flatMap(i => [...(i.lugares || []).map(([x, y]) => ({ uid: uid++, id: i.id, x, y, cena: 'salao' })), ...(i.mobilia || []).map(([id, x, y]) => ({ uid: uid++, id, x, y, cena: i.id }))]);
const usoTudo = new Set(tudo); usoTudo.pecas = Object.groupBy(moveis, m => m.cena); const deFabrica = structuredClone(moveis);
for (const m of moveis) { const q = motivo(usoTudo, m.cena, m); ok(!q, `lugar de fabrica ruim: ${m.id} ${m.x},${m.y} em ${m.cena}: ${q}`); }
for (const [id, cena] of Object.entries(CENAS)) {
  const b = cena.bloqueios(usoTudo);
  for (const l of cena.lugares(usoTudo)) ok(l.cena === id && caminho(b, PORTA, l), `lugar ${l.i} (${l.mesa}) inacessivel`);
  if (id === 'salao') ok(caminho(b, PORTA, PASSAGEM), 'escada inacessivel');
}
const LUGARES = Object.values(CENAS).flatMap(c => c.lugares(usoTudo)); ok(LUGARES.length >= 20 && new Set(LUGARES.map(l => l.i)).size === LUGARES.length, 'poucos lugares');
let c; const abrir = () => { c = new Cafe(document.createElement('canvas')); c.redimensionar(960, 600); c.receber(estado([])); c.ambientar('dia', 'limpo'); c.atualizar(5); };
const ag = (id, session, sub) => ({ id, session, sub, nome: id, avatar: 'av_leo', estado: 'working', desde: 1 });
const estado = agentes => ({ agentes, em_uso: tudo, moveis });
const rodar = s => { for (let i = 0; i < s * 20; i++) { c.atualizar(.05); if (i % 40 === 0) c.desenhar(); } };
abrir();
for (const v of Object.keys(CENAS)) if (faz(v)) { c.ver(v); ok(c.vista === v, `nao abriu ${v}`);
for (const f of Object.keys(FASES)) for (const k of Object.keys(CLIMAS)) { c.ambientar(f, k); for (let i = 0; i < 3; i++) { c.atualizar(2.1); c.desenhar(); } ok(!c.velho, `transicao presa em ${v}/${f}/${k}`); }
}
if (faz('chuva')) { abrir(); // clientes ilustres entram, sentam e dao a vez; as tres festas desenham em todo andar
  const nivel = { n: 9 }, com = l => ({ ...estado(l), nivel }); c.receber(com([])); rodar(60); ok(c.visita?.sentado, 'cliente ilustre deveria estar sentado'); const lugar = c.visita?.lugar.i;
  c.receber(com(Array.from({ length: 59 }, (_, i) => ag(`v${i}`, `v${i}`, false)))); rodar(90); ok(!c.visita || c.visita.saindo, 'cliente ilustre deveria dar a vez'); ok([...c.agentes.values()].filter(a => a.sentado).length === LUGARES.length && [...c.agentes.values()].some(a => a.lugar?.i === lugar), 'faltou agente sentado');
  for (const f of ['reveillon', 'junina', 'bruxas', 'nenhuma']) { c.celebrar(f); for (const v of Object.keys(CENAS)) { c.ver(v); for (let i = 0; i < 6; i++) { c.atualizar(.7); c.desenhar(); } } }
  const D = (m, d, h) => festaDe(new Date(2026, m - 1, d, h || 12)); ok(D(12, 29) === 'nenhuma' && D(12, 31) === 'reveillon' && D(1, 1) === 'reveillon' && D(1, 2) === 'nenhuma' && D(6, 24) === 'junina' && D(10, 31) === 'bruxas', 'data especial errada'); ok(fogosDe(new Date(2026, 11, 31, 12)) === 0 && fogosDe(new Date(2026, 11, 31, 21)) > 0 && fogosDe(new Date(2027, 0, 1, 0, 5)) === 1 && faltaVirada(new Date(2026, 11, 31, 23, 59, 30)) === 30, 'hora dos fogos errada'); }
const horas = Array.from({ length: 24 * 60 }, (_, i) => new Date(2026, 0, 1 + (i / 24 | 0), i % 24));
ok(new Set(horas.map(faseDe)).size === 4, 'faltou fase do dia');
if (faz('garcom')) { abrir();
const solos = Array.from({ length: 5 }, (_, i) => ag(`s${i}`, `s${i}`, false));
c.receber(estado(solos)); ok(c.agentes.get('s0').fase === 'fora', 'deveria entrar pela porta'); rodar(40);
ok([...c.agentes.values()].every(a => a.sentado && a.lugar.tipo === 'solo'), 'sozinhos deveriam sentar em mesa individual');
const subs = Array.from({ length: 4 }, (_, i) => ag(`s0/${i}`, 's0', true));
c.receber(estado([...solos, ...subs])); rodar(40);
const turma = [...c.agentes.values()].filter(a => a.d.session === 's0');
ok(turma.length === 5 && turma.every(a => a.sentado && a.lugar.mesa === turma[0].lugar.mesa && a.lugar.tipo === 'grupo'), 'turma deveria dividir a mesa');
// quem termina comemora e recebe o cafe do garcom, em qualquer andar
c.receber(estado([...solos, ...subs].map(a => ({ ...a, estado: 'idle', pronto: true, desde: Date.now() })))); ok(c.pedidos.length > 0, 'ninguem pediu cafe'); rodar(260);
ok([...c.agentes.values()].every(a => a.cafe), `sem cafe: ${[...c.agentes.values()].filter(a => !a.cafe).map(a => a.d.id)}`); ok(c.garcom.fase === 'livre' && c.garcom.cena === 'salao', `garcom perdido: ${c.garcom.fase}`);
}
const muitos = Array.from({ length: 66 }, (_, i) => ag(`m${i}`, `m${i}`, false));
const sentados = () => [...c.agentes.values()].filter(a => a.sentado);
if (faz('moveis')) { abrir(); c.receber(estado(muitos)); rodar(120);
ok(c.agentes.size === 66, `sobraram ${c.agentes.size}`);
ok(sentados().length === LUGARES.length, `sentados ${sentados().length}`);
ok(new Set(sentados().map(a => a.lugar.i)).size === LUGARES.length, 'dois no mesmo lugar');
c.receber(estado(muitos.slice(5))); rodar(60);
ok(sentados().length === LUGARES.length, 'quem esperava deveria sentar');
// mudar muitos moveis de lugar nunca isola uma mesa nem levanta quem esta sentado
{ const trocou = new Set(); let movidos = 0, s = 7; const sorte = () => (s = s * 16807 % 2147483647) / 2147483647;
  c.arrumar(true); // como a pessoa faz: a pintura espera a mao parar
  for (let i = 0; i < 90; i++) { const m = moveis[sorte() * moveis.length | 0], cena = Object.keys(CENAS)[sorte() * 3 | 0], q = perto(c.uso, cena, { uid: m.uid, id: m.id, x: 60 + sorte() * 840, y: 60 + sorte() * 440 }, 80); if (!q) continue; if (m.cena !== cena) trocou.add(m.uid); Object.assign(m, { cena, x: q.x, y: q.y }); movidos++; c.receber(estado(muitos.slice(5))); }
  ok(movidos > 40, `so ${movidos} moveis andaram`); const donos = () => [...c.agentes.values()].filter(a => a.lugar).length, andando = [...c.agentes.values()].filter(a => a.lugar && !a.sentado);
  ok(donos() === LUGARES.length, `mover um movel tirou alguem da mesa: ${donos()} de ${LUGARES.length}`); ok(andando.every(a => a.rota.length && trocou.has(a.lugar.mesa)), 'alguem levantou sem a mesa mudar de andar');
  rodar(60); ok(sentados().length === LUGARES.length, `foram atras da mesa em outro andar e nao sentaram: ${sentados().length} de ${LUGARES.length}`);
  for (const [id, cena] of Object.entries(CENAS)) for (const l of cena.lugares(c.uso)) ok(caminho(c.livre[id], PORTA, l), `depois de arrumar, lugar ${l.i} inacessivel`);
  c.arrumar(true); for (const v of Object.keys(CENAS)) { c.ver(v); for (const m of [moveis.find(m => m.cena === v && !m.id.startsWith('mesa')), moveis.find(m => m.cena === v && m.id.startsWith('mesa'))].filter(Boolean)) { ok(c.pecaEm(m.x, m.y - 5), `clique nao acha peca em ${v}`); c.edicao.pega = { ...m, motivo: '', origem: { x: m.x - 24, y: m.y } }; c.desenhar(); c.edicao.pega = null; } } c.arrumar(false); c.ver('salao');
  // guardar uma mesa ocupada levanta so quem estava nela; devolver traz de volta
  { const m = moveis.find(m => m.id === 'mesa_grupo' && m.cena), de = m.cena, n = sentados().filter(a => a.lugar.mesa === m.uid).length; ok(n === 6, `mesa cheia tinha ${n}`); m.cena = ''; c.receber(estado(muitos.slice(5))); rodar(60); ok(sentados().length === LUGARES.length - 6, `guardou a mesa e ficaram ${sentados().length}`); m.cena = de; c.receber(estado(muitos.slice(5))); rodar(60); ok(sentados().length === LUGARES.length, 'a mesa voltou e ninguem sentou'); }
  moveis.splice(0, moveis.length, ...deFabrica); }
}
// tempo fecha: quem esta no terraco entra se houver vaga
if (faz('chuva')) { abrir(); c.receber(estado(muitos)); rodar(120); c.receber(estado(muitos.slice(0, 30))); rodar(60); const noTerraco = () => sentados().filter(a => a.lugar.cena === 'terraco').length;
c.ambientar('dia', 'chuva'); rodar(60); ok(noTerraco() === 0, `${noTerraco()} ficaram na chuva`); ok(sentados().length === 30, 'alguem ficou sem mesa na chuva');
// fechar os andares traz todos de volta ao salao
c.receber({ ...estado(muitos.slice(0, 30)), em_uso: tudo.filter(i => !CENAS[i]) }); rodar(60); ok(sentados().length === 30 && sentados().every(a => a.cena === 'salao'), 'deveriam voltar ao salao');
c.receber(estado([])); rodar(60); ok(c.agentes.size === 0, 'todos deveriam sair');
}
document.getElementById('r').textContent = erros.length ? `FALHOU\n${erros.join('\n')}` : `OK: ${LUGARES.length} lugares, ${Object.keys(CENAS).length} andares, 24 ambientes em cada`;
