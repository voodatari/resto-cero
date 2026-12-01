// Resto Cero · Los seis mundos: islas flotantes sobre un mar de nubes, cada una con su paleta y su decorado.
// El decorado es estático: se instancia por modelo y las piezas sueltas se funden por material.
import { THREE, mergeGeometries, copiaEstatica, listo } from './modelos.js?v=1.2.4';

export const MUNDOS_3D = {
  prados: {
    cielo: ['#2f9cf4', '#aee4ff', '#effaff'], niebla: '#cfeeff', nieblaD: [38, 120],
    suelo: ['#74c34a', '#559f35'], borde: '#8a5a34', camino: ['#ecd093', '#c59e62'], tipo: 'hierba',
    hemi: ['#ffffff', '#5c7a3a', 1.05], sol: 2.7, solColor: '#fff2da', ambiente: { color: '#ffd9f1', n: 60, modo: 'petalos' }, base: 'isla',
    monstruos: ['r-baba', 'r-abeja', 'r-rana', 'r-seta'], jefe: { m: 'j-prados', alto: 5.4, color: '#2f7de1' },
    decor: [
      { m: ['arbol-1', 'arbol-2', 'arbol-3'], n: 14, alto: [4, 6], lejos: true },
      { m: ['arbusto-1'], n: 14, alto: [0.8, 1.4] },
      { m: ['flor-1', 'flor-2', 'flor-3'], n: 46, alto: [0.45, 0.75], cerca: true },
      { m: ['hierba-1'], n: 50, alto: [0.4, 0.7], cerca: true },
      { m: ['roca-1', 'roca-2'], n: 8, alto: [0.5, 1.1] },
    ],
    fijos: [{ m: 'molino', x: -8, z: -17, alto: 8.5, ry: 0.5, giro: true }, { m: 'casa-1', x: -13.5, z: -9, alto: 3.4, ry: 1.0 }, { m: 'montana-1', x: -34, z: -78, y: -14, alto: 26 }, { m: 'montana-2', x: 40, z: -88, y: -16, alto: 30, ry: 2 }],
  },
  muelle: {
    cielo: ['#3f8fe0', '#bfe6ff', '#ffe9c9'], niebla: '#d8ecf6', nieblaD: [40, 125],
    suelo: ['#b98a56', '#96683b'], borde: '#6d4a2a', camino: ['#d3a875', '#a87c4d'], tipo: 'tablas',
    hemi: ['#f4fbff', '#3c6a7a', 1.1], sol: 2.8, solColor: '#fff0d0', ambiente: { color: '#ffffff', n: 40, modo: 'brisa' }, base: 'muelle', mar: '#2f86bd',
    monstruos: ['r-cangrejo', 'r-pez', 'r-pajaro', 'r-calamar'], jefe: { m: 'j-muelle', alto: 5.4, color: '#8b46d6' },
    decor: [
      { m: ['cajon'], n: 18, alto: [0.8, 1.25] },
      { m: ['barril'], n: 16, alto: [0.9, 1.3] },
      { m: ['roca-2'], n: 6, alto: [0.6, 1.2], agua: true },
    ],
    fijos: [{ m: 'barco', x: -17, z: -14, y: -0.9, alto: 9, ry: 0.7, mece: true }, { m: 'barco', x: 19, z: -30, y: -1, alto: 8, ry: -1.1, mece: true }, { m: 'barca', x: 13.5, z: -2, y: -0.7, alto: 1.1, ry: -0.4, mece: true },
      { m: 'barca', x: -12, z: 1, y: -0.7, alto: 1.0, ry: 0.9, mece: true }, { m: 'casa-1', x: -10, z: -19, alto: 4.2, ry: 0.5 }, { m: 'farol', x: -5.4, z: -13, alto: 2.4 }, { m: 'farol', x: 9, z: -8, alto: 2.4 }, { m: 'montana-1', x: 44, z: -92, y: -6, alto: 18 }],
    aves: 5,
  },
  mercado: {
    cielo: ['#43306e', '#e07a6a', '#ffd9a0'], niebla: '#e9a98a', nieblaD: [36, 115],
    suelo: ['#b7917a', '#8f6c58'], borde: '#6b4636', camino: ['#d9c1a5', '#a88c72'], tipo: 'losas',
    hemi: ['#ffe9d6', '#5a3a52', 1.1], sol: 2.4, solColor: '#ffd0a0', ambiente: { color: '#ffcf6a', n: 55, modo: 'luciernagas' }, base: 'isla',
    monstruos: ['r-orejon', 'r-cuernos', 'r-bicho', 'r-pajaro'], jefe: { m: 'j-mercado', alto: 5.2, color: '#f08a24' },
    decor: [
      { m: ['barril'], n: 12, alto: [0.9, 1.2] },
      { m: ['cajon'], n: 12, alto: [0.7, 1.1] },
      { m: ['farol'], n: 14, alto: [1.6, 2.2] },
      { m: ['arbusto-1'], n: 6, alto: [0.8, 1.2], lejos: true },
    ],
    fijos: [{ m: 'puesto-1', x: -9, z: -12, alto: 3.4, ry: 0.7 }, { m: 'puesto-2', x: -4, z: -18, alto: 3.4, ry: 0.2 }, { m: 'puesto-1', x: 11, z: -3, alto: 3.2, ry: -1.1 }, { m: 'puesto-2', x: -12, z: -3, alto: 3.2, ry: 1.2 },
      { m: 'carro', x: 12.5, z: -11, alto: 2.1, ry: -0.6 }, { m: 'casa-1', x: -15, z: -15, alto: 5, ry: 0.9 }, { m: 'casa-1', x: 3, z: -26, alto: 5.5, ry: -0.2 }, { m: 'montana-2', x: -42, z: -90, y: -14, alto: 28 }],
  },
  cruce: {
    cielo: ['#16405c', '#3f9c9a', '#d6f3d2'], niebla: '#9ccfc2', nieblaD: [30, 105],
    suelo: ['#8d9a78', '#6c7a5c'], borde: '#5b5648', camino: ['#c8c3ad', '#99947f'], tipo: 'losas',
    hemi: ['#e6fff6', '#2f4a40', 1.0], sol: 2.2, solColor: '#eafff0', ambiente: { color: '#d9ff9a', n: 70, modo: 'luciernagas' }, base: 'isla',
    monstruos: ['r-fantasma', 'r-cacto', 'r-dino', 'r-pincho'], jefe: { m: 'j-cruce', alto: 5.6, color: '#2f7de1' },
    decor: [
      { m: ['muerto-1', 'muerto-2'], n: 8, alto: [3.5, 5], lejos: true },
      { m: ['roca-1', 'roca-2'], n: 20, alto: [0.5, 1.5] },
      { m: ['hierba-1'], n: 44, alto: [0.4, 0.7], cerca: true },
      { m: ['seta-1'], n: 12, alto: [0.5, 0.9] },
    ],
    fijos: [{ m: 'arco', x: -7.5, z: -12, alto: 5, ry: 0.5 }, { m: 'arco', x: 11, z: -4, alto: 4, ry: -1.0 }, { m: 'templo', x: -3, z: -24, alto: 8, ry: 0.15 }, { m: 'puente', x: 14.5, z: -13, alto: 2.2, ry: 1.2 }, { m: 'montana-1', x: 36, z: -86, y: -14, alto: 26 }],
  },
  volcan: {
    cielo: ['#1d0a18', '#8a2b1f', '#ff9a3c'], niebla: '#6e2a20', nieblaD: [30, 100],
    suelo: ['#4b3f46', '#342a31'], borde: '#271c20', camino: ['#7d6a6c', '#574649'], tipo: 'losas',
    hemi: ['#ffd1b0', '#4a1a14', 1.15], sol: 2.1, solColor: '#ffc090', ambiente: { color: '#ffae4a', n: 90, modo: 'brasas' }, base: 'isla', lava: '#ff6a1a',
    monstruos: ['r-cuernos', 'r-pincho', 'r-glub', 'r-dino'], jefe: { m: 'j-volcan', alto: 5.8, color: '#1e9e55' },
    decor: [
      { m: ['rocas-oscuras'], n: 14, alto: [0.8, 2.2] },
      { m: ['cristal'], n: 26, alto: [0.7, 1.9] },
      { m: ['muerto-1', 'muerto-2'], n: 5, alto: [3, 4.5], lejos: true },
    ],
    fijos: [{ m: 'montana-2', x: -12, z: -42, y: -6, alto: 20, ry: 0.4, oscuro: true }, { m: 'montana-1', x: 26, z: -66, y: -12, alto: 28, oscuro: true }, { m: 'montana-2', x: -46, z: -80, y: -14, alto: 30, ry: 2, oscuro: true }],
  },
  ciudadela: {
    cielo: ['#140c3a', '#4a3a9c', '#c9a8ff'], niebla: '#6a5ab0', nieblaD: [36, 125],
    suelo: ['#8c86a8', '#6a6488'], borde: '#4a4466', camino: ['#c7b8e8', '#9384b8'], tipo: 'losas',
    hemi: ['#efe6ff', '#2c2250', 1.1], sol: 2.2, solColor: '#fff0ff', ambiente: { color: '#e7d6ff', n: 80, modo: 'estrellas' }, base: 'isla',
    monstruos: ['r-fantasma', 'r-glub', 'r-calamar', 'r-bicho'], jefe: { m: 'j-demonio', alto: 6.2, color: '#c8323f', rey: true },
    decor: [
      { m: ['cristal'], n: 18, alto: [0.7, 1.6] },
      { m: ['farol'], n: 12, alto: [1.6, 2.2] },
      { m: ['roca-1', 'roca-2'], n: 10, alto: [0.5, 1.2] },
    ],
    fijos: [{ m: 'castillo', x: -5, z: -30, alto: 14, ry: 0.1 }, { m: 'torre-1', x: -12, z: -12, alto: 8, ry: 0.4 }, { m: 'torre-1', x: 14, z: -8, alto: 7, ry: -0.6 }, { m: 'muralla', x: -13, z: -3, alto: 3.2, ry: 1.3 }, { m: 'puerta', x: 12, z: -18, alto: 6, ry: -0.7 }],
  },
};
// Para la Pizarra: el mismo castillo, pero sin vallas ni adornos en la zona donde se colocan magos y enemigos.
MUNDOS_3D.pizarra = { ...MUNDOS_3D.ciudadela, despejado: true };
export function modelosMundo(clave) {
  const T = MUNDOS_3D[clave];
  const s = new Set([...T.monstruos, T.jefe.m]);
  for (const d of T.decor) d.m.forEach((m) => s.add(m));
  for (const f of T.fijos) s.add(f.m);
  return [...s];
}

