// Resto Cero · Modos de grupo: «Pizarra» (2-4 jugadores a la vez) y «Clase con la mano» (sin dispositivos).
import * as Es from './escena.js?v=1.2.4';
import * as Et from './etiquetas.js?v=1.2.4';
import * as Ex from './explicaciones.js?v=1.2.4';
import { sfx } from './audio.js?v=1.2.4';
import { Generador, configLibre, correctasDe, formatear, DIVISORES, azar } from './preguntas.js?v=1.2.4';
import { guionCriterio, resumen } from './guiones.js?v=1.2.4';
import { runa, COLOR, ICONOS } from './iconos.js?v=1.2.4';
import { THREE, liberarCopia } from './modelos.js?v=1.2.4';

const $ = (s) => document.querySelector(s);
const COLORES = ['#e5484d', '#2f7de1', '#1e9e55', '#e5a50a'];
let M = null, C = null;

// ====================== PIZARRA ======================
// Cada jugador tiene su propia pregunta y avanza a su ritmo: quien va más rápido (y acierta) hace más puntos.
// La serie de números es la misma para todos (la pregunta k es igual para cada jugador), así es justo.
export const pizarraPosible = () => innerWidth >= 1000 && innerWidth / innerHeight >= 1.3;
const TECLAS = [['a', 's'], ['f', 'g'], ['j', 'k'], ['arrowleft', 'arrowright']];
const limpio = (t) => String(t).replace(/[<>&]/g, '');
// Nombre corto para los botones de ataque: «Jugador 2» → «J2»; si no, la primera palabra.
const corto = (nom) => { const n = limpio(nom).trim(); const m = n.match(/^jugador\s*(\d)$/i); return m ? `J${m[1]}` : n.split(/\s+/)[0].slice(0, 7); };

