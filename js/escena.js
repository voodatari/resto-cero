// Resto Cero · Escena 3D (three.js r187). Aquí solo se dibuja: las reglas están en juego.js.
import { THREE, mergeGeometries, cargarVarios, copiaAnimada, copiaEstatica, recolorear, teñir, liberarCopia, listo, alturaDe } from './modelos.js?v=1.2.4';
import { MUNDOS_3D, modelosMundo, construirMundo, liberarMundo } from './mundos.js?v=1.2.4';
import { RoomEnvironment } from './lib/addons/environments/RoomEnvironment.js';
import { EffectComposer } from './lib/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './lib/addons/postprocessing/RenderPass.js';
import { GTAOPass } from './lib/addons/postprocessing/GTAOPass.js';
import { OutputPass } from './lib/addons/postprocessing/OutputPass.js';
import { ShaderPass } from './lib/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from './lib/addons/shaders/FXAAShader.js';

export const COLOR_RUNA = { 2: '#2f7de1', 3: '#1e9e55', 5: '#f08a24', 10: '#8b46d6' };
export const MODELO_ESPECIE = {
  '2-1': 'r-baba', '3-1': 'r-seta', '3-2': 'r-rana', '5-1': 'r-cangrejo', '5-2': 'r-abeja', '5-3': 'r-pez', '5-4': 'r-pajaro',
  '10-1': 'r-orejon', '10-2': 'r-cuernos', '10-3': 'r-fantasma', '10-4': 'r-cacto', '10-5': 'r-pincho', '10-6': 'r-glub', '10-7': 'r-dino', '10-8': 'r-calamar', '10-9': 'r-bicho',
};
const BASICOS = ['cero'];

export const E = {
  renderer: null, escena: null, camara: null, reloj: 0, pausaGolpeHasta: 0, trauma: 0, vista: 'menu', calidad: 'alta',
  alActualizar: null, alDibujar: null, mundo: null, clave: null, camino: null, vertical: false, margen: { arriba: 0, abajo: 0 },
  actores: new Map(), heroe: null, objetivo: null, otraEscena: null, compositor: null, pausado: false, zoomCerca: 0,
  efectos: [], estela: 'chispas', jefe: null, fiesta: false, fps: 0,
};