// ---------- gaviotas: cuerpo y dos alas dibujados por el juego ----------
function pintada(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  return g;
}
function geoGaviota() {
  // mira hacia +Z
  const cuerpo = pintada(new THREE.SphereGeometry(0.15, 10, 8).scale(0.85, 0.8, 2.1), '#ffffff');
  const cabeza = pintada(new THREE.SphereGeometry(0.1, 10, 8).translate(0, 0.07, 0.32), '#ffffff');
  const pico = pintada(new THREE.ConeGeometry(0.035, 0.17, 6).rotateX(Math.PI / 2).translate(0, 0.055, 0.48), '#ff9d1c');
  const cola = pintada(new THREE.ConeGeometry(0.13, 0.3, 4).rotateX(-Math.PI / 2).scale(1.3, 0.18, 1).translate(0, 0.01, -0.4), '#cfd8e3');
  const ojos = [-1, 1].map((l) => pintada(new THREE.SphereGeometry(0.018, 6, 5).translate(l * 0.075, 0.1, 0.37), '#1b2352'));
  return mergeGeometries([cuerpo, cabeza, pico, cola, ...ojos]);
}
function geoAla(lado) {
  // tres tramos con el codo adelantado: blanco junto al cuerpo, gris y la punta negra
  const P = [[0.06, 0, 0.15], [0.06, 0, -0.13], [0.42, 0.05, 0.19], [0.42, 0.05, -0.08], [0.72, 0.03, 0.08], [0.72, 0.03, -0.11], [1.0, 0, -0.14]];
  const tramos = [[[0, 2, 1], [1, 2, 3]], [[2, 4, 3], [3, 4, 5]], [[4, 6, 5]]], colores = ['#ffffff', '#aebbca', '#232a3d'];
  const pos = [], col = [];
  tramos.forEach((tris, t) => {
    const c = new THREE.Color(colores[t]);
    for (const tri of tris) for (const i of tri) { pos.push(P[i][0] * lado, P[i][1], P[i][2]); col.push(c.r, c.g, c.b); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.computeVertexNormals();
  return g;
}
// Todas las gaviotas se dibujan con 3 llamadas (cuerpos, alas izquierdas y alas derechas).
function gaviotas(grupo, animados, n, r) {
  const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true, side: THREE.DoubleSide, emissive: '#2a3350', emissiveIntensity: 0.35 });
  const piezas = [geoGaviota(), geoAla(1), geoAla(-1)].map((g) => {
    const m = new THREE.InstancedMesh(g, mat(), n);
    m.frustumCulled = false; m.userData.propio = true;
    grupo.add(m);
    return m;
  });
  const vuelos = Array.from({ length: n }, () => ({ rad: 9 + r() * 9, alt: 6 + r() * 4, fase: r() * 6.28, v: 0.18 + r() * 0.14, tam: 0.8 + r() * 0.35 }));
  const m = new THREE.Matrix4(), ala = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3();
  animados.push((dt, t) => {
    vuelos.forEach((g, i) => {
      const k = t * g.v + g.fase;
      p.set(Math.cos(k) * g.rad, g.alt + Math.sin(k * 3) * 0.5, -12 + Math.sin(k) * g.rad * 0.6);
      // el pico apunta hacia donde avanza, y se ladea un poco en la curva
      e.set(-Math.cos(k * 3) * 0.08, Math.atan2(-Math.sin(k) * g.rad, Math.cos(k) * g.rad * 0.6), 0.2);
      q.setFromEuler(e); s.setScalar(g.tam);
      m.compose(p, q, s);
      piezas[0].setMatrixAt(i, m);
      // aletea a ratos y a ratos planea
      const fuerza = Math.min(1, Math.max(0, Math.sin(t * 0.7 + g.fase * 3) * 2.5 + 1));
      const bate = 0.12 + Math.sin(t * 7.5 + g.fase) * (0.08 + 0.62 * fuerza);
      piezas[1].setMatrixAt(i, ala.makeRotationZ(bate).premultiply(m));
      piezas[2].setMatrixAt(i, ala.makeRotationZ(-bate).premultiply(m));
    });
    for (const x of piezas) x.instanceMatrix.needsUpdate = true;
  });
}

// ---------- vida en los escenarios: cada mundo se mueve a su manera ----------
// El molino viene en una sola pieza: se separan las aspas (lo fino que sobresale por delante, alrededor del eje).
// Medidas del propio modelo (Z hacia arriba, el frente mira a -Y).
const EJE_MOLINO = new THREE.Vector3(0, -0.0037, 0.00915);
function girarAspas(molino, animados) {
  const mallas = [];
  molino.traverse((o) => { if (o.isMesh && o.geometry.index && /^(Wood|Fabric)$/.test(o.material.name)) mallas.push(o); }); // las aspas son de madera y tela
  for (const o of mallas) {
    const geo = o.geometry, p = geo.attributes.position, idx = geo.index.array;
    const sitio = new Map(), padre = new Int32Array(p.count);
    const mismo = new Int32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const k = `${p.getX(i).toFixed(6)},${p.getY(i).toFixed(6)},${p.getZ(i).toFixed(6)}`;
      if (!sitio.has(k)) sitio.set(k, i);
      mismo[i] = sitio.get(k); padre[i] = i;
    }
    const raiz = (x) => { while (padre[x] !== x) { padre[x] = padre[padre[x]]; x = padre[x]; } return x; };
    for (let t = 0; t < idx.length; t += 3) { const a = raiz(mismo[idx[t]]); padre[raiz(mismo[idx[t + 1]])] = a; padre[raiz(mismo[idx[t + 2]])] = a; }
    const fuera = new Set(); // piezas que no son aspas
    for (let t = 0; t < idx.length; t++) {
      const i = idx[t], x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < -0.0042 || y > -0.0033 || z < 0.0022 || Math.hypot(x, z - EJE_MOLINO.z) > 0.0072) fuera.add(raiz(mismo[i]));
    }
    const quietas = [], aspas = [];
    for (let t = 0; t < idx.length; t += 3) (fuera.has(raiz(mismo[idx[t]])) ? quietas : aspas).push(idx[t], idx[t + 1], idx[t + 2]);
    if (!aspas.length) continue;
    const parte = (indices) => { const g = geo.clone(); g.setIndex(indices); return g; };
    const giran = parte(aspas).translate(-EJE_MOLINO.x, -EJE_MOLINO.y, -EJE_MOLINO.z);
    o.geometry = parte(quietas); o.userData.propio = true;
    const rueda = new THREE.Group(), m = new THREE.Mesh(giran, o.material);
    m.castShadow = o.castShadow; m.userData.propio = true;
    rueda.position.copy(EJE_MOLINO); rueda.position.y -= 0.00045; rueda.add(m); o.add(rueda);
    animados.push((dt) => { rueda.rotation.y += dt * 0.9; });
  }
}
// Mariposas y murciélagos: dos alas que baten, revoloteando alrededor de un punto.
function revoloteo(grupo, animados, r, { n, color, tam, alto, batido, deriva }) {
  const ala = (lado) => {
    const g = new THREE.BufferGeometry();
    const v = [0, 0, 0.1, 0.34 * lado, 0, 0.26, 0.28 * lado, 0, -0.04, 0, 0, 0.1, 0.28 * lado, 0, -0.04, 0, 0, -0.08, 0, 0, -0.08, 0.28 * lado, 0, -0.04, 0.22 * lado, 0, -0.24];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
    g.computeVertexNormals();
    return g;
  };
  const piezas = [1, -1].map((l) => {
    const m = new THREE.InstancedMesh(ala(l), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), n);
    m.frustumCulled = false; m.userData.propio = true; grupo.add(m);
    return m;
  });
  const bichos = Array.from({ length: n }, (_, i) => {
    const c = new THREE.Color(Array.isArray(color) ? color[i % color.length] : color);
    piezas.forEach((p) => p.setColorAt(i, c));
    return { x: (i % 2 ? 1 : -1) * (3.2 + r() * 4.5), z: -13 + r() * 12, y: alto[0] + r() * (alto[1] - alto[0]), f: r() * 6.28, v: 0.5 + r() * 0.5 };
  });
  const m = new THREE.Matrix4(), a = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), s = new THREE.Vector3(tam, tam, tam);
  animados.push((dt, t) => {
    bichos.forEach((b, i) => {
      const k = t * b.v + b.f;
      p.set(b.x + Math.sin(k * 0.7) * deriva, b.y + Math.sin(k * 2.3) * 0.25 + Math.sin(t * batido * 0.5 + b.f) * 0.05, b.z + Math.cos(k * 0.5) * deriva);
      // miran hacia donde van
      e.set(0.25, Math.atan2(Math.cos(k * 0.7) * 0.7, -Math.sin(k * 0.5) * 0.5), 0);
      q.setFromEuler(e); m.compose(p, q, s);
      const bate = Math.sin(t * batido + b.f) * 1.0;
      piezas[0].setMatrixAt(i, a.makeRotationZ(bate).premultiply(m));
      piezas[1].setMatrixAt(i, a.makeRotationZ(-bate).premultiply(m));
    });
    piezas.forEach((x) => { x.instanceMatrix.needsUpdate = true; });
  });
}
// Humo que sube, engorda y se deshace (chimeneas y volcán).
function humo(grupo, animados, bocas, { color, n, tam, altura, opacidad = 0.5 }) {
  const total = bocas.length * n;
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color, transparent: true, opacity: opacidad, depthWrite: false }), total);
  m.frustumCulled = false; m.userData.propio = true; grupo.add(m);
  const mat = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  animados.push((dt, t) => {
    let i = 0;
    for (const boca of bocas) {
      for (let k = 0; k < n; k++, i++) {
        const u = (t * 0.12 + k / n) % 1; // 0 al salir, 1 al deshacerse
        p.set(boca.x + u * altura * 0.35 + Math.sin(k * 7 + t) * tam * 0.4 * u, boca.y + u * altura, boca.z + Math.cos(k * 5) * tam * 0.5 * u);
        s.setScalar(tam * (0.35 + u * 1.3) * Math.min(1, (1 - u) * 3));
        mat.compose(p, q, s);
        m.setMatrixAt(i, mat);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  });
}
// El resplandor de los faroles titila (todos en una sola llamada de dibujo).
function resplandor(grupo, animados, puntos) {
  if (!puntos.length) return;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), grad = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,238,170,1)'); grad.addColorStop(0.4, 'rgba(255,170,60,.45)'); grad.addColorStop(1, 'rgba(255,140,40,0)');
  x.fillStyle = grad; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(puntos.flatMap((p) => [p.x, p.y, p.z])), 3));
  const mat = new THREE.PointsMaterial({ map: tex, size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const o = new THREE.Points(geo, mat); o.userData.propio = true; grupo.add(o);
  animados.push((dt, t) => { const f = Math.sin(t * 9) * 0.08 + Math.sin(t * 23 + 1) * 0.06; mat.opacity = 0.75 + f; mat.size = 1.5 + f * 1.6; });
}
// Peces que saltan fuera del agua de vez en cuando.
function peces(grupo, animados, r) {
  const cuerpo = new THREE.SphereGeometry(0.35, 10, 8).scale(0.45, 0.7, 1.5);
  const cola = new THREE.ConeGeometry(0.28, 0.45, 4).rotateX(Math.PI / 2).scale(0.2, 1, 1).translate(0, 0, -0.68);
  const geo = mergeGeometries([cuerpo.toNonIndexed(), cola.toNonIndexed()]);
  const lista = [0, 1, 2].map((i) => {
    const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: ['#ff9d2a', '#d7e3ee', '#ff6f61'][i], roughness: 0.4, metalness: 0.2 }));
    o.userData.propio = true; o.visible = false; grupo.add(o);
    return { o, lado: i % 2 ? 1 : -1, espera: 1 + i * 1.7, t: 0, x: 0, z: 0 };
  });
  animados.push((dt) => {
    for (const p of lista) {
      if (!p.o.visible) {
        p.espera -= dt;
        if (p.espera > 0) continue;
        p.o.visible = true; p.t = 0; p.x = p.lado * (13.6 + r() * 3.5); p.z = -15 + r() * 14;
      }
      p.t += dt / 1.3;
      p.o.position.set(p.x, -1.4 + Math.sin(Math.min(1, p.t) * Math.PI) * 2.4, p.z + (p.t - 0.5) * 2.6);
      p.o.rotation.x = (p.t - 0.5) * 2.4; // sube de cabeza y entra de cabeza
      if (p.t >= 1) { p.o.visible = false; p.espera = 2 + r() * 4; }
    }
  });
}
// Banderas que ondean en lo alto de las torres.
function banderas(grupo, animados, puntos, color) {
  for (const [i, punto] of puntos.entries()) {
    const mastil = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6), estandar({ color: '#e8d9a8' }));
    mastil.position.copy(punto); mastil.position.y += 1; mastil.userData.propio = true; grupo.add(mastil);
    const tela = new THREE.PlaneGeometry(1.9, 1.05, 12, 1).translate(0.95, 0, 0);
    const o = new THREE.Mesh(tela, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.8, emissive: color, emissiveIntensity: 0.2 }));
    o.position.copy(punto); o.position.y += 1.55; o.userData.propio = true; grupo.add(o);
    const base = Float32Array.from(tela.attributes.position.array);
    animados.push((dt, t) => {
      const p = tela.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const x = base[k * 3];
        p.setZ(k, Math.sin(x * 3.2 - t * 5 + i) * 0.17 * x);
        p.setY(k, base[k * 3 + 1] * (1 - x * 0.18));
      }
      p.needsUpdate = true;
      tela.computeVertexNormals();
    });
  }
}