export function empezarPizarra({ nombres, minutos, tipo, divisores }) {
  terminarPizarra(); // por si venía de otra partida
  const n = nombres.length;
  Es.quitarTodos(); Et.limpiar();
  Es.escalaDibujo(0.6); // menos resolución para que vaya fluido con cuatro jugadores
  Es.E.heroe.grupo.visible = false;
  const heroes = nombres.map((nom, i) => {
    const h = Es.crearHeroe({ color: COLORES[i], gorro: 'sin', colorGorro: COLORES[i] });
    Es.E.escena.add(h.grupo);
    return h;
  });
  Es.E.heroesExtra = heroes;
  const cfg = configLibre({ divisores, cifrasMin: 2, cifrasMax: 4, tipos: [tipo], trampas: 2 });
  M = {
    n, cfg, tipo, heroes, gen: new Generador(), serie: [], sitios: [], quedan: minutos * 60, empieza: 1.2, fin: false, ganador: -1, tPose: 0,
    j: nombres.map((nom, i) => ({ nombre: nom, puntos: 0, racha: 0, aciertos: 0, fallos: 0, i, k: -1, q: null, mon: null, queda: 0, dura: 1, espera: 0, estado: 'listo', marcadas: new Set(), carga: 0, ataques: 0, congelado: 0, por: '' })),
  };
  const botones = (i) => (tipo === 'multi'
    ? `<div class="pz-runas">${cfg.divisores.map((d) => `<button type="button" class="btn-runa r${d}" data-pz="runa:${i}:${d}" disabled>${runa(d)}</button>`).join('')}</div><button type="button" class="btn-resp ninguna" data-pz="ninguna:${i}" disabled>Ninguna</button><button type="button" class="btn-resp lanzar" data-pz="lanzar:${i}" disabled>¡Lanzar!</button>`
    : `<button type="button" class="btn-runa r${cfg.divisores[0]}" data-pz="si:${i}" disabled>${runa(cfg.divisores[0])}</button><button type="button" class="btn-resp no" data-pz="no:${i}" disabled>No</button>`);
  // Cada 3 aciertos, un ataque: se elige a qué rival (el botón lleva su color y su nombre).
  const ataque = (i) => `<div class="pz-ataque" id="pz-ata-${i}"><span class="pz-carga" title="Cada 3 aciertos, un ataque">${ICONOS.rayo}<i></i><i></i><i></i><b></b></span>${nombres.map((nom, j) => (j === i ? '' : `<button type="button" class="pz-obj" style="--o:${COLORES[j]}" data-pz="atacar:${i}:${j}" disabled aria-label="Atacar a ${limpio(nom)}">${corto(nom)}</button>`)).join('')}</div>`;
  const raiz = $('#p-pizarra');
  raiz.innerHTML = `<div class="pz-arriba"><button type="button" class="btn-redondo" data-pz="salir" aria-label="Salir">${ICONOS.cerrar}</button><div class="pz-reloj" id="pz-reloj"></div></div>
    <div class="pz-columnas" style="--n:${n}">${M.j.map((p, i) => `<div class="pz-col" style="--c:${COLORES[i]}">
      <div class="pz-cab"><span>${limpio(p.nombre)}</span><b id="pz-pts-${i}">0</b></div>
      <div class="pz-preg" id="pz-preg-${i}"><b class="pz-num" id="pz-num-${i}">&nbsp;</b><span class="pz-celda"><span class="pz-que" id="pz-que-${i}">¡Preparados!</span><span class="pz-estado" id="pz-est-${i}"></span></span><i class="pz-mecha"></i></div>
      <div class="pz-botones ${tipo}" id="pz-bot-${i}">${botones(i)}</div>
      ${ataque(i)}
      <div class="pz-hielo" id="pz-hielo-${i}"></div>
    </div>`).join('')}</div>`;
  raiz.onpointerdown = (e) => {
    const b = e.target.closest('[data-pz]');
    if (!b || b.disabled) return;
    e.preventDefault();
    const [a, i, v] = b.dataset.pz.split(':');
    if (a === 'salir') return alSalir && alSalir();
    if (a === 'atacar') return atacar(Number(i), Number(v));
    responder(Number(i), a, v);
  };
  reloj();
  Es.margenes($('#p-pizarra .pz-arriba').getBoundingClientRect().bottom, innerHeight - $('#p-pizarra .pz-columnas').getBoundingClientRect().top);
  Es.vista('pizarra', true);
  recolocarPizarra();
  return M;
}
let alSalir = null, alAcabar = null;
export function avisos({ salir, fin }) { alSalir = salir; alAcabar = fin; }

