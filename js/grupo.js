// Resto Cero · Modos de grupo: «Pizarra» (2-4 jugadores a la vez) y «Clase con la mano» (sin dispositivos).
import * as Es from './escena.js?v=1.1.0';
import * as Et from './etiquetas.js?v=1.1.0';
import * as Ex from './explicaciones.js?v=1.1.0';
import { sfx } from './audio.js?v=1.1.0';
import { Generador, configLibre, correctasDe, formatear, DIVISORES, azar } from './preguntas.js?v=1.1.0';
import { guionCriterio, resumen, NOMBRE_RUNA } from './guiones.js?v=1.1.0';
import { runa, COLOR, ICONOS } from './iconos.js?v=1.1.0';
import { THREE, liberarCopia } from './modelos.js?v=1.1.0';

const $ = (s) => document.querySelector(s);
const COLORES = ['#e5484d', '#2f7de1', '#1e9e55', '#e5a50a'];
let M = null, C = null;

// ====================== PIZARRA ======================
export const pizarraPosible = () => innerWidth >= 1000 && innerWidth / innerHeight >= 1.3;
const TECLAS = [['a', 's'], ['f', 'g'], ['j', 'k'], ['arrowleft', 'arrowright']];

export function empezarPizarra({ nombres, minutos, tipo, divisores }) {
  terminarPizarra(); // por si venía de otra partida
  const n = nombres.length;
  Es.quitarTodos(); Et.limpiar();
  Es.escalaDibujo(0.6); // menos resolución para que vaya fluido con cuatro carriles
  Es.vista('clase');
  Es.E.heroe.grupo.visible = false;
  const ancho = n === 2 ? 6.4 : n === 3 ? 5.4 : 4.4;
  const x = (i) => (i - (n - 1) / 2) * ancho;
  const heroes = nombres.map((nom, i) => {
    const h = Es.crearHeroe({ color: COLORES[i], gorro: 'sin' });
    h.grupo.position.set(x(i) - 1.1, 0.1, -1.2); h.grupo.rotation.y = Math.PI - 0.5; h.grupo.scale.setScalar(0.85);
    Es.E.escena.add(h.grupo);
    return h;
  });
  Es.E.heroesExtra = heroes;
  const cfg = configLibre({ divisores, cifrasMin: 2, cifrasMax: 4, tipos: [tipo], trampas: 2 });
  M = {
    n, cfg, tipo, x, heroes, gen: new Generador(), quedan: minutos * 60, ronda: null, fin: false, t: 0, ficha: (M ? M.ficha : 0) + 1,
    j: nombres.map((nom, i) => ({ nombre: nom, puntos: 0, resp: null, marcadas: new Set(), racha: 0, aciertos: 0, i })),
  };
  const raiz = $('#p-pizarra');
  raiz.innerHTML = `<div class="pz-arriba"><button type="button" class="btn-redondo" data-pz="salir" aria-label="Salir">${ICONOS.cerrar}</button><div class="panel pz-pregunta"><b id="pz-pregunta">¡Preparados!</b></div><div class="pz-reloj" id="pz-reloj"></div></div>
    <div class="pz-columnas" style="--n:${n}">${M.j.map((p, i) => `<div class="pz-col" style="--c:${COLORES[i]}">
      <div class="pz-nombre"><span>${p.nombre.replace(/[<>&]/g, '')}</span><b id="pz-pts-${i}">0</b></div>
      <div class="pz-estado" id="pz-est-${i}"></div>
      <div class="pz-botones" id="pz-bot-${i}"></div>
    </div>`).join('')}</div>`;
  raiz.onpointerdown = (e) => {
    const b = e.target.closest('[data-pz]');
    if (!b || b.disabled) return;
    e.preventDefault();
    const [a, i, v] = b.dataset.pz.split(':');
    if (a === 'salir') return alSalir && alSalir();
    responder(Number(i), a, v);
  };
  siguienteRonda(M.ficha, 1.2);
  return M;
}
let alSalir = null, alAcabar = null;
export function avisos({ salir, fin }) { alSalir = salir; alAcabar = fin; }

