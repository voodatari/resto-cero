// Resto Cero · Carga de los modelos GLB (con caché), fusión de mallas con esqueleto y copias.
import * as THREE from 'three';
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js';
import { clone as clonarEsqueleto } from './lib/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';

const cargador = new GLTFLoader();
const MODELOS = new Map(), LISTOS = new Map(), ALTURAS = new Map();

export function cargar(nombre) {
  if (!MODELOS.has(nombre)) {
    MODELOS.set(nombre, new Promise((ok, mal) => cargador.load(`modelos/${nombre}.glb?v=1.2.3`, ok, undefined, mal))
      .then((g) => { quitarMorph(g.scene); sanearPesos(g.scene); fusionarEsqueletos(g.scene); LISTOS.set(nombre, g); return g; })
      .catch((e) => { console.warn('modelo', nombre, e); MODELOS.delete(nombre); return null; }));
  }
  return MODELOS.get(nombre);
}
export async function cargarVarios(nombres, alProgreso) {
  let hechos = 0;
  const lista = [...new Set(nombres)];
  await Promise.all(lista.map((n) => cargar(n).then(() => { hechos++; if (alProgreso) alProgreso(hechos / lista.length); })));
}
export const listo = (n) => LISTOS.get(n) || null;

// Algún modelo trae «morph targets» que no se usan y rompen la copia fundida del decorado: se quitan.
function quitarMorph(raiz) {
  raiz.traverse((o) => {
    if (!o.isMesh || !Object.keys(o.geometry.morphAttributes).length) return;
    o.geometry.morphAttributes = {};
    delete o.morphTargetInfluences; delete o.morphTargetDictionary;
  });
}

// Algún modelo trae vértices con pesos de hueso nulos o no numéricos (salen volando y estropean las medidas).
function sanearPesos(raiz) {
  raiz.traverse((o) => {
    const w = o.isSkinnedMesh && o.geometry.attributes.skinWeight;
    if (!w) return;
    for (let i = 0; i < w.count; i++) {
      const s = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i);
      if (!(s > 0.001) || !isFinite(s)) w.setXYZW(i, 1, 0, 0, 0);
    }
  });
}

// Une las mallas con esqueleto que comparten huesos y no tienen textura en una sola, con el color de cada material en los
// vértices: un personaje de 17 piezas pasa a ser 1 llamada de dibujo (y 1 de sombra).
function fusionarEsqueletos(raiz) {
  raiz.updateMatrixWorld(true);
  const grupos = new Map();
  raiz.traverse((o) => {
    if (!o.isSkinnedMesh || Array.isArray(o.material) || o.material.map || o.material.transparent || o.material.name === 'Hair') return;
    const k = o.skeleton.bones.map((b) => b.uuid).join() + '|' + o.bindMatrix.elements.map((v) => v.toFixed(4)).join() + '|' + o.matrixWorld.elements.map((v) => v.toFixed(4)).join();
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(o);
  });
  for (const lista of grupos.values()) {
    if (lista.length < 2) continue;
    const geos = [], tramos = [];
    let inicio = 0;
    for (const m of lista) {
      const g = m.geometry, n = g.attributes.position.count, out = new THREE.BufferGeometry();
      const copiar = (nombre, tam, Tipo) => {
        const a = g.attributes[nombre], d = new Tipo(n * tam);
        for (let i = 0; i < n; i++) for (let c = 0; c < tam; c++) d[i * tam + c] = a.getComponent(i, c);
        out.setAttribute(nombre, new THREE.BufferAttribute(d, tam));
      };
      copiar('position', 3, Float32Array); copiar('normal', 3, Float32Array); copiar('skinIndex', 4, Uint16Array); copiar('skinWeight', 4, Float32Array);
      const col = new Float32Array(n * 3), c = m.material.color;
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      out.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const idx = g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i);
      out.setIndex(idx);
      geos.push(out);
      tramos.push({ nombre: m.material.name, desde: inicio, n });
      inicio += n;
    }
    const geo = mergeGeometries(geos, false);
    if (!geo) continue;
    const base = lista[0];
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.05, name: 'fusion' });
    const nueva = new THREE.SkinnedMesh(geo, mat);
    nueva.name = 'fusion';
    nueva.userData.tramos = tramos;
    nueva.position.copy(base.position); nueva.quaternion.copy(base.quaternion); nueva.scale.copy(base.scale);
    nueva.bind(base.skeleton, base.bindMatrix);
    base.parent.add(nueva);
    for (const m of lista) m.removeFromParent();
  }
}

