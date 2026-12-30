// Hora e luz do cafe. O clima vem do servidor (sorteado em jogo.py, ou o real da cidade).
import { mistura } from './arte.js';

export const FASES = { amanhecer: 'amanhecer', dia: 'dia', entardecer: 'entardecer', noite: 'noite' };
export const CLIMAS = { limpo: 'tempo limpo', nublado: 'nublado', chuva: 'chuva', tempestade: 'tempestade', neblina: 'neblina', neve: 'neve' };
export function faseDe(data) { const h = data.getHours() + data.getMinutes() / 60; return h < 5.5 || h >= 19 ? 'noite' : h < 7.5 ? 'amanhecer' : h < 17 ? 'dia' : 'entardecer'; }

const LUZ = {
  noite: { dentro: '#a08a80', fora: '#66709c', forca: .75, ceu: ['#141b3a', '#35456f'] },
  amanhecer: { dentro: '#b5a29c', fora: '#b9a3b4', forca: .55, ceu: ['#6a78b8', '#f5c3a0'] },
  dia: { dentro: '#cdc0b4', fora: '#f6f1e6', forca: .32, ceu: ['#4f9fdc', '#c4e6f5'] },
  entardecer: { dentro: '#b8968a', fora: '#d09a8c', forca: .62, ceu: ['#4b3a78', '#f0905a'] },
};
const PESO_CINZA = { limpo: 0, nublado: .5, chuva: .6, tempestade: .85, neblina: .55, neve: .45 };

export function ambiente(fase, clima) {
  const L = LUZ[fase], k = PESO_CINZA[clima], noite = fase === 'noite';
  const cinza = noite ? '#2b3148' : clima === 'tempestade' ? '#4b5266' : clima === 'neve' || clima === 'neblina' ? '#c3cad6' : '#8b95a6';
  const foraCinza = noite ? '#5b6484' : clima === 'tempestade' ? '#6b7391' : '#b4bcca';
  return {
    fase, clima, noite, claro: fase === 'dia',
    ceu: L.ceu.map(c => mistura(c, cinza, k)), fora: mistura(L.fora, foraCinza, k),
    dentro: mistura(L.dentro, clima === 'tempestade' ? '#8d8590' : '#a89c98', noite ? 0 : k * .8),
    forca: noite ? L.forca : L.forca + (.72 - L.forca) * (clima === 'tempestade' ? .9 : k * .5),
    acesas: fase !== 'dia' || clima === 'tempestade' || clima === 'neblina',
    molhado: clima === 'chuva' || clima === 'tempestade', nevado: clima === 'neve',
    sol: clima === 'limpo' && !noite ? (fase === 'dia' ? .5 : .38) : 0,
  };
}
