// Organizador das conversas do Claude Code, do GPT (Codex) e do Gemini (Antigravity): buscar, fixar, agrupar, etiquetar, arquivar.
import { APPS, $, no, buscar, enviar, ultimoId, fazer, recado, opcoes, guardado, guardar, ha } from './util.js';

let dados = { pastas: [], conversas: [] }, achados = null, marcadas = new Set(), escolhendo = false, aberta = null, chave = '', noCastelo = new Set();
const fechados = new Set(JSON.parse(guardado('grupos', '[]')));
export const tituloDe = id => dados.conversas.find(c => c.id === id)?.titulo;

export const nomeDe = id => dados.conversas.find(c => c.id === id)?.nome;
export async function carregar() {
  try { dados = await buscar('conversas'); } catch { return; }
  document.dispatchEvent(new Event('conversas'));
  for (const v of dados.ativas || []) vivas.set(v.id, { ...vivas.get(v.id), ...v });
  filtros(); desenhar(); const c = aberta && dados.conversas.find(x => x.id === aberta.id); if (c && !$('leitor').hidden) cabecalho(c);
}

function filtros() {
  const etiquetas = [...new Set(dados.conversas.flatMap(c => c.etiquetas))].sort(), projetos = [...new Set(dados.conversas.map(c => c.projeto))].sort((a, b) => a.localeCompare(b));
  const l = [['', 'Todas'], ['novas', 'Com resposta nova'], ['castelo', 'No castelo'], ['abertas', 'Abertas agora'], ...Object.entries(APPS).filter(([a]) => dados.conversas.some(c => c.app === a)).map(([a, t]) => [`a:${a}`, `Só do ${t}`]), ['fixadas', 'Fixadas'], ['soltas', 'Sem pasta'], ['arquivadas', 'Arquivadas'], ...projetos.map(p => [`p:${p}`, `Projeto: ${p}`]), ...etiquetas.map(e => [`e:${e}`, `Etiqueta: ${e}`])];
  if (document.activeElement !== $('c-mostrar')) opcoes($('c-mostrar'), l, $('c-mostrar').value || guardado('mostrar', ''));
}

function visiveis() {
  const m = $('c-mostrar').value, ordem = $('c-ordem').value;
  const l = dados.conversas.filter(c => (m === 'arquivadas') === c.arquivada && (!achados || achados.has(c.id)) && (
    m === 'novas' ? novas.has(c.id) : m === 'castelo' ? noCastelo.has(c.id) : m.startsWith('a:') ? c.app === m.slice(2) : m === 'abertas' ? c.aberta : m === 'fixadas' ? c.fixada : m === 'soltas' ? !c.pasta : m.startsWith('p:') ? c.projeto === m.slice(2) : m.startsWith('e:') ? c.etiquetas.includes(m.slice(2)) : true));
  if (ordem === 'nome') l.sort((a, b) => a.titulo.localeCompare(b.titulo)); else if (ordem === 'custo') l.sort((a, b) => b.custo - a.custo);
  return l;
}

function grupoDe(c) {
  if (c.fixada) return 'Fixadas';
  const por = $('c-grupo').value;
  if (por === 'projeto') return c.projeto;
  if (por === 'pasta') return c.pasta || 'Sem pasta';
  const hoje = new Date().setHours(0, 0, 0, 0), d = (hoje - c.quando) / 864e5;
  return d <= 0 ? 'Hoje' : d <= 1 ? 'Ontem' : d <= 7 ? 'Últimos 7 dias' : d <= 30 ? 'Últimos 30 dias' : 'Mais antigas';
}

