// Resto Cero · Reglas de la partida: oleadas, las actividades, especiales, jefes y modos. Todo el tiempo va con el
// reloj del juego (pausa y explicaciones lo congelan).
import * as Es from './escena.js?v=1.1.0';
import { THREE } from './modelos.js?v=1.1.0';
import * as Et from './etiquetas.js?v=1.1.0';
import * as Ex from './explicaciones.js?v=1.1.0';
import * as Pr from './progreso.js?v=1.1.0';
import { sfx, musica, rejilla } from './audio.js?v=1.1.0';
import { Generador, configEtapa, preguntaPorque, formatear, sumaCifras, diagnosticar, diagnosticarMulti, cifrasDe, textoSiNo, correctasDe } from './preguntas.js?v=1.1.0';
import { guionFallo, enPalabras } from './guiones.js?v=1.1.0';
import { runa, ICONOS, COLOR } from './iconos.js?v=1.1.0';

const $ = (s) => document.querySelector(s);
export const J = { activo: false, ficha: 0, reto: null, pausado: false, explicando: false, congelado: false };
let esperas = [];
let alTerminar = null;
export function alFin(f) { alTerminar = f; }

const esperar = (seg) => new Promise((ok) => esperas.push({ t: seg, ok, ficha: J.ficha }));
const sinVoz = () => !window.Voz || window.Voz.estado() !== 'lista';
function decir(texto) { if (J.op.vozActiva && !sinVoz() && !J.op.mudo) window.Voz.decir(texto); }

const ANIMOS = ['¡Resto cero!', '¡Partido en trozos iguales!', '¡Buen ojo!', '¡Así se hace!', '¡División exacta!', '¡Genial!'];
const CASI = { 2: '¡Casi! Mira la última cifra.', 3: '¡Casi! Suma las cifras.', 5: '¡Casi! Mira cómo termina.', 10: '¡Casi! Mira la última cifra.' };

// ---------- HUD ----------
function hudPregunta(texto, sub = '') {
  const p = $('#hud-pregunta');
  p.innerHTML = texto;
  $('#hud-sub').innerHTML = sub;
  p.parentElement.classList.remove('entra'); void p.offsetWidth; p.parentElement.classList.add('entra');
  encoger(p);
}
function encoger(el) {
  el.style.fontSize = '';
  const max = el.parentElement.clientWidth * 0.97;
  if (el.scrollWidth > max) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) * max) / el.scrollWidth}px`;
}
function hudCorazones() {
  const c = $('#hud-corazones');
  if (J.vidasMax === 0) { c.innerHTML = ''; return; }
  c.innerHTML = Array.from({ length: J.vidasMax }, (_, i) => `<span class="${i < J.vidas ? 'llena' : 'vacia'}">${ICONOS.corazon}</span>`).join('');
}
function hudPuntos() { $('#hud-puntos').textContent = J.puntos; }
function hudReloj() {
  const r = $('#hud-reloj');
  if (J.tiempo === null) {
    r.textContent = J.total ? `${Math.min(J.hechas + 1, J.total)}/${J.total}` : J.hechas ? `${J.hechas}` : '';
    r.classList.remove('urge');
    return;
  }
  const s = Math.max(0, Math.ceil(J.tiempo));
  r.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  r.classList.toggle('urge', s <= 10);
}
function hudRacha() {
  const r = $('#racha');
  r.textContent = J.frenesi > 0 ? '¡Frenesí! ×2' : `Racha ×${J.racha}`;
  r.classList.toggle('visible', J.racha >= 3 || J.frenesi > 0);
  r.classList.toggle('frenesi', J.frenesi > 0);
}
let tAviso = 0;
export function aviso(texto, clase = '', seg = 2.2) {
  const a = $('#aviso');
  a.className = 'visible ' + clase;
  a.innerHTML = texto;
  tAviso = seg;
}
function mecha(f) {
  const m = $('#mecha');
  m.classList.toggle('visible', f !== null);
  if (f !== null) { m.firstElementChild.style.transform = `scaleX(${Math.max(0, f)})`; m.classList.toggle('urge', f < 0.25); }
}
function peligro() { const p = $('#peligro'); p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash'); }

// ---------- barra de runas ----------
function barra(html, clase = '') {
  const b = $('#barra');
  b.className = clase;
  b.innerHTML = html;
  for (const el of b.querySelectorAll('.btn-texto')) encogerTexto(el);
}
function encogerTexto(el) {
  el.style.fontSize = '';
  let n = 0;
  while (el.scrollHeight > el.clientHeight + 1 && n++ < 12) el.style.fontSize = `${parseFloat(getComputedStyle(el).fontSize) * 0.92}px`;
}
const btnRuna = (d, accion, extra = '') => `<button type="button" class="btn-runa r${d} ${extra}" data-a="${accion}" aria-label="Divisible por ${d}">${runa(d)}<span class="falta">¡Faltaba!</span></button>`;
const btn = (accion, texto, clase = '') => `<button type="button" class="btn-resp ${clase}" data-a="${accion}">${texto}</button>`;
function botonBarra(a) { return $(`#barra [data-a="${a}"]`); }
function marcarFalta(d) { const b = $(`#barra .btn-runa.r${d}`); if (b) b.classList.add('late'); }

// ---------- inicio y fin ----------
export function empezar(op) {
  J.ficha++;
  esperas = [];
  Object.assign(J, {
    activo: true, op, modo: op.modo, reto: null, cola: [], giganteHecho: false, pausado: false, explicando: false,
    puntos: 0, racha: 0, mejorRacha: 0, hechas: 0, frenesi: 0, fallosVida: 0, restitos: [], logros: [], responder: null,
    informe: new Pr.Informe(op.nombreModo), tiempo: op.duracion ?? null, total: op.total || 0,
    vidasMax: op.vidas ?? 4, vidas: op.vidas ?? 4, cfg: op.cfg, desde: performance.now(),
  });
  const determinista = op.semilla !== undefined;
  J.gen = new Generador(determinista ? { semilla: op.semilla } : { memoria: Pr.P.memoria, adaptacion: Pr.adaptacion() });
  // Reto del día y código del profe: la serie entera se genera al empezar, para que sea idéntica en toda la clase
  // conteste lo que conteste cada uno (sin repeticiones de fallos ni preguntas «¿Por qué?» intercaladas).
  J.serie = determinista ? Array.from({ length: op.total }, () => J.gen.siguiente(op.cfg)).filter(Boolean) : null;
  Es.E.pausado = false; Es.E.zoomCerca = 0;
  Es.quitarTodos(); Et.limpiar();
  hudCorazones(); hudPuntos(); hudReloj(); hudRacha(); mecha(null);
  $('#aviso').className = ''; barra('');
  hudPregunta(op.nombreModo, '');
  Es.vista(op.jefe ? 'jefe' : 'juego');
  const ficha = J.ficha;
  const bucle = op.jefe ? bucleJefe : bucleNormal;
  bucle(ficha).catch((e) => console.error(e));
}
export function salir() {
  J.ficha++; J.activo = false; J.reto = null; J.responder = null; esperas = [];
  Es.E.pausado = false; Es.E.zoomCerca = 0;
  Ex.cerrar();
  if (window.Voz) window.Voz.parar();
  Es.quitarTodos(); Et.limpiar();
  $('#efectos').innerHTML = '';
  mecha(null); barra('');
}
export function pausar(si) {
  if (!J.activo) return;
  J.pausado = si;
  Es.E.pausado = si || J.explicando;
}

