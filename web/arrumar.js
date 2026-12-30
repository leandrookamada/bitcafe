// Modo Arrumar: clicar e arrastar cada peca de decoracao, virar, guardar e comprar mais.
import { T, COLS, LINS, LARG, PORTA, PAREDE, JANELAS, SALA, ENFEITES, ehMesa, pecas, pegada, zona, curvaFundo, curvaFrente } from './mapa.js';
import { CENAS, PASSAGEM } from './andares.js';
import { $, no, enviar, recado, ultimaPeca } from './util.js';

// ---------- onde cada peca pode ficar ----------
const vazio = new Set(), base = {}; // o andar sem nenhuma peca
const estrutura = cena => base[cena] ??= CENAS[cena].bloqueios(vazio);
const JANELAS_DE = { salao: JANELAS, mezanino: [[140, 48], [300, 48], [592, 48], [752, 48]] };
function alcanca(b, cena, uso) { // todas as mesas e a escada continuam acessiveis?
  const visto = new Uint8Array(b.length), fila = [PORTA.ty * COLS + PORTA.tx]; visto[fila[0]] = 1;
  for (let k = 0; k < fila.length; k++) { const n = fila[k], x = n % COLS; if (b[n] && k) continue; for (const v of [n - COLS, x < COLS - 1 ? n + 1 : -1, x ? n - 1 : -1, n + COLS]) if (v >= 0 && v < b.length && !visto[v]) { visto[v] = 1; fila.push(v); } }
  return CENAS[cena].lugares(uso).every(l => visto[l.ty * COLS + l.tx]) && (cena !== 'salao' || (visto[PASSAGEM.ty * COLS + PASSAGEM.tx] && visto[8 * COLS + 27]));
}
export function motivo(uso, cena, p) { // vazio quando a peca cabe ali
  const e = ENFEITES[p.id], z = zona(p.id), m = e.w / 2, { x, y } = p, outras = pecas(uso, cena, z).filter(o => o.uid !== p.uid);
  const bate = (fx, dy) => outras.some(o => Math.abs(o.x - x) < (ENFEITES[o.id].w + e.w) * fx && Math.abs(o.y - y) < dy);
  if (x - m < 4 || x + m > LARG - 4) return 'Aqui passa da parede.';
  if (cena === 'salao' && z !== 'tapete' && y < T * 7 + 8 && !(z === 'parede' && y <= 32) && x + m > SALA[0] && x - m < SALA[1]) return 'Aqui fica a porta da Sala Precisa.';
  if (z === 'parede') {
    if (cena === 'terraco') return 'Esta peça vai na parede, e o terraço não tem.';
    if (y - e.h < 4 || y > PAREDE - 18) return 'Esta peça vai na parede do fundo.';
    if (cena === 'salao' && x + m > 332 && x - m < 628) return 'Aqui fica a prateleira do balcão.';
    if (JANELAS_DE[cena].some(([a, b]) => x + m > a && x - m < a + 68 && y > b && y - e.h < b + 48)) return 'Aqui tapa a janela.';
    return outras.some(o => o.id === p.id && Math.abs(o.x - x) < e.w && Math.abs(o.y - y) < e.h) ? 'Já tem uma peça aqui.' : '';
  }
  if (z === 'tapete') {
    const lado = m * .7, fim = cena === 'salao' ? 494 : cena === 'terraco' ? 520 : 506, curva = f => Math.max(f(Math.max(0, x - lado | 0)), f(Math.min(LARG - 1, x + lado | 0)));
    if (y - e.h < PAREDE + 6 + (cena === 'mezanino' ? 0 : curva(curvaFundo)) || y > fim - (cena === 'mezanino' ? 0 : curva(curvaFrente)) + 6) return 'O tapete não cabe aqui.';
    return bate(.25, 40) ? 'Já tem um tapete aqui.' : '';
  }
  if (cena === 'salao' && y >= 562) { // calcada
    if (ehMesa(p)) return 'A mesa não cabe na calçada.';
    if (y > 598) return 'Aqui passa da calçada.';
    return Math.abs(x - PORTA.x) < m + 34 ? 'Aqui fica a entrada.' : bate(.4, 12) ? 'Já tem um móvel aqui.' : '';
  }
  const b = estrutura(cena), blocos = pegada(p), meus = new Set(blocos);
  if (y < T * 5 + 12 || y > T * LINS || blocos.some(n => n < 0 || b[n])) return 'Não cabe aqui.';
  if (outras.some(o => (ehMesa(o) || ehMesa(p)) && pegada(o).some(n => meus.has(n)))) return ehMesa(p) ? 'Já tem alguma coisa aqui.' : 'Já tem uma mesa aqui.';
  if (!ehMesa(p) && outras.some(o => !ehMesa(o) && Math.abs(o.x - x) < (ENFEITES[o.id].w + e.w) * .4 && Math.abs(o.y - y) < 12)) return 'Já tem um móvel aqui.';
  const cheio = b.slice(); for (const o of outras) for (const n of pegada(o)) cheio[n] = 1; for (const n of blocos) cheio[n] = 1;
  return alcanca(cheio, cena, { pecas: { [cena]: [...outras, p] } }) ? '' : 'Aqui fecha o caminho até uma mesa.';
}
const malha = p => ehMesa(p) ? [12, 24] : [2, 2], grade = (p, x, y) => { const [a, b] = malha(p); return { x: Math.round(x / a) * a, y: Math.round(y / b) * b }; }; // mesas seguem o piso
export function perto(uso, cena, p, raio = 60) { // o lugar livre mais proximo
  for (let r = 0; r <= raio; r += 8) for (let i = 0, n = Math.max(1, Math.round(r * .7)); i < n; i++) {
    const a = i / n * 6.2832, q = { ...p, ...grade(p, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r) };
    if (!motivo(uso, cena, q)) return q;
  }
  return null;
}
export function vaga(uso, cena, item, uid = -1) { // onde uma peca nova aparece
  if (cena === 'salao') for (const [x, y] of item.lugares || []) { const p = { uid, id: item.id, x, y, virado: false }; if (!motivo(uso, cena, p) && !(zona(item.id) === 'tapete' && pecas(uso, cena, 'tapete').some(o => o.x === x && o.y === y))) return p; }
  const y = { parede: 60, tapete: 420 }[zona(item.id)] || 330;
  return perto(uso, cena, { uid, id: item.id, x: 480, y, virado: false }, 520);
}