function desenhar() {
  const l = visiveis(), nova = JSON.stringify([l, dados.pastas, [...marcadas], escolhendo, $('c-grupo').value, [...(achados || [])], dados.pronto, [...novas], [...vivas.keys()], [...noCastelo], $('leitor').hidden ? '' : aberta?.id]);
  if (nova === chave) return; // nao mexe na lista sem necessidade: preserva foco e rolagem
  chave = nova;
  // Copias ficam logo abaixo da conversa de onde vieram.
  const ids = new Set(l.map(c => c.id)), ligada = c => c.copia_de && ids.has(c.copia_de) && !c.fixada, filhas = Object.groupBy(l.filter(ligada), c => c.copia_de), mae = c => ({ ...c, recente: Math.max(c.quando, ...(filhas[c.id] || []).map(f => f.quando)) });
  const donas = l.filter(c => !ligada(c)).map(mae); if ($('c-ordem').value === 'recentes') donas.sort((a, b) => b.recente - a.recente);
  const grupos = new Map(); if (l.some(c => c.fixada)) grupos.set('Fixadas', []);
  for (const c of donas) { const g = grupoDe({ ...c, quando: c.recente }); if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(c); }
  let entradas = [...grupos]; if ($('c-grupo').value === 'pasta') { for (const p of dados.pastas) if (!grupos.has(p) && !achados && !$('c-mostrar').value) entradas.push([p, []]); const peso = n => n === 'Fixadas' ? 0 : n === 'Sem pasta' ? 2 : 1; entradas.sort((a, b) => peso(a[0]) - peso(b[0]) || a[0].localeCompare(b[0])); }
  $('c-lista').replaceChildren(...entradas.map(([g, cs]) => {
    const ehPasta = $('c-grupo').value === 'pasta' && dados.pastas.includes(g);
    const s = no('summary', {}, `${g} `, no('small', { textContent: cs.reduce((n, c) => n + 1 + (filhas[c.id]?.length || 0), 0) }), ehPasta ? no('button', { textContent: '⋯', title: 'Opções da pasta', onclick: e => { e.preventDefault(); menu(e.currentTarget, [['Renomear pasta', () => editar('Renomear pasta', g, [], v => v && fazer('pasta', { nome: g, novo: v }))], ['Desfazer pasta', () => fazer('pasta', { nome: g, novo: '' }, 'Pasta desfeita. As conversas continuam aqui.').then(carregar)]]); } }) : null);
    const d = no('details', { open: achados ? true : !fechados.has(g) }, s, no('ul', {}, ...cs.flatMap(c => [item(c), ...(filhas[c.id] || []).map(f => item(f, true))])));
    d.ontoggle = () => { d.open ? fechados.delete(g) : fechados.add(g); guardar('grupos', JSON.stringify([...fechados])); };
    return d;
  }));
  if (!l.length && !entradas.length) $('c-lista').append(no('p', { className: 'nada', textContent: !dados.pronto ? 'Lendo suas conversas…' : achados ? 'Nada encontrado.' : 'Nenhuma conversa aqui.' }));
  const rot = i => $(i).selectedOptions[0]?.textContent.toLowerCase(); $('c-resumo').textContent = [rot('c-mostrar'), `por ${rot('c-grupo')}`, rot('c-ordem')].join(' · ');
  $('c-lote').hidden = !escolhendo; $('c-n').textContent = marcadas.size === 1 ? '1 escolhida' : `${marcadas.size} escolhidas`;
  for (const b of $('c-lote').querySelectorAll('button')) b.disabled = !marcadas.size;
  $('c-escolher').setAttribute('aria-pressed', escolhendo);
}

function item(c, filha) {
  const trecho = achados?.get(c.id);
  const abrir = no('button', { className: 'papo', title: c.titulo, onclick: () => { if (escolhendo) { marcadas.has(c.id) ? marcadas.delete(c.id) : marcadas.add(c.id); desenhar(); } else ler(c.id); } },
    no('strong', { textContent: c.titulo }), no('small', { textContent: [vivas.has(c.id) ? 'respondendo…' : novas.has(c.id) ? 'resposta nova' : '', c.app === 'claude' ? '' : APPS[c.app], c.projeto, ha(c.quando), c.pasta && $('c-grupo').value !== 'pasta' ? c.pasta : ''].filter(Boolean).join(' · ') }),
    trecho ? no('small', { className: 'trecho', textContent: trecho }) : null,
    c.etiquetas.length ? no('span', { className: 'etiquetas' }, ...c.etiquetas.map(e => no('i', { textContent: e }))) : null);
  if (escolhendo) abrir.setAttribute('aria-pressed', marcadas.has(c.id));
  const li = no('li', { className: `${c.aberta ? 'viva' : ''} ${novas.has(c.id) ? 'nova' : ''} ${!$('leitor').hidden && aberta?.id === c.id ? 'lendo' : ''} ${marcadas.has(c.id) ? 'marcada' : ''} ${filha === true ? 'copia' : ''}` }, abrir);
  if (!escolhendo) {
    li.append(botaoCastelo(c), c.copia_de && !c.arquivada ? no('button', { className: 'arquivar', textContent: 'Arquivar', title: 'Já li: tirar esta cópia da lista', disabled: vivas.has(c.id), onclick: () => arquivarCopia(c) }) : no('button', { className: `alfinete ${c.fixada ? 'sim' : ''}`, textContent: c.fixada ? '★' : '☆', title: c.fixada ? 'Desafixar' : 'Fixar no topo', onclick: () => mudar([c.id], { fixada: !c.fixada }) }),
      no('button', { textContent: '⋯', title: 'Mais opções', onclick: e => menu(e.currentTarget, acoes(c)) }));
  }
  return li;
}

