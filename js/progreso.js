// Resto Cero · Progreso del alumno en localStorage, versionado y con migración. Sin servidor ni cuentas.
import { TRAMPAS } from './preguntas.js?v=1.2.1';

const CLAVE = 'restocero.guardado', VERSION = 1;

const base = () => ({
  version: VERSION,
  volumenes11: true,
  explica12: true,
  nombre: '',
  historiaVista: false,
  estrellas: {},   // "mundo-etapa" → 1..3 (etapa 4 = jefe)
  criba: {},       // divisor → etapas conquistadas (0..3)
  guardianVisto: {},
  gemas: 0,
  poder: { n: 0, carga: 0 }, // poderes acumulados en la Aventura y aciertos seguidos hacia el siguiente
  tienda: { comprado: ['sin', 'blanco', 'chispas'], gorro: 'sin', color: 'blanco', estela: 'chispas' },
  restidex: {},    // "d-r" → { n, brillante, ej: [números] }
  logros: {},
  contadores: { seguidos: { 2: 0, 3: 0, 5: 0, 10: 0 }, sumasPerfectas: 0 },
  stats: { porDivisor: {}, porTrampa: {}, partidas: 0 },
  memoria: {},
  ranking: { crono: [], subita: [], dia: [], reto: [], experto: [] },
  opciones: { musica: -14, efectos: -2, voz: 0, explicar: 'practica', vozExplica: true, calidad: 'auto', retro: false, camJefe: true, velocidad: 1 },
});

// De cada versión a la siguiente (aún no hay antiguas).
const MIGRACIONES = {};
// Efectos rehechos en la v1.1: quien tuviera los volúmenes de fábrica pasa a los nuevos.
function ajustarVolumenes(d) {
  const o = d.opciones;
  if (o && !d.volumenes11) { if (o.efectos === -6) o.efectos = -2; if (o.musica === -12) o.musica = -14; d.volumenes11 = true; }
}

// v1.2: las explicaciones dejan de salir en todas las partidas (se pueden volver a activar en Opciones).
function ajustarExplicaciones(d) {
  if (d.opciones && !d.explica12) { if (d.opciones.explicar === 'siempre') d.opciones.explicar = 'practica'; d.explica12 = true; }
}

function leer() {
  try {
    const crudo = localStorage.getItem(CLAVE) || localStorage.getItem(CLAVE + '.copia');
    if (!crudo) return base();
    let d = JSON.parse(crudo);
    let v = d.version || 1;
    if (v > VERSION) return base();
    while (v < VERSION) { d = MIGRACIONES[v](d); v++; }
    ajustarVolumenes(d);
    ajustarExplicaciones(d);
    // Completa los campos que falten (versiones menores).
    const b = base();
    for (const k of Object.keys(b)) {
      if (d[k] === undefined) d[k] = b[k];
      else if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) d[k] = { ...b[k], ...d[k] };
    }
    d.version = VERSION;
    return d;
  } catch (e) {
    console.warn('No se pudo leer el guardado', e);
    try { return JSON.parse(localStorage.getItem(CLAVE + '.copia')) || base(); } catch (e2) { return base(); }
  }
}

export const P = leer();

export function guardar() {
  try {
    const antes = localStorage.getItem(CLAVE);
    if (antes) localStorage.setItem(CLAVE + '.copia', antes);
    localStorage.setItem(CLAVE, JSON.stringify(P));
  } catch (e) { /* almacenamiento bloqueado o lleno: se sigue sin guardar */ }
}
export function borrarTodo() {
  try { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE + '.copia'); } catch (e) { /* nada */ }
  Object.assign(P, base());
}

// ---------- aventura ----------
export const estrellasDe = (m, e) => P.estrellas[`${m}-${e}`] || 0;
export const mundoAbierto = (m) => m === 1 || estrellasDe(m - 1, 4) > 0;
export const etapaAbierta = (m, e) => mundoAbierto(m) && (e === 1 || estrellasDe(m, e - 1) > 0);
export function ganarEtapa(m, e, estrellas) {
  const k = `${m}-${e}`;
  const primera = !P.estrellas[k];
  P.estrellas[k] = Math.max(P.estrellas[k] || 0, estrellas);
  guardar();
  return primera;
}
export const aventuraCompleta = () => estrellasDe(6, 4) > 0;
export const totalEstrellas = () => Object.values(P.estrellas).reduce((a, b) => a + b, 0);

// ---------- estadísticas y adaptación ----------
export function anotarRespuesta(divisores, correcto, segundos, errores = []) {
  for (const d of divisores) {
    const s = P.stats.porDivisor[d] || (P.stats.porDivisor[d] = { aciertos: 0, total: 0, tiempo: 0 });
    s.total++; s.tiempo += Math.min(60, segundos);
    if (correcto === true || (Array.isArray(correcto) && correcto.includes(d))) s.aciertos++;
  }
  for (const id of errores) if (id) P.stats.porTrampa[id] = (P.stats.porTrampa[id] || 0) + 1;
}
export function anotarAciertoTrampa(id) {
  if (id && P.stats.porTrampa[id]) P.stats.porTrampa[id] = Math.max(0, P.stats.porTrampa[id] - 0.5);
}
export const adaptacion = () => ({ porDivisor: P.stats.porDivisor, porTrampa: P.stats.porTrampa });

