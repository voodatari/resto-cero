// Resto Cero · Iconos SVG propios (nada de emojis en los controles).
export const COLOR = { 2: '#2f7de1', 3: '#1e9e55', 5: '#f08a24', 10: '#8b46d6' };
export const FORMA = { 2: 'rombo', 3: 'triángulo', 5: 'pentágono', 10: 'círculo' };
const FORMAS = {
  2: '<path d="M50 3 L93 50 L50 97 L7 50 Z"/>',
  3: '<path d="M50 6 L97 90 L3 90 Z"/>',
  5: '<path d="M50 3 L96 37 L78 93 L22 93 L4 37 Z"/>',
  10: '<circle cx="50" cy="50" r="47"/>',
};
// Runa: forma + color + número (nunca solo el color).
export function runa(d, { texto = true, clase = '' } = {}) {
  const dy = d === 3 ? 74 : d === 5 ? 66 : 63;
  return `<svg class="ico-runa r${d} ${clase}" viewBox="0 0 100 100" aria-hidden="true"><g fill="${COLOR[d]}" stroke="#fff" stroke-width="5" stroke-linejoin="round">${FORMAS[d]}</g>${texto ? `<text x="50" y="${dy}" text-anchor="middle" fill="#fff" font-size="${d === 10 ? 36 : 40}" font-weight="700">÷${d}</text>` : ''}</svg>`;
}
const I = (d, extra = '') => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" ${extra}><path d="${d}"/></svg>`;
export const ICONOS = {
  atras: I('M15 4 L6 12 L15 20 L15 15 L19 15 L19 9 L15 9 Z'),
  adelante: I('M9 4 L18 12 L9 20 L9 15 L5 15 L5 9 L9 9 Z'),
  pausa: I('M6 4h4v16H6z M14 4h4v16h-4z'),
  seguir: I('M7 4 L20 12 L7 20 Z'),
  repetir: I('M12 5V1L6 6l6 5V7a5.5 5.5 0 1 1-5.4 6.6H4.1A8 8 0 1 0 12 5z'),
  cerrar: I('M5.3 3.9 12 10.6l6.7-6.7 1.4 1.4L13.4 12l6.7 6.7-1.4 1.4L12 13.4l-6.7 6.7-1.4-1.4L10.6 12 3.9 5.3z'),
  menu: I('M3 5h18v3H3z M3 10.5h18v3H3z M3 16h18v3H3z'),
  voz: I('M3 9v6h4l5 5V4L7 9H3z M15 8.5a4.5 4.5 0 0 1 0 7v-2.2a2.5 2.5 0 0 0 0-2.6z M15 4a8.5 8.5 0 0 1 0 16v-2a6.5 6.5 0 0 0 0-12z'),
  corazon: I('M12 21 C5 15.5 2 12.3 2 8.6 2 5.8 4.2 4 6.7 4c2 0 3.9 1.2 5.3 3.2C13.4 5.2 15.3 4 17.3 4 19.8 4 22 5.8 22 8.6c0 3.700-3 6.900-10 12.400z'),
  rayo: I('M13.5 1.5 4 13.5h6.5L9 22.5 20 9.5h-7z'),
  hielo: I('M11 2h2v20h-2z M2 11h20v2H2z M4.9 6.3l1.4-1.4 14.8 14.8-1.4 1.4z M4.9 17.7 19.7 2.9l1.4 1.4L6.3 19.1z'),
  estrella: I('M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z'),
  reloj: I('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.6a7.4 7.4 0 1 1 0 14.8 7.4 7.4 0 0 1 0-14.8zM11 6.5h2v5.1l3.6 2.1-1 1.7-4.6-2.7z'),
  gema: I('M6 3h12l4 6-10 12L2 9z'),
  candado: I('M7 10V8a5 5 0 0 1 10 0v2h2v11H5V10zm2 0h6V8a3 3 0 0 0-6 0z'),
  caldero: I('M3 7h18v2h-1.2c.8 1.2 1.2 2.6 1.2 4 0 3.2-2 5.8-5 7l1 2h-2.4l-.9-1.6h-3.4L9.400 22H7l1-2c-3-1.200-5-3.800-5-7 0-1.400.4-2.800 1.200-4H3z M8 2.5a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.6z M14 1.500a2.300 2.300 0 1 1 0 4.600 2.300 2.3 0 0 1 0-4.600z'),
  lupa: I('M10 2a8 8 0 0 1 6.300 12.9l5.1 5.1-2.100 2.100-5.100-5.100A8 8 0 1 1 10 2zm0 2.8a5.2 5.2 0 1 0 0 10.4 5.2 5.2 0 0 0 0-10.4z'),
  casa: I('M12 3 2 12h3v9h5v-6h4v6h5v-9h3z'),
};
