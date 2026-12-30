// Som ambiente sintetizado na hora: chuva, vento, lareira e jukebox. Sem arquivos de audio.
let ctx, saida, camadas = {}, ligado = false, cena = {}, relogio;
export function contexto() { ctx ??= new AudioContext(); ctx.resume(); return ctx; }

function ruido(marrom) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = b.getChannelData(0); let u = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (marrom) { u = (u + .02 * w) / 1.02; d[i] = u * 3.5; } else d[i] = w; }
  const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; return s;
}
function camada(nome, fonte, tipo, freq, q = .5) { const f = ctx.createBiquadFilter(), v = ctx.createGain(); f.type = tipo; f.frequency.value = freq; f.Q.value = q; v.gain.value = 0; fonte.connect(f).connect(v).connect(saida); fonte.start(); camadas[nome] = v; }
function montar() {
  contexto(); saida = ctx.createGain(); saida.gain.value = 0; saida.connect(ctx.destination);
  camada('chuva', ruido(), 'bandpass', 2400); camada('grave', ruido(true), 'lowpass', 420); camada('fogo', ruido(true), 'lowpass', 180);
}
function estalo(vol, freq, dur) { const o = ruido(), f = ctx.createBiquadFilter(), v = ctx.createGain(), t = ctx.currentTime; f.type = 'bandpass'; f.frequency.value = freq; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(f).connect(v).connect(saida); o.start(t, Math.random() * 3); o.stop(t + dur); }
function nota(freq, t, dur, vol, tipo) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = tipo; o.frequency.value = freq; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(v).connect(saida); o.start(t); o.stop(t + dur); }
const ACORDES = [[57, 60, 64, 67], [50, 57, 60, 65], [55, 59, 62, 65], [48, 55, 59, 64]], hz = m => 440 * 2 ** ((m - 69) / 12);
let passo = 0;
function musica() { // progressao lenta de jazz, uma nota por vez
  const a = ACORDES[(passo >> 3) % 4], t = ctx.currentTime;
  if (passo % 8 === 0) nota(hz(a[0] - 12), t, 2.4, .05, 'triangle');
  if (passo % 2 === 0 || Math.random() < .35) nota(hz(a[Math.random() * 4 | 0] + (Math.random() < .4 ? 12 : 0)), t, .7, .022, 'square');
  passo++;
}
export function ambientarSom(nova = cena) {
  cena = nova; if (!ligado) return;
  const t = ctx.currentTime, v = { chuva: { chuva: .05, tempestade: .1 }[cena.clima] || 0, grave: { tempestade: .16, neve: .05, neblina: .03, chuva: .05 }[cena.clima] || .015, fogo: cena.lareira ? .22 : 0 };
  for (const [k, g] of Object.entries(v)) camadas[k].gain.setTargetAtTime(g, t, 1.2);
}
export function ligarSom(sim) {
  if (sim && !saida) montar();
  ligado = sim; if (!saida) return;
  contexto(); saida.gain.setTargetAtTime(sim ? 1 : 0, ctx.currentTime, .4); clearInterval(relogio);
  if (sim) { let n = 0; relogio = setInterval(() => { n++; if (cena.lareira && Math.random() < .3) estalo(.05 + Math.random() * .08, 1200 + Math.random() * 2600, .03 + Math.random() * .05); if (cena.jukebox && n % 2 === 0) musica(); if (cena.clima === 'tempestade' && Math.random() < .012) estalo(.7, 90, 2.6); }, 170); ambientarSom(); }
}