// ---------- quem voce escolheu para o castelo ----------
function botaoCastelo(c) { const d = noCastelo.has(c.id); return no('button', { className: `castelo ${d ? 'sim' : ''}`, textContent: d ? 'No castelo' : 'Levar', title: d ? 'Tirar do castelo (não encerra a conversa)' : 'Levar ao castelo', onclick: () => levar([c.id], !d) }); }
async function levar(ids, dentro) {
  if (!await fazer('castelo', { ids, dentro }, ids.length > 1 ? 'Pronto.' : dentro ? 'A conversa entrou no castelo.' : 'A conversa saiu do castelo.')) return;
  for (const i of ids) dentro ? noCastelo.add(i) : noCastelo.delete(i);
  chave = ''; desenhar(); if (aberta && !$('leitor').hidden) cabecalho(aberta); return true;
}

async function mudar(ids, mudanca, sucesso) { if (await fazer('organizar', { ids, mudanca }, sucesso)) { await carregar(); if (aberta && ids.includes(aberta.id)) cabecalho(dados.conversas.find(c => c.id === aberta.id)); return true; } }

async function arquivarCopia(c) { if (await mudar([c.id], { arquivada: true }, 'Cópia arquivada. Ela continua em Mostrar: Arquivadas.') && aberta?.id === c.id && !$('leitor').hidden) fechar(); }
function parentes(c) { // de onde a copia veio, ou que copias a conversa tem
  const o = c.copia_de && dados.conversas.find(x => x.id === c.copia_de), f = dados.conversas.filter(x => x.copia_de === c.id && !x.arquivada), e = $('l-copia'); e.hidden = !c.copia_de && !f.length; if (e.hidden) return;
  if (c.copia_de) e.replaceChildren(no('span', { textContent: o ? `Cópia de “${o.titulo}”.` : 'Cópia de uma conversa que não está mais nesta máquina.' }), ...(o ? [no('button', { textContent: 'Ver a original', onclick: () => ler(o.id) })] : []), no('button', { textContent: c.arquivada ? 'Tirar do arquivo' : 'Arquivar cópia', disabled: vivas.has(c.id), onclick: () => c.arquivada ? mudar([c.id], { arquivada: false }) : arquivarCopia(c) }));
  else e.replaceChildren(no('span', { textContent: f.length === 1 ? 'Tem uma cópia:' : `Tem ${f.length} cópias:` }), ...f.slice(0, 4).map(x => no('button', { textContent: x.titulo, onclick: () => ler(x.id) })));
}

const acoes = c => [
  ['Abrir no terminal', () => abrirNoTerminal(c)],
  [noCastelo.has(c.id) ? 'Tirar do castelo' : 'Levar ao castelo', () => levar([c.id], !noCastelo.has(c.id))],
  ['Renomear', () => editar('Nome da conversa', c.titulo, [], v => mudar([c.id], { titulo: v }))],
  [c.fixada ? 'Desafixar' : 'Fixar no topo', () => mudar([c.id], { fixada: !c.fixada })],
  ['Mover para pasta', () => mover([c.id], c.pasta)],
  ['Etiquetas', () => editar('Etiquetas, separadas por vírgula', c.etiquetas.join(', '), [...new Set(dados.conversas.flatMap(x => x.etiquetas))], v => mudar([c.id], { etiquetas: v.split(',') }))],
  ['Exportar em Markdown', () => { no('a', { href: `/api/exportar?id=${c.id}`, download: `${c.titulo.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'conversa'}.md` }).click(); }],
  [c.arquivada ? 'Tirar do arquivo' : 'Arquivar', () => mudar([c.id], { arquivada: !c.arquivada }, c.arquivada ? 'Conversa de volta à lista.' : 'Conversa arquivada. Veja em Mostrar: Arquivadas.')],
];
const mover = (ids, atual) => editar('Pasta (deixe vazio para tirar)', atual || '', dados.pastas, v => mudar(ids, { pasta: v }).then(ok => { if (ok && v) { $('c-grupo').value = 'pasta'; guardar('grupo', 'pasta'); desenhar(); } }));
const abrirNoTerminal = c => fazer('abrir', { id: c.id }, 'Abrindo num terminal novo.');

