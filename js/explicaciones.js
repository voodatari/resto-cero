// Resto Cero · Reproductor de explicaciones. El Guardián de la runa aparece en la escena y la demostración se hace con
// HTML (cifras, lupa, caldero, trozos). La versión de solo texto usa exactamente los mismos textos (guiones.js).
import { formatear, sumaCifras, TABLA_3 } from './preguntas.js?v=1.1.0';
import { NOMBRE_RUNA, REGLAS } from './guiones.js?v=1.1.0';
import { cifrasHtml } from './etiquetas.js?v=1.1.0';
import { runa, ICONOS, COLOR } from './iconos.js?v=1.1.0';
import * as Es from './escena.js?v=1.1.0';
import { sfx, atenuar } from './audio.js?v=1.1.0';
import { sinScroll } from './ajuste.js?v=1.1.0';

const $ = (s) => document.querySelector(s);
let S = null; // sesión abierta

function vozLista() { return window.Voz && window.Voz.estado() === 'lista'; }
export function preparar(guion) {
  if (!window.Voz || !guion) return;
  for (const b of guion.beats) window.Voz.precargar(b.voz);
}

const numeroHtml = (n) => `<div class="ex-num" data-n="${n}">${cifrasHtml(formatear(n))}</div>`;
function caldero(n) {
  return `<div class="ex-caldero"><div class="ex-sumandos">${[...String(n)].map((c) => `<i>${c}</i>`).join('<em>+</em>')}<em>=</em><b class="ex-total">${sumaCifras(n)}</b></div>
  <svg viewBox="0 0 120 80" class="ex-olla" aria-hidden="true"><g class="burbujas"><circle cx="42" cy="18" r="7"/><circle cx="62" cy="10" r="9"/><circle cx="80" cy="20" r="6"/></g><path d="M14 26h92v8h-6c4 6 6 12 6 18 0 17-21 26-46 26S14 69 14 52c0-6 2-12 6-18h-6z"/></svg></div>`;
}
function tabla(s) {
  return `<div class="ex-tabla">${TABLA_3.map((v) => `<i class="${v === s ? 'esta' : ''}">${v}</i>`).join('')}</div>`;
}
function trozos(n, d) {
  const q = Math.floor(n / d), r = n % d, largo = formatear(q).length;
  return `<div class="ex-trozos d${d} ${largo > 3 ? 'largo' : ''}">${Array.from({ length: d }, (_, i) => `<i style="--i:${i}">${formatear(q)}</i>`).join('')}${r ? `<b class="ex-resto">sobra ${r}</b>` : '<b class="ex-cero">resto 0</b>'}</div>`;
}
function runasHtml(lista) {
  return `<div class="ex-runas">${lista.length ? lista.map((d, i) => `<span style="--i:${i}">${runa(d)}</span>`).join('') : '<span class="ninguna">Ninguna</span>'}</div>`;
}

