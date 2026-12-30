import { Cafe, VISITAS } from './cafe.js';
import { FESTAS, festaDe } from './festas.js';
import { sprite, quadroDe, NOMES, ANIM } from './sprites.js';
import { PISOS, PAREDES, ENFEITES, mesa } from './mapa.js';
import { por } from './arte.js';
import { miniatura } from './andares.js';

import { FASES, CLIMAS, faseDe, ambiente } from './tempo.js';

import { APPS, $, no, enviar, buscar, fazer, recado, guardado, guardar, ha } from './util.js';
import * as papos from './conversas.js';
import { montar } from './arrumar.js';
import { contexto, ligarSom, ambientarSom } from './som.js';

const cafe = new Cafe($('cafe'));
const ABAS = [['decor', 'Decoração'], ['piso', 'Pisos'], ['parede', 'Paredes'], ['mesa', 'Mesas'], ['avatar', 'Elenco'], ['expansao', 'Expansões']];
const ACAO = { Bash: 'Rodando comando', PowerShell: 'Rodando comando', Read: 'Lendo', Edit: 'Editando', Write: 'Escrevendo', Grep: 'Procurando', Glob: 'Procurando', WebFetch: 'Lendo página', WebSearch: 'Pesquisando na web', Agent: 'Coordenando subagentes' };
const PARADO = 8 * 60e3; // trabalhando sem nenhum evento ha tanto tempo
let estado = null, prova = null, catalogo = [], aba = 'decor', som = guardado('som') === '1', esperando = null;

// Quem voce renomeou em Conversas (ou com /rename) usa esse nome no cafe; os demais, o do projeto.
function nomear() { for (const a of estado?.agentes || []) { a.base ??= a.nome; a.nome = !a.sub && papos.nomeDe(a.session) || a.base; } }
document.addEventListener('conversas', () => { if (!estado) return; const antes = estado.agentes.map(a => a.nome).join('|'); nomear(); if (antes !== estado.agentes.map(a => a.nome).join('|')) painel(); });
// ---------- painel ----------
function descrever(a) {
  if (a.estado === 'waiting') {
    if (a.ferramenta === 'AskUserQuestion') return a.detalhe || 'Tem uma pergunta para você';
    if (a.ferramenta === 'ExitPlanMode') return a.detalhe;
    return `Pede permissão${a.ferramenta ? `: ${a.ferramenta}` : ''}${a.detalhe ? `. ${a.detalhe}` : ''}`;
  }
  if (a.estado === 'idle') return a.pronto ? 'Terminou. Tomando cerveja amanteigada' : 'De folga no Salão Principal';
  if (!a.ferramenta) return 'Pensando';
  return `${ACAO[a.ferramenta] || a.ferramenta}${a.detalhe ? `: ${a.detalhe}` : ''}`;
}

function linha(a, comSessao) {
  const li = no('li', { className: `${a.sub && !comSessao ? 'sub' : ''} ${cafe.foco === a.id ? 'foco' : ''}` },
    no('div', {}, no('strong', { textContent: a.nome }), a.nome !== a.base ? no('small', { className: 'papo-nome', textContent: a.projeto }) : !a.sub && papos.tituloDe(a.session) ? no('small', { className: 'papo-nome', textContent: papos.tituloDe(a.session) }) : null, no('small', { textContent: `${NOMES[a.avatar] ? `${NOMES[a.avatar]} · ` : ''}${a.app !== 'claude' ? `${APPS[a.app]} · ` : ''}${descrever(a)}` }),
      ...(comSessao ? [a.pedido ? no('button', { className: 'decidir', textContent: 'Ver e decidir', onclick: () => fazer('responder', { id: a.pedido }, 'O pedido abriu numa janela do Windows.') }) : no('small', { textContent: 'Responda no terminal.' })] : [])));
  if (!comSessao) li.append(no('button', { textContent: '×', title: 'Tirar do castelo (não encerra a sessão)', ariaLabel: `Tirar ${a.nome} do castelo`, onclick: () => enviar('dispensar', { id: a.id }) }));
  const parado = Date.now() - a.visto;
  if (a.estado === 'waiting') li.querySelector('strong').append(no('em', { textContent: ha(a.desde) }));
  else if (a.estado === 'working' && parado > PARADO) { li.classList.add('parado'); li.firstChild.append(no('small', { className: 'alerta', textContent: `Sem novidade ${ha(a.visto)}. Vale conferir.` })); }
  if (!a.sub && a.estado !== 'working' && papos.tituloDe(a.session)) li.firstChild.append(no('button', { className: 'responder', textContent: comSessao ? 'Ver conversa' : 'Responder', onclick: e => { e.stopPropagation(); papos.ler(a.session, false, true); } }));
  li.onmouseenter = () => { cafe.foco = a.id; };
  li.onmouseleave = () => { cafe.foco = null; };
  li.onclick = () => cafe.verAgente(a.id);
  return li;
}

