// Resto Cero · La Criba: el mapa de la Aventura es una tabla del 1 al 100 gigante y viva sobre un mar de nubes.
// Cada etapa superada conquista las baldosas de los múltiplos de su criterio (tres tramos: 1-30, 31-70 y 71-100).
import * as Es from './escena.js?v=1.1.0';
import { THREE, mergeGeometries, liberarCopia } from './modelos.js?v=1.1.0';
import * as Pr from './progreso.js?v=1.1.0';
import { sfx } from './audio.js?v=1.1.0';
import { runa, COLOR } from './iconos.js?v=1.1.0';
import { NOMBRE_RUNA } from './guiones.js?v=1.1.0';

export const MUNDO_RUNA = { 1: 2, 2: 10, 3: 5, 5: 3 };
const FILAS_ETAPA = [0, 3, 7, 10];
const CASAS = [12, 19, 45, 57, 73, 96]; // baldosa de cada mundo (el jefe vive en una baldosa elevada)
const COMENTARIOS = {
  2: '¿Ves? Todas mis columnas terminan en 0, 2, 4, 6 u 8.',
  10: '¿Ves? Toda mi columna termina en 0.',
  5: '¿Ves? Mis dos columnas terminan en 0 o en 5.',
  3: '¿Ves? Mis baldosas dibujan diagonales: para el 3 no basta mirar la última cifra.',
};
const PASO = 1.12;
const posTile = (n) => [((n - 1) % 10 - 4.5) * PASO, (Math.floor((n - 1) / 10) - 4.5) * PASO];

let M = null;

// Cuántos tramos del criterio d están conquistados.
export function tramos(d) {
  const m = Number(Object.keys(MUNDO_RUNA).find((k) => MUNDO_RUNA[k] === d));
  let t = 0;
  for (let e = 1; e <= 3; e++) if (Pr.estrellasDe(m, e)) t = e;
  return t;
}
export const runasDe = (n, hasta = null) => [2, 3, 5, 10].filter((d) => n % d === 0 && Math.floor((n - 1) / 10) < FILAS_ETAPA[(hasta && hasta[d] !== undefined) ? hasta[d] : tramos(d)]);

function crear() {
  const escena = new THREE.Scene();
  escena.environment = Es.E.entorno; escena.environmentIntensity = 0.45;
  escena.background = new THREE.Color('#8fd0f7');
  escena.fog = new THREE.Fog('#bfe4ff', 30, 75);
  const camara = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 200);
  escena.add(new THREE.HemisphereLight('#ffffff', '#6a7aa8', 1.25));
  const sol = new THREE.DirectionalLight('#fff2d8', 2.1);
  sol.position.set(6, 16, 8); sol.castShadow = Es.E.calidad !== 'baja';
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 4, far: 34 });
  escena.add(sol);
  // baldosas instanciadas (1 llamada de dibujo) y franjas de colores (otra)
  const geo = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
  const losas = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.75 }), 100);
  losas.castShadow = true; losas.receiveShadow = true; losas.frustumCulled = false;
  const franjas = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.45, emissive: '#ffffff', emissiveIntensity: 0.06 }), 400);
  franjas.frustumCulled = false; franjas.receiveShadow = true;
  escena.add(losas, franjas);
  // base flotante
  const base = new THREE.Mesh(new THREE.BoxGeometry(12, 0.9, 12), new THREE.MeshStandardMaterial({ color: '#6b5a8f', roughness: 0.9 }));
  base.position.y = -0.75; base.receiveShadow = true; escena.add(base);
  const punta = new THREE.Mesh(new THREE.ConeGeometry(7.6, 6, 4), new THREE.MeshStandardMaterial({ color: '#524273', roughness: 1, flatShading: true }));
  punta.rotation.set(Math.PI, Math.PI / 4, 0); punta.position.y = -4.2; escena.add(punta);
  const geos = [], bola = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 90; i++) {
    const a = i * 2.39996, d = 9 + (i % 13) * 2.4, s = 1.4 + (i % 7) * 0.45;
    const g = bola.clone(); g.scale(s * 1.3, s * 0.45, s); g.translate(Math.cos(a) * d, -5.5 - (i % 5) * 0.5, Math.sin(a) * d); geos.push(g);
  }
  escena.add(new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#bcd6ff', emissiveIntensity: 0.25, roughness: 1, flatShading: true })));
  // banderas de los mundos
  const banderas = CASAS.map((n, i) => {
    const g = new THREE.Group();
    const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 8), new THREE.MeshStandardMaterial({ color: '#5b4631' }));
    palo.position.y = 0.42;
    const color = ['#2f7de1', '#8b46d6', '#f08a24', '#0ea5a5', '#1e9e55', '#c8323f'][i];
    const tela = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.04), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3 }));
    tela.position.set(0.24, 0.68, 0);
    g.add(palo, tela);
    const [x, z] = posTile(n);
    g.position.set(x - 0.32, 0, z - 0.3);
    escena.add(g);
    return g;
  });
  const capa = document.getElementById('numeros-criba');
  capa.innerHTML = Array.from({ length: 100 }, (_, i) => `<button type="button" class="baldosa" data-n="${i + 1}" tabindex="-1">${i + 1}</button>`).join('');
  const etiquetas = [...capa.children];
  etiquetas.forEach((el) => el.addEventListener('click', () => tocar(Number(el.dataset.n))));
  M = { escena, camara, losas, franjas, banderas, etiquetas, alturas: new Float32Array(100), objetivo: new Float32Array(100), pulso: new Float32Array(100), mundo: 1, ver: null, heroe: null, sucio: true, t: 0, w: 0, h: 0, destino: new THREE.Vector3(), mostrado: {}, ficha: 0 };
}