// ---------- partículas (un único sistema con reserva) ----------
const MAXP = 700;
const P = { vel: [], vida: new Float32Array(MAXP), max: new Float32Array(MAXP), grav: new Float32Array(MAXP), sig: 0 };
function texturaBrillo() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function crearParticulas() {
  const g = new THREE.BufferGeometry();
  P.pos = new Float32Array(MAXP * 3); P.col = new Float32Array(MAXP * 3); P.tam = new Float32Array(MAXP); P.alfa = new Float32Array(MAXP);
  for (let i = 0; i < MAXP; i++) { P.vel.push(new THREE.Vector3()); P.pos[i * 3 + 1] = -100; }
  for (const [n, a, s] of [['position', P.pos, 3], ['color', P.col, 3], ['tam', P.tam, 1], ['alfa', P.alfa, 1]]) g.setAttribute(n, new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({
    uniforms: { mapa: { value: texturaBrillo() }, escalaPx: { value: 300 } },
    vertexShader: 'attribute float tam; attribute float alfa; varying vec3 vC; varying float vA; uniform float escalaPx; void main(){ vC = color; vA = alfa; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = tam * escalaPx / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D mapa; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(mapa, gl_PointCoord); gl_FragColor = vec4(vC, t.a * vA); \n#include <colorspace_fragment>\n }',
    vertexColors: true, transparent: true, depthWrite: false,
  });
  P.puntos = new THREE.Points(g, m); P.puntos.frustumCulled = false; P.puntos.renderOrder = 10;
}
const _c = new THREE.Color();
export function emitir(pos, n, color, o = {}) {
  if (!P.puntos) return;
  if (E.calidad === 'baja') n = Math.ceil(n * 0.55);
  for (let k = 0; k < n; k++) {
    const i = P.sig; P.sig = (P.sig + 1) % MAXP;
    const d = o.disp ?? 0.4;
    P.pos[i * 3] = pos.x + (Math.random() - 0.5) * d; P.pos[i * 3 + 1] = pos.y + (Math.random() - 0.5) * d; P.pos[i * 3 + 2] = pos.z + (Math.random() - 0.5) * d;
    const v = o.vel ?? 4;
    P.vel[i].set(Math.random() - 0.5, Math.random() * (o.arriba ?? 0.8) + (o.minArriba ?? -0.2), Math.random() - 0.5).normalize().multiplyScalar(v * (0.4 + Math.random() * 0.8));
    _c.set(Array.isArray(color) ? color[Math.floor(Math.random() * color.length)] : color);
    P.col[i * 3] = _c.r; P.col[i * 3 + 1] = _c.g; P.col[i * 3 + 2] = _c.b;
    P.tam[i] = (o.tam ?? 0.32) * (0.6 + Math.random() * 0.8);
    P.max[i] = P.vida[i] = (o.vida ?? 0.8) * (0.6 + Math.random() * 0.6);
    P.grav[i] = o.grav ?? 6;
  }
}
function actualizarParticulas(dt) {
  if (!P.puntos) return;
  for (let i = 0; i < MAXP; i++) {
    if (P.vida[i] <= 0) { P.alfa[i] = 0; continue; }
    P.vida[i] -= dt;
    const v = P.vel[i];
    v.y -= P.grav[i] * dt; v.multiplyScalar(1 - 1.6 * dt);
    P.pos[i * 3] += v.x * dt; P.pos[i * 3 + 1] += v.y * dt; P.pos[i * 3 + 2] += v.z * dt;
    P.alfa[i] = Math.min(1, Math.max(0, P.vida[i] / P.max[i]) * 1.6);
  }
  const a = P.puntos.geometry.attributes;
  a.position.needsUpdate = a.alfa.needsUpdate = a.color.needsUpdate = a.tam.needsUpdate = true;
}
const ESTELAS = {
  chispas: (c) => ({ color: [c, '#ffffff'], tam: 0.26 }),
  estrellas: (c) => ({ color: ['#ffe566', '#fff7c2', c], tam: 0.36, grav: 1 }),
  arcoiris: () => ({ color: ['#ff5a5a', '#ffb13d', '#ffe94a', '#4fd36a', '#43b6ff', '#a96bff'], tam: 0.34, grav: 2 }),
  burbujas: (c) => ({ color: ['#c9f1ff', c], tam: 0.4, grav: -3, vel: 1.4 }),
  fuego: () => ({ color: ['#ff8a2a', '#ffd23f', '#ff4d1f'], tam: 0.42, grav: -4, vel: 1.8 }),
};

// Ambiente de cada mundo (pétalos, luciérnagas, brasas…).
function crearAmbiente(a) {
  const n = E.calidad === 'baja' ? Math.ceil(a.n * 0.5) : a.n;
  const pos = new Float32Array(n * 3), sem = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = -16 + Math.random() * 32; pos[i * 3 + 1] = 0.3 + Math.random() * 9; pos[i * 3 + 2] = -24 + Math.random() * 30; sem[i] = Math.random() * 20; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const base = a.modo === 'estrellas' ? 0.11 : a.modo === 'brisa' ? 0.07 : 0.13;
  const m = new THREE.PointsMaterial({ color: a.color, size: base, map: P.puntos.material.uniforms.mapa.value, transparent: true, depthWrite: false, opacity: 0.9 });
  m.userData.base = base;
  const puntos = new THREE.Points(g, m); puntos.frustumCulled = false;
  return { puntos, sem, modo: a.modo };
}
function actualizarAmbiente(dt, t) {
  const a = E.mundo && E.mundo.ambiente;
  if (!a) return;
  const pos = a.puntos.geometry.attributes.position, v = pos.array, s = a.sem;
  for (let i = 0; i < s.length; i++) {
    const m = s[i], j = i * 3;
    if (a.modo === 'brasas') { v[j + 1] += dt * (0.4 + (m % 1)); v[j] += Math.sin(t * 2 + m) * dt * 0.4; if (v[j + 1] > 10) v[j + 1] = 0; }
    else if (a.modo === 'petalos') { v[j] += (0.5 + Math.sin(t * 0.6 + m)) * dt * 0.7; v[j + 1] -= dt * 0.35; if (v[j + 1] < 0) v[j + 1] = 9; if (v[j] > 17) v[j] = -17; }
    else if (a.modo === 'brisa') { v[j] += dt * (1 + (m % 1)); if (v[j] > 18) v[j] = -18; }
    else { v[j] += Math.sin(t * 0.8 + m * 3) * dt * 0.5; v[j + 1] += Math.cos(t * 1.1 + m) * dt * 0.25; }
  }
  pos.needsUpdate = true;
  if (a.modo === 'luciernagas' || a.modo === 'estrellas') a.puntos.material.opacity = 0.65 + Math.sin(t * 3) * 0.3;
}

// ---------- formas de las runas (color + forma + número) ----------
export function geoRuna(d, r = 0.5) {
  if (d === 2) { const g = new THREE.OctahedronGeometry(r, 0); g.scale(0.8, 1.15, 0.5); return g; }
  if (d === 3) return new THREE.CylinderGeometry(r, r, r * 0.45, 3).rotateX(Math.PI / 2);
  if (d === 5) return new THREE.CylinderGeometry(r, r, r * 0.45, 5).rotateX(Math.PI / 2);
  return new THREE.TorusGeometry(r * 0.72, r * 0.26, 10, 24);
}
const GEO = {};
const geoCache = (d, r) => GEO[d + ':' + r] || (GEO[d + ':' + r] = geoRuna(d, r));
const MAT = {};
const matRuna = (d) => MAT[d] || (MAT[d] = new THREE.MeshStandardMaterial({ color: COLOR_RUNA[d], emissive: COLOR_RUNA[d], emissiveIntensity: 0.55, roughness: 0.35 }));

// ---------- sombreros (tienda) ----------
const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
const mm = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; };
const SOMBREROS = {
  corona() {
    const g = new THREE.Group(), oro = mat('#ffcc33', { metalness: 0.6, roughness: 0.3, emissive: '#7a5200', emissiveIntensity: 0.35, side: THREE.DoubleSide });
    g.add(mm(new THREE.CylinderGeometry(0.34, 0.36, 0.2, 20, 1, true), oro));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(mm(new THREE.ConeGeometry(0.08, 0.2, 6), oro, Math.sin(a) * 0.33, 0.19, Math.cos(a) * 0.33)); g.add(mm(new THREE.OctahedronGeometry(0.05), mat(['#ef4444', '#3b82f6', '#22c55e'][i % 3]), Math.sin(a) * 0.36, 0.02, Math.cos(a) * 0.36)); }
    return g;
  },
  mago(color = '#7c3aed') {
    const g = new THREE.Group();
    // Ala torneada con el borde un poco levantado y cono que se dobla hacia atrás (el sombrero de Palabrones).
    const perfil = [[0, 0.05], [0.5, 0.04], [0.7, 0.07], [0.8, 0.12], [0.83, 0.09], [0.74, 0.0], [0.5, -0.02], [0, -0.01]].map(([x, y]) => new THREE.Vector2(x, y));
    g.add(mm(new THREE.LatheGeometry(perfil, 36), mat(color, { side: THREE.DoubleSide })));
    const H = 1.2, cono = new THREE.ConeGeometry(0.45, H, 28, 14);
    cono.translate(0, H / 2, 0);
    const p = cono.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), h = Math.max(0, y / H); p.setXYZ(i, p.getX(i), y - 0.18 * h ** 3, p.getZ(i) - 0.55 * h ** 2.4); }
    cono.computeVertexNormals();
    g.add(mm(cono, mat(color), 0, 0.03, 0));
    g.add(mm(new THREE.CylinderGeometry(0.425, 0.445, 0.14, 28, 1, true), mat('#ffd23f'), 0, 0.11, 0));
    const estrella = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.05 : 0.12; if (i) estrella.lineTo(Math.cos(a) * r, Math.sin(a) * r); else estrella.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const ge = new THREE.ExtrudeGeometry(estrella, { depth: 0.04, bevelEnabled: false }); ge.center();
    const e = mm(ge, mat('#ffe066', { emissive: '#ffcc00', emissiveIntensity: 0.5 }), 0, 0.36, 0.31); e.rotation.x = -0.42; g.add(e);
    g.add(mm(new THREE.IcosahedronGeometry(0.055, 1), new THREE.MeshBasicMaterial({ color: '#ffe066' }), 0, H - 0.15, -0.53));
    g.rotation.x = -0.1;
    return g;
  },
  chistera() { const g = new THREE.Group(), n = mat('#22203a'); g.add(mm(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 28), n)); g.add(mm(new THREE.CylinderGeometry(0.31, 0.33, 0.58, 24), n, 0, 0.3, 0)); g.add(mm(new THREE.CylinderGeometry(0.335, 0.335, 0.1, 24, 1, true), mat('#ef4444'), 0, 0.08, 0)); return g; },
  vikingo() {
    const g = new THREE.Group();
    g.add(mm(new THREE.SphereGeometry(0.46, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#9aa4b5', { metalness: 0.5 }), 0, -0.12, 0));
    for (const s of [-1, 1]) { const c = mm(new THREE.ConeGeometry(0.1, 0.46, 10), mat('#fff4dc'), s * 0.45, 0.1, 0); c.rotation.z = -s * 0.9; g.add(c); }
    return g;
  },
  flores() {
    const g = new THREE.Group();
    const aro = mm(new THREE.TorusGeometry(0.38, 0.05, 8, 24), mat('#3f9a3a')); aro.rotation.x = Math.PI / 2; g.add(aro);
    const cols = ['#ff6fa8', '#ffd23f', '#ffffff', '#b98cff', '#ff8a3d', '#5ec8ff'];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.add(mm(new THREE.IcosahedronGeometry(0.09, 0), mat(cols[i % 6]), Math.sin(a) * 0.38, 0.03, Math.cos(a) * 0.38)); }
    return g;
  },
  gorra() { const g = new THREE.Group(); g.add(mm(new THREE.SphereGeometry(0.45, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ef4444'), 0, -0.14, 0)); g.add(mm(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 20, 1, false, -Math.PI / 2, Math.PI), mat('#1e3a8a'), 0, -0.1, 0.34)); return g; },
};

// ---------- Cero (el aprendiz de Palabrones: cabeza grande, sombrero de mago y varita) ----------
const ROPA_BASE = { Shirt: '#6d4bd1', Pants: '#2b3a8c', Detail: '#ffd23f', UnderShirt: '#f4e7ff', Boots: '#5b2a86' };
function ropaDe(hex) {
  if (!hex || hex.toLowerCase() === ROPA_BASE.Shirt) return ROPA_BASE;
  const c = new THREE.Color(hex);
  return { ...ROPA_BASE, Shirt: hex, Pants: '#' + c.clone().multiplyScalar(0.42).getHexString(), Boots: '#' + c.clone().multiplyScalar(0.6).getHexString() };
}
// Lo que de la cabeza y del pelo queda por encima de la base de un sombrero que la cubre se aplasta hasta esa altura
// (dentro del grosor del ala). El sombrero va rígido sobre el hueso de la cabeza, así que basta con hacerlo una vez y
// no asoma en ninguna animación.
function meterBajoSombrero(c, cabeza, gorro, corte, radio) {
  c.raiz.updateMatrixWorld(true);
  const alGorro = gorro.matrixWorld.clone().invert(), v = new THREE.Vector3();
  const delGorro = new Set();
  gorro.traverse((o) => delGorro.add(o)); // el sombrero cuelga de la cabeza: no hay que aplastarlo a él
  c.modelo.traverse((o) => {
    if (!o.isMesh || delGorro.has(o)) return;
    let m = null, vale = () => true;
    if (o.isSkinnedMesh) {
      const i = o.skeleton.bones.indexOf(cabeza);
      if (i < 0) return;
      const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
      vale = (k) => { let w = 0; for (let j = 0; j < 4; j++) if (si.getComponent(k, j) === i) w += sw.getComponent(k, j); return w > 0.5; };
      m = o.matrixWorld.clone().multiply(o.bindMatrixInverse).multiply(cabeza.matrixWorld).multiply(o.skeleton.boneInverses[i]).multiply(o.bindMatrix);
    } else {
      let p = o.parent;
      while (p && p !== cabeza) p = p.parent;
      if (!p) return;
      m = o.matrixWorld.clone();
    }
    const ida = alGorro.clone().multiply(m), vuelta = ida.clone().invert();
    const a = o.geometry.attributes.position, nuevas = new Float32Array(a.count * 3);
    let cambia = false;
    for (let k = 0; k < a.count; k++) {
      v.fromBufferAttribute(a, k);
      nuevas.set([v.x, v.y, v.z], k * 3);
      if (!vale(k)) continue;
      v.applyMatrix4(ida);
      if (v.y <= corte || Math.hypot(v.x, v.z) > radio) continue;
      v.y = corte;
      v.applyMatrix4(vuelta);
      nuevas.set([v.x, v.y, v.z], k * 3);
      cambia = true;
    }
    if (!cambia) return;
    const geo = o.geometry.clone();
    geo.setAttribute('position', new THREE.BufferAttribute(nuevas, 3));
    if (o.userData.propia) o.geometry.dispose();
    o.geometry = geo; o.userData.propia = true;
  });
}
// Cómo se asienta cada sombrero: altura y tamaño sobre la cabeza, y base (corte) y radio, en medidas del propio
// sombrero, por debajo de los cuales se esconde el pelo.
const ASIENTO = {
  mago: { y: 0.66, escala: 1.3, corte: 0.012, radio: 0.8 },
  corona: { y: 0.92, escala: 1.5, corte: -0.04, radio: 1 },
  chistera: { y: 0.92, escala: 1.35, corte: 0, radio: 0.8 },
  vikingo: { y: 0.98, escala: 1.4, corte: -0.1, radio: 1 },
  flores: { y: 0.9, escala: 1.55, corte: 0, radio: 1 },
  gorra: { y: 1.0, escala: 1.4, corte: -0.12, radio: 1 },
};
export function crearHeroe(aspecto = { color: ROPA_BASE.Shirt, gorro: 'sin' }) {
  const c = copiaAnimada('cero', 2.5);
  if (!c) return null;
  const ropa = ropaDe(aspecto.color);
  recolorear(c.modelo, (n) => ropa[n] || null);
  let cabeza = null, mano = null;
  c.modelo.traverse((o) => {
    if (o.name === 'Head') cabeza = o;
    if (o.name === 'FistR') mano = o;
  });
  const grupo = new THREE.Group();
  grupo.add(c.raiz);
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false }));
  sombra.position.y = 0.025; grupo.add(sombra);
  c.raiz.updateMatrixWorld(true);
  const esc = new THREE.Vector3(), sitio = new THREE.Group();
  const gorro = aspecto.gorro && aspecto.gorro !== 'sin' && SOMBREROS[aspecto.gorro] ? aspecto.gorro : 'mago';
  if (cabeza) {
    cabeza.scale.setScalar(1.6); // estilo «chibi»
    cabeza.add(sitio);
    cabeza.updateMatrixWorld(true);
    cabeza.getWorldScale(esc);
    const e = esc.x, t = ASIENTO[gorro];
    const pieza = gorro === 'mago' && aspecto.colorGorro ? SOMBREROS.mago(aspecto.colorGorro) : SOMBREROS[gorro]();
    sitio.add(pieza);
    sitio.position.set(0, t.y / e, 0.02 / e);
    sitio.scale.setScalar(t.escala / e);
    meterBajoSombrero(c, cabeza, pieza, t.corte, t.radio);
  }
  const orbe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 1), new THREE.MeshBasicMaterial({ color: '#ffe066' }));
  if (mano) {
    c.raiz.updateMatrixWorld(true);
    mano.getWorldScale(esc);
    const vara = new THREE.Group();
    vara.add(mm(new THREE.CylinderGeometry(0.016, 0.026, 0.7, 8), mat('#7a4b1e'), 0, 0.22, 0));
    vara.rotation.set(Math.PI / 2, Math.PI / 2, Math.PI / 4);
    vara.scale.setScalar(1 / esc.x);
    orbe.position.set(0, 0.6, 0);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: P.puntos.material.uniforms.mapa.value, color: '#ffe066', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.set(0, 0.6, 0); halo.scale.setScalar(0.8);
    vara.add(orbe, halo);
    mano.add(vara);
  }
  c.reproducir(c.acc.quieto);
  return { ...c, grupo, sombra, orbe, sitio, estado: 'quieto', tAnim: 0, caido: false };
}
export function animarAspecto(h, t) {
  h.orbe.rotation.y = t * 2;
}
export function aspectoHeroe(a) {
  const antes = E.heroe;
  const h = crearHeroe(a);
  if (!h) return;
  if (antes) { h.grupo.position.copy(antes.grupo.position); h.grupo.rotation.copy(antes.grupo.rotation); antes.grupo.removeFromParent(); liberarCopia(antes); }
  E.heroe = h; E.escena.add(h.grupo);
  colocarHeroe();
}
const SUELO_HEROE = 0.03; // sobre el camino
// El jefe está justo delante de Cero (en su misma línea), a unos pasos.
const _sitioJefe = new THREE.Vector3();
const sitioJefe = () => _sitioJefe.set(E.camino.hasta.x, 0, E.camino.hasta.z - 5.6);
// Dónde está Cero: al final del camino.
const sitioHeroe = () => E.camino.hasta;
function colocarHeroe() {
  const h = E.heroe;
  if (!h || !E.camino) return;
  h.grupo.position.copy(sitioHeroe());
  h.grupo.position.y = SUELO_HEROE;
}
function accionHeroe(nombre, dur = 0.55) {
  const h = E.heroe;
  if (!h || h.caido) return;
  h.reproducir(h.acc[nombre], { unaVez: true, fundido: 0.08, vel: nombre === 'lanzar' ? 1.6 : 1.1 });
  h.estado = nombre; h.tAnim = dur;
}
export function heroeHerido() { accionHeroe('golpeado', 0.6); if (E.heroe) emitir(E.heroe.grupo.position.clone().setY(1.5), 18, ['#ff4d4d', '#ffffff'], { vel: 5 }); }
// Cero celebra agitando la varita (su única otra opción, la voltereta, parecía una bola).
export function heroeCelebra() { const h = E.heroe; if (!h || h.caido) return; h.reproducir(h.acc.lanzar, { fundido: 0.15, vel: 0.9 }); h.estado = 'celebrar'; h.tAnim = 2.2; }
export function heroeCae() { const h = E.heroe; if (!h) return; h.reproducir(h.acc.caer, { unaVez: true }); h.caido = true; }
export function heroeLevantar() { const h = E.heroe; if (!h) return; h.caido = false; h.estado = 'quieto'; h.reproducir(h.acc.quieto, { fundido: 0.25 }); }