function painel() {
  const l = estado.agentes, esperas = l.filter(a => a.estado === 'waiting').sort((a, b) => a.desde - b.desde);
  $('bits').textContent = estado.bits.toLocaleString('pt-BR');
  $('graos').textContent = estado.graos.toLocaleString('pt-BR');
  const nv = estado.nivel; $('nivel-nome').textContent = `Nível ${nv.n}: ${nv.nome}`; $('nivel-barra').max = nv.ate ? nv.ate - nv.de : 1; $('nivel-barra').value = nv.ate ? nv.tem - nv.de : 1;
  $('n-espera').textContent = esperas.length; $('n-dentro').textContent = l.length;
  $('vazio').hidden = l.length > 0; if (document.activeElement !== $('quem-entra')) $('quem-entra').value = estado.ajustes.escolher ? '1' : '';
  $('vazio').textContent = estado.ajustes.escolher ? 'O castelo está vazio. Em Conversas, use Levar para escolher quem entra.' : 'O castelo está vazio. Abra uma sessão do Claude Code e ela entra pela porta.';
  $('espera').replaceChildren(...(esperas.length ? esperas.map(a => linha(a, true)) : [no('li', { className: 'nada', textContent: 'Ninguém com a mão levantada.' })]));
  const donos = l.filter(a => !a.sub), ids = new Set(donos.map(a => a.session));
  const ordem = [...donos.flatMap(d => [d, ...l.filter(a => a.sub && a.session === d.session)]), ...l.filter(a => a.sub && !ids.has(a.session))];
  $('dentro').replaceChildren(...ordem.map(a => linha(a, false)));
  document.title = esperas.length ? `(${esperas.length}!) BitHogwarts` : 'BitHogwarts';
  const agora = new Set(esperas.map(a => a.id));
  if (esperando && [...agora].some(i => !esperando.has(i))) bipe();
  esperando = agora; papos.agentes(l, estado.ajustes.aprovar, estado.liberados, estado.convidadas);
}
setInterval(() => { if (estado && !document.hidden && !$('painel-agora').contains(document.activeElement)) painel(); }, 30000);

function bipe() {
  if (!som) return;
  const audio = contexto();
  [660, 880].forEach((f, i) => {
    const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + i * .12;
    o.type = 'square'; o.frequency.value = f; v.gain.setValueAtTime(.05, t); v.gain.exponentialRampToValueAtTime(.001, t + .11);
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + .12);
  });
}
$('som').checked = som; $('som').onchange = () => { som = $('som').checked; guardar('som', som ? '1' : ''); bipe(); };
$('ambiente').checked = guardado('ambiente') === '1'; $('ambiente').onchange = () => { guardar('ambiente', $('ambiente').checked ? '1' : ''); ligarSom($('ambiente').checked); };
// O navegador so libera audio depois de um clique na pagina.
if ($('ambiente').checked) addEventListener('pointerdown', () => { if ($('ambiente').checked) ligarSom(true); }, { once: true });

