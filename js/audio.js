// Resto Cero · Audio. Buses: Música (→ Atenuación para la voz) y Efectos, con limitador en el máster; la voz lleva su volumen en voz.js.
// Volúmenes en decibelios (-40 = silencio). Música en bucle sin cortes desde music/; efectos generados en el navegador.
import { BPM } from './bpm.js?v=1.1.0';
import { RECETAS, fabricar } from './sonidos.js?v=1.1.0';

// MÚSICA: cada momento usa su pista propia (music/prados.mp3…, la baja descargar-musica.bat y la anota en
// music/propias.json). Mientras no esté, suena la provisional (la de Palabrones, a petición del profe).
export const PROVISIONAL = {
  menu: 'provisional-menu', prados: 'provisional-pradera', muelle: 'provisional-nieve', mercado: 'provisional-desierto', cruce: 'provisional-bosque',
  volcan: 'provisional-castillo', ciudadela: 'provisional-castillo', jefe: 'provisional-jefe', final: 'provisional-menu',
};
let propias = new Set();
const listaPropias = typeof fetch === 'function' && typeof document !== 'undefined'
  ? fetch('music/propias.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).then((l) => { propias = new Set(l); }).catch(() => {})
  : Promise.resolve();
const archivoDe = (nombre) => (propias.has(nombre) ? nombre : PROVISIONAL[nombre] || nombre);

const A = {
  ctx: null, maestro: null, musica: null, atenuacion: null, efectos: null, ruido: null,
  db: { musica: -14, efectos: -2, voz: 0 }, actual: null, solicitada: null, ficha: 0, fuente: null, ganFuente: null,
  inicio: 0, crudos: {}, pistas: {}, ultimoFallo: 0, faltan: new Set(), pendiente: null, volEfectos: 1,
};
if (typeof window !== 'undefined') window.__audio = A;
export const gananciaDb = (db) => (db <= -40 ? 0 : 10 ** (db / 20));
let resolverCtx;
const ctxListo = new Promise((ok) => { resolverCtx = ok; });

function crudo(archivo) {
  if (!A.crudos[archivo]) A.crudos[archivo] = fetch(`music/${archivo}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  return A.crudos[archivo];
}
function pista(archivo) {
  if (!A.pistas[archivo]) {
    A.pistas[archivo] = crudo(archivo).then(async (ab) => {
      if (!ab) return null;
      await ctxListo;
      try {
        const buf = await A.ctx.decodeAudioData(ab.slice(0));
        // Recorte del silencio del principio y del final (relleno del MP3) para que el bucle no tenga hueco.
        const d = buf.getChannelData(0), umbral = 0.004;
        let a = 0, b = d.length - 1;
        while (a < d.length - 1 && Math.abs(d[a]) < umbral) a++;
        while (b > a && Math.abs(d[b]) < umbral) b--;
        return { buf, a: a / buf.sampleRate, b: (b + 1) / buf.sampleRate };
      } catch (e) { return null; }
    });
  }
  return A.pistas[archivo];
}
export function precargarMusica() { listaPropias.then(() => crudo(archivoDe('menu'))); prepararEfectos(); }

function crearContexto() {
  if (A.ctx) { if (A.ctx.state !== 'running') A.ctx.resume().catch(() => {}); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  const ctx = new C();
  A.ctx = ctx;
  A.maestro = ctx.createGain(); A.maestro.gain.value = 1;
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -2; lim.knee.value = 2; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.2;
  A.maestro.connect(lim).connect(ctx.destination);
  A.atenuacion = ctx.createGain(); A.atenuacion.connect(A.maestro);
  A.musica = ctx.createGain(); A.musica.gain.value = gananciaDb(A.db.musica); A.musica.connect(A.atenuacion);
  A.efectos = ctx.createGain(); A.efectos.gain.value = gananciaDb(A.db.efectos); A.efectos.connect(A.maestro);
  document.addEventListener('visibilitychange', () => { if (!A.ctx) return; if (document.hidden) A.ctx.suspend(); else A.ctx.resume(); });
  resolverCtx();
  if (A.pendiente) { const p = A.pendiente; A.pendiente = null; musica(p); }
}
// iOS solo arranca el audio dentro de un toque: se insiste hasta que el contexto está en marcha.
const GESTOS = ['pointerdown', 'touchend', 'click', 'keydown'];
function desbloquear() {
  crearContexto();
  if (!A.ctx) return;
  const quitar = () => { if (A.ctx.state === 'running') GESTOS.forEach((e) => document.removeEventListener(e, desbloquear, true)); };
  A.ctx.resume().then(quitar).catch(() => {});
  quitar();
}
if (typeof document !== 'undefined') GESTOS.forEach((e) => document.addEventListener(e, desbloquear, { capture: true, passive: true }));

export function volumenes(db) {
  Object.assign(A.db, db);
  if (window.Voz && window.Voz.volumen) window.Voz.volumen(gananciaDb(A.db.voz));
  if (!A.ctx) return;
  const t = A.ctx.currentTime;
  A.musica.gain.setTargetAtTime(gananciaDb(A.db.musica), t, 0.05);
  A.efectos.gain.setTargetAtTime(gananciaDb(A.db.efectos), t, 0.05);
}

// La música baja con fundido mientras habla la voz (bus aparte: no pisa el deslizador).
export function atenuar(si, rapido = false) {
  if (!A.ctx) return Promise.resolve();
  const g = A.atenuacion.gain, t = A.ctx.currentTime, dur = si ? (rapido ? 0.12 : 0.3) : 0.7;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(si ? 0.2 : 1, t + dur);
  return si ? new Promise((ok) => setTimeout(ok, dur * 1000)) : Promise.resolve();
}
if (typeof window !== 'undefined') window.Sonido = { atenuar };

// ---------- música ----------
export function musica(nombre) {
  if (!A.ctx) { A.pendiente = nombre; return; }
  const mi = ++A.ficha;
  if (!nombre) { A.solicitada = null; pararMusica(0.8); return; }
  listaPropias.then(() => {
    if (mi !== A.ficha) return;
    let archivo = archivoDe(nombre);
    // el modo «Ritmo» necesita una pista con tempo medido
    if (nombre === 'ritmo') archivo = BPM[archivoDe('prados')]?.fiable ? archivoDe('prados') : PROVISIONAL.prados;
    if (A.solicitada === archivo) return;
    A.solicitada = archivo;
    pista(archivo).then((p) => {
      if (A.solicitada !== archivo) return;
      if (!p) { A.faltan.add(archivo); pararMusica(0.8); return; }
      if (A.actual !== archivo) arrancar(archivo, p);
    });
  });
}
function arrancar(archivo, p) {
  pararMusica(1.2);
  for (const k of Object.keys(A.pistas)) if (k !== archivo) delete A.pistas[k]; // las decodificadas pesan mucho
  const ctx = A.ctx, s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
  s.buffer = p.buf; s.loop = true; s.loopStart = p.a; s.loopEnd = p.b;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 1.0);
  s.connect(g).connect(A.musica);
  s.start(t, p.a);
  A.fuente = s; A.ganFuente = g; A.actual = archivo; A.inicio = t - p.a; A.recorte = p;
}
function pararMusica(fundido = 0.5) {
  const s = A.fuente, g = A.ganFuente;
  if (!s) return;
  A.fuente = null; A.ganFuente = null; A.actual = null;
  const t = A.ctx.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + fundido);
  s.stop(t + fundido + 0.05);
}

// Rejilla de pulsos de la pista que suena: { bpm, pulso (s), pos (pulsos desde el principio) } o null.
export function rejilla() {
  if (!A.ctx || !A.actual) return null;
  const b = BPM[A.actual];
  if (!b || !b.fiable) return null;
  const r = A.recorte;
  let seg = A.ctx.currentTime - A.inicio - (A.ctx.outputLatency || 0);
  const largo = r.b - r.a;
  if (seg > r.b) seg = r.a + ((seg - r.a) % largo);
  const pulso = 60 / b.bpm;
  return { bpm: b.bpm, pulso, pos: (seg - b.desfase) / pulso };
}
// Cuándo hacer sonar un acierto: en el siguiente semitiempo si está a menos de 120 ms; si no, ya.
function alCompas() {
  const ahora = A.ctx.currentTime, g = rejilla();
  if (!g) return ahora + 0.005;
  const medio = g.pulso / 2, falta = (Math.ceil(g.pos * 2) / 2 - g.pos) * g.pulso;
  return falta <= 0.12 && falta <= medio ? ahora + falta : ahora + 0.005;
}

// ---------- efectos (se fabrican una vez, ver sonidos.js) ----------
export const NOTA_RUNA = { 2: 60, 3: 64, 5: 67, 10: 72 };
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const BUFERES = new Map();
let fabricando = null;
function prepararEfectos() {
  if (fabricando) return fabricando;
  fabricando = (async () => {
    for (const nombre of Object.keys(RECETAS)) {
      try { BUFERES.set(nombre, await fabricar(nombre)); } catch (e) { console.warn('efecto', nombre, e); }
    }
  })();
  return fabricando;
}
export const efectosListos = () => prepararEfectos();
function listo() { return A.ctx && A.ctx.state === 'running'; }
// Reproduce un efecto con una pizca de variación para que no canse.
function tocar(nombre, { cuando = 0, tono = 1, vol = 1, compas = false, exacto = false } = {}) {
  const buf = BUFERES.get(nombre);
  if (!listo() || !buf) return;
  const f = A.ctx.createBufferSource(), g = A.ctx.createGain();
  f.buffer = buf;
  f.playbackRate.value = tono * (exacto ? 1 : 1 + (Math.random() * 2 - 1) * 0.025);
  g.gain.value = vol * (exacto ? 1 : 1 + (Math.random() * 2 - 1) * 0.06);
  f.connect(g).connect(A.efectos);
  f.start((compas ? alCompas() : A.ctx.currentTime + 0.005) + cuando);
}
const semitonos = (n) => 2 ** (n / 12);

export const sfx = {
  clic() { tocar('clic', { vol: 0.8 }); },
  runa(d) { tocar('runa' + d); },
  lanzar() { tocar('lanzar'); },
  // Acierto: las notas de las runas acertadas suenan juntas. La racha sube un tono cada 5.
  acierto(runas, racha = 0) {
    const lista = runas.length ? runas : [2], tono = semitonos(Math.min(7, Math.floor(racha / 5) * 2));
    lista.forEach((d, i) => tocar('acierto' + d, { compas: true, cuando: i * 0.05, tono, vol: [1, 1, 0.68, 0.56, 0.5][lista.length] || 0.5, exacto: true }));
  },
  partir() { tocar('partir', { compas: true }); },
  fallo() { tocar('fallo'); },
  boing() { tocar('boing'); },
  golpe() { tocar('golpe'); },
  lupa() { tocar('lupa', { vol: 0.9 }); },
  // Cada cifra que cae al caldero: burbuja cuyo tono sube con la suma acumulada.
  burbuja(suma) { tocar('burbuja', { tono: semitonos(Math.min(30, suma) * 0.55 - 5) }); },
  hervor() { tocar('hervor'); },
  humo() { tocar('humo'); },
  paso() { tocar('paso'); },
  rugido() { tocar('rugido'); },
  escudo() { tocar('escudo', { compas: true }); },
  moneda() { tocar('moneda'); },
  tic() { tocar('tic'); },
  frenesi() { tocar('frenesi'); },
  fanfarria() { tocar('fanfarria', { exacto: true }); },
  derrota() { tocar('derrota', { exacto: true }); },
  fuego() { tocar('fuego'); },
  // La Criba: cada baldosa conquistada da una nota pentatónica según su columna.
  baldosa(columna, cuando = 0) { tocar('baldosa', { cuando, tono: semitonos(PENTA[columna % 10]), exacto: true }); },
};
export function audioListo() { return !!listo(); }