export function rngSemilla(s) { return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------- texturas de suelo dibujadas ----------
export function texturaSuelo(base, mancha, tipo, semilla) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), r = rngSemilla(semilla);
  x.fillStyle = base; x.fillRect(0, 0, N, N);
  const nueve = (f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(dx, dy); };
  if (tipo === 'losas' || tipo === 'tablas') {
    const filas = tipo === 'tablas' ? 8 : 5, cols = tipo === 'tablas' ? 1.6 : 3.2;
    for (let f = 0; f < filas; f++) {
      const h = N / filas, desf = (f % 2) * 0.5 + (tipo === 'tablas' ? r() : 0);
      for (let k = -2; k < 5; k++) {
        const w = N / cols, px = (k + desf) * w;
        x.fillStyle = r() < 0.5 ? mancha : base;
        x.globalAlpha = 0.5 + r() * 0.4;
        x.beginPath(); x.roundRect(px + 2, f * h + 2, w - 4, h - 4, tipo === 'tablas' ? 3 : 10); x.fill();
        x.globalAlpha = 1; x.strokeStyle = 'rgba(0,0,0,0.28)'; x.lineWidth = 3; x.stroke();
        if (tipo === 'tablas') { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(px + 10, f * h + h / 2 - 2, 4, 4); x.fillRect(px + w - 14, f * h + h / 2 - 2, 4, 4); }
      }
    }
  } else {
    for (let i = 0; i < 150; i++) {
      const cx = r() * N, cy = r() * N, rad = 4 + r() * 20, negro = r() < 0.2;
      x.globalAlpha = negro ? 0.04 + r() * 0.06 : 0.12 + r() * 0.2; x.fillStyle = negro ? '#000000' : mancha;
      nueve((dx, dy) => { x.beginPath(); x.arc(cx + dx, cy + dy, rad, 0, Math.PI * 2); x.fill(); });
    }
    x.globalAlpha = 0.5; x.strokeStyle = mancha; x.lineWidth = 2;
    for (let i = 0; i < 500; i++) { const px = r() * N, py = r() * N; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 4, py - 4 - r() * 6); x.stroke(); }
  }
  x.globalAlpha = 1;
  const img = x.getImageData(0, 0, N, N), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 18; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