// ---------- abas, progresso e ajustes ----------
function aba2(nome) { for (const n of ['agora', 'conversas']) { $(`painel-${n}`).hidden = n !== nome; $(`aba-${n}`).setAttribute('aria-pressed', n === nome); } guardar('painel', nome); if (nome === 'conversas') papos.carregar(); }
$('aba-agora').onclick = () => aba2('agora'); $('aba-conversas').onclick = () => aba2('conversas'); document.addEventListener('ver-conversas', () => aba2('conversas'));
aba2(guardado('painel', 'agora')); papos.carregar(); setInterval(() => { if (!document.hidden) papos.carregar(); }, 8000);
for (const b of document.querySelectorAll('[data-fechar]')) b.onclick = () => $(b.dataset.fechar).close();

const premioDe = m => [m.bits ? `${m.bits} sicles` : '', m.graos ? `${m.graos} ${m.graos === 1 ? 'galeão' : 'galeões'}` : '', m.item ? catalogo.find(i => i.id === m.item)?.nome : ''].filter(Boolean).join(' e ');
const cartaoMeta = m => no('li', { className: m.tem >= m.alvo ? 'feita' : '' }, no('strong', { textContent: m.nome }), m.como ? no('small', { textContent: m.como }) : null, no('small', { textContent: `Prêmio: ${premioDe(m)}. ${m.tem} de ${m.alvo}` }), no('progress', { max: m.alvo, value: m.tem }));
const tempo = s => s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1).replace('.', ',')} h`;
const dolar = v => v ? v < .01 ? 'menos de US$ 0,01' : `US$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 'US$ 0';
const lista = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`;
function fama() {
  const n = estado.nivel, falta = n.ate - n.tem, chega = k => [...catalogo.filter(i => i.nivel === k).map(i => `${i.nome} na loja`), ...VISITAS.filter(v => v[0] === k).map(v => v[2])], ja = VISITAS.filter(v => v[0] <= n.n).map(v => v[2]);
  $('fama').replaceChildren(no('strong', { textContent: `Nível ${n.n}: ${n.nome}` }), no('progress', { max: n.ate ? n.ate - n.de : 1, value: n.ate ? n.tem - n.de : 1 }),
    no('p', { className: 'nota', textContent: n.ate ? `${n.tem.toLocaleString('pt-BR')} ${n.tem === 1 ? 'tarefa concluída' : 'tarefas concluídas'}. ${falta === 1 ? 'Falta 1' : `Faltam ${falta}`} para virar ${n.depois}${chega(n.n + 1).length ? `, que traz ${lista(chega(n.n + 1))}` : ''}.` : `${n.tem.toLocaleString('pt-BR')} tarefas concluídas. A casa chegou ao nível mais alto.` }),
    ...(ja.length ? [no('p', { className: 'nota', textContent: `Visitas ilustres que já passam por aqui: ${lista(ja)}.` })] : []));
}
$('nivel').onclick = () => $('abrir-progresso').click();
async function progresso() {
  fama();
  $('metas').replaceChildren(...estado.metas.map(cartaoMeta)); $('conquistas').replaceChildren(...estado.conquistas.map(cartaoMeta));
  const dias = await buscar('resumo').catch(() => []);
  $('resumo').replaceChildren(...dias.filter(d => Object.keys(d.projetos).length || Object.keys(d.custos).length).map(d => no('table', {},
    no('caption', { textContent: `${new Date(`${d.dia}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}: ${d.tarefas} ${d.tarefas === 1 ? 'tarefa' : 'tarefas'}, ${d.bits} sicles e ${d.graos} ${d.graos === 1 ? 'galeão' : 'galeões'}. Custo: ${dolar(Object.values(d.custos).reduce((a, b) => a + b, 0))}` }),
    no('thead', {}, no('tr', {}, ...['Projeto', 'Tarefas', 'Custo', 'Pedidos a você', 'Tempo esperando você'].map(textContent => no('th', { textContent })))),
    no('tbody', {}, ...[...new Set([...Object.keys(d.projetos), ...Object.keys(d.custos)])].map(p => [p, d.projetos[p] || { tarefas: 0, pedidos: 0, espera: 0 }]).sort((a, b) => (d.custos[b[0]] || 0) - (d.custos[a[0]] || 0) || b[1].tarefas - a[1].tarefas).map(([p, v]) => no('tr', {}, ...[p, v.tarefas, dolar(d.custos[p] || 0), v.pedidos, v.pedidos ? tempo(v.espera) : 'nenhum'].map(textContent => no('td', { textContent }))))))));
  if ($('resumo').children.length) $('resumo').append(no('p', { className: 'nota', textContent: 'O custo é a estimativa que o Claude Code grava em cada conversa desta máquina. Em planos por assinatura, serve para comparar projetos, não como cobrança.' }));
  if (!$('resumo').children.length) $('resumo').append(no('p', { className: 'nota', textContent: 'O resumo começa a contar a partir de agora.' }));
}
$('abrir-progresso').onclick = () => { if (estado) { progresso(); $('progresso').showModal(); } };