function menu(botao, itens) {
  const m = $('menu'); m.replaceChildren(...itens.map(([t, f]) => no('button', { textContent: t, onclick: () => { m.hidePopover(); f(); } })));
  m.showPopover(); const r = botao.getBoundingClientRect(), b = m.getBoundingClientRect();
  m.style.left = `${Math.max(8, Math.min(innerWidth - b.width - 8, r.right - b.width))}px`; m.style.top = `${r.bottom + b.height > innerHeight ? Math.max(8, r.top - b.height) : r.bottom + 2}px`;
  m.firstChild.focus();
}

function editar(rotulo, valor, sugestoes, salvar) {
  $('e-rotulo').textContent = rotulo; $('e-valor').value = valor; $('e-sugestoes').replaceChildren(...sugestoes.map(value => no('option', { value })));
  $('e-form').onsubmit = async e => { e.preventDefault(); $('editar').close(); await salvar($('e-valor').value.trim()); carregar(); };
  $('editar').showModal(); $('e-valor').select();
}

// ---------- leitura ----------
function corpoFala(texto) {
  return texto.split(/```(?:[\w+#.-]*\n)?/).map((t, i) => t && no(i % 2 ? 'pre' : 'p', { textContent: i % 2 ? t : t.trim() })).filter(Boolean);
}
function cabecalho(c) {
  if (!c) return; aberta = c; $('l-titulo').textContent = c.titulo;
  $('l-info').textContent = [APPS[c.app || 'claude'], c.projeto, c.ramo && c.ramo !== 'HEAD' ? `ramo ${c.ramo}` : '', c.quando ? ha(c.quando) : '', c.custo ? `US$ ${c.custo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '', c.aberta && !vivas.has(c.id) ? 'aberta em outra janela' : ''].filter(Boolean).join(' · ');
  parentes(c); compositor();
}
const fala = f => no('article', { className: f.de }, no('header', { textContent: `${f.de === 'user' ? 'Você' : APPS[aberta?.app || 'claude']}${f.quando ? `, ${new Date(f.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}` : ''}` }), ...corpoFala(f.texto), f.ferramentas ? no('small', { textContent: f.ferramentas === 1 ? 'Usou 1 ferramenta' : `Usou ${f.ferramentas} ferramentas` }) : null);
export async function ler(id, tudo = false, focar = false, agente = null) {
  const v = vivas.get(id), trocou = aberta?.id !== id || $('leitor').hidden; let c;
  try { c = await buscar(`conversa?id=${encodeURIComponent(id)}${tudo ? '&tudo=1' : ''}`); }
  catch (e) { if (!v && !agente) return recado(`Não deu para abrir: ${e.message}.`, true); c = { id, vazia: !v, titulo: v?.titulo || agente?.nome || 'Nova conversa', projeto: v?.projeto || agente?.projeto || '', etiquetas: [], falas: [], total: 0 }; }
  if (trocou && aberta) rascunhos.set(aberta.id, $('l-texto').value);
  novas.delete(id); $('leitor').hidden = false; cabecalho(c);
  if (trocou) $('l-texto').value = rascunhos.get(id) || '';
  const falas = v && c.falas.at(-1)?.de === 'user' && c.falas.at(-1).texto === v.pergunta ? c.falas.slice(0, -1) : c.falas;
  $('l-falas').replaceChildren(...(c.falas.length < c.total ? [no('button', { textContent: `Mostrar as ${c.total} mensagens`, onclick: () => ler(id, true) })] : []), ...falas.map(fala));
  if (c.vazia) $('l-falas').append(no('p', { className: 'nota', textContent: 'Esta conversa ainda não tem mensagens gravadas nesta máquina. Quando tiver, você continua por aqui.' }));
  aoVivo(); if (!tudo) $('l-falas').scrollTop = $('l-falas').scrollHeight; if (focar) $('l-texto').focus();
  chave = ''; desenhar();
}
function fechar() { if (aberta) rascunhos.set(aberta.id, $('l-texto').value); $('leitor').hidden = true; }

// ---------- mensagens ----------
const vivas = new Map(), novas = new Set(), rascunhos = new Map(); let gente = [], aprovar = true, livres = {};
function compositor() {
  const v = vivas.get(aberta.id), copia = aberta.aberta && !v, fora = !!aberta.app && aberta.app !== 'claude';
  $('l-texto').hidden = $('l-enviar').hidden = fora; $('l-terminal').hidden = !fora;
  if (fora) { $('l-parar').hidden = $('l-pedido').hidden = $('l-livre').hidden = true; $('l-mais').hidden = false; $('l-nota').textContent = `Aqui você lê a conversa. Para responder ao ${APPS[aberta.app]}, continue no terminal.`; return; }
  $('l-enviar').textContent = copia ? 'Enviar numa cópia' : 'Enviar'; $('l-enviar').disabled = !!v || !!aberta.vazia; $('l-texto').disabled = !!aberta.vazia; $('l-mais').hidden = !!aberta.vazia; $('l-parar').hidden = !v;
  $('l-nota').textContent = copia ? 'Aberta em outra janela. A mensagem vai para uma cópia, que entra no castelo como outro agente.' : !aprovar ? 'As permissões pelo castelo estão desligadas: o que precisar de aprovação será negado.' : 'Usa sua conta do Claude, como no terminal.';
  const ja = copia && dados.conversas.find(c => c.copia_de === aberta.id && !c.arquivada); if (ja) $('l-nota').append(' ', no('button', { type: 'button', className: 'ligacao', textContent: 'Continuar na cópia que já existe', onclick: () => ler(ja.id, false, true) }));
  const a = gente.find(x => x.session === aberta.id && x.pedido); $('l-pedido').hidden = !a;
  if (a) { $('l-pedido').firstElementChild.textContent = `Pede permissão: ${a.ferramenta}${a.detalhe ? `. ${a.detalhe}` : ''}`; $('l-ver').onclick = () => fazer('responder', { id: a.pedido }, 'O pedido abriu numa janela do Windows.');
    $('l-sempre').onclick = () => fazer('responder', { id: a.pedido, sempre: true }, 'Confirme "Sempre permitir" na janela do Windows que abriu.'); }
  const l = livres[aberta.id]; $('l-livre').hidden = !l;
  if (l) { $('l-livre').firstElementChild.textContent = `Sempre permitido nesta conversa: ${l.join(', ')}.`; $('l-livre').lastElementChild.onclick = () => fazer('voltar-a-perguntar', { session: aberta.id }, 'Os próximos pedidos voltam a esperar por você.'); }
}
export function agentes(l, permite, sempre = {}, dentro = []) { gente = l; aprovar = permite; livres = sempre; if (dentro.length !== noCastelo.size || dentro.some(i => !noCastelo.has(i))) { noCastelo = new Set(dentro); desenhar(); } if (aberta && !$('leitor').hidden) compositor(); }
function aoVivo() { // pergunta e resposta que ainda estao chegando
  for (const e of $('l-falas').querySelectorAll('.viva')) e.remove();
  const v = aberta && vivas.get(aberta.id); if (!v) return;
  const f = $('l-falas'), noFim = f.scrollHeight - f.scrollTop - f.clientHeight < 80, r = fala({ de: 'assistant', texto: v.texto });
  r.append(no('small', { className: 'fazendo', textContent: v.fazendo ? `Usando ${v.fazendo}…` : v.texto ? 'Escrevendo…' : 'Pensando…' }));
  for (const e of [...(v.pergunta ? [fala({ de: 'user', texto: v.pergunta })] : []), r]) { e.classList.add('viva'); f.append(e); }
  if (noFim) f.scrollTop = f.scrollHeight;
}
export async function resposta(d) {
  const v = vivas.get(d.id), minha = aberta?.id === d.id && !$('leitor').hidden;
  if (d.estado === 'enviada' || d.estado === 'respondendo') { if (v) Object.assign(v, { texto: d.texto, fazendo: d.fazendo }); else vivas.set(d.id, { pergunta: '', ...d }); if (minha) { aoVivo(); compositor(); } return; }
  vivas.delete(d.id); await carregar();
  if (d.estado === 'erro') { if (v && !rascunhos.get(d.id)) { rascunhos.set(d.id, v.pergunta); if (minha && !$('l-texto').value) $('l-texto').value = v.pergunta; } recado(`O Claude não respondeu: ${d.erro}`, true); }
  if (minha) ler(d.id); else if (d.estado === 'pronta') { novas.add(d.id); chave = ''; desenhar(); recado(`O Claude respondeu em “${tituloDe(d.id) || 'Nova conversa'}”.`); }
}
async function mandar(corpo, extra = {}) {
  const erro = await enviar('mensagem', corpo); if (erro) { recado(`Não foi enviada: ${erro}.`, true); return false; }
  const id = ultimoId, v = vivas.get(id) || { texto: '', fazendo: '' }; vivas.set(id, Object.assign(v, { pergunta: corpo.texto, ...extra }));
  if (corpo.caminho || (aberta?.id === corpo.id && !$('leitor').hidden)) { await ler(id); $('l-falas').scrollTop = $('l-falas').scrollHeight; } // quem ja fechou nao e puxado de volta
  return true;
}
$('l-form').onsubmit = async e => {
  e.preventDefault(); const texto = $('l-texto').value.trim(), c = aberta; if (!texto || vivas.has(c.id) || $('l-enviar').disabled) return;
  $('l-enviar').disabled = true; $('l-texto').value = ''; rascunhos.delete(c.id);
  if (!await mandar({ id: c.id, texto, copia: !!c.aberta }, { titulo: c.titulo, projeto: c.projeto })) { if (aberta === c) $('l-texto').value = texto; else rascunhos.set(c.id, texto); compositor(); }
};
for (const [t, f] of [['l-texto', 'l-form'], ['n-texto', 'n-form']]) $(t).onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $(f).requestSubmit(); } };
$('l-terminal').onclick = () => abrirNoTerminal(aberta);
$('l-parar').onclick = () => fazer('parar', { id: aberta.id }, 'Resposta interrompida.');
$('l-mais').onclick = e => menu(e.currentTarget, acoes(aberta));
$('n-form').onsubmit = async e => { e.preventDefault(); const texto = $('n-texto').value.trim(), s = $('n-projeto'); if (!texto) return $('n-texto').focus(); if (await mandar({ caminho: s.value, texto }, { projeto: s.selectedOptions[0].textContent })) { $('n-texto').value = ''; $('nova').close(); } };
$('n-terminal').onclick = async () => { if (await fazer('nova', { caminho: $('n-projeto').value }, 'Nova conversa num terminal novo.')) $('nova').close(); };