async function terminar(victoria, ficha) {
  if (ficha !== J.ficha) return;
  J.reto = null; J.responder = null; barra(''); mecha(null);
  if (victoria) { sfx.fanfarria(); Es.heroeCelebra(); }
  else { sfx.derrota(); Es.heroeCae(); }
  await esperar(victoria ? 1.3 : 1.8);
  if (ficha !== J.ficha) return;
  J.activo = false;
  Es.E.zoomCerca = 0;
  const op = J.op, p = J.informe.precision, perdidas = J.vidasMax - J.vidas;
  let estrellas = 0;
  if (op.modo === 'aventura' && victoria) estrellas = p >= 0.85 && perdidas <= 1 ? 3 : p >= 0.75 || perdidas <= 2 ? 2 : 1;
  const gemas = Math.round(J.puntos / 120) + estrellas * 5;
  if (op.modo !== 'practica') Pr.P.gemas += gemas;
  if (op.semilla === undefined) Pr.P.memoria = J.gen.memoriaNueva(Pr.P.memoria);
  Pr.P.stats.partidas++;
  if (victoria && perdidas === 0 && J.vidasMax > 0 && op.modo === 'aventura') premiar('sin-restos');
  Pr.guardar();
  if (alTerminar) alTerminar({ op, victoria, estrellas, puntos: J.puntos, gemas: op.modo === 'practica' ? 0 : gemas, informe: J.informe, restitos: J.restitos, logros: J.logros, mejorRacha: J.mejorRacha });
}
function premiar(id) { const l = Pr.darLogro(id); if (l) { J.logros.push(l); aviso(`Logro: <b>${l.nombre}</b>`, 'oro', 2.6); sfx.moneda(); } }

// ---------- puntuación, vidas y registro ----------
function sumarPuntos(base, pos) {
  const doble = J.frenesi > 0 ? 2 : 1;
  const total = Math.max(0, Math.round(base + Math.min(J.racha, 20) * 5)) * doble;
  J.puntos += total;
  hudPuntos();
  if (pos) Et.flotante(pos, `+${total}`, doble > 1 ? 'oro' : '');
}
const FRASES_ANIMO = ['¡Muy bien!', '¡Así se hace!', '¡Genial!', '¡Qué buen ojo!', '¡Resto cero!', '¡Sigue así!', '¡Estupendo!'];
function acierto() {
  J.racha++; J.mejorRacha = Math.max(J.mejorRacha, J.racha);
  if (J.racha % 4 === 0) decir(FRASES_ANIMO[(J.racha / 4 + J.hechas) % FRASES_ANIMO.length]);
  if (J.racha === 10 || (J.racha > 10 && J.racha % 15 === 0)) { J.frenesi = 10; Es.E.zoomCerca = 1; sfx.frenesi(); aviso('¡Frenesí! Puntos dobles', 'oro'); }
  if (J.racha >= 15) premiar('racha-15');
  hudRacha();
}
function romperRacha() { J.racha = 0; J.frenesi = 0; Es.E.zoomCerca = 0; hudRacha(); }
function perderVida() {
  Es.heroeHerido(); Es.temblor(0.75); peligro(); sfx.golpe();
  if (J.vidasMax > 0) { J.vidas = Math.max(0, J.vidas - 1); hudCorazones(); }
  if (J.modo === 'crono') { J.puntos = Math.max(0, J.puntos - 50); hudPuntos(); }
}
const segundos = () => (J.reto ? J.reto.reloj : 0);
function registrar(q, ok, { divisores = q.divisores, correctos = ok, errores = [] } = {}) {
  J.informe.anotar(divisores, correctos, segundos(), errores);
  Pr.anotarRespuesta(divisores, correctos, segundos(), errores);
  for (const l of Pr.seguimientoLogros(divisores, ok, q)) { J.logros.push(l); aviso(`Logro: <b>${l.nombre}</b>`, 'oro', 2.6); sfx.moneda(); }
  if (ok) { premiar('primer-resto'); if (q.trampa) Pr.anotarAciertoTrampa(q.trampa); }
  else if (!q.repetida && !J.serie) J.gen.registrarFallo(q);
}
// El Restito que sobra: o ataca (fallo) o, reparado, se va con Cero a la Restidex.
function soltarRestito(d, n, pos, ataca) {
  const r = n % d;
  if (!r || !pos) return;
  const m = Es.actor(pos);
  const desde = m ? m.grupo.position.clone().setY(m.alto * 0.4) : Es.E.camino.desde.clone().lerp(Es.E.camino.hasta, 0.5);
  const id = 'resto-' + Math.random().toString(36).slice(2, 7);
  let brillante = false;
  if (!ataca) {
    const x = Pr.reparar(d, r, n);
    brillante = x.brillante;
    J.restitos.push({ d, r, nuevo: x.nuevo, brillante });
    if (x.nuevo) aviso(`¡Restito nuevo en la Restidex: resto ${r} del ${d}!`, 'verde');
    if (Pr.especiesConseguidas() === 16) premiar('coleccion');
  }
  Es.restito(id, `${d}-${r}`, desde, { ataca, brillante });
  Et.poner(id, { texto: `resto ${r}`, clase: 'de-resto' });
  if (ataca) sfx.boing(); else sfx.moneda();
}

// ---------- explicación del fallo ----------
const explicar = () => J.modo === 'practica' || Pr.P.opciones.explicar === 'siempre';
async function explicarFallo(q, resp, ficha) {
  if (!explicar()) return;
  const guion = guionFallo(q, resp);
  Ex.preparar(guion); // se prepara la voz mientras se ve la animación del fallo
  await esperar(0.9);
  if (ficha !== J.ficha) return;
  J.explicando = true; Es.E.pausado = true;
  $('#aviso').className = '';
  await Ex.explicar(guion, { animada: Pr.P.opciones.vozExplica, voz: J.op.vozActiva });
  if (ficha !== J.ficha) return;
  J.explicando = false; Es.E.pausado = J.pausado;
}

// ---------- preparar un reto ----------
const TIEMPOS = { sino: [14, 11, 10, 10], suma: [30, 22, 20, 18], multi: [24, 20, 18, 17], falta: [26, 22, 20, 18], intruso: [30, 26, 22, 20], construye: [60, 55, 50, 45], resto: [18, 16, 14, 14], porque: [25, 22, 20, 20] };
function tiempoReto(q) {
  const e = (J.cfg.etapa || 2) - 1;
  let t = TIEMPOS[q.tipo][e];
  t += Math.max(0, String(q.n).length - 2) * (q.tipo === 'multi' ? 1.6 : 0.8);
  if (q.divisores.includes(3) && q.tipo !== 'suma') t += 3.5;
  if (J.modo === 'subita') t = Math.max(4.5, t * Math.pow(0.965, J.hechas));
  if (J.modo === 'practica') return 0;
  return t / (Pr.P.opciones.velocidad || 1);
}

function crearReto(q) {
  const reto = { q, ids: [], estado: 'preparando', reloj: 0, p: 0, tiempo: tiempoReto(q), marcadas: new Set(), usadas: [], anda: true, especial: null };
  return reto;
}
const idMonstruo = () => 'm' + (J.sigId = (J.sigId || 0) + 1);

function etiquetaDe(reto, extra = {}) {
  const q = reto.q;
  const base = q.tipo === 'falta' ? { patron: q.patron } : q.tipo === 'construye' ? { texto: '<span class="candado">' + ICONOS.candado + '</span>' } : { n: q.n };
  return { ...base, objetivo: true, ...extra };
}
function aparecer(reto, opciones = {}) {
  const q = reto.q, id = idMonstruo();
  Es.centrar(false);
  const gigante = reto.especial === 'gigante';
  const quieto = J.modo === 'practica' || q.tipo === 'construye' || (q.tipo === 'suma' && J.cfg.etapa === 1);
  const p0 = quieto ? 0.66 : opciones.p ?? 0.1;
  Es.nuevoMonstruo(id, { p: p0, carril: opciones.carril ?? 0, alto: gigante ? 3.6 : q.tipo === 'construye' ? 2.8 : 2.35, andando: !quieto });
  reto.ids = [id]; reto.p = p0; reto.anda = !quieto; reto.p0 = p0;
  Et.poner(id, etiquetaDe(reto, { oculto: reto.especial === 'escudado', objetivo: opciones.objetivo !== false }));
  return id;
}