// Dibuja el estado de un paso. `rapido` = sin animación (saltos y repetición).
function pintar(b, rapido) {
  const zona = S.zona;
  zona.className = 'ex-escena anim-' + b.anim + (rapido ? ' rapido' : '');
  const n = b.n, d = b.d;
  let abajo = '';
  if (b.anim === 'caldero') abajo = caldero(n);
  else if (b.anim === 'tabla3') abajo = tabla(b.suma);
  else if (b.anim === 'trozos') abajo = trozos(n, d);
  else if (b.anim === 'relacion') abajo = `<div class="ex-relacion">${runa(b.runas[0])}<em>${b.error === 'R10-olvida-2-5' ? '➜' : '+'}</em>${runa(b.runas[1])}<em>${b.error === 'R10-olvida-2-5' ? 'y' : '➜'}</em>${runa(b.runas[2])}</div>`;
  else if (b.anim === 'runas') abajo = runasHtml(b.runas);
  zona.innerHTML = numeroHtml(n) + `<div class="ex-abajo">${abajo}</div>`;
  const celdas = [...zona.querySelectorAll('.ex-num .c')], u = celdas[celdas.length - 1];
  const si = n % d === 0;
  if (b.anim === 'lupa') {
    u.classList.add('mira', si ? 'bien' : 'mal');
    u.insertAdjacentHTML('beforeend', `<i class="lupa-grande">${ICONOS.lupa}</i>`);
    if (!rapido) sfx.lupa();
  } else if (b.anim === 'veredicto') {
    zona.querySelector('.ex-num').classList.add(si ? 'bien' : 'mal');
    zona.querySelector('.ex-abajo').innerHTML = `<div class="ex-veredicto ${si ? 'bien' : 'mal'}">${runa(d)}<span>${si ? 'Divisible' : 'No divisible'}</span></div>`;
  } else if (b.anim === 'caldero') {
    const items = [...zona.querySelectorAll('.ex-sumandos i')], total = zona.querySelector('.ex-total'), olla = zona.querySelector('.ex-caldero');
    celdas.forEach((c) => c.classList.add('mira'));
    const bien = TABLA_3.includes(sumaCifras(n));
    if (rapido) { olla.classList.add(bien ? 'verde' : 'humo', 'lleno'); }
    else {
      total.textContent = '0';
      let s = 0;
      items.forEach((it, i) => {
        it.style.opacity = '0';
        S.temp.push(setTimeout(() => { it.style.opacity = ''; it.classList.add('cae'); celdas[i].classList.add('salta'); s += Number(it.textContent); total.textContent = s; sfx.burbuja(s); }, 250 + i * 520));
      });
      S.temp.push(setTimeout(() => { olla.classList.add(bien ? 'verde' : 'humo', 'lleno'); if (bien) sfx.hervor(); else sfx.humo(); }, 350 + items.length * 520));
    }
  } else if (b.anim === 'aviso') {
    // el aviso del error señala la cifra que ha despistado
    const e = b.error;
    if (e === 'T5-contiene-5' || e === 'T10-contiene-0') { celdas.slice(0, -1).forEach((c) => { if (c.textContent === (e[1] === '5' ? '5' : '0')) c.classList.add('mal'); }); u.classList.add('mira'); }
    else if (e === 'T2-empieza-par') { celdas[0].classList.add('mal'); u.classList.add('mira'); }
    else if (e === 'T2-cifra-par') { celdas.slice(0, -1).forEach((c) => { if (Number(c.textContent) % 2 === 0) c.classList.add('mal'); }); u.classList.add('mira'); }
    else if (e === 'T3-acaba-369' || e === 'T3-no-acaba-369') { u.classList.add('mal'); }
    else if (e === 'T10-acaba-5') u.classList.add('mal');
  } else if (b.anim === 'relacion' || b.anim === 'runas' || b.anim === 'numero') u.classList.add('mira');
  if (S.guardianD !== d && b.anim !== 'runas') { S.guardianD = d; Es.mostrarGuardian(d); S.nombre.innerHTML = `${runa(d, { texto: false })} ${NOMBRE_RUNA[d]}`; S.regla.textContent = REGLAS[d]; }
  // los números largos se encogen para caber
  const num = zona.querySelector('.ex-num');
  num.style.fontSize = '';
  const ancho = zona.clientWidth * 0.94;
  if (num.scrollWidth > ancho) num.style.fontSize = `${(parseFloat(getComputedStyle(num).fontSize) * ancho) / num.scrollWidth}px`;
}

function limpiarTemporizadores() { S.temp.forEach(clearTimeout); S.temp.length = 0; }

async function reproducir(i, rapido = false) {
  const mi = ++S.ficha;
  limpiarTemporizadores();
  if (window.Voz) window.Voz.parar();
  S.i = i;
  const b = S.beats[i];
  S.caja.querySelectorAll('.ex-puntos i').forEach((p, k) => p.classList.toggle('activo', k === i));
  S.caps.forEach((c, k) => c.classList.toggle('activo', k === i));
  pintar(b, rapido);
  S.caja.querySelector('[data-a="atras"]').disabled = i === 0;
  S.caja.querySelector('[data-a="adelante"]').disabled = i === S.beats.length - 1;
  if (S.pausado) return;
  const minimo = b.anim === 'caldero' && !rapido ? 900 + String(b.n).length * 520 : b.anim === 'trozos' ? 1900 : 1300;
  const t0 = performance.now();
  let hablo = false;
  if (S.voz && vozLista()) hablo = await window.Voz.decir(b.voz);
  if (!S || mi !== S.ficha || S.pausado) return;
  const lectura = hablo ? 500 : 900 + b.voz.length * 52;
  const falta = Math.max(hablo ? 450 : lectura, minimo - (performance.now() - t0));
  S.temp.push(setTimeout(() => {
    if (!S || mi !== S.ficha || S.pausado) return;
    if (S.auto && S.i < S.beats.length - 1) reproducir(S.i + 1);
    else { S.caja.classList.add('terminada'); }
  }, falta));
}