function ajustes() {
  $('a-avisos').checked = estado.ajustes.avisos; $('a-aprovar').checked = estado.ajustes.aprovar;
  if (document.activeElement !== $('cidade')) $('cidade').value = estado.ajustes.cidade;
  const meus = catalogo.filter(i => i.cat === 'avatar' && estado.comprados.includes(i.id));
  $('projetos').replaceChildren(...Object.entries(estado.projetos).sort((a, b) => a[0].localeCompare(b[0])).map(([p, av]) => {
    const c = no('canvas', { width: 40, height: 62 }); por(c.getContext('2d'), sprite(av), -8, -14);
    const s = no('select', { ariaLabel: `Avatar de ${p}`, onchange: () => fazer('projeto', { projeto: p, avatar: s.value }).then(ajustes) }, ...meus.map(i => no('option', { value: i.id, textContent: i.nome }))); s.value = av;
    return no('li', {}, c, no('span', { textContent: p }), s);
  }));
}
$('abrir-ajustes').onclick = () => { if (estado) { ajustes(); $('ajustes').showModal(); } };
for (const k of ['avisos', 'aprovar']) $(`a-${k}`).onchange = () => fazer('ajustes', { [k]: $(`a-${k}`).checked });
$('quem-entra').onchange = async e => { const sim = !!e.target.value; e.target.blur(); await fazer('ajustes', { escolher: sim }, sim ? 'Agora só entra quem você escolher. Em Conversas, use Levar.' : 'Todas as sessões abertas voltam a entrar.'); if (sim && !estado.convidadas.length) aba2('conversas'); };
$('form-cidade').onsubmit = async e => { e.preventDefault(); const c = $('cidade').value.trim(); $('cidade').blur(); await fazer('ajustes', { cidade: c }, c ? 'Clima real ligado.' : 'Clima real desligado.'); ajustes(); };

// ---------- loja ----------
function previa(item) {
  const c = no('canvas', { width: 320, height: 176 }), g = c.getContext('2d'); g.scale(2, 2);
  g.imageSmoothingEnabled = false;
  if (item.cat === 'piso') PISOS[item.id](g, 160, 88);
  else if (item.cat === 'parede') PAREDES[item.id](g, 160, 88);
  else if (item.cat === 'mesa') { g.scale(1.5, 1.5); mesa(g, 14, 12, 78, 32, item.id, 4000); }
  else if (item.cat === 'avatar') { c.dataset.avatar = item.id; por(g, sprite(item.id, 'baixo'), 22, 5); por(g, sprite(item.id, 'dir', 'andar', 2), 82, 5); }
  else if (item.cat === 'expansao') { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; por(g, miniatura(item.id, ambiente('entardecer', 'limpo'), item.mobilia), 0, 30, 960, 528, 0, 0, 160, 88); }
  else {
    const e = ENFEITES[item.id], k = Math.min(2, 150 / e.w, 82 / e.h);
    g.translate((160 - e.w * k) / 2, (88 - e.h * k) / 2); g.scale(k, k); e.d(g, 1000);
  }
  return c;
}