const _m = new THREE.Matrix4(), _c = new THREE.Color(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
function lugar(i) { return posTile(i + 1); }
function pintar() {
  let k = 0;
  for (let i = 0; i < 100; i++) {
    const n = i + 1, [x, z] = lugar(i);
    let runas = runasDe(n, M.mostrado);
    if (M.ver) runas = n % M.ver === 0 ? [M.ver] : [];
    const jefe = CASAS.indexOf(n);
    const alto = 0.42 + M.alturas[i] * 0.34 + (jefe >= 0 ? 0.22 : 0) + Math.sin(M.pulso[i] * Math.PI) * 0.45;
    _p.set(x, alto / 2 - 0.3, z); _s.set(1, alto, 1);
    _m.compose(_p, _q, _s);
    M.losas.setMatrixAt(i, _m);
    _c.set(runas.length ? '#f6f2ff' : (Math.floor(i / 10) + i) % 2 ? '#8f93ad' : '#9ea2bb');
    M.losas.setColorAt(i, _c);
    // franjas: una por runa que tiene la baldosa
    runas.forEach((d, j) => {
      const ancho = 0.92 / runas.length;
      _p.set(x - 0.46 + ancho * (j + 0.5), alto - 0.3 + 0.025, z);
      _s.set(ancho - 0.015, 0.05, 0.92);
      _m.compose(_p, _q, _s);
      M.franjas.setMatrixAt(k, _m);
      M.franjas.setColorAt(k, _c.set(COLOR[d]));
      k++;
    });
    M.etiquetas[i].classList.toggle('lit', runas.length > 0);
    M.etiquetas[i].dataset.y = alto - 0.24;
  }
  M.franjas.count = k;
  M.losas.instanceMatrix.needsUpdate = true; M.franjas.instanceMatrix.needsUpdate = true;
  if (M.losas.instanceColor) M.losas.instanceColor.needsUpdate = true;
  if (M.franjas.instanceColor) M.franjas.instanceColor.needsUpdate = true;
}

// Encuadre: el tablero ocupa el hueco libre que deja el panel.
function encuadrar() {
  const w = innerWidth, h = innerHeight, cam = M.camara;
  const hueco = document.getElementById('criba-hueco').getBoundingClientRect();
  if (!hueco.width) return;
  M.w = w; M.h = h;
  cam.aspect = w / h;
  cam.clearViewOffset();
  const inclin = h > w ? 1.22 : 0.98; // radianes desde la horizontal (en vertical, más desde arriba)
  const medio = new THREE.Vector3(0, 0, 0.15);
  const esquinas = [];
  for (const x of [-5.75, 5.75]) for (const z of [-5.75, 5.75]) for (const y of [-0.4, 0.8]) esquinas.push(new THREE.Vector3(x, y, z));
  let dist = 24;
  for (let it = 0; it < 14; it++) {
    cam.position.set(0, Math.sin(inclin) * dist, Math.cos(inclin) * dist + 0.15);
    cam.lookAt(medio); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const e of esquinas) {
      _p.copy(e).project(cam);
      const sx = (_p.x * 0.5 + 0.5) * w, sy = (-_p.y * 0.5 + 0.5) * h;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
    const f = Math.max((x1 - x0) / hueco.width, (y1 - y0) / hueco.height);
    if (it === 13) {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      cam.setViewOffset(w, h, cx - (hueco.left + hueco.width / 2), cy - (hueco.top + hueco.height / 2), w, h);
      cam.updateProjectionMatrix();
    } else dist *= 0.35 + f * 0.65;
  }
  M.sucio = true;
}
function colocarNumeros() {
  const cam = M.camara;
  const [ax] = posTile(1), [bx] = posTile(2);
  for (let i = 0; i < 100; i++) {
    const [x, z] = lugar(i), el = M.etiquetas[i], y = Number(el.dataset.y || 0.2);
    _p.set(x, y, z).project(cam);
    const sx = (_p.x * 0.5 + 0.5) * M.w, sy = (-_p.y * 0.5 + 0.5) * M.h;
    _p.set(x + (bx - ax) * 0.92, y, z).project(cam);
    const ancho = Math.abs((_p.x * 0.5 + 0.5) * M.w - sx);
    el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
    el.style.width = `${ancho.toFixed(1)}px`; el.style.height = `${(ancho * 0.82).toFixed(1)}px`;
    el.style.fontSize = `${(ancho * 0.46).toFixed(1)}px`;
  }
}

function actualizar(dt, real) {
  M.t += real;
  if (innerWidth !== M.w || innerHeight !== M.h) encuadrar();
  let cambia = false;
  for (let i = 0; i < 100; i++) {
    const o = runasDe(i + 1, M.mostrado).length || (M.ver && (i + 1) % M.ver === 0) ? 1 : 0;
    if (Math.abs(M.alturas[i] - o) > 0.01) { M.alturas[i] += (o - M.alturas[i]) * Math.min(1, real * 9); cambia = true; }
    if (M.pulso[i] > 0) { M.pulso[i] = Math.max(0, M.pulso[i] - real * 2.4); cambia = true; }
  }
  if (cambia || M.sucio) { pintar(); colocarNumeros(); M.sucio = false; }
  const h = M.heroe;
  if (h) {
    h.mixer.update(real);
    const d = M.destino.distanceTo(h.grupo.position);
    const alt = M.alturas[CASAS[M.mundo - 1] - 1] * 0.34 + 0.34;
    if (d > 0.45) {
      const dir = M.destino.clone().sub(h.grupo.position); dir.y = 0; dir.normalize();
      h.grupo.position.addScaledVector(dir, Math.min(d, real * 6));
      h.grupo.rotation.y = Math.atan2(dir.x, dir.z);
      if (!M.andando) { M.andando = true; h.reproducir(h.acc.correr); }
      M.tPaso = (M.tPaso || 0) - real; if (M.tPaso <= 0) { M.tPaso = 0.27; sfx.paso(); }
    } else if (M.andando) { M.andando = false; h.reproducir(h.acc.quieto); h.grupo.rotation.y = 0.2; }
    h.grupo.position.y += (alt - h.grupo.position.y) * Math.min(1, real * 10);
    Es.animarAspecto(h, M.t);
  }
  M.banderas.forEach((b, i) => {
    b.visible = Pr.mundoAbierto(i + 1);
    const n = CASAS[i] - 1;
    b.position.y = M.alturas[n] * 0.34 + 0.34;
    b.rotation.y = Math.sin(M.t * 2 + i) * 0.25;
    b.scale.setScalar(i + 1 === M.mundo ? 1.25 + Math.sin(M.t * 5) * 0.08 : 1);
  });
}

function tocar(n) {
  const info = document.getElementById('criba-info');
  const r = runasDe(n, M.mostrado);
  M.pulso[n - 1] = 1;
  sfx.baldosa((n - 1) % 10);
  info.innerHTML = r.length ? `<b>${n}</b> es divisible por ${r.map((d) => runa(d)).join('')}` : `<b>${n}</b> · de piedra${tramos(2) < 3 || tramos(3) < 3 || tramos(5) < 3 || tramos(10) < 3 ? ' (por ahora)' : ''}`;
}

// «Lupa de patrones»: enciende solo un criterio, con su melodía.
export async function verPatron(d) {
  if (!M) return;
  const mi = ++M.ficha;
  M.ver = M.ver === d ? null : d;
  M.sucio = true;
  const info = document.getElementById('criba-info');
  document.querySelectorAll('#criba-patrones button').forEach((b) => b.classList.toggle('activo', Number(b.dataset.d) === M.ver));
  if (!M.ver) { info.innerHTML = ''; return; }
  info.innerHTML = `${runa(d)} <span>${COMENTARIOS[d].replace('¿Ves? ', '')}</span>`;
  for (let n = d; n <= 100; n += d) {
    if (!M || mi !== M.ficha || M.ver !== d) return;
    M.pulso[n - 1] = 1; sfx.baldosa((n - 1) % 10);
    await new Promise((ok) => setTimeout(ok, d === 2 ? 45 : d === 10 ? 140 : 80));
  }
}

// Enciende las baldosas recién conquistadas (cada una con su nota). Devuelve los criterios estrenados.
export async function conquistar(alEstrenar) {
  const mi = ++M.ficha;
  for (const d of [2, 10, 5, 3]) {
    const ahora = tramos(d), antes = Pr.P.criba[d] || 0;
    if (ahora <= antes) continue;
    M.mostrado[d] = ahora;
    Pr.P.criba[d] = ahora; Pr.guardar();
    const nuevas = [];
    for (let n = d; n <= 100; n += d) { const f = Math.floor((n - 1) / 10); if (f >= FILAS_ETAPA[antes] && f < FILAS_ETAPA[ahora]) nuevas.push(n); }
    // se vuelven a apagar para encenderlas una a una
    const apagadas = new Set(nuevas);
    M.mostrado[d] = antes;
    await new Promise((ok) => setTimeout(ok, 500));
    for (const n of nuevas) {
      if (!M || mi !== M.ficha) return;
      M.mostrado[d] = Math.max(M.mostrado[d], Math.floor((n - 1) / 10) < 3 ? 1 : Math.floor((n - 1) / 10) < 7 ? 2 : 3);
      apagadas.delete(n);
      M.pulso[n - 1] = 1; M.sucio = true;
      sfx.baldosa((n - 1) % 10);
      await new Promise((ok) => setTimeout(ok, d === 2 ? 70 : d === 10 ? 220 : 110));
    }
    M.mostrado[d] = ahora; M.sucio = true;
    if (!Pr.P.guardianVisto[d]) {
      Pr.P.guardianVisto[d] = true; Pr.guardar();
      document.getElementById('criba-info').innerHTML = `${runa(d)} <span><b>${NOMBRE_RUNA[d]}:</b> ${COMENTARIOS[d]}</span>`;
      if (alEstrenar) alEstrenar(d, COMENTARIOS[d]);
    }
  }
  if ([2, 3, 5, 10].every((d) => tramos(d) === 3)) Pr.darLogro('criba');
}

export function irAMundo(m, salto = false) {
  if (!M) return;
  M.mundo = m;
  const [x, z] = posTile(CASAS[m - 1]);
  M.destino.set(x + 0.08, 0.7, z + 0.12);
  if (salto && M.heroe) M.heroe.grupo.position.copy(M.destino);
  M.sucio = true;
}

export function abrir(mundo, aspecto) {
  if (!M) crear();
  if (M.heroe) { M.heroe.grupo.removeFromParent(); liberarCopia(M.heroe); }
  M.heroe = Es.crearHeroe(aspecto);
  M.heroe.grupo.scale.setScalar(0.5);
  M.escena.add(M.heroe.grupo);
  for (const d of [2, 3, 5, 10]) M.mostrado[d] = Math.min(Pr.P.criba[d] || 0, tramos(d));
  M.ver = null; M.ficha++;
  document.querySelectorAll('#criba-patrones button').forEach((b) => b.classList.remove('activo'));
  document.getElementById('criba-info').innerHTML = '';
  for (let i = 0; i < 100; i++) M.alturas[i] = runasDe(i + 1, M.mostrado).length ? 1 : 0;
  M.w = 0;
  irAMundo(mundo, true);
  document.getElementById('numeros-criba').classList.add('activa');
  Es.E.otraEscena = { escena: M.escena, camara: M.camara, actualizar };
}
export function cerrar() {
  if (!M) return;
  M.ficha++;
  document.getElementById('numeros-criba').classList.remove('activa');
  if (Es.E.otraEscena && Es.E.otraEscena.escena === M.escena) Es.E.otraEscena = null;
}
export const reencuadrar = () => { if (M) M.w = 0; };