function reloj() { const s = Math.max(0, Math.ceil(M.quedan)); $('#pz-reloj').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

// Cada jugador, de pie justo encima de su tarjeta, y su Restito al fondo, también en su columna.
// La escala se calcula para que se vean enteros entre la barra de arriba y las tarjetas.
const ALTO_HEROE = 3.9; // de los pies a la punta del sombrero (medido), a escala 1
export function recolocarPizarra() {
  if (!M || M.fin) return;
  const arriba = $('#p-pizarra .pz-arriba').getBoundingClientRect().bottom;
  [...document.querySelectorAll('#p-pizarra .pz-col')].forEach((c, i) => {
    const r = c.getBoundingClientRect(), libre = r.top - arriba;
    const pie = Es.sueloEn(r.left + r.width * 0.42, r.top - libre * 0.06);
    const fondo = Es.sueloEn(r.left + r.width * 0.62, r.top - libre * 0.46);
    const alto = (v, a) => { const p = Es.enPantallaObjetivo(v), q = Es.enPantallaObjetivo(v.clone().setY(a)); return { pie: p.y, px: p.y - q.y }; };
    const h = M.heroes[i];
    // el mago ocupa algo más de la mitad del hueco; su Restito, al fondo, se ve grande por encima de él
    const mh = alto(pie, ALTO_HEROE);
    h.grupo.position.copy(pie);
    h.grupo.scale.setScalar(Math.min(1, (libre * 0.62) / mh.px));
    h.grupo.rotation.y = Math.atan2(fondo.x - pie.x, fondo.z - pie.z);
    const mm = alto(fondo, 1);
    const altoMon = Math.max(1.2, Math.min(3.2, (libre * 0.4) / mm.px));
    M.sitios[i] = { pie, fondo, altoMon };
    const m = Es.actor(M.j[i].mon);
    if (m) { m.fijo = fondo.clone(); m.mira = pie.clone(); }
  });
}

function preguntaDe(k) {
  while (M.serie.length <= k) {
    let q = M.gen.siguiente(M.cfg, M.tipo);
    if (!q) { M.gen.usados.clear(); q = M.gen.siguiente(M.cfg, M.tipo); }
    M.serie.push(q);
  }
  return M.serie[k];
}

function nueva(p) {
  const i = p.i, q = (p.q = preguntaDe(++p.k)), s = M.sitios[i];
  p.dura = q.tipo === 'multi' ? 14 : 10; p.queda = p.dura; p.estado = 'jugando'; p.marcadas.clear();
  p.mon = `pz${i}-${p.k}`;
  const lista = Es.E.mundo.tema.monstruos;
  Es.nuevoMonstruo(p.mon, { fijo: s.fondo.clone(), mira: s.pie.clone(), andando: false, alto: s.altoMon, modelo: lista[(p.k + i) % lista.length] });
  $(`#pz-num-${i}`).textContent = formatear(q.n);
  $(`#pz-que-${i}`).textContent = q.tipo === 'multi' ? 'Marca todas las runas' : q.texto;
  $(`#pz-preg-${i}`).classList.remove('resuelta', 'bien', 'mal');
  const b = $(`#pz-bot-${i}`);
  if (q.tipo !== 'multi') { const r = b.querySelector('[data-pz^="si"]'); r.className = `btn-runa r${q.divisores[0]}`; r.innerHTML = runa(q.divisores[0]); }
  b.querySelectorAll('button').forEach((x) => { x.disabled = p.congelado > 0; x.classList.remove('marcada'); });
  pintarAtaques();
}

function responder(i, accion, v) {
  const p = M && M.j[i];
  if (!p || p.estado !== 'jugando' || p.congelado > 0) return;
  const q = p.q;
  if (accion === 'runa') {
    const d = Number(v);
    if (p.marcadas.has(d)) p.marcadas.delete(d); else p.marcadas.add(d);
    $(`#pz-bot-${i}`).querySelector(`.btn-runa.r${d}`).classList.toggle('marcada', p.marcadas.has(d));
    sfx.runa(d);
    return;
  }
  let bien;
  if (q.tipo === 'multi') {
    if (accion === 'ninguna') p.marcadas.clear();
    else if (accion !== 'lanzar' || !p.marcadas.size) return;
    bien = q.divisores.every((d) => p.marcadas.has(d) === (q.n % d === 0));
  } else {
    if (accion !== 'si' && accion !== 'no') return;
    bien = (accion === 'si') === (q.n % q.divisores[0] === 0);
  }
  resolver(p, bien ? 'bien' : 'mal');
}
export function teclaPizarra(k) {
  if (!M || M.fin) return false;
  for (let i = 0; i < M.n; i++) {
    const j = TECLAS[i].indexOf(k);
    if (j < 0) continue;
    if (M.tipo === 'multi') responder(i, j === 0 ? 'lanzar' : 'ninguna');
    else responder(i, j === 0 ? 'si' : 'no');
    return true;
  }
  return false;
}

// Acierto: puntos (más cuanto más rápido) y a la siguiente casi sin esperar.
// Fallo o tiempo: se ve la respuesta buena un momento antes de seguir.
function resolver(p, como) {
  const q = p.q, i = p.i, h = M.heroes[i];
  const d = q.tipo === 'multi' ? q.correctas[q.correctas.length - 1] || q.divisores[0] : q.divisores[0];
  p.estado = 'espera';
  let delta, texto;
  if (como === 'bien') {
    p.racha++; p.aciertos++;
    if (++p.carga >= 3) { p.carga = 0; p.ataques = Math.min(3, p.ataques + 1); sfx.moneda(); } // cada 3 aciertos, un ataque
    delta = 100 + Math.round(100 * Math.max(0, 1 - (p.dura - p.queda) / p.dura)) + Math.min(5, p.racha - 1) * 10;
    texto = `¡Bien! +${delta}`;
    h.reproducir(h.acc.lanzar, { unaVez: true, vel: 1.6 });
    sfx.acierto(q.tipo === 'multi' && q.correctas.length ? q.correctas : [d]);
  } else {
    p.racha = 0; p.fallos++;
    delta = como === 'mal' ? -50 : 0;
    const era = q.tipo === 'multi' ? (q.correctas.length ? q.correctas.map((x) => '÷' + x).join(' ') : 'Ninguna') : q.n % d === 0 ? 'Sí' : 'No';
    texto = `${como === 'mal' ? '−50' : '¡Tiempo!'} · Era: ${era}`;
    h.reproducir(h.acc.golpeado, { unaVez: true });
    sfx.fallo();
  }
  p.puntos = Math.max(0, p.puntos + delta);
  p.espera = como === 'bien' ? 0.7 : 1.9;
  $(`#pz-pts-${i}`).textContent = p.puntos;
  $(`#pz-est-${i}`).textContent = texto;
  $(`#pz-preg-${i}`).classList.add('resuelta', como === 'bien' ? 'bien' : 'mal');
  $(`#pz-bot-${i}`).querySelectorAll('button').forEach((x) => { x.disabled = true; });
  Es.partir(p.mon, COLOR[d], true);
  pintarAtaques();
}

// ---- ataques entre jugadores: cada 3 aciertos se gana uno; congela 3 s al rival elegido ----
const SEG_HIELO = 3;
function pintarAtaques() {
  if (!M) return;
  const vivo = !M.fin && M.empieza <= 0;
  for (const p of M.j) {
    const f = $(`#pz-ata-${p.i}`);
    if (!f) continue;
    f.classList.toggle('lista', p.ataques > 0);
    f.querySelectorAll('.pz-carga i').forEach((x, k) => x.classList.toggle('on', k < p.carga));
    f.querySelector('.pz-carga b').textContent = p.ataques ? `×${p.ataques}` : '';
    f.querySelectorAll('.pz-obj').forEach((b) => { b.disabled = !(vivo && p.ataques > 0 && M.j[Number(b.dataset.pz.split(':')[2])].congelado <= 0); });
  }
}
function atacar(i, j) {
  if (!M || M.fin || M.empieza > 0 || i === j) return;
  const a = M.j[i], b = M.j[j];
  if (!a || !b || a.ataques <= 0 || b.congelado > 0) return;
  a.ataques--;
  pintarAtaques();
  const ha = M.heroes[i], hb = M.heroes[j], sa = ha.grupo.scale.x, sb = hb.grupo.scale.x;
  ha.reproducir(ha.acc.lanzar, { unaVez: true, vel: 1.5 });
  sfx.lanzar();
  Es.lanzarRuna([2, 3, 5, 10][i], () => hb.grupo.position.clone().setY(1.5 * sb), () => {
    if (!M || M.fin) return;
    b.congelado = SEG_HIELO; b.por = a.nombre;
    $(`#pz-hielo-${j}`).innerHTML = `${ICONOS.hielo}<b>¡Congelado!</b><small>por ${limpio(a.nombre).slice(0, 12)}</small>`;
    $(`#pz-hielo-${j}`).parentElement.classList.add('helada');
    $(`#pz-bot-${j}`).querySelectorAll('button').forEach((x) => { x.disabled = true; });
    hb.reproducir(hb.acc.golpeado, { unaVez: true });
    Es.emitir(hb.grupo.position.clone().setY(1.6 * sb), 26, ['#bfe8ff', '#ffffff', '#7fc4ff'], { vel: 4, grav: 2 });
    sfx.golpe();
    pintarAtaques();
  }, 0.45, ha.grupo.position.clone().setY(1.7 * sa));
}
function descongelar(p) {
  p.congelado = 0;
  $(`#pz-hielo-${p.i}`).parentElement.classList.remove('helada');
  if (p.estado === 'jugando') $(`#pz-bot-${p.i}`).querySelectorAll('button').forEach((x) => { x.disabled = false; });
  pintarAtaques();
}

// Final: la cámara va al ganador, que levanta la varita; los demás caen.
function acabar() {
  M.fin = true;
  M.j.forEach((p) => { p.congelado = 0; $(`#pz-hielo-${p.i}`).parentElement.classList.remove('helada'); });
  pintarAtaques();
  Es.quitarTodos(); Et.limpiar();
  M.j.forEach((p) => { $(`#pz-bot-${p.i}`).querySelectorAll('button').forEach((x) => { x.disabled = true; }); });
  const orden = M.j.slice().sort((a, b) => b.puntos - a.puntos || b.aciertos - a.aciertos || a.fallos - b.fallos);
  M.ganador = orden[0].i; M.tPose = 0;
  M.heroes.forEach((h, i) => {
    if (i === M.ganador) h.reproducir(h.acc.quieto, { fundido: 0.25 });
    else { h.grupo.rotation.y = 0; h.reproducir(h.acc.caer, { unaVez: true }); } // de cara a la cámara: caen hacia atrás, lejos de ella
  });
  Es.E.foco = M.heroes[M.ganador].grupo.position.clone(); Es.E.focoEscala = M.heroes[M.ganador].grupo.scale.x;
  Es.vista('ganador');
  Es.fiesta(true); sfx.fanfarria();
  if (alAcabar) alAcabar(orden.map((p) => ({ nombre: p.nombre, puntos: p.puntos, aciertos: p.aciertos, color: COLORES[p.i] })));
}

export function actualizarGrupo(dt) {
  if (M) {
    M.heroes.forEach((h, i) => {
      h.mixer.update(dt);
      Es.animarAspecto(h, performance.now() / 1000);
      if (i === M.ganador) {
        // se vuelve hacia la cámara y levanta la varita
        M.tPose += dt;
        const r = h.grupo.rotation;
        r.y += Math.atan2(Math.sin(-r.y), Math.cos(-r.y)) * (1 - Math.exp(-dt * 5));
        Es.poseVictoria(h, Math.min(1, M.tPose / 0.6));
      }
    });
    if (!M.fin) {
      if (M.empieza > 0) {
        M.empieza -= dt;
        if (M.empieza <= 0) M.j.forEach(nueva);
      } else {
        const antes = Math.ceil(M.quedan);
        M.quedan -= dt;
        if (Math.ceil(M.quedan) !== antes) reloj();
        for (const p of M.j) {
          if (p.congelado > 0 && (p.congelado -= dt) <= 0) descongelar(p);
          if (p.estado === 'jugando') {
            p.queda -= dt;
            $(`#pz-preg-${p.i}`).style.setProperty('--mecha', Math.max(0, p.queda / p.dura).toFixed(3));
            if (p.queda <= 0) resolver(p, 'tiempo');
          } else if (p.estado === 'espera') {
            p.espera -= dt;
            if (p.espera <= 0) { M.heroes[p.i].reproducir(M.heroes[p.i].acc.quieto, { fundido: 0.2 }); nueva(p); }
          }
        }
        if (M.quedan <= 0) acabar();
      }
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
  for (const h of M.heroes) { h.grupo.removeFromParent(); liberarCopia(h); }
  M = null;
  Es.E.heroesExtra = null; Es.E.foco = null;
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
      await Ex.explicar({ titulo: opcion ? `Criterio del ${d}: ${formatear(C.q.n)}` : `${formatear(C.q.n)}: ninguna`, d, beats }, { animada: true, voz: true, boton: 'Cerrar' });
    }
  };
}
export function terminarClase() { C = null; $('#p-clase').onclick = null; }
export const enClase = () => !!C;
export const enPizarra = () => !!M;
export const pizarra = () => M; // para las pruebas
export { DIVISORES };
