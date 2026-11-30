// Resto Cero · Textos sobre los Restitos. Son HTML (no sprites 3D): nítidos, del mismo tamaño siempre y colocados
// una vez por fotograma, después de dibujar, con la cámara de ese fotograma. Cada cifra es un elemento propio.
import * as Es from './escena.js?v=1.1.0';
import { sfx } from './audio.js?v=1.1.0';
import { formatear, sumaCifras, TABLA_3 } from './preguntas.js?v=1.1.0';
import { runa } from './iconos.js?v=1.1.0';

const cont = () => document.getElementById('etiquetas');
const mapa = new Map();
let limiteSup = 0, limiteInf = innerHeight, tLim = 0;

export function cifrasHtml(texto) {
  // texto ya formateado: «12.405» o «3_5»
  let i = 0;
  return [...texto].map((c) => {
    if (c === '.') return '<span class="punto">.</span>';
    if (c === '_') return `<span class="c hueco" data-i="${i++}">?</span>`;
    return `<span class="c" data-i="${i++}">${c}</span>`;
  }).join('');
}

// datos: { n } o { patron } o { texto }, objetivo, oculto, clase, pecho (jefe), orden
export function poner(id, datos) {
  let o = mapa.get(id);
  if (!o) {
    const el = document.createElement('div');
    el.className = 'etq';
    el.innerHTML = '<div class="etq-num"></div><div class="etq-extra"></div>';
    el.style.opacity = '0';
    cont().appendChild(el);
    o = { el, num: el.firstChild, extra: el.lastChild, w: 0, h: 0, x: 0, y: 0, listo: false, datos: {} };
    el.addEventListener('pointerdown', (e) => { if (o.alTocar) { e.preventDefault(); o.alTocar(e); } });
    mapa.set(id, o);
  }
  Object.assign(o.datos, datos);
  const d = o.datos;
  if (datos.n !== undefined || datos.patron !== undefined || datos.texto !== undefined) {
    const t = d.texto !== undefined && datos.texto !== undefined ? null : datos.patron !== undefined ? datos.patron : formatear(d.n);
    if (t === null) o.num.innerHTML = datos.texto;
    else { o.num.innerHTML = cifrasHtml(t); o.el.style.setProperty('--cifras', t.length); }
    o.extra.innerHTML = '';
  }
  o.el.classList.toggle('objetivo', !!d.objetivo);
  o.el.classList.toggle('oculto-num', !!d.oculto);
  o.el.classList.toggle('de-resto', d.clase === 'de-resto');
  o.el.classList.toggle('jefe', d.clase === 'jefe');
  o.el.classList.toggle('tocable', !!d.alTocar);
  o.alTocar = d.alTocar || null;
  recolocar();
  return o;
}
// Si el contenido cambia entre dos fotogramas, se recoloca ya: no puede pintarse ni uno encima del monstruo.
let pendiente = false;
function recolocar() {
  if (pendiente) return;
  pendiente = true;
  queueMicrotask(() => { pendiente = false; dibujar(0); });
}
export const dato = (id) => mapa.get(id);
export function objetivo(id) { for (const [k, o] of mapa) { o.datos.objetivo = k === id; o.el.classList.toggle('objetivo', k === id); } recolocar(); }
export function quitar(id) { const o = mapa.get(id); if (o) { o.el.remove(); mapa.delete(id); } }
export function limpiar() { for (const o of mapa.values()) o.el.remove(); mapa.clear(); const c = cont(); if (c) c.innerHTML = ''; }
export function cifraEl(id, i) { const o = mapa.get(id); if (!o) return null; const l = o.num.querySelectorAll('.c'); return i < 0 ? l[l.length + i] : l[i]; }
export function limites(sup, inf) { limiteSup = sup; limiteInf = inf; }