function aviso(texto, erro = false) { $('aviso').textContent = texto; $('aviso').className = erro ? 'erro' : ''; }
async function acao(rota, corpo, sucesso) { const erro = await enviar(rota, corpo); aviso(erro ? `Não deu certo: ${erro}.` : sucesso, !!erro); }

const trancado = i => (i.nivel || 1) > estado.nivel.n && !minhas(i.id).length;
const semSaldo = i => estado.bits < i.bits || estado.graos < i.graos, minhas = id => estado.moveis.filter(m => m.id === id), temItem = i => i.unidade ? minhas(i.id).length > 0 : estado.comprados.includes(i.id);
const custo = i => [i.bits ? `${i.bits} sicles` : '', i.graos ? `${i.graos} ${i.graos === 1 ? 'galeão' : 'galeões'}` : ''].filter(Boolean).join(' e ');
function valores(item) { return [no('span', { className: estado.bits < item.bits ? 'falta' : '' }, no('i', { className: 'bit' }), `${item.bits} sicles`), item.graos ? no('span', { className: estado.graos < item.graos ? 'falta' : '' }, no('i', { className: 'grao' }), `${item.graos} ${item.graos === 1 ? 'galeão' : 'galeões'}`) : null].filter(Boolean); }
function cartaoPeca(item) { // moveis: quantas unidades quiser, cada uma no seu lugar
  const l = minhas(item.id), fora = l.filter(m => m.cena).length, guardadas = l.length - fora, preco = no('div', { className: 'preco' }), botoes = no('div', { className: 'botoes' });
  if (trancado(item)) { preco.textContent = `Chega no nível ${item.nivel} do castelo`; botoes.append(no('button', { textContent: `Nível ${item.nivel}`, disabled: true })); return no('div', { className: 'item trancado' }, previa(item), no('strong', { textContent: item.nome }), no('small', { textContent: 'Peça exclusiva' }), preco, botoes); }
  if (item.conquista) preco.textContent = l.length ? 'Prêmio de conquista' : `Conquista: ${estado.conquistas.find(c => c.id === item.conquista).como.toLowerCase()}`; else preco.append(...valores(item));
  if (!item.conquista) botoes.append(no('button', { textContent: l.length ? 'Comprar mais' : 'Comprar', disabled: semSaldo(item), className: semSaldo(item) ? '' : 'principal', onclick: () => { $('loja').close(); arr.comprar(item.id); } }));
  if (l.length) botoes.append(no('button', { textContent: 'Arrumar', onclick: () => { $('loja').close(); arr.abrir((l.find(m => m.cena === cafe.vista) || l.find(m => m.cena) || l[0]).uid); } }));
  else if (!item.conquista) botoes.append(no('button', { textContent: 'Experimentar', onclick: () => { $('loja').close(); arr.provar(item); } })); else botoes.append(no('button', { textContent: 'Ainda não', disabled: true }));
  return no('div', { className: `item ${fora ? 'em-uso' : ''}` }, previa(item), no('strong', { textContent: item.nome }), item.desc ? no('small', { textContent: item.desc }) : null, l.length ? no('small', { textContent: `Você tem ${l.length}${guardadas ? `, ${guardadas} ${guardadas === 1 ? 'guardada' : 'guardadas'}` : ''}` }) : null, preco, botoes);
}