// ---------- controles ----------
let espera;
$('c-busca').oninput = () => { clearTimeout(espera); espera = setTimeout(async () => {
  const q = $('c-busca').value.trim();
  try { const r = q ? await buscar(`buscar?q=${encodeURIComponent(q)}`) : null; if (q === $('c-busca').value.trim()) { achados = r && new Map(r.map(a => [a.id, a.trecho])); desenhar(); } } catch { /* a proxima tecla tenta de novo */ }
}, 180); };
opcoes($('c-grupo'), [['data', 'Data'], ['projeto', 'Projeto'], ['pasta', 'Pasta']], guardado('grupo', 'data'));
opcoes($('c-ordem'), [['recentes', 'Recentes'], ['nome', 'Nome'], ['custo', 'Custo']], guardado('ordem', 'recentes'));
for (const [id, k] of [['c-mostrar', 'mostrar'], ['c-grupo', 'grupo'], ['c-ordem', 'ordem']]) $(id).onchange = () => { guardar(k, $(id).value); desenhar(); };
$('c-escolher').onclick = () => { escolhendo = !escolhendo; marcadas.clear(); desenhar(); };
const lote = async (m, t) => { if (await mudar([...marcadas], m, t)) { marcadas.clear(); escolhendo = false; desenhar(); } };
$('c-arquivar').onclick = () => lote({ arquivada: $('c-mostrar').value !== 'arquivadas' }, 'Pronto.');
$('c-fixar').onclick = () => lote({ fixada: true });
$('c-levar').onclick = async () => { const ids = [...marcadas]; if (await levar(ids, !ids.every(i => noCastelo.has(i)))) { marcadas.clear(); escolhendo = false; desenhar(); } };
$('c-mover').onclick = () => { const ids = [...marcadas]; escolhendo = false; marcadas.clear(); mover(ids, ''); };
$('c-nova').onclick = () => {
  const vistos = new Map(); for (const c of dados.conversas) if (c.app === 'claude' && c.caminho && !vistos.has(c.caminho)) vistos.set(c.caminho, c.projeto);
  if (!vistos.size) return recado('Abra o Claude Code uma vez na pasta do projeto para ele aparecer aqui.', true);
  opcoes($('n-projeto'), [...vistos], $('n-projeto').value); for (const o of $('n-projeto').options) o.title = o.value; $('nova').showModal(); $('n-texto').focus();
};
$('e-cancelar').onclick = () => $('editar').close(); $('l-fechar').onclick = fechar; addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]') && !$('menu').matches(':popover-open')) fechar(); });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); document.dispatchEvent(new Event('ver-conversas')); $('c-busca').select(); } });