function presentar(reto) {
  const q = reto.q;
  reto.estado = 'esperando';
  J.reto = reto;
  hudReloj();
  const id = reto.ids[0];
  if (q.tipo !== 'intruso' && id) { Es.fijarObjetivo(id); Et.objetivo(id); }
  if (J.modo === 'practica') $('#b-terminar').classList.add('visible'); else $('#b-terminar').classList.remove('visible');
  if (q.tipo === 'sino') {
    const d = q.divisores[0];
    hudPregunta(q.texto);
    const ayuda = d === 3 && J.cfg.etapa >= 2 ? btn('ayuda', `${ICONOS.caldero}<span>Sumar</span>`, 'ayuda') : '';
    barra(btnRuna(d, 'si') + btn('no', 'No', 'no') + ayuda, 'sino');
  } else if (q.tipo === 'suma') {
    hudPregunta('Suma mágica: toca las cifras', q.texto);
    reto.suma = 0; reto.tapado = J.cfg.etapa >= 2;
    const cifras = cifrasDe(q.n);
    barra(`<div class="caldero-barra">${ICONOS.caldero}<b id="cal-suma">0</b></div>
      <div class="cifras-barra">${cifras.map((c, i) => `<button type="button" class="btn-cifra" data-a="cifra:${i}">${c}</button>`).join('')}</div>
      <div class="suma-resp"><div class="suma-opciones"></div><div class="suma-si-no">${btnRuna(3, 'si')}${btn('no', 'No', 'no')}</div></div>`, 'suma fase-cifras');
  } else if (q.tipo === 'multi') {
    hudPregunta(q.texto);
    const divs = q.divisores;
    barra(`<div class="runas-fila">${divs.map((d) => btnRuna(d, `runa:${d}`)).join('')}</div><div class="resp-fila">${btn('ninguna', 'Ninguna', 'ninguna')}${btn('lanzar', '¡Lanzar!', 'lanzar')}</div>`, 'multi');
    botonBarra('lanzar').disabled = true;
  } else if (q.tipo === 'falta') {
    hudPregunta(q.texto);
    barra(q.opciones.map((c, i) => btn(`opcion:${i}`, c, 'cifra-op')).join(''), 'falta');
  } else if (q.tipo === 'intruso') {
    hudPregunta(q.texto);
    barra(q.numeros.map((n, i) => btn(`opcion:${i}`, formatear(n), 'numero-op')).join(''), 'intruso');
  } else if (q.tipo === 'porque') {
    hudPregunta(q.texto, `<b class="num">${formatear(q.n)}</b>`);
    barra(q.opciones.map((t, i) => btn(`opcion:${i}`, `<span class="btn-texto">${t}</span>`, 'razon')).join(''), 'porque');
  } else if (q.tipo === 'construye') {
    hudPregunta(q.texto);
    reto.huecos = Array(q.fichas.length).fill(null);
    barra(`<div class="huecos">${q.fichas.map((_, i) => `<button type="button" class="hueco" data-a="hueco:${i}" data-h="${i}"></button>`).join('')}</div>
      <div class="fichas">${q.fichas.map((c, i) => `<button type="button" class="ficha" data-a="ficha:${i}" data-f="${i}">${c}</button>`).join('')}</div>${btn('lanzar', '¡Lanzar!', 'lanzar')}`, 'construye');
    botonBarra('lanzar').disabled = true;
    activarArrastre(reto);
  } else if (q.tipo === 'resto') {
    hudPregunta(q.texto, `Sin dividir: usa el criterio del ${q.divisores[0]}`);
    barra(q.opciones.map((r, i) => btn(`opcion:${i}`, r, 'cifra-op')).join(''), `resto n${q.opciones.length}`);
  }
  // La consigna se lee una vez por tipo de actividad y partida.
  J.consignas = J.consignas || {};
  const clave = J.ficha + ':' + q.tipo;
  if (!J.consignas[clave]) { J.consignas[clave] = 1; decir(consigna(q)); }
}
function consigna(q) {
  if (q.tipo === 'sino') return `¿Es divisible por ${q.divisores[0]}? Lanza la runa o di que no.`;
  if (q.tipo === 'suma') return 'Toca las cifras para echarlas al caldero. Después, decide si es divisible por tres.';
  if (q.tipo === 'multi') return 'Marca todas las runas que valen y pulsa lanzar. Si no vale ninguna, pulsa ninguna.';
  if (q.tipo === 'falta') return q.voz;
  if (q.tipo === 'intruso') return q.voz;
  if (q.tipo === 'porque') return q.voz;
  if (q.tipo === 'construye') return q.voz;
  return 'Adivina cuánto sobra sin dividir.';
}

function siguientePregunta(cfg, tipo = null) {
  if (J.serie) return J.serie.shift() || null;
  if (J.modo === 'experto') return J.gen.resto(cfg);
  const q = J.gen.siguiente(cfg, tipo);
  if (!q && J.gen.usados.size > 50) { J.gen.usados.clear(); return J.gen.siguiente(cfg, tipo); }
  return q;
}

// Decide si esta oleada es especial (a partir de la etapa 2).
function especialPara(q) {
  if (J.forzado) return J.forzado === 'gigante' && q.tipo !== 'multi' ? null : J.forzado === 'camaleon' && (q.tipo !== 'sino' || q.divisores[0] === 3) ? null : ['gemelos', 'escudado'].includes(J.forzado) && q.tipo !== 'sino' ? null : J.forzado;
  if (J.modo !== 'aventura' || J.hechas < 1 || (J.cfg.etapa === 1 && J.cfg.mundo === 1)) return null;
  const prob = [0.14, 0.26, 0.36][J.cfg.etapa - 1] || 0;
  if (Math.random() > prob) return null;
  const posibles = [];
  if (q.tipo === 'sino' && !q.repetida) posibles.push('gemelos', 'escudado');
  if (q.tipo === 'sino' && q.divisores[0] !== 3) posibles.push('camaleon');
  if (q.tipo === 'multi' && J.cfg.etapa >= 2 && !J.giganteHecho) posibles.push('gigante');
  if (q.tipo === 'falta') return null;
  return posibles[Math.floor(Math.random() * posibles.length)] || null;
}

// Devuelve la promesa con la respuesta del alumno (o {omitido:true}).
function respuesta() { return new Promise((ok) => { J.responder = (r) => { J.responder = null; ok(r); }; }); }

async function bucleNormal(ficha) {
  await esperar(0.5);
  while (ficha === J.ficha) {
    if (J.vidasMax > 0 && J.vidas <= 0) break;
    if (J.total && J.hechas >= J.total) break;
    if (J.tiempo !== null && J.tiempo <= 0) break;
    let reto = J.cola.shift();
    if (!reto) {
      const q = siguientePregunta(J.cfg);
      if (!q) break;
      reto = crearReto(q);
      reto.especial = especialPara(q);
      if (reto.especial === 'gigante') J.giganteHecho = true; // uno por etapa como mucho
      if (reto.especial === 'gigante') {
        const g = J.gen.siguiente({ ...J.cfg, cifrasMin: 5, cifrasMax: 6 }, 'multi');
        if (g) { reto = crearReto(g); reto.especial = 'gigante'; reto.tiempo += 6; }
      }
      if (reto.q.tipo === 'intruso') aparecerIntruso(reto);
      else if (reto.especial === 'gemelos') {
        const q2 = J.gen.siguiente(J.cfg, 'sino');
        aparecer(reto, { carril: -1.5, p: 0.24 });
        if (q2) {
          const r2 = crearReto(q2); r2.especial = 'gemelo'; r2.tiempo += reto.tiempo * 0.6;
          aparecer(r2, { carril: 1.5, p: 0.02, objetivo: false });
          J.cola.push(r2);
          aviso('¡Gemelos! Primero el de la izquierda', 'azul');
        }
      } else if (J.modo === 'ritmo') await aparecerAlCompas(reto);
      else aparecer(reto);
      if (reto.especial === 'camaleon') aviso('¡Camaleón! Ojo, que puede cambiar', 'verde');
      if (reto.especial === 'escudado') aviso('¡Escudado! El número se ve al acercarse', 'morado');
      if (reto.especial === 'gigante') aviso('¡Gigante! Busca todas sus runas', 'naranja');
    }
    if (ficha !== J.ficha) return;
    presentar(reto);
    const resp = await respuesta();
    if (ficha !== J.ficha) return;
    if (resp.fin) break;
    const res = await resolver(reto, resp, ficha);
    if (ficha !== J.ficha) return;
    J.hechas++; hudReloj();
    // ¿Por qué? (a veces, tras un acierto)
    if (res.ok && !J.serie && J.cfg.porque && ['sino', 'suma'].includes(reto.q.tipo) && !J.cola.length && J.hechas % 6 === 5 && J.vidas !== 0) {
      await retoPorque(reto.q, ficha);
    }
    if (ficha !== J.ficha) return;
    await esperar(res.ok ? 0.95 : 0.7); // que terminen los trozos antes del siguiente número
  }
  if (ficha !== J.ficha) return;
  const victoria = J.vidasMax === 0 || J.vidas > 0;
  terminar(J.modo === 'subita' || J.modo === 'experto' || J.modo === 'ritmo' ? true : victoria, ficha);
}