function cartao(item) {
  if (item.unidade) return cartaoPeca(item);
  const tem = estado.comprados.includes(item.id), usa = estado.em_uso.includes(item.id), falta = semSaldo(item);
  const preco = no('div', { className: 'preco' });
  if (!tem && item.conquista) preco.textContent = `Conquista: ${estado.conquistas.find(c => c.id === item.conquista).como.toLowerCase()}`;
  else if (tem) preco.textContent = usa ? 'Em uso' : 'Guardado';
  else {
    preco.append(...valores(item));
  }
  const b = no('button');
  if (!tem && item.conquista) Object.assign(b, { textContent: 'Ainda não', disabled: true });
  else if (!tem) Object.assign(b, { textContent: 'Comprar', disabled: falta, className: falta ? '' : 'principal', onclick: () => acao('comprar', { id: item.id }, `${item.nome} já está no castelo.`) });
  else if (!usa) Object.assign(b, { textContent: 'Usar', onclick: () => acao('usar', { id: item.id, ligado: true }, `${item.nome} em uso.`) });
  else if (['decor', 'avatar', 'expansao'].includes(item.cat)) Object.assign(b, { textContent: 'Guardar', onclick: () => acao('usar', { id: item.id, ligado: false }, `${item.nome} guardado.`) });
  else Object.assign(b, { textContent: 'Em uso', disabled: true });
  const olhar = !usa && item.cat !== 'avatar' ? no('button', { textContent: 'Experimentar', onclick: () => provar(item) }) : null;
  return no('div', { className: `item ${usa ? 'em-uso' : ''}` }, previa(item), no('strong', { textContent: item.nome }), item.desc ? no('small', { textContent: item.desc }) : null, preco, no('div', { className: 'botoes' }, b, olhar));
}

let chaveLoja = '';
function loja(forcar) {
  if (!$('loja').open || !estado) return;
  // So refaz quando algo visivel muda, para nao roubar foco nem rolagem a cada evento.
  $('s-bits').textContent = estado.bits.toLocaleString('pt-BR'); $('s-graos').textContent = estado.graos.toLocaleString('pt-BR');
  const posso = i => (i.unidade || !estado.comprados.includes(i.id)) && !i.conquista && !semSaldo(i) && !trancado(i), itens = catalogo.filter(i => i.cat === aba && (!$('so-posso').checked || posso(i)));
  const chave = JSON.stringify([aba, estado.nivel.n, $('so-posso').checked, estado.comprados, estado.em_uso, estado.moveis.map(m => [m.id, !m.cena]), itens.map(i => [estado.bits >= i.bits, estado.graos >= i.graos])]);
  if (!forcar && chave === chaveLoja) return;
  chaveLoja = chave;
  $('abas').replaceChildren(...ABAS.map(([id, nome]) => { const n = catalogo.filter(i => i.cat === id), b = no('button', { textContent: `${nome} ${n.filter(temItem).length}/${n.length}`, onclick: () => { aba = id; aviso(id === 'avatar' ? 'Os avatares em uso são sorteados entre os agentes que entram.' : ''); loja(true); } }); b.setAttribute('aria-pressed', id === aba); return b; }));
  const topo = $('itens').scrollTop; $('itens').replaceChildren(...(itens.length ? itens.map(cartao) : [no('p', { className: 'nota', textContent: 'Nada para comprar agora nesta aba. Continue trabalhando para juntar sicles e galeões.' })])); $('itens').scrollTop = forcar ? 0 : topo;
}
$('so-posso').onchange = () => loja(true);
let vitrine = 0;
function animarVitrine(t) { // na loja, os avatares mostram seus gestos
  if (!$('loja').open || aba !== 'avatar' || t - vitrine < 90) return; vitrine = t;
  const gestos = ['parado', 'acenar', 'digitar', 'beber', 'comemorar'], a = gestos[(t / 2600 | 0) % gestos.length];
  for (const c of $('itens').querySelectorAll('[data-avatar]')) { const g = c.getContext('2d'); g.clearRect(0, 0, 160, 88); por(g, sprite(c.dataset.avatar, 'baixo', a, quadroDe(a, t)), 22, 5); por(g, sprite(c.dataset.avatar, 'dir', 'andar', quadroDe('andar', t)), 82, 5); }
}