// Cambia el color de los tramos (materiales originales) de una copia fusionada. regla(nombre) → color o null.
export function recolorear(obj, regla) {
  obj.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.tramos) {
      const geo = o.geometry.clone(), a = geo.attributes.color;
      for (const t of o.userData.tramos) {
        const c = regla(t.nombre);
        if (!c) continue;
        const col = new THREE.Color(c);
        for (let i = t.desde; i < t.desde + t.n; i++) a.setXYZ(i, col.r, col.g, col.b);
      }
      o.geometry = geo; o.userData.propia = true;
    } else {
      const c = regla(o.material.name);
      if (c) { o.material = o.material.clone(); o.material.color.set(c); o.userData.matPropio = true; }
    }
  });
}
// Tiñe todo el modelo mezclando con un color (para variar monstruos iguales).
export function teñir(obj, color, cuanto = 0.55) {
  const col = new THREE.Color(color);
  obj.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone(); o.userData.matPropio = true;
    if (o.material.vertexColors) {
      const geo = o.geometry.clone(), a = geo.attributes.color, c = new THREE.Color();
      for (let i = 0; i < a.count; i++) {
        c.fromBufferAttribute(a, i);
        const luz = c.r * 0.3 + c.g * 0.6 + c.b * 0.1;
        if (luz > 0.02 && luz < 0.7) c.lerp(col.clone().multiplyScalar(0.5 + luz * 1.4), cuanto); // ojos y blancos se quedan
        a.setXYZ(i, c.r, c.g, c.b);
      }
      o.geometry = geo; o.userData.propia = true;
    } else if (o.material.map) o.material.color.lerp(col, cuanto * 0.7);
    else o.material.color.lerp(col, cuanto);
  });
}

export function alturaDe(nombre) {
  if (!ALTURAS.has(nombre)) {
    const g = LISTOS.get(nombre);
    g.scene.updateMatrixWorld(true);
    const caja = new THREE.Box3().setFromObject(g.scene, true);
    ALTURAS.set(nombre, { alto: Math.max(0.01, caja.max.y - caja.min.y), base: caja.min.y, ancho: Math.max(caja.max.x - caja.min.x, caja.max.z - caja.min.z) });
  }
  return ALTURAS.get(nombre);
}
export function copiaEstatica(nombre, alto, sombra = true) {
  const g = LISTOS.get(nombre);
  if (!g) return null;
  const o = g.scene.clone(true), m = alturaDe(nombre), s = alto / m.alto;
  const grupo = new THREE.Group();
  o.scale.setScalar(s); o.position.y = -m.base * s;
  o.traverse((c) => { if (c.isMesh) { c.castShadow = sombra; c.receiveShadow = true; } });
  grupo.add(o);
  grupo.userData.modelo = nombre;
  return grupo;
}
// Copia de un personaje animado (esqueleto propio) con su mezclador.
export function copiaAnimada(nombre, alto) {
  const g = LISTOS.get(nombre);
  if (!g) return null;
  const o = clonarEsqueleto(g.scene), m = alturaDe(nombre), s = alto / m.alto;
  o.scale.setScalar(s); o.position.y = -m.base * s;
  o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = false; c.frustumCulled = false; } });
  const raiz = new THREE.Group();
  raiz.add(o);
  const mixer = new THREE.AnimationMixer(o);
  const buscar = (...nombres) => {
    for (const n of nombres) { const c = g.animations.find((k) => k.name.split('|').pop().toLowerCase() === n.toLowerCase()); if (c) return mixer.clipAction(c); }
    return null;
  };
  const acc = {
    quieto: buscar('Idle_Neutral', 'Idle', 'Flying_Idle', 'Slime_Idle', 'Flying'),
    andar: buscar('Walk', 'Fast_Flying', 'Slime_Walk', 'Flying', 'Run'),
    correr: buscar('Run', 'Fast_Flying', 'Walk'),
    golpeado: buscar('HitRecieve', 'HitReact', 'RecieveHit', 'Slime_Idle'),
    caer: buscar('Death', 'Slime_Death'),
    atacar: buscar('Bite_Front', 'Punch', 'Headbutt', 'Attack', 'Slime_Attack', 'Punch_Right'),
    lanzar: buscar('Punch_Right', 'Dagger_Attack', 'Interact', 'Punch', 'Yes'),
    celebrar: buscar('Wave', 'Dance', 'Yes', 'Jump', 'Roll', 'Punch'),
    rugir: buscar('Weapon', 'Headbutt', 'Punch', 'Attack', 'Punch_Right', 'Jump'), // para imponer: nunca un saludo
  };
  let actual = null;
  const reproducir = (a, { fundido = 0.18, unaVez = false, vel = 1 } = {}) => {
    if (!a) return;
    if (a === actual && !unaVez) { a.timeScale = vel; return; }
    a.reset();
    if (unaVez) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(THREE.LoopRepeat, Infinity);
    a.enabled = true; a.setEffectiveTimeScale(vel); a.setEffectiveWeight(1);
    if (actual && actual !== a) a.crossFadeFrom(actual, fundido, false);
    a.play();
    actual = a;
  };
  return { raiz, modelo: o, mixer, acc, reproducir, escala: s };
}
export function liberarCopia(c) {
  if (!c) return;
  c.mixer && c.mixer.stopAllAction();
  c.raiz.traverse((o) => { if (o.userData.propia && o.geometry) o.geometry.dispose(); if (o.userData.matPropio) o.material.dispose(); if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose(); });
  c.raiz.removeFromParent();
}
export { THREE, mergeGeometries };