async function retoPorque(base, ficha) {
  const q = preguntaPorque(base, base.divisores[0], J.gen);
  const reto = crearReto(q);
  reto.tiempo = 0;
  presentar(reto);
  const resp = await respuesta();
  if (ficha !== J.ficha || resp.fin) return;
  await resolver(reto, resp, ficha);
}

// Los cuatro en fila de cara a la cámara (mismo orden que los botones), escalonados para que no se tapen los números.
function aparecerIntruso(reto) {
  const q = reto.q;
  // dos columnas y dos filas, cada cartel hacia fuera (en vertical, con la escena centrada)
  Es.centrar(true);
  const posiciones = Es.E.vertical
    ? [[-1.35, -13], [1.35, -13], [-1.35, -5.6], [1.35, -5.6]]
    : [[-1.6, -9], [3.4, -9], [-1.2, -3.2], [3.8, -3.2]];
  reto.ids = q.numeros.map((n, i) => {
    const id = idMonstruo();
    const [x, z] = posiciones[i];
    Es.nuevoMonstruo(id, { fijo: new THREE.Vector3(x, 0, z), andando: false, alto: Es.E.vertical ? 1.7 : 2.2 });
    Et.poner(id, { n, objetivo: false, prefiere: i % 2 === 0 ? 'izq' : 'der', alTocar: () => entrada(`opcion:${i}`) });
    return id;
  });
  Es.fijarObjetivo(null);
  reto.anda = false;
}

async function aparecerAlCompas(reto) {
  const g = rejilla();
  if (g) await esperar((Math.ceil(g.pos) - g.pos) * g.pulso);
  aparecer(reto, { p: 0 });
  reto.tiempo = g ? g.pulso * 12 : 6.5;
}

// ---------- entrada del alumno ----------
export function entrada(accion) {
  const r = J.reto;
  if (!J.activo || J.pausado || J.explicando) return;
  if (accion === 'terminar') { if (J.modo === 'practica' && J.responder) J.responder({ fin: true }); return; }
  if (!r || r.estado !== 'esperando' || !J.responder) return;
  const q = r.q;
  const [a, v] = accion.split(':');
  const enviar = (resp) => {
    if (J.modo === 'ritmo') { const g = rejilla(); if (g) resp.aCompas = Math.abs(g.pos - Math.round(g.pos)) * g.pulso < 0.13; }
    r.estado = 'resolviendo'; J.responder(resp);
  };
  if (a === 'si' && (q.tipo === 'sino' || (q.tipo === 'suma' && r.sumaLista))) return enviar({ si: true, sumaMal: r.sumaMal });
  if (a === 'no' && (q.tipo === 'sino' || (q.tipo === 'suma' && r.sumaLista))) return enviar({ si: false, sumaMal: r.sumaMal });
  if (a === 'ayuda' && q.tipo === 'sino' && !r.ayuda) { r.ayuda = true; sumarCaldero(r); botonBarra('ayuda').disabled = true; return; }
  if (a === 'cifra' && q.tipo === 'suma') return echarCifra(r, Number(v));
  if (a === 'sumaop' && q.tipo === 'suma') return elegirSuma(r, Number(v));
  if (q.tipo === 'multi') {
    if (a === 'runa') {
      const d = Number(v);
      if (!q.divisores.includes(d)) return;
      if (r.marcadas.has(d)) r.marcadas.delete(d); else { r.marcadas.add(d); sfx.runa(d); }
      r.ninguna = false;
    } else if (a === 'ninguna') { r.ninguna = !r.ninguna; r.marcadas.clear(); sfx.clic(); }
    else if (a === 'lanzar') { if (r.ninguna || r.marcadas.size) return enviar({ marcadas: [...r.marcadas].sort((x, y) => x - y), ninguna: r.ninguna }); return; }
    else return;
    for (const d of q.divisores) botonBarra(`runa:${d}`).classList.toggle('marcada', r.marcadas.has(d));
    botonBarra('ninguna').classList.toggle('marcada', !!r.ninguna);
    botonBarra('lanzar').disabled = !(r.ninguna || r.marcadas.size);
    return;
  }
  if (a === 'opcion') {
    const i = Number(v);
    if (q.tipo === 'falta' && i < q.opciones.length) return enviar({ cifra: q.opciones[i], i });
    if (q.tipo === 'intruso' && i < 4) return enviar({ i, n: q.numeros[i] });
    if (q.tipo === 'porque' && i < q.opciones.length) return enviar({ i });
    if (q.tipo === 'resto' && i < q.opciones.length) return enviar({ i, resto: q.opciones[i] });
    return;
  }
  if (q.tipo === 'construye') {
    if (a === 'ficha') ponerFicha(r, Number(v));
    else if (a === 'hueco') quitarFicha(r, Number(v));
    else if (a === 'lanzar' && r.huecos.every((x) => x !== null)) {
      const n = Number(r.huecos.map((k) => q.fichas[k]).join(''));
      if (String(n).length !== q.fichas.length) { aviso('Un número no empieza por 0. Cambia el orden.', 'naranja'); return; }
      enviar({ n });
    }
  }
}

// Teclas: 2, 3, 5, 0 = runas · N = No/Ninguna · Espacio/Intro = Lanzar · 1-4 = opciones.
export function tecla(k) {
  const r = J.reto;
  if (!r || r.estado !== 'esperando') return false;
  const q = r.q;
  const d = { 2: 2, 3: 3, 5: 5, 0: 10 }[k];
  // En la suma mágica, mientras faltan cifras (o la suma está tapada) los números eligen cifra u opción, no la runa.
  if (q.tipo === 'suma' && !r.sumaLista) {
    const i = Number(k) - 1;
    if (r.pidiendoSuma) { const op = document.querySelectorAll('#barra .suma-opciones button')[i]; if (op) entrada(op.dataset.a); return !!op; }
    if (i >= 0 && i < String(q.n).length) return entrada(`cifra:${i}`), true;
    return false;
  }
  if (q.tipo === 'sino' || q.tipo === 'suma') {
    if (d === q.divisores[0] || k === 's') return entrada('si'), true;
    if (k === 'n') return entrada('no'), true;
  }
  if (q.tipo === 'multi') {
    if (d) return entrada(`runa:${d}`), true;
    if (k === 'n') return entrada('ninguna'), true;
    if (k === 'enter' || k === ' ') return entrada('lanzar'), true;
  }
  const num = Number(k);
  if (['falta', 'intruso', 'porque'].includes(q.tipo) && num >= 1 && num <= 4) return entrada(`opcion:${num - 1}`), true;
  if (q.tipo === 'falta') { const i = q.opciones.indexOf(num); if (i >= 0) return entrada(`opcion:${i}`), true; }
  if (q.tipo === 'resto' && /^\d$/.test(k)) { const i = q.opciones.indexOf(num); if (i >= 0) return entrada(`opcion:${i}`), true; }
  if (q.tipo === 'construye') {
    if (k === 'enter' || k === ' ') return entrada('lanzar'), true;
    if (k === 'backspace') { const i = r.huecos.map((x) => x !== null).lastIndexOf(true); if (i >= 0) entrada(`hueco:${i}`); return true; }
    const i = q.fichas.findIndex((c, j) => c === num && !r.huecos.includes(j));
    if (/^\d$/.test(k) && i >= 0) return entrada(`ficha:${i}`), true;
  }
  return false;
}
// Botones posibles ahora mismo (para el mando).
export function accionesMando() {
  return [...document.querySelectorAll('#barra button')].filter((b) => !b.disabled && b.offsetParent);
}