// ---------- a tela ----------
const SEM_VIRAR = new Set(['relogio_pe', 'jukebox', 'arcade', 'mesa_solo', 'mesa_grupo']); // tem letras, ponteiros ou gente
export function montar({ cafe, estado, item, previa, mostrar, precoDe, falta, abrirLoja }) {
  const tela = $('cafe'), barra = $('arrumar'), a = { ativo: false, prova: null }; let quieto = 0;
  const lista = () => [...(estado()?.moveis || []), ...(a.prova ? [a.prova] : [])], achar = uid => lista().find(p => p.uid === uid), ed = () => cafe.edicao;
  const dizer = (texto, erro) => { $('ar-texto').textContent = texto; $('ar-texto').className = erro ? 'falta' : ''; };
  const selecionar = (uid, texto) => { ed().sel = uid; pintar(); const p = achar(uid); dizer(texto || (p ? `${item(p.id).nome}. Arraste, ou use as setas.` : 'Clique numa peça e arraste para mudar de lugar.')); };

  function pintar() {
    if (!a.ativo) return;
    const p = achar(ed().sel), i = p && item(p.id), prova = p && p.uid === 0, compra = i && !i.conquista;
    $('ar-virar').hidden = !p || SEM_VIRAR.has(p.id); $('ar-guardar').hidden = !p || prova; $('ar-mais').hidden = !compra;
    if (compra) { $('ar-mais').textContent = `${prova ? 'Comprar' : 'Comprar mais'} (${precoDe(i)})`; $('ar-mais').disabled = falta(i); $('ar-mais').title = falta(i) ? 'Ainda falta saldo' : ''; $('ar-mais').className = prova ? 'principal' : ''; }
    const guardadas = Object.entries(Object.groupBy(lista().filter(p => !p.cena), p => p.id)), chave = JSON.stringify(guardadas);
    if (chave === barra.dataset.chave) return; barra.dataset.chave = chave;
    $('ar-caixa').replaceChildren(...(guardadas.length ? [no('small', { textContent: 'Guardadas:' })] : []), ...guardadas.map(([id, l]) => {
      const b = no('button', { title: `${item(id).nome}: clique ou arraste para o castelo`, ariaLabel: `Colocar ${item(id).nome}. ${l.length} ${l.length === 1 ? 'guardada' : 'guardadas'}` }, previa(item(id)), no('b', { textContent: l.length }));
      b.onclick = () => { if (performance.now() - quieto > 400) colocar(l[0]); };
      b.onpointerdown = e => { if (e.button) return; const de = [e.clientX, e.clientY], segue = m => { if (Math.hypot(m.clientX - de[0], m.clientY - de[1]) < 6) return; larga(); tela.setPointerCapture(m.pointerId); pegar({ ...l[0], cena: cafe.vista }, 0, ENFEITES[id].h / -2, true); arrastar(m); }, larga = () => { removeEventListener('pointermove', segue); removeEventListener('pointerup', larga); removeEventListener('pointercancel', larga); }; addEventListener('pointermove', segue); addEventListener('pointerup', larga); addEventListener('pointercancel', larga); };
      return b;
    }));
  }

  async function mover(uid, novo) { // muda na hora e confirma com o servidor
    const p = achar(uid), antes = p && { ...p }; if (p) { Object.assign(p, novo); mostrar(); }
    if (uid === 0) return pintar();
    const erro = await enviar('mover', { uid, cena: novo.cena ?? p.cena, x: novo.x ?? p?.x ?? 0, y: novo.y ?? p?.y ?? 0, virado: novo.virado ?? p?.virado ?? false });
    if (erro) { const q = achar(uid); if (q && antes) Object.assign(q, antes); mostrar(); recado(`Não deu certo: ${erro}.`, true); }
    pintar();
  }
  async function colocar(p) {
    const v = vaga(cafe.uso, cafe.vista, item(p.id), p.uid); if (!v) return dizer(cafe.vista === 'terraco' && zona(p.id) === 'parede' ? 'Esta peça vai na parede, e o terraço não tem.' : 'Não achei lugar livre neste andar. Guarde ou mova outra peça.', true);
    await mover(p.uid, { cena: cafe.vista, x: v.x, y: v.y, virado: false }); if (a.ativo) selecionar(p.uid);
  }

  // ---------- arrastar ----------
  function pegar(p, dx, dy, nova) { ed().sel = p.uid; ed().pega = { ...p, dx, dy, nova, origem: { x: p.x, y: p.y }, motivo: '' }; document.body.classList.add('arrastando'); }
  function arrastar(e) {
    const p = ed().pega, c = tela.getBoundingClientRect(), [x, y] = cafe.ponto(e.clientX - c.left, e.clientY - c.top);
    Object.assign(p, grade(p, x - p.dx, y - p.dy)); p.andou ||= p.nova || Math.hypot(p.x - p.origem.x, p.y - p.origem.y) > 3; p.fora = x < 0 || y < 0 || x > LARG || y > LINS * T;
    p.motivo = p.andou ? motivo(cafe.uso, cafe.vista, p) : ''; if (p.andou) dizer(p.fora && p.nova ? 'Solte dentro do castelo.' : p.motivo || 'Solte para deixar aqui.', !!p.motivo);
  }
  function soltar(cancelar) {
    const p = ed()?.pega; if (!p) return; ed().pega = null; document.body.classList.remove('arrastando'); if (p.nova) quieto = performance.now();
    if (cancelar || !p.andou || (p.nova && p.fora)) return p.nova ? selecionar(null) : selecionar(p.uid);
    const q = p.motivo ? perto(cafe.uso, cafe.vista, { uid: p.uid, id: p.id, x: p.x, y: p.y }) : p;
    if (!q) return selecionar(p.nova ? null : p.uid, `${p.motivo} ${p.nova ? 'A peça continua guardada.' : 'A peça voltou para o lugar.'}`);
    mover(p.uid, { cena: cafe.vista, x: q.x, y: q.y, virado: p.virado }); selecionar(p.uid, p.motivo ? `${p.motivo} Deixei no lugar livre mais perto.` : '');
  }
  const local = e => { const c = tela.getBoundingClientRect(); return cafe.ponto(e.clientX - c.left, e.clientY - c.top); };
  tela.addEventListener('pointerdown', e => { if (!a.ativo || e.button) return; const [x, y] = local(e), p = cafe.pecaEm(x, y); if (!p) return selecionar(null); tela.setPointerCapture(e.pointerId); selecionar(p.uid); pegar(p, x - p.x, y - p.y); });
  tela.addEventListener('pointermove', e => { if (!a.ativo) return; if (ed().pega) return arrastar(e); const p = cafe.pecaEm(...local(e)); ed().foco = p?.uid ?? null; tela.style.cursor = p ? 'grab' : ''; });
  tela.addEventListener('pointerup', () => a.ativo && soltar()); tela.addEventListener('pointercancel', () => a.ativo && soltar(true));

  // ---------- botoes e teclado ----------
  const virar = () => { const p = achar(ed().sel); if (p && !SEM_VIRAR.has(p.id)) mover(p.uid, { virado: !p.virado }); };
  const guardar = () => { const p = achar(ed().sel); if (!p || p.uid === 0) return; mover(p.uid, { cena: '' }); selecionar(null, `${item(p.id).nome}: guardada. Ela continua sua.`); };
  a.comprar = async id => { // chega num lugar livre, pronta para arrastar
    const de = a.prova?.id === id ? a.prova : null, erro = await enviar('comprar', { id }); if (erro) { if (a.ativo) dizer(`Não deu certo: ${erro}.`, true); else recado(`Não deu certo: ${erro}.`, true); return; }
    const uid = ultimaPeca; a.prova = null; if (!a.ativo) a.abrir(); mostrar();
    for (let i = 0; i < 30 && !achar(uid); i++) await new Promise(r => setTimeout(r, 50)); // o novo estado chega pelo fluxo
    const v = de || vaga(cafe.uso, cafe.vista, item(id), uid); if (!v) return selecionar(null, `${item(id).nome}: comprada e guardada. Não achei lugar livre neste andar.`);
    await mover(uid, { cena: de?.cena || cafe.vista, x: v.x, y: v.y, virado: !!v.virado }); if (a.ativo) selecionar(uid, `${item(id).nome}: comprada. Arraste para onde quiser.`);
  };
  a.provar = i => { a.abrir(); const v = vaga(cafe.uso, cafe.vista, i, 0) || (cafe.ver('salao'), vaga(cafe.uso, 'salao', i, 0)); if (!v) return selecionar(null, 'Não achei lugar livre neste andar.'); a.prova = { ...v, uid: 0, cena: cafe.vista }; mostrar(); selecionar(0, `Experimentando: ${i.nome}. Arraste à vontade antes de comprar.`); };
  a.abrir = uid => {
    if (!a.ativo) { a.ativo = true; cafe.foco = null; cafe.arrumar(true); barra.hidden = false; barra.dataset.chave = ''; document.body.classList.add('arrumando'); $('abrir-arrumar').setAttribute('aria-pressed', 'true'); }
    const p = achar(uid); if (p?.cena) cafe.ver(p.cena); selecionar(p?.cena ? uid : null);
  };
  a.fechar = () => { if (!a.ativo) return; soltar(true); a.ativo = false; a.prova = null; barra.hidden = true; document.body.classList.remove('arrumando'); tela.style.cursor = ''; $('abrir-arrumar').setAttribute('aria-pressed', 'false'); cafe.arrumar(false); mostrar(); };
  a.pintar = pintar;
  $('ar-virar').onclick = virar; $('ar-guardar').onclick = guardar; $('ar-fim').onclick = a.fechar; $('ar-loja').onclick = () => { a.fechar(); abrirLoja(); };
  $('ar-mais').onclick = () => { const p = achar(ed().sel); if (p) a.comprar(p.id); };
  $('abrir-arrumar').onclick = () => a.ativo ? a.fechar() : a.abrir();
  addEventListener('keydown', e => {
    if (!a.ativo || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select') || document.querySelector('dialog[open]')) return;
    const p = achar(ed().sel), [h, v] = p && ehMesa(p) ? [12, 24] : [4, 4], passo = { ArrowLeft: [-h, 0], ArrowRight: [h, 0], ArrowUp: [0, -v], ArrowDown: [0, v] }[e.key];
    if (e.key === 'Escape') { if (ed().pega) soltar(true); else a.fechar(); }
    else if (passo && p) { const q = { ...p, x: p.x + passo[0], y: p.y + passo[1] }, m = motivo(cafe.uso, cafe.vista, q); if (m) dizer(m, true); else { mover(p.uid, { x: q.x, y: q.y }); dizer(`${item(p.id).nome}. Arraste, ou use as setas.`); } }
    else if (e.key.toLowerCase() === 'v') virar(); else if (e.key === 'Delete') guardar(); else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  return a;
}
