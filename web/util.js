export const APPS = { claude: 'Claude', gpt: 'GPT', gemini: 'Gemini' };
export const $ = id => document.getElementById(id);
export function no(tag, props = {}, ...filhos) { const e = Object.assign(document.createElement(tag), props); e.append(...filhos.filter(f => f != null)); return e; }
export let ultimoId = null, ultimaPeca = null; // conversa ou peca criada pelo ultimo envio
export async function enviar(rota, corpo) {
  try {
    const r = await fetch(`/api/${rota}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    const j = await r.json();
    if (r.ok && j.id) ultimoId = j.id; if (r.ok && j.uid) ultimaPeca = j.uid;
    return r.ok ? null : j.erro;
  } catch { return 'o servidor não respondeu'; }
}
export async function buscar(rota) { const r = await fetch(`/api/${rota}`); const j = await r.json(); if (!r.ok) throw new Error(j.erro); return j; }
let relogio;
export function recado(texto, erro = false) { const e = $('recado'); e.textContent = texto; e.className = erro ? 'erro' : ''; if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); clearTimeout(relogio); relogio = setTimeout(() => e.hidePopover(), 6000); } // popover: aparece por cima dos dialogos
export async function fazer(rota, corpo, sucesso) { const erro = await enviar(rota, corpo); if (erro) recado(`Não deu certo: ${erro}.`, true); else if (sucesso) recado(sucesso); return !erro; }
export function opcoes(select, lista, valor) { select.replaceChildren(...lista.map(([v, t]) => no('option', { value: v, textContent: t }))); select.value = valor; if (select.selectedIndex < 0) select.selectedIndex = 0; }
export const guardado = (k, padrao) => localStorage.getItem(`bitcafe.${k}`) ?? padrao;
export const guardar = (k, v) => localStorage.setItem(`bitcafe.${k}`, v);
export function ha(ms) { const m = (Date.now() - ms) / 60e3; if (m < 1) return 'agora'; if (m < 60) return `há ${m | 0} min`; if (m < 1440) return `há ${m / 60 | 0} h`; const d = m / 1440 | 0; return d < 7 ? `há ${d} ${d === 1 ? 'dia' : 'dias'}` : new Date(ms).toLocaleDateString('pt-BR'); }