// ---------- suma mágica ----------
function sumarCaldero(r) {
  const id = r.ids[0];
  const o = Et.dato(id);
  if (!o) return;
  const cifras = cifrasDe(r.q.n);
  o.extra.innerHTML = `<span class="caldero-mini"><span class="cm-suma">${cifras.join('+')}=${sumaCifras(r.q.n)}</span></span>`;
  sfx.burbuja(sumaCifras(r.q.n));
}
function echarCifra(r, i) {
  if (r.usadas.includes(i) || r.sumaLista || r.pidiendoSuma) return;
  r.usadas.push(i);
  const cifras = cifrasDe(r.q.n), c = cifras[i];
  r.suma += c;
  const b = botonBarra(`cifra:${i}`);
  b.classList.add('usada'); b.disabled = true;
  const cel = Et.cifraEl(r.ids[0], i);
  if (cel) cel.classList.add('salta', 'mira');
  sfx.burbuja(r.suma);
  const total = $('#cal-suma');
  const faltan = r.usadas.length < cifras.length;
  total.textContent = r.tapado && !faltan ? '?' : r.suma;
  total.classList.remove('pop'); void total.offsetWidth; total.classList.add('pop');
  if (faltan) return;
  if (r.tapado) {
    // El caldero se tapa: ¿cuánto suman? (así se detecta el error al sumar)
    r.pidiendoSuma = true;
    const s = r.suma;
    const ops = new Set([s]);
    for (const d of [1, -1, 2, -2, 3]) if (ops.size < 3 && s + d > 0 && s + d <= 36) ops.add(s + d);
    const lista = J.gen.r.mezclar([...ops]);
    $('#barra').classList.replace('fase-cifras', 'fase-suma');
    $('#barra .suma-opciones').innerHTML = '<span>¿Cuánto suman?</span>' + lista.map((v) => btn(`sumaop:${v}`, v, 'cifra-op')).join('');
  } else sumaCompleta(r);
}
function elegirSuma(r, v) {
  if (!r.pidiendoSuma) return;
  r.pidiendoSuma = false;
  if (v !== r.suma) {
    r.sumaMal = true;
    sfx.humo();
    aviso(`¡Casi! Sumemos despacio: ${cifrasDe(r.q.n).join(' + ')} = ${r.suma}`, 'naranja', 3.2);
    decir(`Casi. ${cifrasDe(r.q.n).map(enPalabras).join(' más ')} son ${enPalabras(r.suma)}.`);
  } else { sfx.runa(3); }
  $('#cal-suma').textContent = r.suma;
  sumaCompleta(r);
}
function sumaCompleta(r) {
  r.sumaLista = true;
  $('#barra').classList.remove('fase-cifras', 'fase-suma');
  $('#barra').classList.add('fase-decidir');
  hudPregunta(`${r.suma}: ¿es divisible por 3?`, `¿Está en la tabla del 3?`);
}

// ---------- construye el número ----------
function pintarHuecos(r) {
  const q = r.q;
  $('#barra').querySelectorAll('.hueco').forEach((h, i) => { h.textContent = r.huecos[i] === null ? '' : q.fichas[r.huecos[i]]; h.classList.toggle('llena', r.huecos[i] !== null); });
  $('#barra').querySelectorAll('.ficha').forEach((f, i) => { f.classList.toggle('usada', r.huecos.includes(i)); });
  botonBarra('lanzar').disabled = !r.huecos.every((x) => x !== null);
}
function ponerFicha(r, k, hueco = null) {
  if (r.huecos.includes(k)) r.huecos[r.huecos.indexOf(k)] = null;
  const i = hueco !== null ? hueco : r.huecos.indexOf(null);
  if (i < 0) return;
  r.huecos[i] = k;
  sfx.clic();
  pintarHuecos(r);
}
function quitarFicha(r, i) { if (r.huecos[i] === null) return; r.huecos[i] = null; sfx.clic(); pintarHuecos(r); }
// Arrastrar y soltar con eventos de puntero (vale ratón y dedo); tocar también funciona.
function activarArrastre(r) {
  const b = $('#barra');
  b.querySelectorAll('.ficha, .hueco').forEach((el) => {
    el.addEventListener('pointerdown', (e) => {
      if (J.pausado || r.estado !== 'esperando') return;
      const esFicha = el.classList.contains('ficha');
      const k = esFicha ? Number(el.dataset.f) : r.huecos[Number(el.dataset.h)];
      if (k === null || k === undefined) return;
      const x0 = e.clientX, y0 = e.clientY;
      let sombra = null;
      const mover = (ev) => {
        if (!sombra && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 9) return;
        if (!sombra) {
          sombra = document.createElement('div'); sombra.className = 'ficha arrastrando'; sombra.textContent = r.q.fichas[k];
          document.body.appendChild(sombra);
        }
        sombra.style.transform = `translate(${ev.clientX}px, ${ev.clientY}px) translate(-50%, -80%)`;
      };
      const soltar = (ev) => {
        removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar);
        if (!sombra) return; // fue un toque: lo gestiona el clic
        sombra.remove();
        r.arrastrado = performance.now();
        let mejor = -1, dist = 80;
        b.querySelectorAll('.hueco').forEach((h, i) => { const q = h.getBoundingClientRect(); const d = Math.hypot(ev.clientX - q.x - q.width / 2, ev.clientY - q.y - q.height / 2); if (d < dist) { dist = d; mejor = i; } });
        if (mejor >= 0) ponerFicha(r, k, mejor);
        else if (!esFicha) quitarFicha(r, Number(el.dataset.h));
      };
      addEventListener('pointermove', mover); addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
    });
  });
}
export const reciénArrastrado = () => J.reto && J.reto.arrastrado && performance.now() - J.reto.arrastrado < 250;

// ---------- resolver ----------
const posDe = (id) => Es.centro(id);
const dest = (id) => () => { const m = Es.actor(id); return m ? m.grupo.position.clone().setY(m.grupo.position.y + m.alto * 0.55) : Es.E.camino.desde.clone(); };
const lanzar = (d, id) => new Promise((ok) => { sfx.runa(d); sfx.lanzar(); Es.lanzarRuna(d, dest(id), ok); });

function resultadoBoton(a, bien) { const b = botonBarra(a); if (b) b.classList.add(bien ? 'bien' : 'mal'); }
function bloquearBarra() { $('#barra').classList.add('bloqueada'); }

// Acierto lanzando ÷d: el número se parte en d trozos iguales.
function exito(id, d, n, partirlo = true) {
  const pos = posDe(id);
  Et.trozos(pos, d, n / d, 0, COLOR[d]);
  if (partirlo) { Es.partir(id, COLOR[d]); Et.quitar(id); } else Es.golpeado(id);
  sfx.partir();
}
// Sobra resto: se ven los trozos y el Restito que sobra.
function conResto(id, d, n, ataca) {
  Et.trozos(posDe(id), d, Math.floor(n / d), n % d, COLOR[d]);
  soltarRestito(d, n, id, ataca);
}