// ---------- experimentar antes de comprar ----------
const emUso = () => { if (!prova) return estado.em_uso; const i = prova, fora = ['decor', 'expansao'].includes(i.cat) ? [] : catalogo.filter(x => x.cat === i.cat).map(x => x.id); return [...estado.em_uso.filter(x => !fora.includes(x)), i.id]; };
const moveisAgora = () => [...estado.moveis, ...(arr.prova ? [arr.prova] : []), ...(prova?.mobilia && !estado.comprados.includes(prova.id) ? prova.mobilia.map(([id, x, y], i) => ({ uid: -2 - i, id, x, y, cena: prova.id })) : [])];
const mostrar = () => cafe.receber({ ...estado, em_uso: emUso(), moveis: moveisAgora() });
const arr = montar({ cafe, estado: () => estado, item: id => catalogo.find(i => i.id === id), previa, mostrar, precoDe: custo, falta: semSaldo, abrirLoja: () => $('abrir-loja').click() });
function provar(item) {
  prova = item; $('loja').close(); mostrar(); cafe.ver(item.cat === 'expansao' ? item.id : 'salao'); andares();
  const tem = estado.comprados.includes(item.id), falta = !tem && (item.conquista || estado.bits < item.bits || estado.graos < item.graos);
  $('prova').hidden = false; $('prova').firstElementChild.textContent = `Experimentando: ${item.nome}`;
  Object.assign($('p-comprar'), { textContent: tem ? 'Usar' : item.conquista ? 'Prêmio de conquista' : falta ? 'Ainda falta saldo' : 'Comprar', disabled: !!falta });
}
function pararProva() { if (!prova) return; prova = null; $('prova').hidden = true; mostrar(); andares(); }
$('p-comprar').onclick = async () => { const i = prova; if (await (estado.comprados.includes(i.id) ? fazer('usar', { id: i.id, ligado: true }, `${i.nome} em uso.`) : fazer('comprar', { id: i.id }, `${i.nome} já está no castelo.`))) pararProva(); };
$('p-voltar').onclick = () => { pararProva(); $('loja').showModal(); loja(true); };
$('abrir-loja').onclick = () => { arr.fechar(); pararProva(); aviso(''); $('loja').showModal(); loja(true); };
$('fechar-loja').onclick = () => $('loja').close();

// ---------- hora e clima ----------
for (const [id, nomes] of [['fase', FASES], ['clima', CLIMAS], ['festa', FESTAS]]) {
  $(id).append(no('option', { value: '' }), ...Object.entries(nomes).map(([value, textContent]) => no('option', { value, textContent })));
  $(id).value = guardado(id, ''); if ($(id).selectedIndex < 0) $(id).value = '';
  $(id).onchange = () => { guardar(id, $(id).value); ambientar(); };
}
function ambientar() {
  const d = new Date(), f = faseDe(d), c = estado?.clima || 'limpo';
  $('fase').options[0].textContent = `automática (${FASES[f]})`; $('clima').options[0].textContent = `${estado?.ajustes.cidade ? 'da cidade' : 'aleatório'} (${CLIMAS[c]})`;
  $('festa').options[0].textContent = `automática (${FESTAS[festaDe(d)]} hoje)`; cafe.celebrar($('festa').value);
  cafe.ambientar($('fase').value || f, $('clima').value || c);
  ambientarSom({ clima: $('clima').value || c, lareira: estado?.em_uso.includes('lareira'), jukebox: estado?.em_uso.includes('jukebox') });
}
ambientar(); setInterval(ambientar, 15000);