const estandar = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
function planoUV(geo, escala) {
  // UV a partir de la posición (x, z): la textura no se estira en formas irregulares.
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / escala; uv[i * 2 + 1] = p.getZ(i) / escala; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

// Contorno de la isla (elipse irregular) y comprobación de «dentro».
const ISLA = { cx: 0, cz: -7, rx: 17.5, rz: 17 };
const radioIsla = (a, r) => 1 + 0.07 * Math.sin(a * 5 + r) + 0.05 * Math.sin(a * 9 + r * 2);
export const dentroIsla = (x, z, margen = 0.9) => {
  const dx = (x - ISLA.cx) / ISLA.rx, dz = (z - ISLA.cz) / ISLA.rz;
  return Math.hypot(dx, dz) < radioIsla(Math.atan2(dz, dx), 1) * margen;
};

function geoIsla(semilla) {
  const r = rngSemilla(semilla), N = 48;
  const anillo = (escala, y, ruido) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2, k = radioIsla(a, 1) * escala * (1 + (ruido ? (r() - 0.5) * ruido : 0));
    return new THREE.Vector3(ISLA.cx + Math.cos(a) * ISLA.rx * k, y + (ruido ? (r() - 0.5) * 0.8 : 0), ISLA.cz + Math.sin(a) * ISLA.rz * k);
  });
  const arriba = anillo(1, 0, 0), medio = anillo(0.97, -1.1, 0.04), bajo = anillo(0.7, -4.2, 0.16), punta = new THREE.Vector3(ISLA.cx, -10.5, ISLA.cz);
  const tri = (l, a, b, c) => l.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const tapa = [], lados = [], rocas = [];
  const centro = new THREE.Vector3(ISLA.cx, 0, ISLA.cz);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    tri(tapa, centro, arriba[j], arriba[i]);
    tri(lados, arriba[i], arriba[j], medio[i]); tri(lados, arriba[j], medio[j], medio[i]);
    tri(rocas, medio[i], medio[j], bajo[i]); tri(rocas, medio[j], bajo[j], bajo[i]); tri(rocas, bajo[i], bajo[j], punta);
  }
  const g = (v) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.computeVertexNormals(); return b; };
  return { tapa: planoUV(g(tapa), 6), lados: g(lados), rocas: g(rocas) };
}