async function resolver(reto, resp, ficha) {
  const q = reto.q, id = reto.ids[0];
  reto.estado = 'resolviendo';
  mecha(null);
  bloquearBarra();
  const ok = (v) => ({ ok: v });

  if (q.tipo === 'sino' || q.tipo === 'suma') {
    const d = q.divisores[0], n = q.n, real = n % d === 0;
    const bien = !resp.omitido && resp.si === real;
    const errores = [];
    if (resp.sumaMal) errores.push('T3-suma-mal');
    if (!bien && !resp.omitido) { const e = diagnosticar(n, d, resp.si); if (e) errores.push(e); }
    if (!resp.omitido) resultadoBoton(resp.si ? 'si' : 'no', bien);
    registrar(q, bien && !resp.sumaMal, { errores });
    if (resp.omitido) {
      romperRacha();
      aviso(real ? `¡Llegó! Faltaba la runa ÷${d}` : `¡Llegó! No era divisible por ${d}`, 'rojo');
      if (real) marcarFalta(d); else botonBarra('no')?.classList.add('late');
      Es.alcanza(id); await esperar(0.45); perderVida(); sfx.fallo();
    } else if (resp.si) {
      await lanzar(d, id);
      if (ficha !== J.ficha) return ok(false);
      await Et.demostrar(id, d, n, esperar);
      if (ficha !== J.ficha) return ok(false);
      if (real) {
        acierto(); sfx.acierto([d], J.racha); exito(id, d, n);
        aviso(ANIMOS[Math.floor(Math.random() * ANIMOS.length)], 'verde', 1.4);
        sumarPuntos(100 + 100 * (1 - reto.p) + (resp.aCompas ? 60 : 0) - (reto.ayuda ? 40 : 0), posDe(id) || Es.posHeroe(3));
        if (resp.aCompas) aviso('¡A compás!', 'oro', 1.2);
      } else {
        romperRacha(); sfx.fallo(); aviso(CASI[d], 'rojo');
        conResto(id, d, n, true);
        await esperar(0.35); Es.desvanecer(id); Et.quitar(id);
        await esperar(1.1); perderVida();
      }
    } else {
      await Et.demostrar(id, d, n, esperar);
      if (ficha !== J.ficha) return ok(false);
      if (!real) {
        acierto(); sfx.acierto([d], J.racha); aviso('¡Bien visto! Sobra, y lo reparas', 'verde', 1.6);
        sumarPuntos(100 + 100 * (1 - reto.p) + (resp.aCompas ? 60 : 0) - (reto.ayuda ? 40 : 0), Es.posHeroe(3));
        conResto(id, d, n, false);
        await esperar(0.35); Es.desvanecer(id); Et.quitar(id);
      } else {
        romperRacha(); sfx.fallo(); aviso(`¡Casi! Sí era divisible por ${d}`, 'rojo'); marcarFalta(d);
        Et.trozos(posDe(id), d, n / d, 0, COLOR[d]);
        await esperar(0.5); Es.alcanza(id); await esperar(0.4); perderVida();
      }
    }
    const fallo = !bien || resp.sumaMal;
    if (fallo) await explicarFallo(q, resp.omitido ? { si: !real } : resp, ficha);
    return ok(bien);
  }

  if (q.tipo === 'multi') {
    const n = q.n, marcadas = resp.omitido ? [] : resp.marcadas;
    const malas = marcadas.filter((d) => n % d !== 0);
    const faltan = q.correctas.filter((d) => !marcadas.includes(d));
    const bien = !resp.omitido && !malas.length && !faltan.length && (resp.ninguna ? !q.correctas.length : true);
    const correctos = q.divisores.filter((d) => !resp.omitido && marcadas.includes(d) === (n % d === 0));
    const errores = resp.omitido ? [] : diagnosticarMulti(n, q.divisores, marcadas).map((x) => x.id).filter(Boolean);
    registrar(q, bien, { correctos, errores });
    let danado = false;
    for (const d of marcadas) {
      await lanzar(d, id);
      if (ficha !== J.ficha) return ok(false);
      await Et.demostrar(id, d, n, esperar);
      if (n % d === 0) { resultadoBoton(`runa:${d}`, true); exito(id, d, n, false); await esperar(0.45); }
      else {
        resultadoBoton(`runa:${d}`, false); sfx.fallo(); conResto(id, d, n, true); await esperar(1.2);
        if (!danado) { danado = true; perderVida(); }
      }
      if (ficha !== J.ficha) return ok(false);
    }
    for (const d of faltan) marcarFalta(d);
    if (resp.ninguna) resultadoBoton('ninguna', !q.correctas.length);
    if (bien) {
      acierto();
      sfx.acierto(marcadas, J.racha);
      aviso(marcadas.length ? ANIMOS[Math.floor(Math.random() * ANIMOS.length)] : '¡Bien visto! Ninguna', 'verde', 1.4);
      sumarPuntos(120 + 50 * marcadas.length + 100 * (1 - reto.p), posDe(id));
      if (!marcadas.length) { const d = q.divisores[Math.floor(Math.random() * q.divisores.length)]; await Et.demostrar(id, d, n, esperar); conResto(id, d, n, false); await esperar(0.3); Es.desvanecer(id); }
      else { Es.partir(id, COLOR[marcadas[marcadas.length - 1]]); }
      Et.quitar(id);
    } else {
      romperRacha();
      if (faltan.length) { aviso(`¡Casi! Faltaba ${faltan.map((d) => '÷' + d).join(' y ')}`, 'rojo'); sfx.fallo(); }
      else if (resp.omitido) aviso('¡Llegó!', 'rojo');
      else aviso('¡Casi!', 'rojo');
      if (resp.ninguna && q.correctas.length) botonBarra('ninguna')?.classList.add('mal');
      if (!danado) { Es.alcanza(id); await esperar(0.5); perderVida(); } else { Es.desvanecer(id); }
      await esperar(0.5); Et.quitar(id);
      await explicarFallo(q, { marcadas }, ficha);
    }
    return ok(bien);
  }

  if (q.tipo === 'falta') {
    const d0 = q.divisores[0];
    const cifra = resp.omitido ? null : resp.cifra;
    const bien = cifra === q.correcta;
    const n = cifra === null ? q.n : Number(q.patron.replace('_', cifra));
    registrar(q, bien, { errores: !bien && cifra !== null ? [diagnosticar(n, q.divisores.find((d) => n % d !== 0) || d0, true)] : [] });
    if (cifra === null) {
      romperRacha(); aviso(`¡Llegó! La cifra era ${q.correcta}`, 'rojo'); Es.alcanza(id); await esperar(0.5); perderVida();
    } else {
      resultadoBoton(`opcion:${resp.i}`, bien);
      Et.poner(id, { n, objetivo: true });
      for (const d of q.divisores) {
        await lanzar(d, id); if (ficha !== J.ficha) return ok(false);
        await Et.demostrar(id, d, n, esperar);
        if (n % d !== 0) break;
      }
      if (ficha !== J.ficha) return ok(false);
      if (bien) { acierto(); sfx.acierto(q.divisores, J.racha); aviso(`¡Sí! ${formatear(n)}`, 'verde', 1.4); sumarPuntos(130 + 100 * (1 - reto.p), posDe(id)); exito(id, q.divisores[q.divisores.length - 1], n); }
      else {
        romperRacha(); sfx.fallo(); aviso('¡Casi!', 'rojo'); resultadoBoton(`opcion:${q.opciones.indexOf(q.correcta)}`, true);
        const d = q.divisores.find((x) => n % x !== 0);
        conResto(id, d, n, true); await esperar(0.35); Es.desvanecer(id); Et.quitar(id); await esperar(1.1); perderVida();
      }
    }
    if (!bien) await explicarFallo(q, { cifra: cifra ?? undefined }, ficha);
    return ok(bien);
  }

  if (q.tipo === 'intruso') {
    const d = q.divisores[0];
    const i = resp.omitido ? -1 : resp.i;
    const bien = i === q.raro;
    const idRaro = reto.ids[q.raro];
    registrar(q, bien, { errores: !bien && i >= 0 ? [diagnosticar(q.numeros[i], d, q.buscaNo)] : [] });
    if (i >= 0) resultadoBoton(`opcion:${i}`, bien);
    resultadoBoton(`opcion:${q.raro}`, true);
    reto.ids.forEach((x) => { const o = Et.dato(x); if (o) { o.alTocar = null; o.el.classList.remove('tocable'); } });
    if (bien) {
      await lanzar(d, idRaro); if (ficha !== J.ficha) return ok(false);
      await Et.demostrar(idRaro, d, q.numeros[q.raro], esperar);
      acierto(); sfx.acierto([d], J.racha); aviso(q.buscaNo ? '¡Ese es el intruso!' : '¡Ese es!', 'verde', 1.5);
      sumarPuntos(160 + 80 * (1 - reto.p), posDe(idRaro));
      for (let k = 0; k < 4; k++) {
        const x = reto.ids[k], n = q.numeros[k];
        if (n % d === 0) exito(x, d, n); else { conResto(x, d, n, false); Es.desvanecer(x); Et.quitar(x); }
        await esperar(0.28);
      }
    } else {
      romperRacha(); sfx.fallo();
      if (i >= 0) {
        const x = reto.ids[i], n = q.numeros[i];
        await lanzar(d, x); if (ficha !== J.ficha) return ok(false);
        await Et.demostrar(x, d, n, esperar);
        aviso(n % d === 0 ? `Ese sí es divisible por ${d}` : `Ese no es divisible por ${d}`, 'rojo');
        if (n % d !== 0) conResto(x, d, n, true); else Et.trozos(posDe(x), d, n / d, 0, COLOR[d]);
      } else aviso('¡Se acabó el tiempo!', 'rojo');
      Et.marcar(idRaro, 'correcta');
      await esperar(1.1); perderVida(); await esperar(0.7);
      await explicarFallo(q, { n: i >= 0 ? q.numeros[i] : null }, ficha);
    }
    reto.ids.forEach((x) => { Es.desvanecer(x); Et.quitar(x); });
    return ok(bien);
  }

  if (q.tipo === 'porque') {
    const bien = resp.i === q.correcta;
    registrar(q, bien);
    if (!resp.omitido) resultadoBoton(`opcion:${resp.i}`, bien);
    resultadoBoton(`opcion:${q.correcta}`, true);
    if (bien) { sfx.acierto(q.divisores, J.racha); aviso('¡Esa es la razón!', 'verde', 1.4); sumarPuntos(120, Es.posHeroe(3)); await esperar(0.9); }
    else { sfx.fallo(); aviso('¡Casi!', 'rojo'); await esperar(1); await explicarFallo(q, resp, ficha); }
    return ok(bien);
  }

  if (q.tipo === 'construye') {
    const n = resp.n, bien = n === q.solucion;
    const falla = q.divisores.find((d) => n % d !== 0);
    registrar(q, bien, { errores: falla ? [diagnosticar(n, falla, true)] : [] });
    Et.poner(id, { n, objetivo: true });
    for (const d of q.divisores) {
      await lanzar(d, id); if (ficha !== J.ficha) return ok(false);
      await Et.demostrar(id, d, n, esperar);
      if (n % d !== 0) break;
    }
    if (ficha !== J.ficha) return ok(false);
    if (bien) { acierto(); sfx.acierto(q.divisores, J.racha); aviso('¡El mayor posible!', 'verde', 1.6); sumarPuntos(220, posDe(id)); exito(id, q.divisores[q.divisores.length - 1], n); }
    else if (falla) {
      romperRacha(); sfx.fallo(); aviso('¡Casi!', 'rojo');
      conResto(id, falla, n, true); await esperar(0.35); Es.desvanecer(id); Et.quitar(id); await esperar(1.1); perderVida();
      await explicarFallo(q, { n }, ficha);
    } else {
      romperRacha(); aviso('¡Casi! Sirve, pero hay uno mayor', 'naranja', 2.4); sfx.fallo();
      await esperar(1); Es.desvanecer(id); Et.quitar(id);
      await explicarFallo(q, { n }, ficha);
    }
    return ok(bien);
  }

  // modo experto: cuánto sobra
  const d = q.divisores[0], bien = !resp.omitido && resp.resto === q.n % d;
  registrar(q, bien);
  if (!resp.omitido) resultadoBoton(`opcion:${resp.i}`, bien);
  resultadoBoton(`opcion:${q.opciones.indexOf(q.n % d)}`, true);
  await Et.demostrar(id, d, q.n, esperar);
  if (ficha !== J.ficha) return ok(false);
  if (bien) {
    acierto(); sfx.acierto([d], J.racha); sumarPuntos(150 + 100 * (1 - reto.p), posDe(id));
    J.expertos = (J.expertos || 0) + 1; if (J.expertos >= 10) premiar('experto');
    aviso(q.n % d ? `¡Exacto! Sobra ${q.n % d}` : '¡Exacto! No sobra nada', 'verde', 1.6);
    if (q.n % d) { conResto(id, d, q.n, false); Es.desvanecer(id); Et.quitar(id); } else exito(id, d, q.n);
  } else {
    romperRacha(); sfx.fallo(); aviso(`¡Casi! Sobra ${q.n % d}`, 'rojo');
    if (q.n % d) conResto(id, d, q.n, true); Es.alcanza(id); await esperar(1); perderVida();
    await explicarFallo(q, resp, ficha);
    Et.quitar(id);
  }
  return ok(bien);
}