function accion(a) {
  if (!S) return;
  sfx.clic();
  if (a === 'listo') return cerrar();
  if (a === 'pausa') {
    S.pausado = !S.pausado;
    const b = S.caja.querySelector('[data-a="pausa"]');
    b.innerHTML = (S.pausado ? ICONOS.seguir : ICONOS.pausa) + `<span>${S.pausado ? 'Seguir' : 'Pausa'}</span>`;
    if (S.pausado) { S.ficha++; limpiarTemporizadores(); if (window.Voz) window.Voz.parar(); }
    else reproducir(S.i);
    return;
  }
  S.auto = a === 'repetir' ? S.auto : false;
  if (S.pausado) accion('pausa');
  if (a === 'atras' && S.i > 0) reproducir(S.i - 1, true);
  else if (a === 'adelante' && S.i < S.beats.length - 1) reproducir(S.i + 1);
  else if (a === 'repetir') { S.auto = true; reproducir(0); }
}

export function tecla(e) {
  if (!S) return false;
  if (e.key === 'ArrowLeft') accion(S.animada ? 'atras' : '');
  else if (e.key === 'ArrowRight') accion(S.animada ? 'adelante' : '');
  else if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') accion('listo');
  else if (e.key.toLowerCase() === 'p' && S.animada) accion('pausa');
  e.preventDefault();
  return true;
}
export const abierta = () => !!S;

export function cerrar() {
  if (!S) return;
  const s = S;
  s.ficha++;
  limpiarTemporizadores();
  S = null;
  if (window.Voz) window.Voz.parar();
  atenuar(false);
  Es.ocultarGuardian();
  $('#explica').classList.remove('activa');
  document.body.classList.remove('explicando');
  s.ok();
}

// guion = { titulo, beats, d }. opciones: { animada (con voz), voz, etiqueta del botón }
export function explicar(guion, { animada = true, voz = true, boton = '¡Entendido!' } = {}) {
  cerrar();
  return new Promise((ok) => {
    const capa = $('#explica');
    const pasos = guion.beats;
    capa.innerHTML = `<div class="ex-caja ajustar ${animada ? 'animada' : 'texto'}">
      <div class="ex-cabeza"><span class="ex-guardian"></span><h2>${guion.titulo}</h2></div>
      ${animada ? `<div class="ex-escena"></div>
        <div class="ex-caps">${pasos.map((b) => `<p>${b.cap}</p>`).join('')}</div>
        <div class="ex-puntos">${pasos.map(() => '<i></i>').join('')}</div>
        <div class="ex-nav">
          <button type="button" data-a="atras">${ICONOS.atras}<span>Atrás</span></button>
          <button type="button" data-a="pausa">${ICONOS.pausa}<span>Pausa</span></button>
          <button type="button" data-a="repetir">${ICONOS.repetir}<span>Repetir</span></button>
          <button type="button" data-a="adelante">${ICONOS.adelante}<span>Adelante</span></button>
        </div>`
      : `<div class="ex-lista">${pasos.map((b) => `<p>${b.cap}</p>`).join('')}</div>`}
      <p class="ex-regla"></p>
      <button type="button" class="btn btn-oro ex-listo" data-a="listo">${boton}</button>
    </div>`;
    const caja = capa.firstElementChild;
    S = { ok, beats: pasos, i: 0, ficha: 0, temp: [], pausado: false, auto: true, voz, animada, caja, zona: caja.querySelector('.ex-escena'), caps: [...caja.querySelectorAll('.ex-caps p')], nombre: caja.querySelector('.ex-guardian'), regla: caja.querySelector('.ex-regla'), guardianD: null };
    caja.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => accion(b.dataset.a)));
    capa.classList.add('activa');
    document.body.classList.add('explicando');
    atenuar(true);
    // La regla del libro se pone antes de ajustar, para que el tamaño ya cuente con ella.
    const d = guion.d || pasos[0].d;
    S.regla.textContent = REGLAS[d];
    S.nombre.innerHTML = `${runa(d, { texto: false })} ${NOMBRE_RUNA[d]}`;
    caja.style.setProperty('--runa', COLOR[d]);
    sinScroll(caja);
    if (animada) reproducir(0);
    else {
      Es.mostrarGuardian(d);
      if (voz && vozLista()) window.Voz.decir(pasos.map((b) => b.voz));
    }
  });
}