// ---------- Restidex ----------
export const ESPECIES = [[2, 1], [3, 1], [3, 2], [5, 1], [5, 2], [5, 3], [5, 4], [10, 1], [10, 2], [10, 3], [10, 4], [10, 5], [10, 6], [10, 7], [10, 8], [10, 9]];
export function reparar(d, r, n, azar = Math.random()) {
  const k = `${d}-${r}`;
  const f = P.restidex[k] || (P.restidex[k] = { n: 0, brillante: false, ej: [] });
  const nuevo = f.n === 0;
  f.n++;
  const brillante = azar < 1 / 12;
  const nuevoBrillo = brillante && !f.brillante;
  if (brillante) f.brillante = true;
  if (!f.ej.includes(n)) f.ej = [...f.ej, n].slice(-3);
  return { nuevo, brillante: nuevoBrillo };
}
export const especiesConseguidas = () => ESPECIES.filter(([d, r]) => P.restidex[`${d}-${r}`]).length;
export const expertoAbierto = () => especiesConseguidas() >= ESPECIES.length / 2;

// ---------- logros ----------
export const LOGROS = {
  'primer-resto': { nombre: 'Primer resto cero', texto: 'Parte tu primer número.', gemas: 10 },
  'ojo-lupa': { nombre: 'Ojo de lupa', texto: '20 seguidos de ÷2 sin fallar.', gemas: 50 },
  'mano-firme': { nombre: 'Mano firme', texto: '20 seguidos de ÷5 sin fallar.', gemas: 50 },
  'circulo': { nombre: 'Círculo perfecto', texto: '20 seguidos de ÷10 sin fallar.', gemas: 50 },
  'calderona': { nombre: 'Calderona aprueba', texto: '15 sumas mágicas perfectas.', gemas: 50 },
  'sin-restos': { nombre: 'Sin restos', texto: 'Una etapa sin perder ninguna vida.', gemas: 30 },
  'racha-15': { nombre: 'Imparable', texto: 'Racha de 15 respuestas.', gemas: 30 },
  'criba': { nombre: 'La Criba despierta', texto: 'Conquista las cuatro runas en el mapa.', gemas: 80 },
  'coleccion': { nombre: 'Coleccionista', texto: 'Repara las 16 especies de Restitos.', gemas: 150 },
  'rey': { nombre: 'Resto cero', texto: 'Vence al Rey Resto.', gemas: 200 },
  'experto': { nombre: 'Cuentarestos', texto: '10 restos exactos en el modo experto.', gemas: 60 },
};
export function darLogro(id) {
  if (P.logros[id] || !LOGROS[id]) return null;
  P.logros[id] = Date.now();
  P.gemas += LOGROS[id].gemas;
  guardar();
  return LOGROS[id];
}
// Actualiza rachas por criterio y devuelve los logros nuevos.
export function seguimientoLogros(divisores, correctos, q) {
  const nuevos = [];
  for (const d of divisores) {
    P.contadores.seguidos[d] = correctos ? (P.contadores.seguidos[d] || 0) + 1 : 0;
    if (P.contadores.seguidos[d] >= 20) { const id = { 2: 'ojo-lupa', 5: 'mano-firme', 10: 'circulo' }[d]; const l = id && darLogro(id); if (l) nuevos.push(l); }
  }
  if (q && q.tipo === 'suma' && correctos) { P.contadores.sumasPerfectas++; if (P.contadores.sumasPerfectas >= 15) { const l = darLogro('calderona'); if (l) nuevos.push(l); } }
  return nuevos;
}

// ---------- tienda ----------
export const TIENDA = {
  gorro: [
    { id: 'sin', nombre: 'Sombrero de mago', precio: 0 }, { id: 'corona', nombre: 'Corona', precio: 250 },
    { id: 'chistera', nombre: 'Chistera', precio: 120 }, { id: 'vikingo', nombre: 'Casco vikingo', precio: 180 }, { id: 'flores', nombre: 'Corona de flores', precio: 90 }, { id: 'gorra', nombre: 'Gorra', precio: 60 },
  ],
  color: [
    { id: 'blanco', nombre: 'Túnica de mago', precio: 0, hex: '#6d4bd1' }, { id: 'rojo', nombre: 'Rojo amapola', precio: 60, hex: '#c8323f' }, { id: 'azul', nombre: 'Azul océano', precio: 60, hex: '#2a5fc4' },
    { id: 'verde', nombre: 'Verde bosque', precio: 60, hex: '#2f8a4a' }, { id: 'morado', nombre: 'Morado real', precio: 90, hex: '#6a3bb0' }, { id: 'negro', nombre: 'Noche', precio: 120, hex: '#25263a' }, { id: 'oro', nombre: 'Dorado', precio: 300, hex: '#d9a521' },
  ],
  estela: [
    { id: 'chispas', nombre: 'Chispas', precio: 0 }, { id: 'estrellas', nombre: 'Estrellas', precio: 80 }, { id: 'arcoiris', nombre: 'Arcoíris', precio: 200 }, { id: 'burbujas', nombre: 'Burbujas', precio: 80 }, { id: 'fuego', nombre: 'Fuego', precio: 150 },
  ],
};
export function comprar(tipo, id) {
  const it = TIENDA[tipo].find((x) => x.id === id);
  if (!it) return false;
  if (!P.tienda.comprado.includes(id)) {
    if (P.gemas < it.precio) return false;
    P.gemas -= it.precio; P.tienda.comprado.push(id);
  }
  P.tienda[tipo] = id; guardar();
  return true;
}