// ---------- jefes ----------
const NOMBRE_JEFE = ['El Gemelón', 'Capitán Diez', 'Don Puño', 'El Huesos del Cruce', 'Dragón Burbujas', 'El Rey Resto'];
async function bucleJefe(ficha) {
  const mundo = J.op.mundo, rey = mundo === 6;
  const GOLPES = 6;
  Es.crearJefe(GOLPES);
  musica('jefe');
  aviso(`${NOMBRE_JEFE[mundo - 1]} · rompe sus ${GOLPES} escudos`, 'morado', 2.8);
  hudPregunta(NOMBRE_JEFE[mundo - 1]);
  J.total = 0;
  await esperar(1.8);
  let golpes = 0, fase = 1, turno = 0;
  const cfg = { ...J.cfg };
  if (mundo === 6) cfg.tipos = { multi: 5, falta: 3, sino: 2 };
  else if (mundo === 4) cfg.tipos = { multi: 5, falta: 2, sino: 1 };
  else if (mundo === 1) cfg.tipos = { sino: 3, falta: 2 };
  else cfg.tipos = { multi: 3, sino: 2, falta: 2 };
  while (ficha === J.ficha && golpes < GOLPES && J.vidas > 0) {
    // En la fase 3 lanza Restitos hijos que hay que resolver deprisa.
    if (fase === 3 && turno % 2 === 0) {
      const q = siguientePregunta({ ...cfg, tipos: { sino: 1 }, cifrasMin: 2, cifrasMax: 3 });
      if (q) {
        const reto = crearReto(q);
        const id = idMonstruo();
        const p0 = 0.5;
        Es.nuevoMonstruo(id, { p: p0, carril: Es.E.vertical ? 0.9 : -1.3, alto: 1.5 });
        reto.ids = [id]; reto.p = reto.p0 = p0; reto.anda = true; reto.tiempo = Math.max(5, reto.tiempo * 0.6);
        Et.poner(id, { n: q.n, objetivo: true });
        aviso('¡Un Restito hijo! Rápido', 'naranja', 1.4);
        presentar(reto);
        const resp = await respuesta();
        if (ficha !== J.ficha) return;
        await resolver(reto, resp, ficha);
        if (ficha !== J.ficha) return;
        if (J.vidas <= 0) break;
        await esperar(0.4);
      }
    }
    const q = siguientePregunta(cfg);
    if (!q) break;
    if (q.tipo === 'intruso' || q.tipo === 'construye') continue;
    const reto = crearReto(q);
    reto.jefe = true; reto.ids = ['jefe']; reto.anda = false; reto.p = 0;
    reto.tiempo = (reto.tiempo * (fase === 1 ? 1.1 : fase === 2 ? 0.95 : 0.82)) || 0;
    Et.poner('jefe', { ...etiquetaDe(reto), pecho: true, clase: 'jefe' });
    presentar(reto);
    Es.fijarObjetivo('jefe');
    const resp = await respuesta();
    if (ficha !== J.ficha) return;
    const bien = await resolverJefe(reto, resp, ficha);
    if (ficha !== J.ficha) return;
    J.hechas++; turno++;
    if (J.op.camJefe && turno % 2 === 0) Es.siguienteVistaJefe();
    if (bien) {
      golpes++;
      Es.romperEscudo(); sfx.escudo();
      if (rey && golpes % 3 === 2 && q.tipo === 'sino') await retoPorque(q, ficha);
    }
    if (ficha !== J.ficha) return;
    const nueva = golpes >= 4 ? 3 : golpes >= 2 ? 2 : 1;
    if (nueva !== fase && golpes < GOLPES) { fase = nueva; Es.rugir(); sfx.rugido(); aviso(`Fase ${fase}: ¡más rápido!`, 'rojo', 2); await esperar(1.4); }
    else await esperar(0.5);
  }
  if (ficha !== J.ficha) return;
  Es.vista('jefe');
  if (J.vidas > 0 && rey) await faseFinal(ficha);
  if (ficha !== J.ficha) return;
  if (J.vidas > 0) {
    Es.golpeado('jefe'); sfx.rugido();
    await esperar(0.7);
    Es.partir('jefe', Es.E.mundo.tema.jefe.color); Et.quitar('jefe'); sfx.partir();
    Es.quitarJefe();
    if (rey) premiar('rey');
    aviso('¡Resto cero!', 'oro', 2.4);
    await esperar(0.9);
  }
  terminar(J.vidas > 0, ficha);
}