// ---------- camino y posiciones ----------
function caminoSegunPantalla(vertical) {
  return vertical
    ? { desde: new THREE.Vector3(0.6, 0, -19), hasta: new THREE.Vector3(0, 0, 0.8) }
    : { desde: new THREE.Vector3(6.5, 0, -17), hasta: new THREE.Vector3(-5.2, 0, 0.2) };
}
const _d = new THREE.Vector3(), _l = new THREE.Vector3();
export function puntoCamino(p, carril = 0, destino = new THREE.Vector3()) {
  const { desde, hasta } = E.camino;
  _d.subVectors(hasta, desde);
  const largo = _d.length();
  _d.divideScalar(largo);
  _l.set(-_d.z, 0, _d.x); // perpendicular
  // p = 1 deja al monstruo a 2,4 de Cero
  return destino.copy(desde).addScaledVector(_d, (largo - 2.4) * p).addScaledVector(_l, carril * 2.3);
}

// ---------- monstruos (Restitos) ----------
// Silueta de cada modelo en su pose de reposo (relativa a su altura): sirve para poner los carteles a un lado sin taparlo.
const SILUETAS = new Map();
function silueta(c, modelo, alto) {
  let s = SILUETAS.get(modelo);
  if (!s) {
    // la caja más grande a lo largo de las animaciones de andar y de reposo (alas, brazos…)
    const b = new THREE.Box3(), paso = new THREE.Box3();
    for (const a of [c.acc.andar, c.acc.quieto, c.acc.golpeado, c.acc.atacar]) {
      if (!a) continue;
      c.reproducir(a, { fundido: 0 });
      const dur = a.getClip().duration || 1;
      for (let i = 0; i < 6; i++) { c.mixer.update(dur / 6); c.raiz.updateMatrixWorld(true); b.union(paso.setFromObject(c.raiz, true)); }
    }
    c.mixer.stopAllAction();
    const medio = Math.max(Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.max.z) * 0.6, Math.abs(b.min.z) * 0.6);
    s = { medio: medio / alto, bajo: Math.min(0, b.min.y) / alto, alto: Math.max(b.max.y, alto) / alto };
    SILUETAS.set(modelo, s);
  }
  // margen para el balanceo de la animación
  return { medio: s.medio * alto * 1.08, bajo: s.bajo * alto, alto: s.alto * alto * 1.04 };
}
const _der = new THREE.Vector3(), _q = new THREE.Vector3();
// Rectángulo en pantalla que ocupa un monstruo.
export function rectActor(id) {
  const m = E.actores.get(id);
  if (!m || !m.sil) return null;
  const g = m.grupo.position, s = m.sil, k = Math.max(1, m.grupo.scale.y) * (m.esJefe ? 1.14 : 1); // los jefes se ensanchan al atacar
  _der.setFromMatrixColumn(E.camara.matrixWorld, 0).setY(0).normalize();
  let l = 1e9, t = 1e9, r = -1e9, b = -1e9, delante = false;
  for (const lado of [-1, 1]) {
    for (const y of [s.bajo, s.alto]) {
      _q.copy(g).addScaledVector(_der, lado * s.medio * k);
      _q.y += y * k;
      const p = aPantalla(_q);
      if (p.delante) delante = true;
      l = Math.min(l, p.x); r = Math.max(r, p.x); t = Math.min(t, p.y); b = Math.max(b, p.y);
    }
  }
  return delante ? { l, t, r, b } : null;
}
let semillaVar = 0;
// Modelos que no vienen mirando al frente (+Z): se giran para que avancen de cara.
const GIRO = { 'r-baba': -Math.PI / 2 };
export function nuevoMonstruo(id, opciones = {}) {
  const T = E.mundo.tema;
  const modelo = opciones.modelo || T.monstruos[(semillaVar++) % T.monstruos.length];
  const alto = opciones.alto || 2.35;
  const c = copiaAnimada(modelo, alto);
  if (!c) return null;
  if (opciones.tinte) teñir(c.modelo, opciones.tinte, opciones.cuanto ?? 0.5);
  c.raiz.rotation.y = GIRO[modelo] || 0;
  const sil = silueta(c, modelo, alto);
  const grupo = new THREE.Group();
  grupo.add(c.raiz);
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(alto * 0.4, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.2, depthWrite: false }));
  sombra.position.y = 0.06; grupo.add(sombra);
  const m = { id, ...c, sil, grupo, sombra, alto, modeloNombre: modelo, p: opciones.p ?? 0, carril: opciones.carril ?? 0, fijo: opciones.fijo || null, mira: opciones.mira || null, estado: 'vivo', t: 0, tAnim: 0, andando: opciones.andando !== false, color: T.jefe.color, flota: /abeja|fantasma|glub|calamar|orejon/.test(modelo) };
  E.actores.set(id, m);
  E.escena.add(grupo);
  colocar(m);
  grupo.scale.setScalar(0.01);
  m.reproducir(m.andando ? m.acc.andar : m.acc.quieto);
  emitir(grupo.position.clone().setY(alto * 0.6), 14, ['#ffffff', T.jefe.color], { vel: 3, grav: 1 });
  return m;
}
function colocar(m) {
  if (m.id === 'jefe') m.fijo = sitioJefe(); // cambia al girar la pantalla
  if (m.fijo) m.grupo.position.copy(m.fijo);
  else puntoCamino(m.p, m.carril, m.grupo.position);
  m.grupo.position.y = (m.fijo ? m.fijo.y : 0) + (m.flota ? 0.5 + Math.sin(E.reloj * 3 + m.alto) * 0.12 : 0);
  m.sombra.position.y = 0.06 - m.grupo.position.y;
  const { desde, hasta: h } = E.camino;
  // Por el camino se mira en la dirección de la marcha (hacia Cero); el jefe mira a Cero y los de «El intruso», al frente.
  if (m.id === 'jefe') m.grupo.rotation.y = Math.atan2(h.x - m.grupo.position.x, h.z - m.grupo.position.z + 6);
  else if (m.mira) m.grupo.rotation.y = Math.atan2(m.mira.x - m.grupo.position.x, m.mira.z - m.grupo.position.z);
  else if (m.fijo) m.grupo.rotation.y = Math.atan2(h.x - m.grupo.position.x, h.z - m.grupo.position.z + 3.5);
  else m.grupo.rotation.y = Math.atan2(h.x - desde.x, h.z - desde.z);
}
export function moverMonstruo(id, p) { const m = E.actores.get(id); if (m) { m.p = p; } }
export function andar(id, si) { const m = E.actores.get(id); if (!m || m.estado !== 'vivo' || m.andando === si) return; m.andando = si; m.reproducir(si ? m.acc.andar : m.acc.quieto); }
export function actor(id) { return E.actores.get(id); }
export function quitarMonstruo(id) {
  const m = E.actores.get(id);
  if (!m) return;
  E.actores.delete(id);
  liberarCopia(m); m.grupo.removeFromParent(); m.sombra.geometry?.dispose(); m.sombra.material?.dispose();
  if (E.objetivo === id) E.objetivo = null;
}
export function quitarTodos() { for (const id of [...E.actores.keys()]) quitarMonstruo(id); quitarJefe(); E.efectos.forEach((e) => e.fin && e.fin()); E.efectos.length = 0; }
export function fijarObjetivo(id) { E.objetivo = id; }