// ---------- ranking local ----------
export function anotarRanking(tabla, puntos, detalle) {
  const nombre = P.nombre.trim();
  if (!nombre || puntos <= 0) return null;          // «Anónimo» no se guarda
  const e = { nombre, puntos, detalle, fecha: Date.now() };
  const l = P.ranking[tabla] || (P.ranking[tabla] = []);
  l.push(e); l.sort((a, b) => b.puntos - a.puntos || a.fecha - b.fecha);
  P.ranking[tabla] = l.slice(0, 20);
  guardar();
  const pos = P.ranking[tabla].indexOf(e);
  return pos >= 0 ? pos + 1 : null;
}

// ---------- informe de la partida ----------
const FRASES = {
  'T2-cifra-par': (n) => `Has mirado ${veces(n)} una cifra par que no era la última.`,
  'T2-empieza-par': (n) => `Has mirado ${veces(n)} la primera cifra en vez de la última (÷2).`,
  'T5-contiene-5': (n) => `Has creído ${veces(n)} que bastaba con tener un 5.`,
  'T10-contiene-0': (n) => `Has creído ${veces(n)} que bastaba con tener un 0.`,
  'T10-acaba-5': (n) => `Has confundido ${veces(n)} el 10 con el 5.`,
  'T3-acaba-369': (n) => `Has confundido ${veces(n)} «acaba en 3, 6 o 9» con «divisible por 3».`,
  'T3-no-acaba-369': (n) => `Has rechazado ${veces(n)} un número divisible por 3 porque no acababa en 3, 6 o 9.`,
  'T3-suma-10': (n) => `Has dudado ${veces(n)} cuando la suma era 10 o 20.`,
  'T3-suma-mal': (n) => `Te has equivocado ${veces(n)} al sumar las cifras.`,
  'R10-olvida-2-5': (n) => `Has olvidado ${veces(n)} que lo divisible por 10 lo es también por 2 y por 5.`,
  'R25-olvida-10': (n) => `Has olvidado ${veces(n)} que lo divisible por 2 y por 5 lo es por 10.`,
};
const veces = (n) => (n === 1 ? '1 vez' : `${n} veces`);
export function fraseError(id, n) { return FRASES[id] ? FRASES[id](n) : TRAMPAS[id] ? `${TRAMPAS[id].nombre} (${veces(n)})` : id; }

export class Informe {
  constructor(modo) { this.modo = modo; this.porDivisor = {}; this.errores = {}; this.tiempos = []; this.aciertos = 0; this.total = 0; }
  anotar(divisores, correctos, segundos, errores = []) {
    // correctos: booleano (todos) o lista de divisores acertados
    this.total++;
    const todo = Array.isArray(correctos) ? correctos.length === divisores.length : correctos;
    if (todo) this.aciertos++;
    this.tiempos.push(Math.min(60, segundos));
    for (const d of divisores) {
      const s = this.porDivisor[d] || (this.porDivisor[d] = [0, 0]);
      s[1]++;
      if (correctos === true || (Array.isArray(correctos) && correctos.includes(d))) s[0]++;
    }
    for (const id of errores) if (id) this.errores[id] = (this.errores[id] || 0) + 1;
  }
  get tiempoMedio() { return this.tiempos.length ? this.tiempos.reduce((a, b) => a + b, 0) / this.tiempos.length : 0; }
  get precision() { return this.total ? this.aciertos / this.total : 0; }
  texto(puntos) {
    const nombre = P.nombre.trim() || 'Anónimo';
    const lineas = [
      'RESTO CERO · Informe para el profe',
      `Alumno/a: ${nombre}`,
      `Fecha: ${new Date().toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}`,
      `Partida: ${this.modo}`,
      `Aciertos: ${this.aciertos} de ${this.total} (${Math.round(this.precision * 100)} %) · Tiempo medio: ${this.tiempoMedio.toFixed(1).replace('.', ',')} s · Puntos: ${puntos}`,
      'Por criterio:',
      ...Object.entries(this.porDivisor).map(([d, [a, t]]) => `  ÷${d}: ${a}/${t} (${Math.round((a / t) * 100)} %)`),
    ];
    const e = Object.entries(this.errores);
    lineas.push('Errores típicos:', ...(e.length ? e.map(([id, n]) => '  - ' + fraseError(id, n)) : ['  ninguno']));
    return lineas.join('\n');
  }
}