// El cartel va SIEMPRE al lado del monstruo, nunca encima: se calcula el rectángulo que ocupa cada monstruo y se
// busca un hueco a la derecha o a la izquierda (encogiendo un poco si hace falta). Solo si no cabe a ningún lado va
// debajo o encima, igualmente sin tocarlo.
const ESCALAS = [1, 0.86, 0.74, 0.62, 0.52];
const toca = (a, b, m = 2) => a.l < b.r + m && a.r > b.l - m && a.t < b.b + m && a.b > b.t - m;

function medidas(o) {
  const k = o.k || 1;
  const e = o.extra.firstElementChild;
  o.w = o.el.offsetWidth / k;
  o.h = o.el.offsetHeight / k;
  o.eh = e ? o.extra.offsetHeight + 6 : 0;
  o.ew = e ? o.extra.offsetWidth : 0;
}
// Posibles sitios junto al monstruo, del mejor al peor.
function colocar(o, r, obstaculos, W, arriba, abajo) {
  const hueco = o.datos.objetivo ? 15 : o.datos.clase === 'de-resto' ? 16 : 8;
  const cy = r.t + (r.b - r.t) * 0.45;
  const preferido = o.datos.prefiere || (o.lado === 'izq' || o.lado === 'der' ? o.lado : (r.l + r.r) / 2 > W * 0.5 && innerWidth < innerHeight ? 'izq' : 'der');
  const lados = preferido === 'der' ? ['der', 'izq'] : ['izq', 'der'];
  const tam = (k) => ({ w: Math.max(o.w * k, o.ew), h: o.h * k + o.eh });
  const libre = (c) => c.l >= 3 && c.r <= W - 3 && c.t >= arriba - 1 && c.b <= abajo + 1 && !obstaculos.some((q) => toca(c, q));
  const alturas = (h) => {
    const centro = Math.min(Math.max(cy - h / 2, arriba), abajo - h);
    const ys = [centro];
    // pegado por encima o por debajo de lo que estorbe
    for (const q of obstaculos) ys.push(q.t - h - 3, q.b + 3);
    return ys.filter((y) => y >= arriba - 1 && y + h <= abajo + 1 && Math.abs(y - centro) < h * 2.2).sort((a, b) => Math.abs(a - centro) - Math.abs(b - centro));
  };
  const intentos = [];
  if (o.datos.prefiere) for (const lado of lados) for (const k of ESCALAS) intentos.push([k, lado]);
  else for (const k of ESCALAS) for (const lado of lados) intentos.push([k, lado]);
  for (const [k, lado] of intentos) {
    const { w, h } = tam(k);
    const x = lado === 'der' ? r.r + hueco : r.l - hueco - w;
    for (const y of alturas(h)) {
      const c = { l: x, r: x + w, t: y, b: y + h };
      if (libre(c)) return { ...c, k, lado };
    }
  }
  // debajo o encima del monstruo
  for (const k of ESCALAS) {
    const { w, h } = tam(k);
    const x = Math.min(Math.max((r.l + r.r) / 2 - w / 2, 3), W - w - 3);
    for (const [lado, y] of [['abajo', r.b + hueco], ['arriba', r.t - hueco - h]]) {
      const c = { l: x, r: x + w, t: y, b: y + h };
      if (libre(c)) return { ...c, k, lado };
    }
  }
  return null;
}