// El número se parte: el monstruo se estira, estalla en chispas y desaparece.
export function partir(id, color, suave = false) {
  const m = E.actores.get(id);
  if (!m || m.estado !== 'vivo') return null;
  m.estado = 'partido'; m.t = 0; m.color = color || m.color;
  m.reproducir(m.acc.golpeado, { unaVez: true });
  const p = m.grupo.position.clone(); p.y += m.alto * 0.55;
  if (!suave) { pausaGolpe(0.075); temblor(0.28); } // en la Pizarra cada uno va a su ritmo: sin sacudir a los demás
  emitir(p, 46, [m.color, '#ffffff', '#ffe066'], { vel: 7, tam: 0.4 });
  anillo(p, m.color);
  return p;
}
export function alcanza(id) {
  const m = E.actores.get(id);
  if (!m || m.estado !== 'vivo') return;
  m.estado = 'ataca'; m.t = 0;
  m.reproducir(m.acc.atacar, { unaVez: true });
}
export function desvanecer(id) { const m = E.actores.get(id); if (m && m.estado !== 'fuera') { m.estado = 'fuera'; m.t = 0; emitir(m.grupo.position.clone().setY(m.alto * 0.5), 16, ['#cccccc', '#ffffff'], { vel: 2.5, grav: -1 }); } }
export function burla(id) { const m = E.actores.get(id); if (m && m.estado === 'vivo') { m.reproducir(m.acc.celebrar || m.acc.golpeado, { unaVez: true }); m.tAnim = 0.9; } }
export function golpeado(id) { const m = E.actores.get(id); if (m) { m.reproducir(m.acc.golpeado, { unaVez: true }); m.tAnim = 0.5; m.grupo.userData.flash = 0.25; } }

function anillo(pos, color) {
  const o = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 32), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  o.position.copy(pos); E.escena.add(o);
  let t = 0;
  E.efectos.push({ paso: (dt) => { t += dt; o.lookAt(E.camara.position); o.scale.setScalar(0.4 + t * 7); o.material.opacity = Math.max(0, 0.9 - t * 2.4); return t < 0.4; }, fin: () => { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } });
}

// Rayo de la runa: sale de Cero y llega al número.
export function lanzarRuna(d, destino, alLlegar, dur = 0.32, origen = null) {
  if (!origen) accionHeroe('lanzar', 0.5);
  const desde = origen ? origen.clone() : E.heroe.grupo.position.clone().setY(1.7);
  const o = new THREE.Mesh(geoCache(d, 0.55), matRuna(d));
  o.position.copy(desde); E.escena.add(o);
  let t = 0;
  const fin = () => o.removeFromParent();
  E.efectos.push({
    paso: (dt) => {
      t += dt / dur;
      const hasta = typeof destino === 'function' ? destino() : destino;
      const k = Math.min(1, t);
      o.position.lerpVectors(desde, hasta, k); o.position.y += Math.sin(k * Math.PI) * 1.3;
      o.rotation.z += dt * 12; o.rotation.y += dt * 7; o.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.4);
      const est = (ESTELAS[E.estela] || ESTELAS.chispas)(COLOR_RUNA[d]);
      emitir(o.position, 3, est.color, { vel: est.vel ?? 0.8, tam: est.tam, vida: 0.4, grav: est.grav ?? 0, disp: 0.2 });
      if (t >= 1) { emitir(o.position, 20, [COLOR_RUNA[d], '#ffffff'], { vel: 5 }); fin(); alLlegar && alLlegar(); return false; }
      return true;
    }, fin,
  });
}

// El Restito que sobra: salta del número y se lanza contra Cero (o se va reparado a la Restidex).
export function restito(id, especie, desdePos, { ataca = true, alLlegar = null, brillante = false } = {}) {
  const modelo = MODELO_ESPECIE[especie] || 'r-baba';
  const c = copiaAnimada(modelo, 1.15);
  if (!c) { alLlegar && alLlegar(); return null; }
  if (brillante) teñir(c.modelo, '#ffd23f', 0.8);
  c.raiz.rotation.y = GIRO[modelo] || 0;
  const sil = silueta(c, modelo, 1.15);
  const grupo = new THREE.Group(); grupo.add(c.raiz);
  const m = { id, ...c, sil, grupo, sombra: new THREE.Object3D(), alto: 1.15, estado: 'resto', t: 0, p: 0, tAnim: 0 };
  E.actores.set(id, m);
  E.escena.add(grupo);
  grupo.position.copy(desdePos);
  m.reproducir(m.acc.atacar || m.acc.andar);
  const ini = desdePos.clone();
  const medio = ini.clone().add(new THREE.Vector3(1.4, 0.2, 1.2)); medio.y = 0.9;
  let t = 0;
  E.efectos.push({
    paso: (dt) => {
      if (!E.actores.has(id)) return false;
      t += dt;
      if (t < 0.35) { const k = t / 0.35; grupo.position.lerpVectors(ini, medio, k); grupo.position.y += Math.sin(k * Math.PI) * 1.3; grupo.scale.setScalar(0.3 + k * 0.7); }
      else if (t < 0.95) { grupo.position.copy(medio); grupo.position.y += Math.abs(Math.sin((t - 0.35) * 10)) * 0.25; }
      else {
        const k = Math.min(1, (t - 0.95) / 0.5);
        const fin = ataca ? E.heroe.grupo.position.clone().setY(1.2) : E.heroe.grupo.position.clone().add(new THREE.Vector3(-0.2, 3.4, 0));
        grupo.position.lerpVectors(medio, fin, k * k); grupo.position.y += Math.sin(k * Math.PI) * 1.6;
        if (!ataca) { grupo.scale.setScalar(1 - k * 0.8); grupo.rotation.y += dt * 14; }
        if (k >= 1) {
          emitir(grupo.position, 22, ataca ? ['#ff5a5a', '#ffffff'] : ['#ffe066', '#ffffff', '#8affc1'], { vel: 4.5 });
          quitarMonstruo(id); alLlegar && alLlegar(); return false;
        }
      }
      grupo.lookAt(E.camara.position.x, grupo.position.y, E.camara.position.z);
      return true;
    },
    fin: () => quitarMonstruo(id),
  });
  return m;
}

// ---------- Jefes ----------
// El Rey Resto: un demonio rojo sangre, de ojos encendidos y con corona de oro.
const MODELO_REY = 'j-demonio';
const PIEL_REY = { Demon_Main: '#a3121f', Black: '#1b080d', Eye_White: '#ffd21a', Eye_Black: '#b00000' };
function vestirRey(c) {
  recolorear(c.modelo, (n) => PIEL_REY[n] || null);
  let cabeza = null, cuerpo = null;
  c.modelo.traverse((o) => { if (o.isBone && o.name === 'Head') cabeza = o; if (o.isSkinnedMesh && o.userData.tramos) cuerpo = o; });
  if (!cabeza || !cuerpo) return;
  // la corona se asienta en lo alto de la cabeza (sin contar los cuernos)
  c.raiz.updateMatrixWorld(true);
  const i = cuerpo.skeleton.bones.indexOf(cabeza), t = cuerpo.userData.tramos.find((x) => x.nombre === 'Demon_Main');
  const si = cuerpo.geometry.attributes.skinIndex, sw = cuerpo.geometry.attributes.skinWeight, pos = cuerpo.geometry.attributes.position;
  const caja = new THREE.Box3(), v = new THREE.Vector3();
  for (let k = t.desde; k < t.desde + t.n; k++) {
    let w = 0;
    for (let j = 0; j < 4; j++) if (si.getComponent(k, j) === i) w += sw.getComponent(k, j);
    if (w < 0.5) continue;
    v.fromBufferAttribute(pos, k); cuerpo.applyBoneTransform(k, v); v.applyMatrix4(cuerpo.matrixWorld);
    caja.expandByPoint(v);
  }
  if (caja.isEmpty()) return;
  const ancho = caja.max.x - caja.min.x, corona = SOMBREROS.corona();
  corona.position.set((caja.min.x + caja.max.x) / 2, caja.max.y + ancho * 0.03, (caja.min.z + caja.max.z) / 2);
  corona.scale.setScalar((ancho * 0.62) / 0.72);
  corona.traverse((o) => { if (o.isMesh) o.userData.propia = o.userData.matPropio = true; });
  c.raiz.add(corona); c.raiz.updateMatrixWorld(true);
  cabeza.attach(corona);
}
export function crearJefe(escudos) {
  quitarJefe();
  const T = E.mundo.tema, J = T.jefe;
  const alto = J.alto * 1.6;
  const m = nuevoMonstruo('jefe', { modelo: J.m, alto, andando: false, fijo: sitioJefe() });
  if (!m) return null;
  m.esJefe = true; m.flota = /prados|muelle|volcan/.test(J.m);
  m.alto0 = alto; m.sil0 = m.sil; m.altoObj = alto; m.altoMax = J.alto * 3.2; m.altoMin = J.alto * 0.7; // en pantallas muy bajas, primero que quepa
  if (J.rey) { vestirRey(m); m.rey = true; }
  colocar(m);
  colocarHeroe();
  if (E.heroe) E.heroe.grupo.rotation.y = Math.atan2(m.grupo.position.x - E.heroe.grupo.position.x, m.grupo.position.z - E.heroe.grupo.position.z);
  iVista = 0;
  ajustarProyeccion();
  tallarJefe(m, m.altoObj);
  const aros = [];
  const divs = [2, 3, 5, 10];
  for (let i = 0; i < escudos; i++) {
    const d = divs[i % 4];
    const o = new THREE.Mesh(geoCache(d, 0.42), matRuna(d));
    E.escena.add(o); aros.push(o);
  }
  E.jefe = { aros, vivos: escudos, carga: 0 };
  rugir();
  return m;
}
export function rugir() { const m = E.actores.get('jefe'); if (m) { m.reproducir(m.acc.rugir || m.acc.atacar, { unaVez: true }); m.tAnim = 1.2; temblor(0.5); } }
export function romperEscudo() {
  const j = E.jefe;
  if (!j || !j.vivos) return;
  const o = j.aros[--j.vivos];
  emitir(o.position, 30, ['#ffffff', '#ffe066'], { vel: 6 });
  o.removeFromParent();
  golpeado('jefe'); temblor(0.35); pausaGolpe(0.08);
}
export function ataqueJefe(alLlegar) {
  const m = E.actores.get('jefe');
  if (!m) return alLlegar && alLlegar();
  m.reproducir(m.acc.atacar, { unaVez: true }); m.tAnim = 0.9;
  const desde = m.grupo.position.clone().setY(m.alto * 0.7);
  const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: m.color, emissive: m.color, emissiveIntensity: 1 }));
  bola.position.copy(desde); E.escena.add(bola);
  let t = 0;
  const fin = () => { bola.removeFromParent(); bola.geometry.dispose(); bola.material.dispose(); };
  E.efectos.push({ paso: (dt) => { t += dt / 0.6; bola.position.lerpVectors(desde, E.heroe.grupo.position.clone().setY(1.3), Math.min(1, t)); bola.rotation.y += dt * 9; emitir(bola.position, 2, [m.color, '#ffffff'], { vel: 1, grav: 0, vida: 0.35 }); if (t >= 1) { fin(); alLlegar && alLlegar(); return false; } return true; }, fin });
}
// El jefe crece o encoge sin perder su sitio; su silueta (para los carteles) va con él.
function tallarJefe(m, alto) {
  const k = alto / m.alto0;
  m.alto = alto;
  m.raiz.scale.setScalar(k);
  m.sombra.scale.setScalar(k);
  m.sil = { medio: m.sil0.medio * k, bajo: m.sil0.bajo * k, alto: m.sil0.alto * k };
}
export function quitarJefe() {
  if (E.jefe) { for (const o of E.jefe.aros) o.removeFromParent(); E.jefe = null; }
  quitarMonstruo('jefe');
}

