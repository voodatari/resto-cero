// Resto Cero · Generador de preguntas. Módulo puro (sin DOM): se prueba con Node (herramientas/probar-preguntas.mjs).
// La verdad se calcula SIEMPRE con n % d; los criterios (cumpleCriterio) solo se usan para explicar y se contrastan en las pruebas.

export const DIVISORES = [2, 3, 5, 10];

// Decisión del profe: en el 3 solo se usa la tabla del 3 hasta el 30 (aún no se ha visto el concepto general de múltiplo).
// Por eso la suma de las cifras de cualquier pregunta con el 3 no pasa de 30 y se dice «está en la tabla del 3».
export const TABLA_3 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30];
export const MAX_SUMA_3 = 30;

export const CRITERIOS = {
  2: 'Un número es divisible por 2 si su última cifra es 0, 2, 4, 6 u 8, es decir, si es par.',
  3: 'Un número es divisible por 3 si la suma de sus cifras está en la tabla del 3.',
  5: 'Un número es divisible por 5 si termina en 0 o en 5.',
  10: 'Un número es divisible por 10 si termina en 0.',
};

// ---------- números ----------
export const cifrasDe = (n) => String(n).split('').map(Number);
export const sumaCifras = (n) => cifrasDe(n).reduce((a, b) => a + b, 0);
export const esDivisible = (n, d) => n % d === 0;
export const correctasDe = (n, divisores = DIVISORES) => divisores.filter((d) => n % d === 0);
// El criterio tal y como lo aplica el alumno (atajo sin dividir).
export function cumpleCriterio(n, d) {
  const c = cifrasDe(n), u = c[c.length - 1];
  if (d === 2) return [0, 2, 4, 6, 8].includes(u);
  if (d === 5) return u === 0 || u === 5;
  if (d === 10) return u === 0;
  let s = sumaCifras(n);
  while (s > MAX_SUMA_3) s = sumaCifras(s); // en el juego las sumas nunca pasan de 30
  return TABLA_3.includes(s);
}
// En pantalla: sin separador hasta 4 cifras; con punto de miles desde 5.
export function formatear(n) {
  const s = String(n);
  return s.length < 5 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
// En la voz: sin punto de miles.
export const paraVoz = (n) => String(n);

// ---------- errores típicos ----------
const ultima = (n) => n % 10;
const primera = (n) => Number(String(n)[0]);
const ceroNoFinal = (n) => String(n).slice(0, -1).includes('0');
const cincoNoFinal = (n) => String(n).slice(0, -1).includes('5');
const parNoFinal = (n) => cifrasDe(n).slice(0, -1).some((c) => c % 2 === 0);
const acaba369 = (n) => [3, 6, 9].includes(ultima(n));

export const TRAMPAS = {
  'T2-cifra-par': { d: 2, si: false, es: (n) => n % 2 !== 0 && parNoFinal(n) && primera(n) % 2 !== 0, nombre: 'mirar una cifra par que no es la última' },
  'T2-empieza-par': { d: 2, si: false, es: (n) => n % 2 !== 0 && String(n).length > 1 && primera(n) % 2 === 0, nombre: 'mirar la primera cifra en vez de la última' },
  'T5-contiene-5': { d: 5, si: false, es: (n) => n % 5 !== 0 && cincoNoFinal(n), nombre: 'creer que basta con que tenga un 5' },
  'T10-contiene-0': { d: 10, si: false, es: (n) => n % 10 !== 0 && ceroNoFinal(n) && ultima(n) !== 5, nombre: 'creer que basta con que tenga un 0' },
  'T10-acaba-5': { d: 10, si: false, es: (n) => ultima(n) === 5, nombre: 'confundir el 10 con el 5' },
  'T3-acaba-369': { d: 3, si: false, es: (n) => n % 3 !== 0 && acaba369(n), nombre: 'confundir «acaba en 3, 6 o 9» con «divisible por 3»' },
  'T3-no-acaba-369': { d: 3, si: true, es: (n) => n % 3 === 0 && !acaba369(n), nombre: 'rechazar un múltiplo de 3 por no acabar en 3, 6 o 9' },
  'T3-suma-10': { d: 3, si: false, es: (n) => (sumaCifras(n) === 10 || sumaCifras(n) === 20) && !acaba369(n), nombre: 'dudar cuando la suma es 10 o 20' },
  'T3-suma-mal': { d: 3, si: null, es: () => false, nombre: 'equivocarse al sumar las cifras' },
  'R10-olvida-2-5': { d: 10, si: true, es: (n) => n % 10 === 0, nombre: 'olvidar que lo divisible por 10 lo es también por 2 y por 5' },
  'R25-olvida-10': { d: 10, si: true, es: (n) => n % 10 === 0, nombre: 'olvidar que lo divisible por 2 y por 5 lo es también por 10' },
};

// Trampas que se pueden provocar al generar, por divisor y respuesta buscada.
function trampasPosibles(d, si) {
  return Object.keys(TRAMPAS).filter((k) => TRAMPAS[k].d === d && TRAMPAS[k].si === si && k[0] === 'T');
}
// «Sin trampa»: el número no invita a ningún error. En el ÷3, los «sí» pueden acabar en cualquier cifra
// (limitarlos a 3, 6 y 9 enseñaría justo el error que queremos evitar).
function limpio(n, d, si) {
  if (si) return true;
  if (d === 2) return cifrasDe(n).every((c) => c % 2 !== 0);
  if (d === 5) return !String(n).includes('5');
  if (d === 10) return !String(n).includes('0') && ultima(n) !== 5;
  return !acaba369(n) && !TRAMPAS['T3-suma-10'].es(n);
}

// Error típico que explica por qué un alumno ha respondido mal a «¿n es divisible por d?».
export function diagnosticar(n, d, respondioSi) {
  const real = n % d === 0;
  if (real === respondioSi) return null;
  if (respondioSi) {
    if (d === 2) return TRAMPAS['T2-empieza-par'].es(n) ? 'T2-empieza-par' : TRAMPAS['T2-cifra-par'].es(n) ? 'T2-cifra-par' : null;
    if (d === 5) return TRAMPAS['T5-contiene-5'].es(n) ? 'T5-contiene-5' : null;
    if (d === 10) return TRAMPAS['T10-acaba-5'].es(n) ? 'T10-acaba-5' : TRAMPAS['T10-contiene-0'].es(n) ? 'T10-contiene-0' : null;
    return TRAMPAS['T3-acaba-369'].es(n) ? 'T3-acaba-369' : TRAMPAS['T3-suma-10'].es(n) ? 'T3-suma-10' : null;
  }
  return d === 3 && TRAMPAS['T3-no-acaba-369'].es(n) ? 'T3-no-acaba-369' : null;
}
// Lo mismo cuando se marcan varias runas.
export function diagnosticarMulti(n, divisores, marcadas) {
  const out = [];
  const m = new Set(marcadas);
  const tiene = (d) => divisores.includes(d);
  if (n % 10 === 0 && tiene(10)) {
    if (m.has(10) && ((tiene(2) && !m.has(2)) || (tiene(5) && !m.has(5)))) out.push({ d: m.has(2) ? 5 : 2, id: 'R10-olvida-2-5' });
    if (!m.has(10) && m.has(2) && m.has(5)) out.push({ d: 10, id: 'R25-olvida-10' });
  }
  for (const d of divisores) {
    const si = m.has(d);
    if (si === (n % d === 0) || out.some((x) => x.d === d)) continue;
    if (!si && (d === 2 || d === 5) && out.some((x) => x.id === 'R10-olvida-2-5')) continue;
    out.push({ d, id: diagnosticar(n, d, si) });
  }
  return out;
}

// ---------- azar con semilla ----------
export function azar(semilla) {
  let s = semilla >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.entero = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.de = (l) => l[Math.floor(r() * l.length)];
  r.mezclar = (l) => { const c = l.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
  r.pesado = (l, peso) => { const p = l.map(peso), t = p.reduce((a, b) => a + b, 0); let x = r() * t; for (let i = 0; i < l.length; i++) { x -= p[i]; if (x <= 0) return l[i]; } return l[l.length - 1]; };
  return r;
}

// ---------- mundos y etapas ----------
// En la Aventura se preguntan los cuatro criterios desde la primera etapa; `divisores` es la runa que da nombre al mundo
// (y la que conquista en la Criba). La dificultad sube con las cifras, la velocidad, las trampas y los formatos.
export const MUNDOS = [
  { id: 1, clave: 'prados', nombre: 'Prados Pareja', divisores: [2], cifras: [[2, 2], [2, 2], [2, 3], [2, 3]] },
  { id: 2, clave: 'muelle', nombre: 'Muelle del Diez', divisores: [10], cifras: [[2, 3], [3, 3], [3, 3], [3, 3]] },
  { id: 3, clave: 'mercado', nombre: 'Mercado de la Mano', divisores: [5], cifras: [[3, 3], [3, 4], [3, 4], [3, 4]] },
  { id: 4, clave: 'cruce', nombre: 'Cruce de la Última Cifra', divisores: [2, 5, 10], cifras: [[3, 4], [4, 4], [4, 5], [4, 5]] },
  { id: 5, clave: 'volcan', nombre: 'Volcán Calderona', divisores: [3], cifras: [[4, 5], [4, 5], [4, 5], [4, 5]] },
  { id: 6, clave: 'ciudadela', nombre: 'Ciudadela de las Cuatro Runas', divisores: [2, 3, 5, 10], cifras: [[4, 5], [5, 5], [5, 6], [5, 6]] },
];
export const topeSuma = (mundo) => (mundo === 6 ? MAX_SUMA_3 : 27);
const PROPORCION_TRAMPAS = [0, 0.25, 0.4, 0.4]; // etapas 1, 2, 3 y jefe

// Actividades de cada mundo y etapa (pesos). Desde la primera etapa se mezclan formatos.
const ACTIVIDADES = {
  1: [{ sino: 5, intruso: 2, falta: 1 }, { sino: 4, intruso: 2, falta: 2 }, { sino: 3, falta: 3, intruso: 2 }],
  2: [{ sino: 5, falta: 2, intruso: 1 }, { sino: 3, multi: 3, falta: 1, intruso: 1 }, { sino: 2, multi: 3, falta: 2, intruso: 1 }],
  3: [{ sino: 4, multi: 2, falta: 1, intruso: 1 }, { sino: 2, multi: 3, falta: 2, intruso: 1 }, { sino: 2, multi: 3, falta: 1, intruso: 1, construye: 1 }],
  4: [{ sino: 3, multi: 4, falta: 1 }, { multi: 4, sino: 2, falta: 2, intruso: 1 }, { multi: 4, falta: 2, intruso: 2, sino: 1, construye: 1 }],
  5: [{ suma: 2, sino: 5, falta: 1 }, { suma: 2, sino: 3, multi: 2, falta: 1, intruso: 1 }, { sino: 3, multi: 3, falta: 2, intruso: 1 }],
  6: [{ multi: 6, sino: 2, falta: 2 }, { multi: 5, falta: 2, intruso: 1, construye: 2, sino: 1 }, { multi: 5, falta: 2, intruso: 1, construye: 2, sino: 1 }],
};
// Configuración de una etapa de la Aventura (etapa 1..3; 4 = jefe). `avance` va de 0 (primera etapa) a 1 (último jefe).
export function configEtapa(mundo, etapa) {
  const M = MUNDOS[mundo - 1], [min, max] = M.cifras[etapa - 1];
  return {
    mundo, etapa, divisores: DIVISORES.slice(), nuevo: null, variado: true, avance: ((mundo - 1) * 4 + etapa - 1) / 23,
    cifrasMin: min, cifrasMax: max, trampas: PROPORCION_TRAMPAS[etapa - 1], topeSuma: topeSuma(mundo),
    tipos: { ...ACTIVIDADES[mundo][Math.min(etapa, 3) - 1] }, porque: etapa >= 2, vocabulario: mundo >= 4,
  };
}

// ---------- aspecto de los números ----------
function feo(n, r) {
  const s = String(n);
  if (s.length >= 2 && /^(\d)\1+$/.test(s)) return r() < 0.9;          // 33, 555
  if (s.length >= 3) {
    const c = cifrasDe(n);
    const sube = c.every((v, i) => !i || v === c[i - 1] + 1), baja = c.every((v, i) => !i || v === c[i - 1] - 1);
    if (sube || baja) return true;                                      // 123, 4321
    if (/00$/.test(s)) return r() < 0.85;                               // demasiado redondos
    if (/(\d)\1\1/.test(s)) return r() < 0.85;
  }
  return false;
}

// ---------- textos de las consignas ----------
export function textoSiNo(n, d, forma = 0) {
  const t = formatear(n), v = paraVoz(n);
  const f = [
    [`¿Es divisible por ${d}?`, `¿${v} es divisible por ${d}?`],
    [`¿Es múltiplo de ${d}?`, `¿${v} es múltiplo de ${d}?`],
    [`¿${d} es divisor de ${t}?`, `¿${d} es divisor de ${v}?`],
    [`¿Es exacta ${t} : ${d}?`, `¿Es exacta la división ${v} entre ${d}?`],
  ][forma];
  return { texto: f[0], voz: f[1] };
}

// ---------- generador ----------
export class Generador {
  // opciones: semilla, memoria {2:[…],3:[…],…} (números vistos en partidas anteriores), adaptacion {porDivisor, porTrampa}
  constructor({ semilla = (Math.random() * 2 ** 31) | 0, memoria = null, adaptacion = null } = {}) {
    this.r = azar(semilla);
    this.memoria = memoria ? Object.fromEntries(DIVISORES.map((d) => [d, new Set(memoria[d] || [])])) : null;
    this.adaptacion = adaptacion;
    this.usados = new Set();
    this.historial = [];   // respuestas sí/no (booleanos)
    this.conjuntos = [];   // conjuntos correctos en multi
    this.nuevos = { 2: [], 3: [], 5: [], 10: [] };
    this.indice = 0;
    this.credito = this.r() * 0.99; // reparto exacto de la proporción de trampas, también en partidas cortas
    this.pendientes = [];  // fallos que vuelven
    this.repetidas = 0;
    this.cuentaDiv = { 2: 0, 3: 0, 5: 0, 10: 0 };
    this.bolsa = new Map();
    this.ultimoTipo = null;
    this.ultimosDiv = [];
    this.deuda3 = 0;
  }

  // Reparte según pesos sin rachas largas del azar (bolsa barajada).
  deBolsa(clave, pesos) {
    let b = this.bolsa.get(clave);
    if (!b || !b.length) {
      b = [];
      for (const [k, p] of Object.entries(pesos)) for (let i = 0; i < p; i++) b.push(k);
      b = this.r.mezclar(b);
      this.bolsa.set(clave, b);
    }
    return b.pop();
  }

  // En la Aventura los criterios salen de una bolsa barajada (los cuatro cada poco; el que más cuesta, dos veces) y
  // nunca dos veces seguidas el mismo.
  deBolsaDivisor(divisores) {
    const a = this.adaptacion && this.adaptacion.porDivisor;
    let b = this.bolsa.get('divisor');
    if (!b || !b.length) {
      b = [];
      for (const d of divisores) {
        b.push(d);
        if (a && a[d] && a[d].total >= 5 && a[d].aciertos / a[d].total < 0.65) b.push(d);
      }
      // los turnos que ya gastó la suma mágica (que siempre es del 3) se descuentan
      while (this.deuda3 > 0 && b.includes(3)) { b.splice(b.indexOf(3), 1); this.deuda3--; }
      b = this.r.mezclar(b);
      this.bolsa.set('divisor', b);
    }
    const ultimo = this.ultimosDiv[this.ultimosDiv.length - 1];
    const i = b.findIndex((d) => d !== ultimo);
    if (i < 0) { const otros = divisores.filter((d) => d !== ultimo); return this.r.de(otros); }
    return b.splice(i, 1)[0];
  }

  // Qué criterio toca fuera de la Aventura: reparto equilibrado, con más peso al que falla; nunca tres seguidas.
  elegirDivisor(divisores, nuevo = null) {
    if (divisores.length === 1) return divisores[0];
    if (this.variado) return this.deBolsaDivisor(divisores);
    const a = this.adaptacion && this.adaptacion.porDivisor;
    const h = this.ultimosDiv, repetido = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
    const total = divisores.reduce((s, d) => s + this.cuentaDiv[d], 0);
    let cand = divisores.filter((d) => d !== repetido && (nuevo !== null || total < 6 || this.cuentaDiv[d] < total * 0.5));
    if (!cand.length) cand = divisores.filter((d) => d !== repetido);
    const d = this.r.pesado(cand, (d) => {
      const e = a && a[d];
      const flojo = e && e.total >= 5 ? 1 - e.aciertos / e.total : 0.2;
      if (nuevo !== null) return (d === nuevo ? 1.1 : 1 / (divisores.length - 1)) * (0.8 + flojo);
      return (0.35 + flojo * 1.6) / (1 + Math.max(0, this.cuentaDiv[d] - total / divisores.length) * 0.5);
    });
    return d;
  }

  // ¿Qué respuestas sí/no se permiten ahora? Ventana de 10 con 4-6 «sí» y nunca 4 iguales seguidas.
  permitidas() {
    const h = this.historial, ult = h.slice(-9);
    const si = ult.filter(Boolean).length, no = ult.length - si;
    const racha = h.length >= 3 && h.slice(-3).every((x) => x === h[h.length - 1]) ? h[h.length - 1] : null;
    const ok = (v) => {
      if (racha === v) return false;
      if (v ? si + 1 > 6 : no + 1 > 6) return false;
      return true;
    };
    return [true, false].filter(ok);
  }
  elegirRespuesta() {
    const p = this.permitidas();
    if (p.length === 1) return p[0];
    return this.r() < 0.5;
  }

  numero({ cifrasMin, cifrasMax, topeSuma: tope }, condicion, divMemoria = null, intentos = 4000) {
    const r = this.r;
    for (let ampliar = 0; ampliar < 3; ampliar++) {
      const min = cifrasMin, max = Math.min(6, cifrasMax + ampliar);
      for (let i = 0; i < intentos; i++) {
        const k = r.entero(min, max);
        const n = r.entero(10 ** (k - 1), 10 ** k - 1);
        const m = condicion(n);
        if (m === null || m === false) continue;
        const x = typeof m === 'number' ? m : n;
        if (String(x).length < min || String(x).length > max) continue;
        if (tope && sumaCifras(x) > tope) continue;
        if (this.usados.has(x)) continue;
        if (i < 150 && this.memoria && divMemoria && this.memoria[divMemoria].has(x)) continue;
        if (i < 400 && feo(x, r)) continue;
        return x;
      }
    }
    return null;
  }

  // Número con la respuesta pedida para el divisor d, con o sin trampa.
  numeroPara(cfg, d, si, trampa) {
    const T = trampa ? TRAMPAS[trampa] : null;
    return this.numero(cfg, (n) => {
      let x = n;
      if (si) x = n - (n % d);
      else if (n % d === 0) return false;
      if (x <= 0) return false;
      if (T) return T.es(x) ? x : false;
      return limpio(x, d, si) ? x : false;
    }, d);
  }

  elegirTrampa(posibles) {
    if (!posibles.length) return null;
    const a = this.adaptacion && this.adaptacion.porTrampa;
    return this.r.pesado(posibles, (k) => 1 + 2 * Math.min(4, (a && a[k]) || 0));
  }
  // ¿Toca trampa? El crédito reparte exactamente la proporción pedida.
  tocaTrampa(prop, posible) {
    this.credito = Math.min(2, this.credito + prop);
    if (posible && this.credito >= 0.999) { this.credito -= 1; return true; }
    return false;
  }

  base(tipo, n, divisores, extra = {}) {
    // se anota el criterio solo cuando la pregunta existe (para no repetirlo tres veces seguidas)
    if (tipo !== 'multi' && tipo !== 'construye') this.ultimosDiv.push(divisores[0]); else this.ultimosDiv.length = 0;
    const d = divisores[0];
    const q = {
      tipo, n, divisores: divisores.slice(), correctas: n == null ? [] : correctasDe(n, divisores), trampa: null,
      cifras: n == null ? [] : cifrasDe(n), sumaCifras: n == null ? 0 : sumaCifras(n),
      cociente: n == null ? null : Math.floor(n / d), resto: n == null ? null : n % d,
      indice: this.indice, ...extra,
    };
    return q;
  }
  anotar(q, numeros, d) {
    for (const n of numeros) {
      this.usados.add(n);
      for (const k of Array.isArray(d) ? d : [d]) this.nuevos[k].push(n);
    }
  }

  // Un fallo vuelve más adelante (máximo 2 por partida, separado 5-8 preguntas).
  registrarFallo(q) {
    if (this.repetidas >= 2 || !['sino', 'suma', 'multi'].includes(q.tipo) || q.repetida) return;
    if (this.pendientes.some((p) => p.q.n === q.n)) return;
    this.repetidas++;
    this.pendientes.push({ en: this.indice + this.r.entero(5, 8) - 1, q });
  }

  // Siguiente pregunta según la configuración. `tipo` fuerza una actividad.
  siguiente(cfg, tipo = null) {
    this.variado = !!cfg.variado;
    // ¿Toca repetir un fallo?
    const i = this.pendientes.findIndex((p) => p.en <= this.indice && p.q.divisores.every((d) => cfg.divisores.includes(d)));
    if (i >= 0 && !tipo) {
      const { q } = this.pendientes[i];
      const sn = q.tipo !== 'multi';
      if (!sn || this.permitidas().includes(q.correctas.length > 0)) {
        this.pendientes.splice(i, 1);
        if (sn) this.historial.push(q.correctas.length > 0);
        const copia = { ...q, repetida: true, indice: this.indice };
        this.indice++;
        return copia;
      }
    }
    let t = tipo;
    if (!t) {
      t = this.deBolsa('tipos:' + JSON.stringify(cfg.tipos), cfg.tipos);
      if (t === this.ultimoTipo && (t === 'construye' || t === 'intruso')) t = this.deBolsa('tipos:' + JSON.stringify(cfg.tipos), cfg.tipos);
    }
    this.ultimoTipo = t;
    let q = null;
    if (t === 'multi') q = this.multi(cfg);
    else if (t === 'falta') q = this.falta(cfg);
    else if (t === 'intruso') q = this.intruso(cfg);
    else if (t === 'construye') q = this.construye(cfg);
    else if (t === 'resto') q = this.resto(cfg);
    else q = this.sino(cfg, t === 'suma' ? 'suma' : 'sino');
    if (!q) q = this.sino(cfg, 'sino');
    if (q) this.indice++;
    return q;
  }

  sino(cfg, tipo = 'sino') {
    const d = tipo === 'suma' ? 3 : this.elegirDivisor(cfg.divisores, cfg.nuevo);
    if (tipo === 'suma' && this.variado) { const b = this.bolsa.get('divisor'), i = b ? b.indexOf(3) : -1; if (i >= 0) b.splice(i, 1); else this.deuda3++; }
    let si = this.elegirRespuesta();
    const posibles = trampasPosibles(d, si);
    let trampa = this.tocaTrampa(cfg.trampas || 0, posibles.length > 0) ? this.elegirTrampa(posibles) : null;
    let n = this.numeroPara(cfg, d, si, trampa);
    if (n === null && trampa) {
      for (const k of this.r.mezclar(posibles)) { n = this.numeroPara(cfg, d, si, k); if (n !== null) { trampa = k; break; } }
      if (n === null) { trampa = null; this.credito += 1; }
    }
    if (n === null) n = this.numeroPara(cfg, d, si, null);
    // Si no queda ningún número limpio (p. ej. pocas cifras), se relaja la limpieza pero no la respuesta.
    if (n === null) n = this.numero(cfg, (x) => { const y = si ? x - (x % d) : x; return y > 0 && (y % d === 0) === si ? y : false; });
    if (n === null) return null;
    this.historial.push(n % d === 0);
    this.cuentaDiv[d]++;
    let forma = cfg.vocabulario ? Number(this.deBolsa('forma', { 0: 4, 1: 2, 2: 1, 3: 1 })) : 0;
    if (d === 3 && forma === 1) forma = 0; // en el 3 no se pregunta por «múltiplo»
    const q = this.base(tipo, n, [d], { trampa, ...textoSiNo(n, d, forma) });
    this.anotar(q, [n], d);
    return q;
  }

  // Conjuntos posibles de respuestas correctas para unas runas.
  static conjuntosPosibles(divisores) {
    const s = new Map();
    for (let n = 1; n <= 30; n++) { const c = correctasDe(n, divisores); s.set(c.join(','), c); }
    return [...s.values()];
  }
  multi(cfg) {
    const divs = cfg.divisores.length > 1 ? cfg.divisores : DIVISORES;
    const posibles = Generador.conjuntosPosibles(divs);
    // Reparto por número de runas correctas (0 ≈ 12 %).
    const porTam = { 0: 2, 1: 7, 2: 5, 3: 4, 4: 2 };
    const pesos = {};
    const tams = [...new Set(posibles.map((c) => c.length))];
    for (const t of tams) pesos[t] = porTam[t];
    if (!tams.includes(2)) { pesos[1] = 10; pesos[3] = 6; pesos[0] = 3; }
    let conj = null;
    for (let intento = 0; intento < 8; intento++) {
      const tam = Number(this.deBolsa('multi:' + divs.join(','), pesos));
      conj = this.r.de(posibles.filter((c) => c.length === tam));
      const k = conj.join(',');
      if (!(this.conjuntos.length >= 3 && this.conjuntos.slice(-3).every((x) => x === k))) break;
    }
    if (this.conjuntos.length >= 3 && this.conjuntos.slice(-3).every((x) => x === conj.join(','))) conj = this.r.de(posibles.filter((c) => c.join(',') !== conj.join(',')));
    const malos = divs.filter((d) => !conj.includes(d));
    let posT = [];
    for (const d of malos) posT.push(...trampasPosibles(d, false));
    if (conj.includes(3)) posT.push('T3-no-acaba-369');
    if (conj.includes(10) && divs.includes(2) && divs.includes(5)) posT.push('R10-olvida-2-5', 'R25-olvida-10');
    let trampa = this.tocaTrampa(cfg.trampas || 0, posT.length > 0) ? this.elegirTrampa(posT) : null;
    const k = conj.join(',');
    const generar = (T) => this.numero(cfg, (n) => {
      let x = n;
      const mcm = conj.reduce((a, d) => a * d / mcd(a, d), 1);
      if (conj.length) x = n - (n % mcm);
      if (x <= 0 || correctasDe(x, divs).join(',') !== k) return false;
      if (T) return TRAMPAS[T].es(x) ? x : false;
      return x;
    });
    let n = generar(trampa);
    if (n === null && trampa) {
      for (const T of this.r.mezclar(posT.filter((x) => x !== trampa))) { n = generar(T); if (n !== null) { trampa = T; break; } }
      if (n === null) { trampa = null; this.credito += 1; n = generar(null); }
    }
    if (n === null) return null;
    this.conjuntos.push(k);
    for (const d of conj) this.cuentaDiv[d]++;
    const q = this.base('multi', n, divs, { trampa, texto: 'Marca todas las runas que valen', voz: `Marca todas las runas que valen para ${paraVoz(n)}.` });
    this.anotar(q, [n], divs);
    return q;
  }

  // La cifra que falta: «3_5». Exactamente una de las 3 opciones sirve.
  falta(cfg, doble = null) {
    const r = this.r, divs = cfg.divisores;
    const dos = doble ?? (cfg.etapa >= 3 && divs.includes(2) && divs.includes(3) && r() < 0.35);
    const buscados = dos ? [2, 3] : [this.elegirDivisor(divs, cfg.nuevo)];
    const vale = (x) => buscados.every((d) => x % d === 0);
    for (let intento = 0; intento < 400; intento++) {
      const k = r.entero(Math.max(2, cfg.cifrasMin), Math.max(2, cfg.cifrasMax));
      const s = String(r.entero(10 ** (k - 1), 10 ** k - 1)).split('');
      // Con los criterios de la última cifra, el hueco tiene que ser el último.
      const pos = buscados.includes(3) && buscados.length === 1 ? r.entero(0, k - 1) : k - 1;
      const con = (c) => Number(s.map((v, i) => (i === pos ? c : v)).join(''));
      const digitos = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((c) => !(pos === 0 && c === 0));
      const buenas = digitos.filter((c) => vale(con(c)) && (!cfg.topeSuma || sumaCifras(con(c)) <= cfg.topeSuma));
      const malas = digitos.filter((c) => !vale(con(c)) && (!cfg.topeSuma || sumaCifras(con(c)) <= cfg.topeSuma));
      if (!buenas.length || malas.length < 2) continue;
      const correcta = r.de(buenas), n = con(correcta);
      if (this.usados.has(n) || (intento < 200 && feo(n, r))) continue;
      // Distractores plausibles: los de los errores típicos.
      const preferidas = [];
      if (buscados.includes(3)) preferidas.push(...[3, 6, 9].filter((c) => malas.includes(c)));
      if (buscados.includes(10) && malas.includes(5)) preferidas.push(5);
      if (buscados.includes(5)) preferidas.push(...[2, 3, 8].filter((c) => malas.includes(c)));
      if (buscados.includes(2)) preferidas.push(...[correcta + 1, correcta - 1].filter((c) => malas.includes(c)));
      const elegidas = [];
      for (const c of [...r.mezclar(preferidas).slice(0, 1), ...r.mezclar(malas)]) if (elegidas.length < 2 && !elegidas.includes(c)) elegidas.push(c);
      const opciones = r.mezclar([correcta, ...elegidas]);
      const patron = s.map((v, i) => (i === pos ? '_' : v)).join('');
      const nombre = dos ? 'por 2 y por 3' : `por ${buscados[0]}`;
      const q = this.base('falta', n, buscados, {
        patron, hueco: pos, opciones, correcta,
        texto: `¿Qué cifra falta para que sea divisible ${nombre}?`,
        voz: `¿Qué cifra pongo en el hueco para que el número sea divisible ${nombre}?`,
      });
      this.anotar(q, [n], buscados);
      for (const d of buscados) this.cuentaDiv[d]++;
      return q;
    }
    return null;
  }

  // El intruso: 4 números; solo uno es distinto.
  intruso(cfg) {
    const r = this.r, d = this.elegirDivisor(cfg.divisores, cfg.nuevo);
    const buscaNo = r() < 0.5; // «toca el que NO es divisible» / «el único que SÍ»
    const nums = [];
    const unSi = !buscaNo;
    const trampaRara = this.tocaTrampa(cfg.trampas || 0, trampasPosibles(d, unSi).length > 0);
    let trampa = null;
    for (let i = 0; i < 4; i++) {
      const esRaro = i === 0;
      const si = esRaro ? unSi : !unSi;
      const pos = trampasPosibles(d, si);
      const conTrampa = pos.length && (esRaro ? trampaRara : r() < (cfg.trampas || 0));
      const T = conTrampa ? this.elegirTrampa(pos) : null;
      let n = this.numeroPara(cfg, d, si, T);
      if (n === null) n = this.numeroPara(cfg, d, si, null);
      if (n === null) n = this.numero(cfg, (x) => { const y = si ? x - (x % d) : x; return y > 0 && (y % d === 0) === si ? y : false; });
      if (n === null) return null;
      if (esRaro) trampa = T;
      this.usados.add(n);
      nums.push(n);
    }
    const raro = nums[0], numeros = r.mezclar(nums);
    const texto = buscaNo ? `Toca el que NO es divisible por ${d}` : `Toca el único divisible por ${d}`;
    const q = this.base('intruso', raro, [d], { numeros, raro: numeros.indexOf(raro), buscaNo, trampa, texto, voz: buscaNo ? `Toca el número que no es divisible por ${d}.` : `Toca el único número que es divisible por ${d}.` });
    this.anotar(q, numeros, d);
    this.cuentaDiv[d]++;
    return q;
  }

  // Construye el número: ordenar las fichas para formar el MAYOR divisible.
  construye(cfg) {
    const r = this.r;
    if (cfg.cifrasMax < 3) return null;
    const objetivos = [[5], [10], [2], [2, 3], [3, 5]].filter((o) => o.every((d) => cfg.divisores.includes(d) || cfg.divisores.length > 1));
    for (let intento = 0; intento < 600; intento++) {
      const obj = r.de(objetivos);
      const k = r.entero(Math.min(5, Math.max(3, cfg.cifrasMin)), Math.min(5, cfg.cifrasMax));
      const fichas = [];
      while (fichas.length < k) { const c = r.entero(0, 9); if (!fichas.includes(c)) fichas.push(c); }
      if (cfg.topeSuma && fichas.reduce((a, b) => a + b, 0) > cfg.topeSuma) continue;
      const todos = permutaciones(fichas).filter((p) => p[0] !== 0).map((p) => Number(p.join('')));
      const buenos = todos.filter((n) => obj.every((d) => n % d === 0));
      if (!buenos.length || buenos.length === todos.length) continue;
      const solucion = Math.max(...buenos), mayor = Math.max(...todos);
      if (solucion === mayor && r() < 0.8) continue; // que no baste con ordenar de mayor a menor
      if (this.usados.has(solucion)) continue;
      const nombre = obj.length === 2 ? `por ${obj[0]} y por ${obj[1]}` : `por ${obj[0]}`;
      const q = this.base('construye', solucion, obj, {
        fichas: r.mezclar(fichas), solucion,
        texto: `Forma el número MAYOR divisible ${nombre}`,
        voz: `Ordena las fichas para formar el número mayor que sea divisible ${nombre}.`,
      });
      this.anotar(q, [solucion], obj);
      return q;
    }
    return null;
  }

  // Modo experto: «¿Cuánto sobra?»
  resto(cfg) {
    const r = this.r, d = this.elegirDivisor(cfg.divisores);
    const quiero = d === 2 ? r.entero(0, 1) : r.entero(0, d - 1);
    const n = this.numero(cfg, (x) => { const y = x - (x % d) + quiero; return y > 0 ? y : false; }, d);
    if (n === null) return null;
    let opciones;
    if (d <= 5) opciones = Array.from({ length: d }, (_, i) => i);
    else {
      const s = new Set([n % d]);
      for (const c of [Math.floor(n / 10) % 10, (n % 10) % 5, 0]) if (s.size < 4) s.add(c);
      while (s.size < 4) s.add(r.entero(0, 9));
      opciones = [...s].sort((a, b) => a - b);
    }
    const q = this.base('resto', n, [d], { opciones, correcta: n % d, texto: `¿Cuánto sobra al dividir entre ${d}?`, voz: `¿Cuánto sobra al dividir ${paraVoz(n)} entre ${d}?` });
    this.anotar(q, [n], d);
    this.cuentaDiv[d]++;
    return q;
  }

  // Memoria entre partidas: los últimos 1500 números por criterio.
  memoriaNueva(previa = {}) {
    const out = {};
    for (const d of DIVISORES) out[d] = [...(previa[d] || []), ...this.nuevos[d]].slice(-1500);
    return out;
  }
}

function mcd(a, b) { return b ? mcd(b, a % b) : a; }
function permutaciones(l) {
  if (l.length <= 1) return [l.slice()];
  const out = [];
  l.forEach((v, i) => { for (const p of permutaciones([...l.slice(0, i), ...l.slice(i + 1)])) out.push([v, ...p]); });
  return out;
}

// ---------- «¿Por qué?» ----------
const lista = (c) => c.join(' + ');
export function razonCorrecta(n, d) {
  const u = n % 10, s = sumaCifras(n), si = n % d === 0;
  if (d === 3) return si ? `Porque ${lista(cifrasDe(n))} = ${s}, que está en la tabla del 3` : `Porque ${lista(cifrasDe(n))} = ${s}, que no está en la tabla del 3`;
  if (d === 2) return si ? `Porque su última cifra, ${u}, es par` : `Porque su última cifra, ${u}, es impar`;
  if (d === 5) return si ? `Porque termina en ${u}` : `Porque termina en ${u}, y no en 0 ni en 5`;
  return si ? 'Porque termina en 0' : `Porque termina en ${u}, y no en 0`;
}
// Razones falsas sacadas del catálogo de errores típicos (ninguna vale como explicación).
export function razonesFalsas(n, d, r) {
  const c = cifrasDe(n), u = c[c.length - 1], p = c[0], s = sumaCifras(n), si = n % d === 0;
  const f = [];
  if (si) {
    if (d !== 3) f.push(`Porque la suma de sus cifras es ${s}`);
    if (d === 3) f.push(`Porque acaba en ${u}`);
    f.push(`Porque empieza por ${p}`);
    if (d === 2) f.push('Porque tiene alguna cifra par', `Porque tiene ${c.length} cifras`);
    if (d === 5) f.push(c.includes(5) && u !== 5 ? 'Porque tiene un 5' : 'Porque es un número par');
    if (d === 10) f.push('Porque tiene un 0', 'Porque es un número par');
    if (d === 3) f.push('Porque alguna de sus cifras es 3, 6 o 9', 'Porque es un número impar');
  } else {
    f.push(`Porque empieza por ${p}`);
    if (d === 3) f.push([3, 6, 9].includes(u) ? 'Porque es un número impar' : 'Porque no acaba en 3, 6 ni 9', `Porque acaba en ${u}`);
    else f.push(`Porque la suma de sus cifras es ${s}`);
    if (d === 2) f.push('Porque no todas sus cifras son pares', `Porque tiene ${c.length} cifras`);
    if (d === 5) f.push('Porque no tiene ningún 5 delante', 'Porque la suma de sus cifras no es 5');
    if (d === 10) f.push('Porque no tiene bastantes ceros', 'Porque no empieza por 1');
  }
  return r.mezclar([...new Set(f)]).slice(0, 2);
}
export function preguntaPorque(q, d, gen) {
  const si = q.n % d === 0, correcta = razonCorrecta(q.n, d);
  const opciones = gen.r.mezclar([correcta, ...razonesFalsas(q.n, d, gen.r)]);
  return {
    ...q, tipo: 'porque', divisores: [d], correctas: si ? [d] : [], opciones, correcta: opciones.indexOf(correcta),
    cociente: Math.floor(q.n / d), resto: q.n % d, trampa: null,
    texto: si ? `¿Por qué es divisible por ${d}?` : `¿Por qué NO es divisible por ${d}?`,
    voz: si ? `¿Por qué ${paraVoz(q.n)} es divisible por ${d}?` : `¿Por qué ${paraVoz(q.n)} no es divisible por ${d}?`,
  };
}

// ---------- códigos de reto del profe ----------
const ALFA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin I, O, 0 ni 1 (se confunden)
export const TIPOS_RETO = ['sino', 'multi', 'suma', 'falta', 'intruso', 'construye', 'porque'];
export function codificarReto({ divisores, cifrasMin, cifrasMax, tipos, trampas, semilla }) {
  let bits = 0n, n = 0n;
  const meter = (v, b) => { bits |= BigInt(v) << n; n += BigInt(b); };
  meter(DIVISORES.reduce((a, d, i) => a | (divisores.includes(d) ? 1 << i : 0), 0), 4);
  meter(cifrasMin - 2, 3); meter(cifrasMax - 2, 3);
  meter(TIPOS_RETO.reduce((a, t, i) => a | (tipos.includes(t) ? 1 << i : 0), 0), 7);
  meter(trampas, 2); meter(semilla & 1023, 10);
  let suma = 0n; for (let x = bits; x; x >>= 5n) suma = (suma * 7n + (x & 31n)) % 31n;
  meter(Number(suma), 5);
  let s = '';
  for (let i = 0n; i < 7n; i++) s += ALFA[Number((bits >> (i * 5n)) & 31n)];
  // mezcla ligera para que dos retos parecidos no se parezcan
  s = [...s].map((c, i) => ALFA[(ALFA.indexOf(c) + i * 11 + (i ? ALFA.indexOf(s[0]) : 0)) % 32]).join('');
  return `${s.slice(0, 3)}-${s.slice(3, 5)}-${s.slice(5)}`;
}
export function descodificarReto(codigo) {
  const t = String(codigo).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (t.length !== 7 || [...t].some((c) => !ALFA.includes(c))) return null;
  const s0 = ALFA.indexOf(t[0]);
  const v = [...t].map((c, i) => (((ALFA.indexOf(c) - i * 11 - (i ? s0 : 0)) % 32) + 32) % 32);
  let bits = 0n; v.forEach((x, i) => { bits |= BigInt(x) << BigInt(i * 5); });
  let n = 0n;
  const sacar = (b) => { const x = Number((bits >> n) & ((1n << BigInt(b)) - 1n)); n += BigInt(b); return x; };
  const md = sacar(4), min = sacar(3) + 2, max = sacar(3) + 2, mt = sacar(7), trampas = sacar(2), semilla = sacar(10);
  const datos = bits & ((1n << n) - 1n), control = sacar(5);
  let suma = 0n; for (let x = datos; x; x >>= 5n) suma = (suma * 7n + (x & 31n)) % 31n;
  const divisores = DIVISORES.filter((_, i) => md & (1 << i));
  const tipos = TIPOS_RETO.filter((_, i) => mt & (1 << i));
  if (Number(suma) !== control || !divisores.length || !tipos.length || min < 2 || max > 6 || min > max) return null;
  return { divisores, cifrasMin: min, cifrasMax: max, tipos, trampas, semilla };
}
// Configuración de generador a partir de las opciones de Práctica / reto.
export function configLibre({ divisores, cifrasMin, cifrasMax, tipos, trampas = 2 }) {
  const t = {};
  for (const k of tipos) {
    if (k === 'porque') continue;
    if (k === 'suma' && !divisores.includes(3)) continue;
    if (k === 'multi' && divisores.length < 2) continue;
    if (k === 'construye' && divisores.length === 0) continue;
    t[k] = k === 'sino' ? 4 : k === 'multi' ? 4 : 2;
  }
  if (!Object.keys(t).length) t.sino = 1;
  const grande = cifrasMax > 4;
  return {
    mundo: 0, etapa: 3, divisores: divisores.slice(), nuevo: null, cifrasMin, cifrasMax,
    trampas: [0, 0.25, 0.4][trampas] ?? 0.4, topeSuma: grande ? MAX_SUMA_3 : 27, tipos: t, porque: tipos.includes('porque'), vocabulario: divisores.length > 1,
  };
}
export function semillaDelDia(fecha = new Date()) {
  return fecha.getFullYear() * 10000 + (fecha.getMonth() + 1) * 100 + fecha.getDate();
}