export function dibujar(real) {
  if (!mapa.size || !Es.E.camara) return;
  const W = innerWidth;
  const ahora = performance.now();
  if (ahora - tLim > 250) {
    tLim = ahora;
    const hud = document.getElementById('hud-arriba'), barra = document.getElementById('barra');
    limiteSup = hud && hud.offsetParent ? hud.getBoundingClientRect().bottom + 4 : 4;
    limiteInf = barra && barra.offsetParent ? barra.getBoundingClientRect().top - 4 : innerHeight;
  }
  const cand = [], siluetas = [];
  for (const id of Es.E.actores.keys()) {
    const m = Es.actor(id);
    if (m.estado !== 'vivo' && m.estado !== 'resto') continue;
    const r = Es.rectActor(id);
    if (r) siluetas.push({ id, ...r });
  }
  for (const [id, o] of mapa) {
    const m = Es.actor(id);
    if (!m) { if (!o.datos.fijo) quitar(id); continue; }
    const r = siluetas.find((s) => s.id === id);
    if (!r) { o.el.style.opacity = '0'; continue; }
    medidas(o);
    cand.push({ id, o, r });
  }
  // primero el objetivo y luego los más cercanos a Cero
  // en «El intruso» se colocan de arriba abajo, para que los carteles sigan el mismo orden que sus Restitos
  cand.sort((a, b) => (b.o.datos.objetivo ? 1 : 0) - (a.o.datos.objetivo ? 1 : 0) || (a.o.datos.prefiere && b.o.datos.prefiere ? a.r.b - b.r.b : b.r.b - a.r.b));
  const puestas = [], k = 1 - Math.exp(-real * 18);
  for (const c of cand) {
    const o = c.o, r = c.r;
    if (!o.w) continue;
    const sitio = colocar(o, r, [...siluetas, ...puestas], W, limiteSup, limiteInf);
    if (!sitio) { o.el.style.opacity = '0'; continue; }
    puestas.push({ l: sitio.l, r: sitio.r, t: sitio.t, b: sitio.b });
    const ancho = o.w * sitio.k, left = sitio.l + (sitio.r - sitio.l - ancho) / 2, top = sitio.t;
    if (o.k !== sitio.k) { o.k = sitio.k; o.el.style.setProperty('--k', sitio.k); }
    const salto = o.lado !== sitio.lado;
    if (salto) { o.lado = sitio.lado; for (const l of ['izq', 'der', 'arriba', 'abajo']) o.el.classList.toggle('lado-' + l, l === sitio.lado); }
    if (!o.listo || salto || Es.actor(c.id).estado === 'resto') { o.x = left; o.y = top; o.listo = true; } // el que salta, sin retraso
    else { o.x += (left - o.x) * k; o.y += (top - o.y) * k; }
    // el suavizado nunca puede hacer pasar el cartel por encima de un monstruo: si lo haría, salta al sitio
    const vx = o.x - (sitio.r - sitio.l - ancho) / 2;
    const paso = { l: vx, r: vx + (sitio.r - sitio.l), t: o.y, b: o.y + (sitio.b - sitio.t) };
    if (siluetas.some((q) => toca(paso, q, 0))) { o.x = left; o.y = top; }
    o.el.style.transform = `translate3d(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px, 0)`;
    o.el.style.opacity = '';
    o.el.style.zIndex = o.datos.objetivo ? 3 : 1;
    const alto = o.h * sitio.k;
    const cola = sitio.lado === 'izq' || sitio.lado === 'der'
      ? Math.min(alto - 12, Math.max(12, (r.t + r.b) / 2 - o.y))
      : Math.min(ancho - 14, Math.max(14, (r.l + r.r) / 2 - o.x));
    o.el.style.setProperty('--cola', `${cola.toFixed(0)}px`);
  }
}