// ---------- fuegos artificiales ----------
export function fiesta(si) { E.fiesta = si; if (si) heroeCelebra(); }
let tFuego = 0;
export let alFuego = null;
export function ponerAlFuego(f) { alFuego = f; }

export function temblor(t) { E.trauma = Math.min(1, E.trauma + t); }
export function pausaGolpe(seg) { E.pausaGolpeHasta = Math.max(E.pausaGolpeHasta, performance.now() + seg * 1000); }

// ---------- posiciones en pantalla ----------
const _p = new THREE.Vector3();
export function aPantalla(v) {
  _p.copy(v).project(E.camara);
  return { x: (_p.x * 0.5 + 0.5) * innerWidth, y: (-_p.y * 0.5 + 0.5) * innerHeight, delante: _p.z > -1 && _p.z < 1 };
}
export function cabeza(id) {
  const m = E.actores.get(id);
  if (!m) return null;
  return aPantalla(_p2.set(m.grupo.position.x, m.grupo.position.y + m.alto * m.grupo.scale.y + 0.12, m.grupo.position.z));
}
const _p2 = new THREE.Vector3();
export function centro(id) { const m = E.actores.get(id); return m ? aPantalla(_p2.set(m.grupo.position.x, m.grupo.position.y + m.alto * (m.esJefe ? (E.vertical ? 0.2 : 0.34) : 0.5), m.grupo.position.z)) : null; }
export function posHeroe(alto = 1.5) { return aPantalla(_p2.copy(E.heroe.grupo.position).setY(alto)); }