// ---------- ligacao ----------
function verPainel(sim) { document.querySelector('aside').hidden = !sim; $('ver-painel').setAttribute('aria-pressed', sim); guardar('aside', sim ? '1' : ''); }
$('ver-painel').onclick = () => verPainel(document.querySelector('aside').hidden); verPainel(guardado('aside', '1') === '1');
document.addEventListener('ver-conversas', () => verPainel(true));
addEventListener('keydown', e => { // atalhos de uma tecla, fora de campos de texto
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select') || document.querySelector('dialog[open]')) return;
  const k = e.key.toLowerCase(), l = cafe.andares()[+k - 1]; if (l) { cafe.ver(l.id); andares(); } else ({ l: () => $('abrir-loja').click(), a: () => $('abrir-arrumar').click(), g: () => $('abrir-progresso').click(), p: () => $('ver-painel').click(), n: () => $('c-nova').click() })[k]?.();
});
let chaveAndares = '';
function andares() {
  const l = cafe.andares(), chave = JSON.stringify([l, cafe.vista]);
  if (chave === chaveAndares) return;
  chaveAndares = chave; $('andares').hidden = l.length < 2;
  const foco = document.activeElement?.dataset?.andar;
  $('andares').replaceChildren(...l.map(c => { const b = no('button', { textContent: `${c.nome} ${c.n}${c.chama ? ' !' : ''}`, className: c.chama ? 'chama' : '', title: c.chama ? `${c.chama} esperando você` : '', onclick: () => { cafe.ver(c.id); andares(); } }); b.dataset.andar = c.id; b.setAttribute('aria-pressed', c.id === cafe.vista); return b; }));
  if (foco) $('andares').querySelector(`[data-andar=${foco}]`)?.focus();
}
setInterval(() => estado && andares(), 700);
const palco = $('palco'), tela = $('cafe');
const caber = new ResizeObserver(() => cafe.redimensionar(palco.clientWidth, palco.clientHeight - $('arrumar').offsetHeight)); caber.observe(palco); caber.observe($('arrumar'));
tela.onmousemove = e => { if (arr.ativo) return; const c = tela.getBoundingClientRect(); cafe.foco = cafe.em(e.clientX - c.left, e.clientY - c.top); tela.style.cursor = cafe.foco ? 'pointer' : ''; };
tela.onclick = e => { if (arr.ativo) return; const c = tela.getBoundingClientRect(), id = cafe.em(e.clientX - c.left, e.clientY - c.top), a = estado?.agentes.find(x => x.id === id); if (a) papos.ler(a.session, false, true, a); }; // a caixa mostra tambem o pedido de permissao
tela.onmouseleave = () => { cafe.foco = null; };

let antes = performance.now();
function quadro(agora) {
  requestAnimationFrame(quadro);
  if (agora - antes < 30) return; // 30 quadros por segundo bastam e poupam bateria
  cafe.atualizar(Math.min(.1, (agora - antes) / 1000)); antes = agora;
  cafe.desenhar(); animarVitrine(agora);
}

catalogo = await (await fetch('/catalogo.json')).json();
const fluxo = new EventSource('/api/fluxo');
fluxo.addEventListener('estado', e => {
  const novo = JSON.parse(e.data); // servidor ainda na versao anterior: ele reabre sozinho e a pagina recarrega
  if (!novo.liberados) { $('conexao').textContent = 'O castelo abre com a versão nova assim que a resposta em andamento terminar.'; $('conexao').hidden = false; return; }
  estado = novo; nomear(); ambientar(); mostrar(); painel(); loja(); andares(); arr.pintar(); });
fluxo.addEventListener('premio', e => { const p = JSON.parse(e.data); recado(`${p.titulo}: ${p.nome}! Você ganhou ${[p.item, p.bits ? `${p.bits} sicles` : '', p.graos ? `${p.graos} ${p.graos === 1 ? 'galeão' : 'galeões'}` : ''].filter(Boolean).join(' e ')}.`); });
fluxo.addEventListener('resposta', e => papos.resposta(JSON.parse(e.data)));
let versao = null;
fluxo.addEventListener('versao', e => { if (versao && versao !== e.data) location.reload(); versao = e.data; });
fluxo.addEventListener('ganho', e => cafe.ganho(JSON.parse(e.data)));
fluxo.onopen = () => { papos.carregar(); $('conexao').hidden = true; };
fluxo.onerror = () => { $('conexao').hidden = false; };
requestAnimationFrame(quadro);
window.bitcafe = cafe; // para inspecionar pelo console