async function resolverJefe(reto, resp, ficha) {
  const q = reto.q;
  reto.estado = 'resolviendo';
  mecha(null); bloquearBarra();
  let bien = false, errores = [], correctos = false, runas = [];
  const n0 = q.n;
  if (q.tipo === 'sino') {
    const d = q.divisores[0];
    bien = !resp.omitido && resp.si === (q.n % d === 0);
    if (!resp.omitido) { resultadoBoton(resp.si ? 'si' : 'no', bien); runas = [d]; }
    correctos = bien;
    if (!bien && !resp.omitido) errores = [diagnosticar(q.n, d, resp.si)];
  } else if (q.tipo === 'multi') {
    const marcadas = resp.omitido ? [] : resp.marcadas;
    bien = !resp.omitido && q.divisores.every((d) => marcadas.includes(d) === (q.n % d === 0));
    correctos = q.divisores.filter((d) => !resp.omitido && marcadas.includes(d) === (q.n % d === 0));
    for (const d of marcadas) resultadoBoton(`runa:${d}`, q.n % d === 0);
    for (const d of q.correctas) if (!marcadas.includes(d)) marcarFalta(d);
    if (!resp.omitido) errores = diagnosticarMulti(q.n, q.divisores, marcadas).map((x) => x.id);
    runas = marcadas.length ? marcadas : [q.divisores[0]];
  } else if (q.tipo === 'falta') {
    bien = !resp.omitido && resp.cifra === q.correcta;
    correctos = bien;
    if (!resp.omitido) { resultadoBoton(`opcion:${resp.i}`, bien); resultadoBoton(`opcion:${q.opciones.indexOf(q.correcta)}`, true); Et.poner('jefe', { n: Number(q.patron.replace('_', resp.cifra)), pecho: true, clase: 'jefe', objetivo: true }); }
    runas = q.divisores;
  }
  registrar(q, bien, { correctos, errores });
  const n = q.tipo === 'falta' && !resp.omitido ? Number(q.patron.replace('_', resp.cifra)) : n0;
  for (const d of runas) {
    await lanzar(d, 'jefe'); if (ficha !== J.ficha) return false;
    await Et.demostrar('jefe', d, n, esperar); if (ficha !== J.ficha) return false;
    Et.trozos(posDe('jefe'), d, Math.floor(n / d), n % d, COLOR[d]);
    await esperar(0.35);
  }
  if (bien) {
    acierto(); sfx.acierto(q.tipo === 'multi' ? q.correctas : q.divisores, J.racha);
    sumarPuntos(160 + 100 * (1 - reto.p), posDe('jefe'));
    aviso('¡Escudo roto!', 'verde', 1.2);
  } else {
    romperRacha(); sfx.fallo(); aviso(resp.omitido ? '¡Ha cargado su ataque!' : '¡Casi!', 'rojo');
    await new Promise((ok) => { let hecho = false; const fin = () => { if (!hecho) { hecho = true; ok(); } }; Es.ataqueJefe(fin); esperar(1.2).then(fin); });
    if (ficha !== J.ficha) return false;
    perderVida();
    const dd = q.divisores[0];
    await explicarFallo(q, q.tipo === 'sino' ? { si: resp.omitido ? q.n % dd !== 0 : resp.si } : q.tipo === 'multi' ? { marcadas: resp.omitido ? [] : resp.marcadas } : { cifra: resp.omitido ? undefined : resp.cifra }, ficha);
  }
  return bien;
}

// El Rey Resto: cada acierto le arranca una cifra hasta dejarlo en 0.
async function faseFinal(ficha) {
  let s = String(siguientePregunta({ ...J.cfg, tipos: { sino: 1 }, cifrasMin: 4, cifrasMax: 4 })?.n || 4820);
  Es.rugir(); sfx.rugido();
  aviso('¡Fase final! Arráncale las cifras hasta el cero', 'oro', 3);
  await esperar(1.8);
  while (ficha === J.ficha && s.length && J.vidas > 0) {
    const n = Number(s);
    const divs = [2, 3, 5, 10].filter((d) => d !== 3 || sumaCifras(n) <= 30);
    const si = J.gen.r() < 0.5;
    const candidatos = divs.filter((d) => (n % d === 0) === si);
    const d = J.gen.r.de(candidatos.length ? candidatos : divs);
    const q = { tipo: 'sino', n, divisores: [d], correctas: correctasDe(n, [d]), cifras: cifrasDe(n), sumaCifras: sumaCifras(n), cociente: Math.floor(n / d), resto: n % d, trampa: null, repetida: true, ...textoSiNo(n, d, 0) };
    const reto = crearReto(q);
    reto.jefe = true; reto.ids = ['jefe']; reto.anda = false; reto.tiempo = tiempoReto(q) * 1.1;
    Et.poner('jefe', { n, pecho: true, clase: 'jefe', objetivo: true });
    presentar(reto);
    const resp = await respuesta();
    if (ficha !== J.ficha) return;
    const bien = await resolverJefe(reto, resp, ficha);
    if (ficha !== J.ficha) return;
    J.hechas++;
    if (bien) {
      // le arranca la cifra de delante (nunca deja un cero a la izquierda)
      s = s.slice(1).replace(/^0+/, '');
      Es.golpeado('jefe'); sfx.escudo(); Es.temblor(0.5);
      if (!s.length) { Et.poner('jefe', { n: 0, pecho: true, clase: 'jefe', objetivo: true }); aviso('¡RESTO CERO!', 'oro', 2.4); sfx.fanfarria(); await esperar(1.4); }
    }
    await esperar(0.4);
  }
}

// ---------- bucle de cada fotograma ----------
export function actualizar(dt, real) {
  if (!J.activo) return;
  if (tAviso > 0) { tAviso -= real; if (tAviso <= 0) $('#aviso').classList.remove('visible'); }
  if (J.pausado || J.explicando || J.congelado) return;
  for (let i = 0; i < esperas.length; i++) {
    const e = esperas[i];
    e.t -= dt;
    if (e.t <= 0) { esperas.splice(i--, 1); if (e.ficha === J.ficha) e.ok(); }
  }
  if (J.frenesi > 0) { J.frenesi -= dt; if (J.frenesi <= 0) { J.frenesi = 0; Es.E.zoomCerca = 0; hudRacha(); } }
  if (J.tiempo !== null && J.tiempo > 0) {
    const antes = Math.ceil(J.tiempo);
    J.tiempo -= dt;
    if (Math.ceil(J.tiempo) !== antes) { hudReloj(); if (J.tiempo > 0 && J.tiempo <= 5) sfx.tic(); }
    if (J.tiempo <= 0 && J.responder) J.responder({ fin: true });
  }
  const r = J.reto;
  // los gemelos que esperan turno también avanzan
  for (const c of J.cola) if (c.ids[0] && c.anda && c.tiempo) { c.p = Math.min(0.9, c.p + dt / c.tiempo); Es.moverMonstruo(c.ids[0], c.p); }
  if (!r || r.estado !== 'esperando') return;
  r.reloj += dt;
  if (!r.tiempo) return;
  const ids = r.ids;
  if (r.anda) {
    const antes = r.p;
    r.p = Math.min(1, r.p + (dt * (1 - r.p0)) / r.tiempo);
    Es.moverMonstruo(ids[0], r.p);
    if (r.especial === 'escudado' && r.p > 0.42 && !r.revelado) { r.revelado = true; Et.poner(ids[0], { oculto: false }); sfx.lupa(); }
    if (r.especial === 'camaleon' && antes < 0.45 && r.p >= 0.45) camaleon(r);
    if (r.p >= 1) { r.estado = 'resolviendo'; J.responder?.({ omitido: true }); }
  } else {
    const f = 1 - r.reloj / r.tiempo;
    mecha(f);
    if (r.jefe && f < 0.3 && !r.avisado) { r.avisado = true; Es.golpeado('jefe'); sfx.tic(); }
    if (f <= 0) { r.estado = 'resolviendo'; J.responder?.({ omitido: true }); }
  }
}
function camaleon(r) {
  const q = r.q, d = q.divisores[0];
  const base = Math.floor(q.n / 10) * 10;
  const otras = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => base + c).filter((x) => x !== q.n && !J.gen.usados.has(x));
  if (!otras.length) return;
  const n = J.gen.r.de(otras);
  J.gen.usados.add(n);
  Object.assign(q, { n, correctas: n % d === 0 ? [d] : [], cifras: cifrasDe(n), sumaCifras: sumaCifras(n), cociente: Math.floor(n / d), resto: n % d, trampa: null });
  Et.poner(r.ids[0], { n, objetivo: true });
  Es.golpeado(r.ids[0]); sfx.frenesi();
  aviso('¡Ha cambiado la última cifra! Vuelve a mirar', 'verde', 2);
  r.reloj = 0;
}
export { NOMBRE_JEFE };
