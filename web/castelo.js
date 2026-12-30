// O castelo so com os agentes de um projeto, para aparecer dentro do painel dele. So leitura.
//   /castelo.html?projeto=meu-projeto,outra-pasta
import { Cafe } from './cafe.js';
import { NOMES } from './sprites.js';
import { faseDe } from './tempo.js';
import { APPS, $, no, buscar, ha } from './util.js';

const nomes = (new URLSearchParams(location.search).get('projeto') || '').split(',').map(s => s.trim()).filter(Boolean), chaves = new Set(nomes.map(n => n.toLowerCase()));
const ACAO = { Bash: 'Rodando comando', PowerShell: 'Rodando comando', Read: 'Lendo', Edit: 'Editando', Write: 'Escrevendo', Grep: 'Procurando', Glob: 'Procurando', WebFetch: 'Lendo página', WebSearch: 'Pesquisando na web', Agent: 'Coordenando subagentes' };
const cafe = new Cafe($('cafe'));
let estado = null, doProjeto = new Set(), chaveAndares = '';

const meu = a => !chaves.size || chaves.has(a.projeto.toLowerCase()) || doProjeto.has(a.session);
const fazendo = a => a.estado === 'waiting' ? a.detalhe || 'Pede permissão' : a.estado === 'idle' ? a.pronto ? 'Terminou' : 'De folga' : a.ferramenta ? `${ACAO[a.ferramenta] || a.ferramenta}${a.detalhe ? `: ${a.detalhe}` : ''}` : 'Trabalhando';
function linha(a) {
  const li = no('li', { className: a.sub ? 'sub' : '' }, no('div', {}, no('strong', { textContent: NOMES[a.avatar] || a.nome }, a.estado === 'working' ? null : no('em', { textContent: ha(a.desde) })), no('small', { textContent: `${APPS[a.app] || a.app} · ${a.nome}` }), no('small', { textContent: fazendo(a) })));
  li.onmouseenter = () => { cafe.foco = a.id; }; li.onmouseleave = () => { cafe.foco = null; }; li.onclick = () => cafe.verAgente(a.id);
  return li;
}
function mostrar() {
  if (!estado) return;
  const l = estado.agentes.filter(meu), esperas = l.filter(a => a.estado === 'waiting');
  cafe.receber({ ...estado, agentes: l });
  $('n-espera').textContent = esperas.length; $('n-dentro').textContent = l.length - esperas.length;
  $('espera').replaceChildren(...(esperas.length ? esperas.map(linha) : [no('li', { className: 'nada', textContent: 'Ninguém com a mão levantada.' })]));
  const outros = l.filter(a => a.estado !== 'waiting'), donos = l.filter(a => !a.sub), ids = new Set(donos.map(a => a.session)); // cada subagente logo abaixo de quem o criou
  $('dentro').replaceChildren(...[...donos.flatMap(d => [d, ...l.filter(a => a.sub && a.session === d.session)]), ...l.filter(a => a.sub && !ids.has(a.session))].filter(a => outros.includes(a)).map(linha));
  $('vazio').hidden = l.length > 0;
  $('vazio').textContent = estado.ajustes.escolher ? 'Nenhum agente deste projeto foi escolhido para o castelo. Use Levar, em Conversas, no castelo completo.' : 'Nenhum agente deste projeto está trabalhando agora. Eles entram sozinhos quando começam.';
}
async function atualizarProjeto() { if (!nomes.length) return; try { doProjeto = new Set(await buscar(`projeto?nomes=${encodeURIComponent(nomes.join(','))}`)); mostrar(); } catch { /* a proxima volta tenta de novo */ } }
function andares() {
  const l = cafe.andares(), chave = JSON.stringify([l, cafe.vista]); if (chave === chaveAndares) return; chaveAndares = chave; $('andares').hidden = l.length < 2;
  $('andares').replaceChildren(...l.map(c => { const b = no('button', { textContent: `${c.nome} ${c.n}${c.chama ? ' !' : ''}`, onclick: () => { cafe.ver(c.id); andares(); } }); b.setAttribute('aria-pressed', c.id === cafe.vista); return b; }));
}
const clima = () => cafe.ambientar(faseDe(new Date()), estado?.clima || 'limpo');
new ResizeObserver(() => cafe.redimensionar($('palco').clientWidth, $('palco').clientHeight)).observe($('palco'));

await atualizarProjeto(); clima();
const fluxo = new EventSource('/api/fluxo');
fluxo.addEventListener('estado', e => { estado = JSON.parse(e.data); clima(); mostrar(); andares(); });
fluxo.addEventListener('ganho', e => { const g = JSON.parse(e.data); if (cafe.agentes.has(g.id)) cafe.ganho(g); });
fluxo.onopen = () => { $('conexao').hidden = true; }; fluxo.onerror = () => { $('conexao').hidden = false; };
setInterval(atualizarProjeto, 6000); setInterval(clima, 15000); setInterval(() => estado && andares(), 700);
let antes = performance.now();
requestAnimationFrame(function quadro(agora) {
  requestAnimationFrame(quadro); if (agora - antes < 30) return;
  cafe.atualizar(Math.min(.1, (agora - antes) / 1000)); antes = agora; cafe.desenhar();
});