// Mar de nubes bajo las islas: bolas achatadas fundidas en una sola malla.
function marDeNubes(color, semilla) {
  const r = rngSemilla(semilla), base = new THREE.IcosahedronGeometry(1, 1), geos = [];
  for (let i = 0; i < 150; i++) {
    const a = r() * Math.PI * 2, d = 12 + r() * 90, s = 3 + r() * 8;
    const g = base.clone();
    g.scale(s, s * 0.36, s * 0.8);
    g.translate(Math.cos(a) * d, -13 - r() * 4, -12 + Math.sin(a) * d);
    geos.push(g);
  }
  const m = new THREE.Mesh(mergeGeometries(geos, false), new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, emissive: color, emissiveIntensity: 0.18 }));
  m.userData.propio = true;
  return m;
}

function cielo(colores) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(colores[0]) }, b: { value: new THREE.Color(colores[1]) }, c: { value: new THREE.Color(colores[2]) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    // los ShaderMaterial no convierten a sRGB solos
    fragmentShader: 'uniform vec3 a; uniform vec3 b; uniform vec3 c; varying vec3 vP; void main(){ float h = vP.y; vec3 col = h > 0.0 ? mix(b, a, pow(clamp(h*2.2,0.0,1.0), 0.8)) : mix(b, c, clamp(-h*3.0,0.0,1.0)); gl_FragColor = vec4(col,1.0); \n#include <colorspace_fragment>\n }',
  }));
  m.renderOrder = -10; m.userData.propio = true; m.frustumCulled = false;
  return m;
}