// ---------- vistas de cámara ----------
function posVista(v) {
  const h = E.camino.hasta, vert = E.vertical;
  if (v === 'menu') return vert ? { p: [h.x + 0.4, 3.4, h.z + 8.2], m: [h.x, 1.9, h.z - 1.5] } : { p: [h.x + 5.6, 3.1, h.z + 7.6], m: [h.x + 2.6, 1.8, h.z - 1.4] };
  if (v === 'jefe') return centradaEnCero(vert ? VISTA_JEFE_VERTICAL : VISTAS_JEFE[0]);
  if (v === 'tienda') return { p: [h.x, 2.9, h.z + 9], m: [h.x, 1.75, h.z] };
  if (v === 'final') return vert ? { p: [h.x, 3.8, h.z + 10], m: [h.x, 3.6, h.z - 3] } : { p: [h.x + 6, 3.6, h.z + 9], m: [h.x + 3, 3.4, h.z - 4] };
  if (v === 'pizarra') return { p: [0, 4.6, 10], m: [0, 1.3, -2.5] };
  if (v === 'ganador') { const f = E.foco || h, s = E.focoEscala || 1; return { p: [f.x, 2.9 * s, f.z + 10.5 * s], m: [f.x, 1.45 * s, f.z] }; }
  if (v === 'clase') return vert ? { p: [0, 7, 9], m: [0, 2.8, -6] } : { p: [0, 6, 9], m: [0, 2.6, -6] };
  return vert ? { p: [0, 10.4, 11.6], m: [0, 0.2, -6.2] } : { p: [0.1, 7.0, 9.4], m: [0, 0.7, -4.6] };
}
// Amortiguador crítico: el valor arranca y frena con suavidad, sin saltos ni rebotes (llega en cerca de un segundo).
const SUAVE = 0.36;
function amortiguar(o, k, vel, i, objetivo, dt) {
  const w = 2 / SUAVE, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const c = o[k] - objetivo, t = (vel[i] + w * c) * dt;
  vel[i] = (vel[i] - w * t) * e;
  o[k] = objetivo + (c + t) * e;
}
const VEL = new Float64Array(9);
function moverCamara(dt) {
  ['x', 'y', 'z'].forEach((k, i) => { amortiguar(E.camPos, k, VEL, i, E.camPosObj[k], dt); amortiguar(E.camMira, k, VEL, 3 + i, E.camMiraObj[k], dt); });
  const p = E.proy, o = E.proyObj;
  if (!p) return;
  const antes = p.fov + p.dx + p.dy;
  amortiguar(p, 'fov', VEL, 6, o.fov, dt); amortiguar(p, 'dx', VEL, 7, o.dx, dt); amortiguar(p, 'dy', VEL, 8, o.dy, dt);
  if (Math.abs(p.fov + p.dx + p.dy - antes) > 0.005) aplicarProyeccion();
}
function aplicarProyeccion() {
  const w = innerWidth, h = innerHeight, cam = E.camara, p = E.proy;
  cam.fov = p.fov;
  if (Math.abs(p.dx) > 0.25 || Math.abs(p.dy) > 0.25) cam.setViewOffset(w, h, p.dx, p.dy, w, h); else cam.clearViewOffset();
  cam.updateProjectionMatrix();
}
// Sin transición solo al cambiar de mundo o al girar la pantalla (la escena entera es otra).
export function vista(v, inmediato = false) {
  E.vista = v;
  if (!E.camino) return;
  const x = posVista(v);
  E.camPosObj.set(...x.p); E.camMiraObj.set(...x.m);
  ajustarProyeccion(inmediato);
  if (inmediato) { E.camPos.copy(E.camPosObj); E.camMira.copy(E.camMiraObj); VEL.fill(0); }
  const hr = E.heroe;
  if (hr) hr.grupo.rotation.y = v === 'menu' || v === 'final' || v === 'tienda' ? 0.45 : Math.atan2(E.camino.desde.x - E.camino.hasta.x, E.camino.desde.z - E.camino.hasta.z);
}
// Cámaras del jefe: bajas y mirando hacia arriba, para que imponga. La primera es la de siempre (y la única en vertical);
// las demás son panorámicas (solo ordenador). En cada una se calcula cuánto bajar la mirada para que Cero quede justo
// sobre los botones y cuánto puede medir el jefe sin meterse bajo la interfaz.
const VISTA_JEFE_VERTICAL = { p: [0, 7, 12], m: [0, 3.4, -4.6] };
const VISTAS_JEFE = [
  { p: [0.2, 7, 11.2], m: [-0.2, 3.2, -4] },
  { p: [-8.5, 4.8, 8], m: [0.4, 3.6, -4] },
  { p: [9, 5.4, 8.5], m: [-0.8, 3.6, -4] },
  { p: [-2.5, 8, 11.5], m: [0, 2.8, -4] },
  { p: [-5, 2.8, 9.5], m: [0.4, 4.2, -4] },
];
let iVista = 0;
const _cj = new THREE.PerspectiveCamera(), _vj = new THREE.Vector3(), _derj = new THREE.Vector3();
// Las cámaras del jefe se definen con Cero en x = 0; se desplazan hasta donde esté Cero.
const centradaEnCero = (v) => ({ p: [v.p[0] + E.camino.hasta.x, v.p[1], v.p[2]], m: [v.m[0] + E.camino.hasta.x, v.m[1], v.m[2]] });
function evaluarVistaJefe(v, jefe) {
  v = centradaEnCero(v);
  const w = innerWidth, h = innerHeight, o = E.proyObj;
  // sitio libre: bajo el marcador más el cartel del jefe, y sobre los botones
  const techo = E.margen.arriba + Math.max(!E.vertical && h < 600 ? 84 : 64, h * (E.vertical ? 0.105 : 0.12)), suelo = h - E.margen.abajo * 0.88;
  _cj.fov = o.fov; _cj.aspect = w / h; _cj.near = 0.1; _cj.far = 500;
  if (o.dx || o.dy) _cj.setViewOffset(w, h, o.dx, o.dy, w, h); else _cj.clearViewOffset();
  _cj.updateProjectionMatrix();
  const mirar = (dy) => { _cj.position.set(...v.p); _cj.lookAt(v.m[0], v.m[1] + dy, v.m[2]); _cj.updateMatrixWorld(); };
  const aqui = (x, y, z) => { _vj.set(x, y, z).project(_cj); return { x: (_vj.x * 0.5 + 0.5) * w, y: (-_vj.y * 0.5 + 0.5) * h, delante: _vj.z < 1 }; };
  const c = sitioHeroe();
  let lo = -9, hi = 11; // subir la mirada baja la imagen
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; mirar(m); if (aqui(c.x, 0, c.z).y > suelo) hi = m; else lo = m; }
  const dy = lo;
  mirar(dy);
  const heroe = aqui(c.x, 1.5, c.z);
  const j = sitioJefe(), s = jefe.sil0, base = jefe.flota ? 0.5 : 0;
  _derj.setFromMatrixColumn(_cj.matrixWorld, 0).setY(0).normalize();
  const cabe = (alto) => {
    const k = alto / jefe.alto0;
    if (aqui(j.x, base + s.alto * k, j.z).y < techo) return false;
    // el cuerpo (las puntas de las alas pueden salirse un poco) dentro de la pantalla
    for (const lado of [-1, 1]) { const q = aqui(j.x + _derj.x * lado * s.medio * k * 0.56, base + alto * 0.5, j.z + _derj.z * lado * s.medio * k * 0.56); if (q.x < 0 || q.x > w) return false; }
    return true;
  };
  let a = 1, b = jefe.altoMax;
  if (cabe(b)) a = b; else for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (cabe(m)) a = m; else b = m; }
  return { dy, alto: a, heroeBien: heroe.delante && heroe.x > 30 && heroe.x < w - 30 };
}
// La cámara en su encuadre final (sin el amortiguador): sirve para colocar cosas según la interfaz.
function camaraObjetivo() {
  const w = innerWidth, h = innerHeight, o = E.proyObj || { fov: 40, dx: 0, dy: 0 };
  _cj.fov = o.fov; _cj.aspect = w / h; _cj.near = 0.1; _cj.far = 500;
  if (Math.abs(o.dx) > 0.25 || Math.abs(o.dy) > 0.25) _cj.setViewOffset(w, h, o.dx, o.dy, w, h); else _cj.clearViewOffset();
  _cj.updateProjectionMatrix();
  _cj.position.copy(E.camPosObj); _cj.lookAt(E.camMiraObj); _cj.updateMatrixWorld();
  return _cj;
}
// Punto del suelo (altura y) que se verá en el píxel (px, py).
export function sueloEn(px, py, y = 0) {
  const c = camaraObjetivo();
  const d = new THREE.Vector3((px / innerWidth) * 2 - 1, -(py / innerHeight) * 2 + 1, 0.5).unproject(c).sub(c.position).normalize();
  return c.position.clone().addScaledVector(d, (y - c.position.y) / d.y);
}
export function enPantallaObjetivo(v) {
  _vj.copy(v).project(camaraObjetivo());
  return { x: (_vj.x * 0.5 + 0.5) * innerWidth, y: (-_vj.y * 0.5 + 0.5) * innerHeight };
}
// Pose de victoria: el brazo de la varita, estirado hacia arriba sobre la animación de reposo (el modelo no trae
// ninguna de victoria y la voltereta no vale). Se aplica después de actualizar el mezclador; w = 0…1 la funde.
const _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vt = new THREE.Vector3(), _vl = new THREE.Vector3();
const _qa = new THREE.Quaternion(), _qw = new THREE.Quaternion(), _qh = new THREE.Quaternion(), _qp = new THREE.Quaternion();
export function poseVictoria(h, w) {
  if (!h.brazo) { const b = {}; h.modelo.traverse((o) => { if (o.name === 'UpperArmR') b.ua = o; else if (o.name === 'LowerArmR') b.la = o; else if (o.name === 'FistR') b.pu = o; else if (o.name === 'Torso') b.to = o; }); h.brazo = b; }
  const { ua, la, pu, to } = h.brazo;
  if (!ua || !la || !pu || !to || w <= 0) return;
  h.grupo.updateMatrixWorld(true);
  to.getWorldPosition(_vt); ua.getWorldPosition(_vl);
  _vl.sub(_vt).setY(0).normalize(); // hacia fuera, por el lado del brazo
  // En diagonal (fuera, arriba y algo adelante): recto hacia arriba la mano queda escondida tras la cabeza grande.
  const giro = h.grupo.rotation.y, fx = Math.sin(giro), fz = Math.cos(giro);
  const arriba = _vt.set(_vl.x * 0.9 + fx * 0.4, 1.05, _vl.z * 0.9 + fz * 0.4).normalize();
  for (const [hueso, hijo] of [[ua, la], [la, pu]]) {
    hueso.getWorldPosition(_va); hijo.getWorldPosition(_vb);
    _qa.setFromUnitVectors(_vb.sub(_va).normalize(), arriba);
    _qw.identity().slerp(_qa, Math.min(1, w));
    hueso.getWorldQuaternion(_qh); hueso.parent.getWorldQuaternion(_qp);
    hueso.quaternion.copy(_qp.invert().multiply(_qw.multiply(_qh)));
    hueso.updateMatrixWorld(true);
  }
  // y la varita (su eje +Y), en alto: casi vertical, algo hacia fuera
  const vara = h.orbe && h.orbe.parent;
  if (vara && vara.parent) {
    if (!vara.userData.giro0) vara.userData.giro0 = vara.quaternion.clone();
    _vt.set(_vl.x * 0.35 + fx * 0.15, 1, _vl.z * 0.35 + fz * 0.15).normalize();
    _qa.setFromUnitVectors(_vb.set(0, 1, 0), _vt); // giro en el mundo que la deja así
    vara.parent.getWorldQuaternion(_qp);
    _qw.copy(_qp.invert().multiply(_qa)); // en el espacio de la mano
    vara.quaternion.copy(vara.userData.giro0).slerp(_qw, Math.min(1, w));
  }
}
function aplicarVistaJefe(v, dy) { v = centradaEnCero(v); E.camPosObj.set(...v.p); E.camMiraObj.set(v.m[0], v.m[1] + dy, v.m[2]); }
// Se llama cada vez que cambia el encuadre (empieza el jefe, giro de pantalla, cambios en la interfaz).
function encuadrarJefe() {
  const jefe = E.actores.get('jefe');
  if (E.vista !== 'jefe' || !jefe || !jefe.sil0 || !E.heroe || !E.camino) return;
  const principal = E.vertical ? VISTA_JEFE_VERTICAL : VISTAS_JEFE[0];
  const r = evaluarVistaJefe(principal, jefe);
  jefe.altoObj = Math.max(jefe.altoMin, r.alto);
  if (!E.vertical && iVista) { const x = evaluarVistaJefe(VISTAS_JEFE[iVista], jefe); aplicarVistaJefe(VISTAS_JEFE[iVista], x.dy); }
  else { iVista = 0; aplicarVistaJefe(principal, r.dy); }
}
export function siguienteVistaJefe() {
  const jefe = E.actores.get('jefe');
  if (E.vertical || !E.camino || !jefe) return;
  for (let k = 1; k <= VISTAS_JEFE.length; k++) {
    const i = (iVista + k) % VISTAS_JEFE.length;
    const r = evaluarVistaJefe(VISTAS_JEFE[i], jefe);
    if (i && (!r.heroeBien || r.alto < jefe.altoObj * 0.9)) continue; // taparía a alguno: se salta
    iVista = i;
    aplicarVistaJefe(VISTAS_JEFE[i], r.dy);
    return;
  }
}
// Huecos ocupados por la interfaz (px): la imagen se centra en la zona libre.
export function margenes(arriba, abajo, derecha = 0) {
  if (Math.abs(E.margen.arriba - arriba) < 2 && Math.abs(E.margen.abajo - abajo) < 2 && Math.abs((E.margen.derecha || 0) - derecha) < 2) return;
  E.margen = { arriba, abajo, derecha };
  ajustarProyeccion();
}
function ajustarProyeccion(inmediato = false) {
  const w = innerWidth, h = innerHeight, asp = w / h, cam = E.camara;
  if (!cam) return;
  if (E.vista === 'tienda') {
    // Cero, entero y centrado en el hueco que deja el panel (encima en vertical, al lado en horizontal)
    const dcha = E.margen.derecha || 0, alto = Math.max(h * 0.3, h - E.margen.abajo), ancho = Math.max(w * 0.3, w - dcha), dist = 9.1;
    const grados = (tan) => (2 * Math.atan(tan) * 180) / Math.PI;
    cam.aspect = asp;
    E.proyObj = { fov: Math.min(80, Math.max(grados((5 * h) / (alto * 2 * dist)), grados((3.6 * w) / (ancho * 2 * dist * asp)))), dx: dcha / 2, dy: E.margen.abajo / 2 };
    if (inmediato || !E.proy) { E.proy = { ...E.proyObj }; VEL.fill(0, 6); }
    aplicarProyeccion();
    return;
  }
  const juego = E.vista !== 'menu' && E.vista !== 'final' && E.vista !== 'ganador';
  const libre = juego ? Math.max(h * 0.45, h - E.margen.arriba - E.margen.abajo) : h;
  const hfov = ((asp < 0.9 ? 44 : 60) * Math.PI) / 180;
  const vfovAncho = (2 * Math.atan(Math.tan(hfov / 2) / asp) * 180) / Math.PI;
  // en la zona libre debe caber al menos el campo vertical de referencia
  const ref = asp < 0.9 ? 44 : 35;
  const base = (2 * Math.atan(Math.tan((ref * Math.PI) / 360) * (h / libre)) * 180) / Math.PI;
  cam.aspect = asp;
  const fov = Math.min(78, Math.max(vfovAncho, base));
  const dy = juego ? Math.round((E.margen.abajo - E.margen.arriba) / 2) : 0;
  const dx = 0; // siempre centrada: desplazarla según la pregunta solo mareaba
  E.proyObj = { fov, dx, dy };
  if (inmediato || !E.proy) { E.proy = { ...E.proyObj }; VEL.fill(0, 6); }
  aplicarProyeccion();
  encuadrarJefe();
}

// ---------- Look retro CRT (heredado de Palabrones, con sus correcciones) ----------
const RETRO_MSAA = 4;
const RETRO = { activo: false, verificar: 0, sinMsaa: false, comp: null, uni: null, escena: null, cam: null, w: 2, h: 2, kd: 3 };
const CRT_FRAG = `
uniform sampler2D tDiffuse; uniform vec2 baja; uniform float kd;
void main() {
  vec2 pos = gl_FragCoord.xy;
  vec2 cel = floor(pos / kd);
  vec3 c = texture2D(tDiffuse, (cel + 0.5) / baja).rgb;
  float n = fract(52.9829189 * fract(dot(cel, vec2(0.06711056, 0.00583715))));
  c = floor(c * 63.0 + n) / 63.0;
  vec2 f = fract(pos / kd);
  float sl = 1.0 + 0.3 * (sin(f.y * 3.14159265) - 0.63662);
  vec3 m = vec3(1.0);
  if (mod(kd, 3.0) < 0.5) { float sub = floor(f.x * 3.0); m += 0.18 * (vec3(float(sub < 0.5), float(sub > 0.5 && sub < 1.5), float(sub > 1.5)) - 0.33333); }
  gl_FragColor = vec4(clamp(c * sl * m, 0.0, 1.0), 1.0);
}`;
function prepararRetro() {
  RETRO.uni = { tDiffuse: { value: null }, baja: { value: new THREE.Vector2(2, 2) }, kd: { value: 3 } };
  const m = new THREE.ShaderMaterial({ uniforms: RETRO.uni, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: CRT_FRAG, depthTest: false, depthWrite: false, toneMapped: false });
  RETRO.escena = new THREE.Scene(); RETRO.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; RETRO.escena.add(q);
  if (!E.compositor) {
    RETRO.comp = new EffectComposer(E.renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.UnsignedByteType, samples: RETRO_MSAA }));
    RETRO.paso = new RenderPass(E.escena, E.camara);
    RETRO.comp.addPass(RETRO.paso);
    RETRO.comp.addPass(new OutputPass());
  }
}
function verificarRetro(comp) {
  const r = E.renderer, gl = r.getContext();
  r.setRenderTarget(comp.readBuffer);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError();
  r.setRenderTarget(null);
  if (ok) return;
  if (comp.renderTarget1.samples > 0) { for (const rt of [comp.renderTarget1, comp.renderTarget2]) { rt.samples = 0; rt.dispose(); } RETRO.verificar = 2; RETRO.sinMsaa = true; }
  else { console.warn('look retro no disponible'); RETRO.activo = false; if (E.alFalloRetro) E.alFalloRetro(); }
}
function pintar() {
  const r = E.renderer, otra = E.otraEscena;
  const escena = otra ? otra.escena : E.escena, camara = otra ? otra.camara : E.camara;
  const comp = E.compositor || RETRO.comp;
  const paso = E.pasoRender || RETRO.paso;
  if (comp && paso) { paso.scene = escena; paso.camera = camara; if (E.ao) { E.ao.scene = escena; E.ao.camera = camara; } }
  if (!RETRO.activo) { if (E.compositor) E.compositor.render(); else r.render(escena, camara); return; }
  comp.render();
  if (RETRO.verificar > 0 && --RETRO.verificar === 0) verificarRetro(comp);
  RETRO.uni.tDiffuse.value = comp.readBuffer.texture;
  r.setRenderTarget(null); r.render(RETRO.escena, RETRO.cam);
}