// ---------- la demostración del criterio en cada lanzamiento ----------
// espera(seg) lo pone el juego: respeta la pausa.
export async function demostrar(id, d, n, espera) {
  const o = mapa.get(id);
  if (!o) return;
  const si = n % d === 0;
  const celdas = [...o.num.querySelectorAll('.c')];
  celdas.forEach((c) => c.classList.remove('mira', 'bien', 'mal', 'salta'));
  o.el.classList.add('demo');
  o.el.classList.remove('oculto-num');
  if (d !== 3) {
    const u = celdas[celdas.length - 1];
    u.classList.add('mira');
    sfx.lupa();
    o.extra.innerHTML = '';
    const lupa = document.createElement('i'); lupa.className = 'lupa'; u.appendChild(lupa);
    recolocar();
    await espera(0.34);
    u.classList.add(si ? 'bien' : 'mal');
    // ÷2: a la cifra par le sale su gemela; ÷5: cinco dedos se cierran en un puño.
    if (si && d === 2) { u.insertAdjacentHTML('beforeend', `<i class="gemela">${u.textContent}</i>`); o.extra.innerHTML = `<span class="chip bien">par</span>`; }
    else if (d === 2) o.extra.innerHTML = `<span class="chip mal">impar</span>`;
    else if (d === 10 && si) u.classList.add('anillo');
    else if (d === 5 && si) o.extra.innerHTML = `<span class="mano">${'<i></i>'.repeat(5)}<b></b></span><span class="chip bien puno">0 o 5</span>`;
    else if (d === 5 || d === 10) o.extra.innerHTML = `<span class="chip mal">${d === 5 ? 'ni 0 ni 5' : 'no es 0'}</span>`;
    recolocar();
    await espera(0.34);
    lupa.remove();
  } else {
    o.extra.innerHTML = `<span class="caldero-mini"><span class="cm-suma">0</span></span>`;
    const cm = o.extra.firstChild, txt = cm.firstChild;
    let s = 0;
    const paso = Math.max(0.09, 0.45 / celdas.length);
    for (const c of celdas) {
      c.classList.add('salta', 'mira');
      s += Number(c.textContent);
      txt.textContent = s;
      sfx.burbuja(s);
      recolocar();
    await espera(paso);
    }
    const bien = TABLA_3.includes(sumaCifras(n));
    cm.classList.add(bien ? 'verde' : 'humo');
    if (bien) sfx.hervor(); else sfx.humo();
    recolocar();
    await espera(0.42);
  }
  recolocar();
}
export function marcar(id, clase) { const o = mapa.get(id); if (o) { o.el.classList.add(clase); } }

// El número partido en d trozos iguales (y, si sobra, el resto): fichas HTML que salen en abanico.
export function trozos(pos, d, cociente, resto, color) {
  if (!pos) return;
  const capa = document.getElementById('efectos');
  const g = document.createElement('div');
  g.className = 'trozos';
  const W = innerWidth, H = innerHeight;
  const radio = Math.min(W, H) * (d === 10 ? 0.19 : 0.14);
  const cx = Math.min(W - radio - 40, Math.max(radio + 40, pos.x));
  const cy = Math.min(H * 0.66, Math.max(H * 0.28, pos.y));
  const q = formatear(cociente);
  const largo = q.length >= 3;
  for (let i = 0; i < d; i++) {
    const a = -Math.PI / 2 + (i / d) * Math.PI * 2 + (d === 2 ? Math.PI / 2 : 0);
    const f = document.createElement('i');
    f.className = 'trozo';
    f.style.setProperty('--x', `${(Math.cos(a) * radio).toFixed(0)}px`);
    f.style.setProperty('--y', `${(Math.sin(a) * radio * 0.72).toFixed(0)}px`);
    f.style.background = color;
    f.textContent = largo && i > 0 ? '' : q;
    if (largo && i === 0) f.classList.add('ancho');
    g.appendChild(f);
  }
  const centro = document.createElement('b');
  centro.className = 'trozos-centro ' + (resto ? 'mal' : 'bien');
  centro.innerHTML = resto ? `sobra ${resto}` : `${d} × ${q}<small>resto 0</small>`;
  g.appendChild(centro);
  g.style.left = `${cx}px`; g.style.top = `${cy}px`;
  capa.appendChild(g);
  setTimeout(() => g.remove(), 1500);
}

export function flotante(pos, html, clase = '') {
  if (!pos) return;
  const capa = document.getElementById('efectos');
  const e = document.createElement('div');
  e.className = 'flotante ' + clase;
  e.innerHTML = html;
  e.style.left = `${Math.min(innerWidth - 70, Math.max(70, pos.x))}px`;
  e.style.top = `${Math.max(80, pos.y)}px`;
  capa.appendChild(e);
  e.addEventListener('animationend', () => e.remove());
}
export function pildoraRuna(d) { return runa(d); }