// Copias iguales → una InstancedMesh por pieza; piezas sueltas → fundidas por material.
function optimizar(grupo, copias) {
  const porModelo = new Map();
  for (const c of copias) {
    const k = c.userData.modelo + (c.userData.sombra ? '|s' : '');
    if (!porModelo.has(k)) porModelo.set(k, []);
    porModelo.get(k).push(c);
  }
  const sueltas = [];
  for (const lista of porModelo.values()) {
    if (lista.length < 3) { sueltas.push(...lista); continue; }
    const mallas = lista.map((c) => { c.updateMatrixWorld(true); const l = []; c.traverse((o) => { if (o.isMesh) l.push(o); }); return l; });
    for (let p = 0; p < mallas[0].length; p++) {
      const ref = mallas[0][p];
      const im = new THREE.InstancedMesh(ref.geometry, ref.material, lista.length);
      mallas.forEach((l, i) => im.setMatrixAt(i, l[p].matrixWorld));
      im.castShadow = !!lista[0].userData.sombra; im.receiveShadow = true;
      im.computeBoundingSphere();
      grupo.add(im);
    }
  }
  const porMat = new Map();
  for (const c of sueltas) {
    c.updateMatrixWorld(true);
    c.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry, k = o.material.uuid + '|' + Object.keys(g.attributes).sort().join() + '|' + (g.index ? 'i' : 'n') + '|' + !!c.userData.sombra;
      if (!porMat.has(k)) porMat.set(k, { mat: o.material, sombra: !!c.userData.sombra, geos: [], sueltos: [] });
      porMat.get(k).geos.push(g.clone().applyMatrix4(o.matrixWorld));
      porMat.get(k).sueltos.push(o);
    });
  }
  for (const { mat, sombra, geos, sueltos } of porMat.values()) {
    const f = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
    if (!f) { sueltos.forEach((o) => grupo.attach(o)); continue; }
    if (geos.length > 1) geos.forEach((g) => g.dispose());
    const m = new THREE.Mesh(f, mat); m.castShadow = sombra; m.receiveShadow = true; m.userData.propio = true;
    grupo.add(m);
  }
}