function reloj() { const s = Math.max(0, Math.ceil(M.quedan)); $('#pz-reloj').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

function siguienteRonda(ficha, espera = 0.6) {
  M.pendiente = { t: espera, f: () => {
    if (!M || ficha !== M.ficha) return;
    if (M.quedan <= 0) return acabar();
    Es.quitarTodos(); Et.limpiar();
    let q = M.gen.siguiente(M.cfg, M.tipo);
    if (!q) { M.gen.usados.clear(); q = M.gen.siguiente(M.cfg, M.tipo); }
    const ids = M.j.map((p, i) => {
      const id = `pz${i}`;
      Es.nuevoMonstruo(id, { fijo: new THREE.Vector3(M.x(i) + 0.4, 0, -6), andando: false, alto: 2.4, modelo: Es.E.mundo.tema.monstruos[M.gen.indice % 4] });
      return id;
    });
    const dura = q.tipo === 'multi' ? 14 : 10;
    M.ronda = { q, ids, queda: dura, dura, primero: null, cerrada: false };
    // el número es el mismo para todos: se enseña una vez, enorme, arriba
    $('#pz-pregunta').innerHTML = `<span class="pz-num">${formatear(q.n)}</span><span class="pz-que">${q.tipo === 'multi' ? 'Marca todas las runas' : q.texto}</span>`;
    M.j.forEach((p, i) => {
      p.resp = null; p.marcadas.clear();
      $(`#pz-est-${i}`).textContent = ''; $(`#pz-est-${i}`).className = 'pz-estado';
      const b = $(`#pz-bot-${i}`);
      if (q.tipo === 'multi') b.innerHTML = `<div class="pz-runas">${q.divisores.map((d) => `<button type="button" class="btn-runa r${d}" data-pz="runa:${i}:${d}">${runa(d)}</button>`).join('')}</div><button type="button" class="btn-resp ninguna" data-pz="ninguna:${i}">Ninguna</button><button type="button" class="btn-resp lanzar" data-pz="lanzar:${i}">¡Lanzar!</button>`;
      else b.innerHTML = `<button type="button" class="btn-runa r${q.divisores[0]}" data-pz="si:${i}">${runa(q.divisores[0])}</button><button type="button" class="btn-resp no" data-pz="no:${i}">No</button>`;
      b.className = 'pz-botones ' + q.tipo;
    });
  } };
}

function responder(i, accion, v) {
  const r = M && M.ronda;
  if (!r || r.cerrada || i >= M.n) return;
  const p = M.j[i];
  if (p.resp) return;
  const q = r.q;
  const b = $(`#pz-bot-${i}`);
  if (accion === 'runa') {
    const d = Number(v);
    if (p.marcadas.has(d)) p.marcadas.delete(d); else p.marcadas.add(d);
    b.querySelector(`.btn-runa.r${d}`).classList.toggle('marcada', p.marcadas.has(d));
    sfx.runa(d);
    return;
  }
  let bien;
  if (q.tipo === 'multi') {
    if (accion === 'ninguna') p.marcadas.clear();
    else if (accion === 'lanzar' && !p.marcadas.size) return;
    bien = q.divisores.every((d) => p.marcadas.has(d) === (q.n % d === 0));
  } else {
    if (accion !== 'si' && accion !== 'no') return;
    bien = (accion === 'si') === (q.n % q.divisores[0] === 0);
  }
  p.resp = { bien, t: r.dura - r.queda };
  if (bien && r.primero === null) r.primero = i;
  b.querySelectorAll('button').forEach((x) => { x.disabled = true; });
  $(`#pz-est-${i}`).textContent = '¡Respuesta enviada!';
  sfx.clic();
  if (M.j.every((x) => x.resp)) cerrarRonda();
}
export function teclaPizarra(k) {
  if (!M || !M.ronda) return false;
  for (let i = 0; i < M.n; i++) {
    const j = TECLAS[i].indexOf(k);
    if (j < 0) continue;
    if (M.ronda.q.tipo === 'multi') responder(i, j === 0 ? 'lanzar' : 'ninguna');
    else responder(i, j === 0 ? 'si' : 'no');
    return true;
  }
  return false;
}

function cerrarRonda() {
  const r = M.ronda;
  r.cerrada = true;
  const q = r.q, d = q.tipo === 'multi' ? q.correctas[q.correctas.length - 1] || q.divisores[0] : q.divisores[0];
  M.j.forEach((p, i) => {
    const est = $(`#pz-est-${i}`), id = r.ids[i];
    let delta = 0;
    if (p.resp && p.resp.bien) {
      p.racha++; p.aciertos++;
      delta = 100 + Math.round(100 * Math.max(0, 1 - p.resp.t / r.dura)) + (r.primero === i ? 50 : 0) + Math.min(5, p.racha - 1) * 10;
      est.textContent = (r.primero === i ? '¡Primero! ' : '¡Bien! ') + '+' + delta;
      est.className = 'pz-estado bien';
      M.heroes[i].reproducir(M.heroes[i].acc.lanzar, { unaVez: true, vel: 1.5 });
    } else {
      p.racha = 0;
      delta = p.resp ? -50 : 0;
      est.textContent = p.resp ? '¡Casi! −50' : 'Sin respuesta';
      est.className = 'pz-estado mal';
      M.heroes[i].reproducir(M.heroes[i].acc.golpeado, { unaVez: true });
    }
    p.puntos = Math.max(0, p.puntos + delta);
    $(`#pz-pts-${i}`).textContent = p.puntos;
    const pos = Es.centro(id);
    Et.flotante(pos, q.n % d ? `sobra ${q.n % d}` : 'resto 0', q.n % d ? '' : 'oro');
    Es.partir(id, COLOR[d]);
  });
  if (M.j.some((p) => p.resp && p.resp.bien)) sfx.acierto(q.correctas.length ? q.correctas : [d]); else sfx.fallo();
  const lista = q.tipo === 'multi' ? (q.correctas.length ? q.correctas.map((x) => '÷' + x).join(' ') : 'Ninguna') : `${q.n % d === 0 ? 'Sí' : 'No'}: ${resumen(q.n, d)}`;
  $('#pz-pregunta').innerHTML = `<span class="pz-num">${formatear(q.n)}</span><span class="pz-que">${lista}</span>`;
  const ficha = M.ficha;
  M.pendiente = { t: 2.6, f: () => { if (M && ficha === M.ficha) { M.heroes.forEach((h) => h.reproducir(h.acc.quieto, { fundido: 0.2 })); siguienteRonda(ficha, 0.1); } } };
}

function acabar() {
  M.fin = true; M.ronda = null;
  Es.quitarTodos(); Et.limpiar();
  const orden = M.j.slice().sort((a, b) => b.puntos - a.puntos);
  Es.fiesta(true); sfx.fanfarria();
  M.heroes.forEach((h, i) => { if (i === orden[0].i) h.reproducir(h.acc.celebrar); });
  if (alAcabar) alAcabar(orden.map((p) => ({ nombre: p.nombre, puntos: p.puntos, aciertos: p.aciertos, color: COLORES[p.i] })));
}

export function actualizarGrupo(dt) {
  if (M) {
    for (const h of M.heroes) { h.mixer.update(dt); Es.animarAspecto(h, performance.now() / 1000); }
    if (M.pendiente) { M.pendiente.t -= dt; if (M.pendiente.t <= 0) { const f = M.pendiente.f; M.pendiente = null; f(); } }
    if (!M.fin) {
      const antes = Math.ceil(M.quedan);
      if (M.ronda && !M.ronda.cerrada) {
        M.quedan -= dt; M.ronda.queda -= dt;
        const m = $('#pz-pregunta').parentElement;
        m.style.setProperty('--mecha', Math.max(0, M.ronda.queda / M.ronda.dura));
        if (M.ronda.queda <= 0) cerrarRonda();
      }
      if (Math.ceil(M.quedan) !== antes) reloj();
      if (M.quedan <= 0) { M.pendiente = null; acabar(); }
    }
  }
  if (C && C.contando) {
    const antes = Math.ceil(C.t);
    C.t -= dt;
    if (Math.ceil(C.t) !== antes) { const e = $('#cl-cuenta'); if (e) { e.textContent = C.t > 0 ? Math.ceil(C.t) : '¡Manos arriba!'; sfx.tic(); } }
    if (C.t <= 0) C.contando = false;
  }
}

export function terminarPizarra() {
  if (!M) return;
  M.ficha++;
  for (const h of M.heroes) { h.grupo.removeFromParent(); liberarCopia(h); }
  M = null;
  Es.E.heroe.grupo.visible = true;
  Es.escalaDibujo(1);
  Es.quitarTodos(); Et.limpiar(); Es.fiesta(false);
  $('#p-pizarra').onpointerdown = null;
}

// ====================== CLASE CON LA MANO ======================
// La respuesta con los dedos tiene que ser única: se evitan los números con dos runas distintas (p. ej. 12 o 15);
// si vale el 10 se enseñan los diez dedos (y se recuerda que también valen el 2 y el 5).
const DEDOS = { 0: 'Puño cerrado: ninguna', 2: 'Dos dedos: ÷2', 3: 'Tres dedos: ÷3', 5: 'Cinco dedos: ÷5', 10: 'Diez dedos: ÷10 (y también 2 y 5)' };
export function empezarClase({ divisores, cifras, segundos, equipos }) {
  Es.quitarTodos(); Et.limpiar(); Es.vista('clase');
  C = { divisores, cifras, segundos, r: azar(Date.now() & 0xffffff), usados: new Set(), puntos: Array(equipos).fill(0), t: 0, contando: false, q: null, bolsa: [] };
  nuevoNumero();
}
function opcionDe(n) {
  const c = correctasDe(n, C.divisores);
  if (!c.length) return 0;
  if (c.length === 1) return c[0];
  if (c.includes(10) && !c.includes(3)) return 10;
  return null; // ambiguo
}
export function nuevoNumero() {
  if (!C) return;
  const posibles = [0, ...C.divisores];
  if (!C.bolsa.length) C.bolsa = C.r.mezclar(posibles.flatMap((p) => (p === 0 ? [p] : [p, p])));
  const quiero = C.bolsa.pop();
  let n = null;
  for (let i = 0; i < 20000 && n === null; i++) {
    const k = C.r.entero(2, C.cifras);
    const x = C.r.entero(10 ** (k - 1), 10 ** k - 1);
    const y = quiero ? x - (x % quiero) : x;
    if (y < 10 || C.usados.has(y)) continue;
    if (C.divisores.includes(3) && String(y).split('').reduce((a, b) => a + Number(b), 0) > 27) continue;
    if (opcionDe(y) === quiero) n = y;
  }
  if (n === null) { C.usados.clear(); n = quiero ? quiero * 3 : 11; }
  C.usados.add(n);
  C.q = { n, opcion: quiero };
  C.t = C.segundos; C.contando = true; C.mostrado = false;
  pintarClase();
}
function pintarClase() {
  const raiz = $('#p-clase');
  const { n, opcion } = C.q;
  const opciones = [...C.divisores, 0];
  raiz.innerHTML = `<div class="cl-arriba"><button type="button" class="btn-redondo" data-cl="salir" aria-label="Salir">${ICONOS.cerrar}</button><div class="panel cl-panel"><div class="cl-numero">${formatear(n)}</div><div class="cl-cuenta" id="cl-cuenta">${C.contando ? Math.ceil(C.t) : C.mostrado ? DEDOS[opcion] : '¡Manos arriba!'}</div></div></div>
    <div class="cl-abajo">
      <div class="cl-leyenda">${opciones.map((d) => `<div class="cl-op ${C.mostrado ? (d === opcion || (opcion === 10 && (d === 2 || d === 5)) ? 'bien' : 'apagada') : ''}">${d ? runa(d) : '<b class="puno">✕</b>'}<span>${d === 0 ? 'Puño' : d === 10 ? '10 dedos' : d + ' dedos'}</span></div>`).join('')}</div>
      ${C.puntos.length ? `<div class="cl-equipos">${C.puntos.map((p, i) => `<div class="cl-eq" style="--c:${COLORES[i]}"><button type="button" data-cl="menos:${i}">−</button><b>Equipo ${i + 1}: ${p}</b><button type="button" data-cl="mas:${i}">+</button></div>`).join('')}</div>` : ''}
      <div class="fila-botones">
        <button type="button" class="btn btn-oro" data-cl="mostrar" ${C.mostrado ? 'disabled' : ''}>Mostrar</button>
        <button type="button" class="btn btn-azul" data-cl="porque" ${C.mostrado ? '' : 'disabled'}>¿Por qué?</button>
        <button type="button" class="btn btn-verde" data-cl="siguiente">Siguiente</button>
      </div>
    </div>`;
  raiz.onclick = async (e) => {
    const b = e.target.closest('[data-cl]');
    if (!b || b.disabled || !C) return;
    const [a, i] = b.dataset.cl.split(':');
    sfx.clic();
    if (a === 'salir') return alSalir && alSalir();
    if (a === 'siguiente') return nuevoNumero();
    if (a === 'mas') { C.puntos[i]++; sfx.moneda(); return pintarClase(); }
    if (a === 'menos') { C.puntos[i] = Math.max(0, C.puntos[i] - 1); return pintarClase(); }
    if (a === 'mostrar' || a === 'porque') {
      C.mostrado = true; C.contando = false;
      pintarClase();
      const d = opcion || C.r.de(C.divisores);
      sfx.acierto(opcion ? [opcion] : [2]);
      const beats = guionCriterio(C.q.n, d);
      if (opcion === 10) beats.push({ anim: 'runas', n: C.q.n, d: 10, runas: correctasDe(C.q.n, C.divisores), cap: 'Y todo número divisible por 10 también lo es por 2 y por 5.', voz: 'Y todo número divisible por diez también lo es por dos y por cinco.' });
      if (!opcion) for (const k of C.divisores.filter((x) => x !== d)) beats.push({ anim: k === 3 ? 'caldero' : 'lupa', n: C.q.n, d: k, cap: `Con el ${k} tampoco: ${resumen(C.q.n, k)}.`, voz: `Con el ${k} tampoco.` });
      await Ex.explicar({ titulo: opcion ? `${NOMBRE_RUNA[d]}: ${formatear(C.q.n)}` : `${formatear(C.q.n)}: ninguna`, d, beats }, { animada: true, voz: true, boton: 'Cerrar' });
    }
  };
}
export function terminarClase() { C = null; $('#p-clase').onclick = null; Es.ocultarGuardian(); }
export const enClase = () => !!C;
export const enPizarra = () => !!M;
export { DIVISORES };