// Zoom de la página respecto a la pantalla (Safari con la página reducida): evita dibujar 4 veces los píxeles.
function zoomPagina() {
  if (!(matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches)) return 1;
  const sMin = Math.min(screen.width || 0, screen.height || 0), iMin = Math.min(innerWidth, innerHeight);
  return sMin > 0 && iMin > sMin * 1.05 ? Math.max(0.25, sMin / iMin) : 1;
}
const MEDIA = { escala: 1 };
export function escalaDibujo(k) { MEDIA.escala = k; if (E.renderer) ajustarTamano(); }
function ajustarTamano() {
  const w = innerWidth, h = innerHeight;
  const vertical = h > w * 1.05;
  const girada = vertical !== E.vertical;
  if (girada) {
    E.vertical = vertical;
    if (E.clave) reconstruir();
  }
  const r = E.renderer, z = zoomPagina(), dpr = (window.devicePixelRatio || 1) * z;
  r.setPixelRatio(RETRO.activo ? Math.min(dpr, 3) : E.pixelRatioBase * z * MEDIA.escala);
  r.setSize(w, h, false);
  const pr = r.getPixelRatio(), comp = E.compositor || RETRO.comp;
  let escalaPx;
  if (RETRO.activo) {
    const bw = Math.round(w * pr), bh = Math.round(h * pr);
    const tactil = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
    if (tactil || w < 700 || h < 480) { const k = Math.min(bw, bh) / 240; RETRO.kd = k >= 4.5 ? Math.round(k / 3) * 3 : Math.max(3, Math.round(k)); }
    else RETRO.kd = Math.max(3, Math.round(bh / 1080) * 3);
    if (MEDIA.escala < 1) RETRO.kd = Math.round(RETRO.kd / MEDIA.escala);
    RETRO.w = Math.max(2, Math.ceil(bw / RETRO.kd)); RETRO.h = Math.max(2, Math.ceil(bh / RETRO.kd));
    const msaa = RETRO.sinMsaa ? 0 : comp === RETRO.comp || r.extensions.has('EXT_color_buffer_float') ? RETRO_MSAA : 0;
    for (const rt of [comp.renderTarget1, comp.renderTarget2]) if (rt.samples !== msaa) { rt.samples = msaa; rt.dispose(); }
    comp.renderToScreen = false;
    comp.setPixelRatio(1); comp.setSize(RETRO.w, RETRO.h);
    if (E.fxaa) E.fxaa.enabled = false;
    RETRO.uni.baja.value.set(RETRO.w, RETRO.h); RETRO.uni.kd.value = RETRO.kd;
    escalaPx = RETRO.h * 0.55;
  } else {
    if (E.compositor) { comp.setPixelRatio(pr); comp.setSize(w, h); if (E.fxaa) { E.fxaa.enabled = true; E.fxaa.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr)); } }
    escalaPx = h * 0.55 * pr;
  }
  if (E.ao) E.ao.enabled = MEDIA.escala === 1;
  P.puntos.material.uniforms.escalaPx.value = escalaPx;
  const amb = E.mundo && E.mundo.ambiente;
  if (amb) amb.puntos.material.size = amb.puntos.material.userData.base * (escalaPx / (pr * h * 0.55));
  vista(E.vista, girada);
}

// ---------- iniciar ----------
export function iniciar(canvas, { calidad = 'alta', retro = false } = {}) {
  E.calidad = calidad;
  const r = new THREE.WebGLRenderer({ canvas, antialias: calidad !== 'alta' && !retro, depth: !retro, powerPreference: 'high-performance' });
  E.pixelRatioBase = Math.min(window.devicePixelRatio || 1, calidad === 'alta' ? 1.25 : 1);
  r.setPixelRatio(E.pixelRatioBase);
  r.setSize(innerWidth, innerHeight, false);
  r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.info.autoReset = false;
  E.renderer = r;
  crearParticulas();
  E.escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(r);
  E.entorno = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  E.escena.environment = E.entorno; E.escena.environmentIntensity = 0.42;
  E.camara = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 500);
  E.escena.add(E.camara);
  E.camPos = new THREE.Vector3(0, 7, 10); E.camMira = new THREE.Vector3(0, 1, -5);
  E.camPosObj = E.camPos.clone(); E.camMiraObj = E.camMira.clone();
  E.hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.1); E.escena.add(E.hemi);
  const sol = new THREE.DirectionalLight(0xffffff, 2.6);
  sol.position.set(9, 17, 8); sol.castShadow = true;
  const tam = calidad === 'alta' ? 2048 : 1024;
  sol.shadow.mapSize.set(tam, tam);
  Object.assign(sol.shadow.camera, { near: 1, far: 70, left: -19, right: 19, top: 22, bottom: -22 });
  sol.target.position.set(0, 0, -8);
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.04;
  E.escena.add(sol, sol.target); E.sol = sol;
  E.escena.add(P.puntos);
  const marca = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.32, 40), new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.95, depthWrite: false }));
  marca.rotation.x = -Math.PI / 2; marca.visible = false; marca.renderOrder = 2; E.marca = marca; E.escena.add(marca);
  if (calidad === 'alta') {
    const comp = new EffectComposer(r);
    E.pasoRender = new RenderPass(E.escena, E.camara);
    comp.addPass(E.pasoRender);
    const ao = new GTAOPass(E.escena, E.camara, innerWidth, innerHeight);
    ao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.5, thickness: 1, scale: 1.1, samples: 10 });
    ao.blendIntensity = 0.8;
    comp.addPass(ao);
    comp.addPass(new OutputPass()); // sin bloom ni mapa de tonos: lavaban la imagen
    E.fxaa = new ShaderPass(FXAAShader);
    comp.addPass(E.fxaa);
    E.compositor = comp; E.ao = ao;
  }
  if (retro) { prepararRetro(); RETRO.activo = true; RETRO.verificar = 3; }
  E.vertical = innerHeight > innerWidth * 1.05;
  window.addEventListener('resize', ajustarTamano);
  ajustarTamano();
  let antes = performance.now(), cuadros = 0, tFps = antes;
  r.setAnimationLoop(() => {
    const ahora = performance.now();
    const real = Math.min(Math.max((ahora - antes) / 1000, 0), 0.1); antes = ahora;
    E.reloj += real;
    const dt = ahora < E.pausaGolpeHasta ? real * 0.06 : real;
    cuadros++;
    if (ahora - tFps > 500) { E.fps = (cuadros * 1000) / (ahora - tFps); cuadros = 0; tFps = ahora; }
    r.info.reset();
    if (E.alActualizar) E.alActualizar(dt, real);
    if (E.otraEscena) E.otraEscena.actualizar(dt, real);
    else if (E.mundo) actualizar(dt, real);
    if (E.mundo || E.otraEscena) pintar();
    if (E.alDibujar) E.alDibujar(real);
  });
  window.__renderer = r;
  return E;
}