// Construye el mundo. camino = { desde:Vector3, hasta:Vector3 } (según la orientación).
export function construirMundo(clave, camino, calidad) {
  const T = MUNDOS_3D[clave];
  const g = new THREE.Group(), animados = [];
  const semilla = [...clave].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const r = rngSemilla(semilla);
  g.add(cielo(T.cielo));
  g.add(marDeNubes(clave === 'volcan' ? '#6b2c22' : clave === 'ciudadela' || clave === 'pizarra' ? '#a99ae0' : clave === 'mercado' ? '#ffd2b0' : '#ffffff', semilla + 3));

  const texSuelo = texturaSuelo(T.suelo[0], T.suelo[1], T.tipo === 'tablas' ? 'tablas' : T.tipo, semilla);
  if (T.base === 'muelle') {
    // Plataforma de tablas sobre el agua.
    const tabla = estandar({ map: texSuelo });
    const plat = new THREE.Mesh(planoUV(new THREE.BoxGeometry(25, 1, 27).translate(0, -0.5, -6), 6), [estandar({ color: T.borde }), estandar({ color: T.borde }), tabla, estandar({ color: T.borde }), estandar({ color: T.borde }), estandar({ color: T.borde })]);
    plat.receiveShadow = true; plat.userData.propio = true; g.add(plat);
    const postes = [];
    for (let i = 0; i < 28; i++) {
      const lado = i % 2 ? 1 : -1, z = 7 - Math.floor(i / 2) * 2;
      postes.push(new THREE.CylinderGeometry(0.28, 0.34, 3, 8).translate(lado * 12.6, -0.7, z));
    }
    const mp = new THREE.Mesh(mergeGeometries(postes), estandar({ color: '#7a5330' })); mp.castShadow = true; mp.userData.propio = true; g.add(mp);
    const agua = new THREE.Mesh(new THREE.CircleGeometry(110, 48).rotateX(-Math.PI / 2), estandar({ color: T.mar, roughness: 0.25, metalness: 0.1, map: texturaSuelo('#cfe9f6', '#ffffff', 'hierba', 5) }));
    agua.material.map.repeat.set(24, 24); agua.position.set(0, -1.15, -10); agua.userData.propio = true; g.add(agua);
    animados.push((dt) => { agua.material.map.offset.x += dt * 0.012; agua.material.map.offset.y += dt * 0.007; });
  } else {
    const gi = geoIsla(semilla);
    const tapa = new THREE.Mesh(gi.tapa, estandar({ map: texSuelo })); tapa.receiveShadow = true; tapa.userData.propio = true;
    const lados = new THREE.Mesh(gi.lados, estandar({ color: T.suelo[1], flatShading: true, side: THREE.DoubleSide })); lados.userData.propio = true;
    const rocas = new THREE.Mesh(gi.rocas, estandar({ color: T.borde, flatShading: true, side: THREE.DoubleSide })); rocas.userData.propio = true;
    g.add(tapa, lados, rocas);
  }
  if (T.lava) {
    const tex = texturaSuelo('#7a1f0a', T.lava, 'hierba', 11); tex.repeat.set(20, 20);
    const lava = new THREE.Mesh(new THREE.CircleGeometry(100, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.1 }));
    lava.position.set(0, -9, -14); lava.userData.propio = true; g.add(lava);
    animados.push((dt, t) => { tex.offset.x += dt * 0.01; lava.material.emissiveIntensity = 1 + Math.sin(t * 1.4) * 0.15; });
  }

  // Camino de los Restitos: una cinta del fondo hasta Cero.
  const dir = new THREE.Vector3().subVectors(camino.hasta, camino.desde), largo = dir.length() + 5;
  const texC = texturaSuelo(T.camino[0], T.camino[1], T.base === 'muelle' ? 'tablas' : 'losas', semilla + 9);
  texC.repeat.set(1, largo / 5);
  const cinta = new THREE.Mesh(new THREE.PlaneGeometry(4.6, largo).rotateX(-Math.PI / 2), estandar({ map: texC }));
  cinta.position.copy(camino.desde).lerp(camino.hasta, 0.5);
  cinta.position.addScaledVector(dir.clone().normalize(), 1.2); cinta.position.y = 0.025;
  cinta.rotation.y = Math.atan2(dir.x, dir.z); cinta.receiveShadow = true; cinta.userData.propio = true;
  g.add(cinta);
  // Portal de salida de los Restitos.
  const portal = new THREE.Group();
  const aro = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.22, 10, 36), estandar({ color: T.borde, emissive: T.jefe.color, emissiveIntensity: 0.5 }));
  const velo = new THREE.Mesh(new THREE.CircleGeometry(1.95, 32), new THREE.MeshBasicMaterial({ color: T.jefe.color, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
  portal.add(aro, velo); portal.position.set(camino.desde.x, 1.9, camino.desde.z); portal.rotation.y = Math.atan2(dir.x, dir.z);
  portal.userData.propioHijos = true; g.add(portal);
  animados.push((dt, t) => { velo.material.opacity = 0.28 + Math.sin(t * 2.2) * 0.12; aro.rotation.z += dt * 0.3; });

  // ---- decorado ----
  const distCamino = (x, z) => {
    const a = camino.desde, b = camino.hasta, dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(-0.1, Math.min(1.12, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
  };
  const copias = [];
  const libre = (x, z, margen) => distCamino(x, z) > margen && Math.hypot(x - camino.hasta.x, z - camino.hasta.z) > 3.6 + margen * 0.2 && Math.hypot(x - camino.desde.x, z - camino.desde.z) > 3.4
    && !T.fijos.some((f) => Math.hypot(x - f.x, z - f.z) < 2.6);
  for (const d of T.decor) {
    const n = calidad === 'baja' ? Math.ceil(d.n * 0.65) : d.n;
    for (let i = 0; i < n; i++) {
      const m = d.m[Math.floor(r() * d.m.length)], alto = d.alto[0] + r() * (d.alto[1] - d.alto[0]);
      let x = 0, z = 0, ok = false;
      for (let k = 0; k < 60 && !ok; k++) {
        x = -17 + r() * 34; z = -23 + r() * (d.lejos ? 20 : 30);
        if (T.despejado && z > -16) continue; // nada delante del castillo
        if (d.agua) { x = (r() < 0.5 ? -1 : 1) * (13.5 + r() * 6); ok = true; break; }
        if (T.base === 'muelle' ? Math.abs(x) > 11.6 || z > 6 || z < -19 : !dentroIsla(x, z, 0.88)) continue;
        ok = libre(x, z, d.cerca ? 2.7 : 3.6 + alto * 0.18) && (!d.lejos || z < -8 || Math.abs(x) > 11) && (alto < 1.4 || z < 3);
      }
      if (!ok) continue;
      const c = copiaEstatica(m, alto);
      if (!c) continue;
      c.position.set(x, d.agua ? -1.2 : 0, z); c.rotation.y = r() * Math.PI * 2;
      c.userData.sombra = alto > 1 && calidad !== 'baja';
      copias.push(c);
    }
  }
  const oscuro = new Map(), tejados = [], torres = [];
  for (const f of T.fijos) {
    if (T.despejado && f.m === 'muralla') continue; // la valla tapaba al enemigo del mago de la izquierda
    const c = copiaEstatica(f.m, f.alto);
    if (!c) continue;
    c.position.set(f.x, f.y || 0, f.z); c.rotation.y = f.ry || 0;
    if (f.oscuro) c.traverse((o) => { if (o.isMesh) { if (!oscuro.has(o.material)) { const m = o.material.clone(); m.color.multiplyScalar(0.32); oscuro.set(o.material, m); } o.material = oscuro.get(o.material); } });
    c.userData.sombra = Math.abs(f.x) < 20 && f.z > -30;
    c.updateMatrixWorld(true);
    if (/casa|torre|castillo|montana/.test(f.m)) {
      const caja = new THREE.Box3().setFromObject(c), cima = new THREE.Vector3(f.x, caja.max.y, f.z);
      if (f.m === 'casa-1') tejados.push(cima.setY(caja.max.y - 0.2));
      else if (f.m === 'torre-1' || f.m === 'castillo') torres.push(cima.setY(caja.max.y - 0.6));
      else if (!tejados.volcan) tejados.volcan = cima.setY(caja.max.y - 1.5);
    }
    if (f.giro) { g.add(c); girarAspas(c, animados); continue; }
    if (f.mece) { g.add(c); const y0 = c.position.y, fase = r() * 6; animados.push((dt, t) => { c.position.y = y0 + Math.sin(t * 1.1 + fase) * 0.16; c.rotation.z = Math.sin(t * 0.8 + fase) * 0.04; }); continue; }
    copias.push(c);
  }
  const faroles = [...copias, ...g.children].filter((c) => c.userData && c.userData.modelo === 'farol')
    .map((c) => { c.updateMatrixWorld(true); const caja = new THREE.Box3().setFromObject(c); return new THREE.Vector3(c.position.x, caja.min.y + (caja.max.y - caja.min.y) * 0.62, c.position.z); });
  optimizar(g, copias);
  if (T.aves) gaviotas(g, animados, T.aves, r);
  if (clave === 'prados') revoloteo(g, animados, r, { n: 9, color: ['#ffd23f', '#ff7ab0', '#ffffff', '#7cc8ff'], tam: 0.75, alto: [0.7, 2.2], batido: 13, deriva: 1.3 });
  if (clave === 'muelle') peces(g, animados, r);
  if (clave === 'mercado') humo(g, animados, tejados, { color: '#f4ece6', n: 7, tam: 0.55, altura: 4.5 });
  if (clave === 'mercado' || clave === 'ciudadela') resplandor(g, animados, faroles);
  if (clave === 'cruce') revoloteo(g, animados, r, { n: 7, color: '#2a1c3d', tam: 1.5, alto: [3.5, 6.5], batido: 9, deriva: 3 });
  if (clave === 'volcan' && tejados.volcan) humo(g, animados, [tejados.volcan], { color: '#5a4a52', n: 12, tam: 2.6, altura: 15, opacidad: 0.7 });
  // sitios junto al camino (a `lado` unidades y a la altura `t` del recorrido): ahí la cámara siempre los ve
  const orilla = (t, lado) => new THREE.Vector3().copy(camino.desde).lerp(camino.hasta, t).add(new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(lado));
  if (clave === 'volcan') humo(g, animados, [orilla(0.25, 4.4), orilla(0.5, -4.6), orilla(0.68, 5)], { color: '#c9b2ba', n: 9, tam: 0.38, altura: 3.4, opacidad: 0.34 });
  if (clave === 'pizarra') banderas(g, animados, torres, '#d92b3a');
  if (clave === 'ciudadela') banderas(g, animados, [...torres, orilla(0.28, 4), orilla(0.28, -4), orilla(0.6, 4.2), orilla(0.6, -4.2)], '#d92b3a');
  return { grupo: g, animados, tema: T };
}

export function liberarMundo(m) {
  if (!m) return;
  m.grupo.removeFromParent();
  m.grupo.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.userData.propio || (o.parent && o.parent.userData.propioHijos)) {
      o.geometry && o.geometry.dispose();
      for (const mat of [].concat(o.material || [])) { if (o.userData.propio && (mat.isShaderMaterial || mat.map || mat.emissiveMap || mat.flatShading)) { mat.map && mat.map.dispose(); mat.emissiveMap && mat.emissiveMap.dispose(); mat.dispose(); } }
    }
  });
}