// ---------- bucle ----------
const _v = new THREE.Vector3();
function actualizar(dt, real) {
  const t = E.reloj;
  const k = 1 - Math.exp(-real * 3.2);
  moverCamara(real);
  const menu = E.vista === 'menu' || E.vista === 'final';
  const ox = menu ? Math.sin(t * 0.22) * 0.45 : 0, oy = menu ? Math.sin(t * 0.31) * 0.12 : 0;
  E.trauma = Math.max(0, E.trauma - real * 1.5);
  const s = E.trauma * E.trauma;
  E.camara.position.set(E.camPos.x + ox + s * 0.35 * Math.sin(t * 47), E.camPos.y + oy + s * 0.28 * Math.sin(t * 61), E.camPos.z);
  _v.copy(E.camMira);
  E.camara.lookAt(_v);
  E.camara.rotation.z += s * 0.03 * Math.sin(t * 37);
  // frenesí: la cámara se acerca un poco
  const zoom = 1 + E.zoomCerca * 0.07;
  if (Math.abs(E.camara.zoom - zoom) > 0.001) { E.camara.zoom += (zoom - E.camara.zoom) * k; E.camara.updateProjectionMatrix(); }
  E.camara.updateMatrixWorld();

  const parado = E.pausado;
  const d = parado ? 0 : dt;
  for (const f of E.mundo.animados) f(dt, t);
  actualizarAmbiente(dt, t);

  const h = E.heroe;
  if (h) {
    h.mixer.update(dt);
    if (h.tAnim > 0) { h.tAnim -= dt; if (h.tAnim <= 0 && !h.caido && !E.fiesta) { h.estado = 'quieto'; h.reproducir(h.acc.quieto, { fundido: 0.2 }); } }
    if (E.camino) { const s = sitioHeroe(), k2 = 1 - Math.exp(-real * 4); h.grupo.position.x += (s.x - h.grupo.position.x) * k2; h.grupo.position.z += (s.z - h.grupo.position.z) * k2; }
    h.grupo.position.y = SUELO_HEROE;
    animarAspecto(h, t);
  }

  for (const m of E.actores.values()) {
    m.mixer.update(dt);
    if (m.estado === 'resto') continue;
    m.t += d;
    if (m.tAnim > 0) { m.tAnim -= dt; if (m.tAnim <= 0 && m.estado === 'vivo') m.reproducir(m.andando ? m.acc.andar : m.acc.quieto, { fundido: 0.2 }); }
    if (m.estado === 'vivo') {
      colocar(m);
      const e = Math.min(1, m.grupo.scale.y + dt * 3.2);
      const rebote = e < 1 ? 1 + Math.sin(e * Math.PI) * 0.25 : 1;
      m.grupo.scale.set(e * (e < 1 ? 1 / rebote : 1), e * rebote, e * (e < 1 ? 1 / rebote : 1));
      if (m.grupo.userData.flash > 0) { m.grupo.userData.flash -= dt; m.grupo.position.x += Math.sin(t * 80) * 0.08; }
    } else if (m.estado === 'partido') {
      // aplastar y estirar antes de desaparecer
      m.t += dt - d;
      const q = Math.min(1, m.t / 0.22);
      m.grupo.scale.set(1 + Math.sin(q * Math.PI) * 0.45 - q * q, 1 - Math.sin(q * Math.PI) * 0.35 + (q > 0.6 ? (q - 0.6) * 0.6 : 0) - q * q * 0.9, 1 + Math.sin(q * Math.PI) * 0.45 - q * q);
      if (q >= 1) quitarMonstruo(m.id);
    } else if (m.estado === 'ataca') {
      m.t += dt - d;
      const q = Math.min(1, m.t / 0.55);
      const fin = h.grupo.position;
      puntoCamino(m.p, m.carril, _v);
      m.grupo.position.lerpVectors(_v, fin, Math.sin(Math.min(1, q * 1.2) * Math.PI / 2) * 0.82);
      m.grupo.position.y += Math.sin(q * Math.PI) * 0.8;
      if (q > 0.72) m.grupo.scale.multiplyScalar(0.86);
      if (q >= 1) quitarMonstruo(m.id);
    } else if (m.estado === 'fuera') {
      m.t += dt - d;
      m.grupo.scale.multiplyScalar(1 - dt * 6);
      if (m.t > 0.4) quitarMonstruo(m.id);
    }
  }
  // aro del objetivo
  const obj = E.objetivo && E.actores.get(E.objetivo);
  E.marca.visible = !!(obj && obj.estado === 'vivo' && !obj.esJefe);
  if (E.marca.visible) { E.marca.position.set(obj.grupo.position.x, 0.09, obj.grupo.position.z); E.marca.scale.setScalar(1 + Math.sin(t * 6) * 0.07); E.marca.rotation.z = t; }
  if (E.jefe) {
    const m = E.actores.get('jefe');
    if (m && m.rey && m.estado === 'vivo' && Math.random() < dt * 22) {
      const a = Math.random() * Math.PI * 2, d = m.alto * (0.12 + Math.random() * 0.24);
      emitir(_p2.set(m.grupo.position.x + Math.cos(a) * d, 0.2, m.grupo.position.z + Math.sin(a) * d * 0.6).clone(), 1, ['#ff3b1f', '#ff9d1c', '#ffd21a'], { vel: 0.5, grav: -2.2, vida: 1.1, tam: 0.35, disp: 0.2 });
    }
    if (m && m.sil0 && m.estado === 'vivo' && Math.abs(m.alto - m.altoObj) > 0.02) tallarJefe(m, m.alto + (m.altoObj - m.alto) * (1 - Math.exp(-real * 4)));
    E.jefe.aros.forEach((o, i) => {
      if (i >= E.jefe.vivos || !m) return;
      const a = t * 0.7 + (i / E.jefe.aros.length) * Math.PI * 2;
      o.position.set(m.grupo.position.x + Math.cos(a) * m.alto * (E.vertical ? 0.36 : 0.55), m.alto * 0.4 + Math.sin(t * 2 + i) * 0.2, m.grupo.position.z + Math.sin(a) * m.alto * 0.4);
      o.rotation.y = t * 2;
    });
  }
  for (let i = E.efectos.length - 1; i >= 0; i--) if (!E.efectos[i].paso(dt)) E.efectos.splice(i, 1);
  if (E.fiesta) {
    tFuego -= dt;
    if (tFuego <= 0) {
      tFuego = 0.28 + Math.random() * 0.35;
      const cols = ['#ff5a5a', '#ffd23f', '#4fd36a', '#43b6ff', '#c76bff'];
      const c = cols[Math.floor(Math.random() * cols.length)];
      const p = new THREE.Vector3(-10 + Math.random() * 20, 5 + Math.random() * 7, -14 - Math.random() * 8);
      emitir(p, 90, [c, '#ffffff'], { vel: 9, grav: 4, vida: 1.4, tam: 0.6, arriba: 1, minArriba: -0.5, disp: 0.1 });
      if (alFuego) alFuego();
    }
  }
  actualizarParticulas(dt);
}

// ---------- mundos ----------
function reconstruir() {
  const T = MUNDOS_3D[E.clave];
  const amb = E.mundo && E.mundo.ambiente;
  if (amb) { amb.puntos.removeFromParent(); amb.puntos.geometry.dispose(); amb.puntos.material.dispose(); }
  liberarMundo(E.mundo);
  E.camino = caminoSegunPantalla(E.vertical);
  const m = construirMundo(E.clave, E.camino, E.calidad);
  m.ambiente = crearAmbiente(T.ambiente);
  E.escena.add(m.grupo, m.ambiente.puntos);
  E.mundo = m;
  E.escena.fog = new THREE.Fog(T.niebla, T.nieblaD[0], T.nieblaD[1]);
  E.hemi.color.set(T.hemi[0]); E.hemi.groundColor.set(T.hemi[1]); E.hemi.intensity = T.hemi[2];
  E.sol.intensity = T.sol; E.sol.color.set(T.solColor);
  colocarHeroe();
}
export const cargado = (clave) => [...BASICOS, ...modelosMundo(clave)].every((n) => listo(n));
export async function prepararMundo(clave, aspecto, alProgreso) {
  await cargarVarios([...BASICOS, ...modelosMundo(clave)], alProgreso);
  if (!E.heroe) { E.heroe = crearHeroe(aspecto); E.escena.add(E.heroe.grupo); }
  const nuevo = E.clave !== clave || !E.mundo;
  quitarTodos();
  if (nuevo) { E.clave = clave; reconstruir(); }
  heroeLevantar(); fiesta(false);
  vista(E.vista, nuevo);
  if (nuevo) await precompilar();
}
// Carga en segundo plano el resto de modelos.
export async function precargarResto() {
  for (const k of Object.keys(MUNDOS_3D)) await cargarVarios(modelosMundo(k));
  await cargarVarios(Object.values(MODELO_ESPECIE));
}
export const cargarEspecies = () => cargarVarios(Object.values(MODELO_ESPECIE));
// Compila los sombreadores de lo que va a aparecer, para que no haya tirones la primera vez.
export async function precompilar() {
  const T = E.mundo.tema, temp = [];
  for (const n of [...T.monstruos, T.jefe.m]) {
    const c = copiaAnimada(n, 1.5);
    if (!c) continue;
    c.raiz.position.set(0, 0, -10); E.escena.add(c.raiz); temp.push(c);
  }
  const efectos = [new THREE.Mesh(geoCache(2, 0.5), matRuna(2))];
  efectos.forEach((o) => E.escena.add(o));
  try { await E.renderer.compileAsync(E.escena, E.camara); } catch (e) { /* sin precompilar */ }
  temp.forEach(liberarCopia); efectos.forEach((o) => o.removeFromParent());
}

// Dibuja una miniatura de un modelo (Restidex y tienda) y devuelve su dataURL.
const cacheMini = new Map();
export function miniatura(nombre, { tam = 160, tinte = null, silueta = false } = {}) {
  const clave = `${nombre}|${tam}|${tinte}|${silueta}`;
  if (cacheMini.has(clave)) return cacheMini.get(clave);
  const c = nombre === 'cero' ? crearHeroe() : copiaAnimada(nombre, 2);
  if (!c) return '';
  if (nombre === MODELO_REY) vestirRey(c);
  if (nombre === 'cero') { animarAspecto(c, 0); c.sombra.visible = false; c.raiz = c.grupo; }
  if (tinte) teñir(c.modelo, tinte, 0.8);
  if (silueta) c.modelo.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ color: '#aab2e0' }); });
  c.reproducir(c.acc.quieto); c.mixer.update(0.1);
  const esc = new THREE.Scene();
  esc.environment = E.entorno; esc.environmentIntensity = 0.5;
  esc.add(new THREE.HemisphereLight('#ffffff', '#445566', 1.2));
  const sol = new THREE.DirectionalLight('#ffffff', 2); sol.position.set(2, 4, 5); esc.add(sol);
  esc.add(c.raiz); c.raiz.rotation.y = 0.35 + (GIRO[nombre] || 0);
  c.raiz.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(c.raiz, true), medio = caja.getCenter(new THREE.Vector3()), med = caja.getSize(new THREE.Vector3());
  const radio = Math.max(med.x, med.y) * 0.58 || 1.2;
  const cam = new THREE.OrthographicCamera(-radio, radio, radio, -radio, 0.1, 50);
  cam.position.set(medio.x, medio.y + 0.5, medio.z + 10); cam.lookAt(medio);
  const rt = new THREE.WebGLRenderTarget(tam, tam, { samples: 4 });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const r = E.renderer, antes = r.getClearAlpha();
  r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); r.render(esc, cam);
  const px = new Uint8Array(tam * tam * 4);
  r.readRenderTargetPixels(rt, 0, 0, tam, tam, px);
  r.setRenderTarget(null); r.setClearAlpha(antes);
  const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = tam;
  const x = lienzo.getContext('2d'), img = x.createImageData(tam, tam);
  for (let y = 0; y < tam; y++) img.data.set(px.subarray((tam - 1 - y) * tam * 4, (tam - y) * tam * 4), y * tam * 4);
  x.putImageData(img, 0, 0);
  rt.dispose(); liberarCopia(c);
  const url = lienzo.toDataURL('image/png');
  cacheMini.set(clave, url);
  return url;
}
export function estadisticas() { const i = E.renderer.info.render; return { fps: Math.round(E.fps), llamadas: i.calls, triangulos: i.triangles }; }
export { THREE, alturaDe };
