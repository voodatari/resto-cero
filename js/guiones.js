// Resto Cero · Guiones de las explicaciones. Puro (sin DOM): la versión animada y la de solo texto usan estos mismos textos.
// Cada paso («beat»): { cap: texto en pantalla (HTML), voz: lo que se dice, anim: qué enseña la escena, n, d, ... }
import { formatear, paraVoz, cifrasDe, sumaCifras, diagnosticar, diagnosticarMulti, TABLA_3, correctasDe } from './preguntas.js?v=1.2.3';

const PALABRAS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince',
  'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis',
  'veintisiete', 'veintiocho', 'veintinueve', 'treinta'];
export const enPalabras = (k) => PALABRAS[k] ?? String(k);
const num = (n) => `<b class="num">${formatear(n)}</b>`;
const cif = (c) => `<b class="cif">${c}</b>`;
const par = (c) => (c % 2 === 0 ? 'par' : 'impar');
export const TABLA_TEXTO = TABLA_3.join(', ');

export const NOMBRE_RUNA = { 2: 'Pareja', 3: 'Calderona', 5: 'Mano', 10: 'Diezmo' };

// Mensaje específico del error típico (ataca ESE error).
export function mensajeError(id, n, d) {
  const u = n % 10, s = sumaCifras(n);
  switch (id) {
    case 'T2-cifra-par': return { cap: `¡Casi! Hay cifras pares, pero para el 2 <b>solo cuenta la última</b>.`, voz: '¡Casi! Hay cifras pares, pero para el dos solo cuenta la última.' };
    case 'T2-empieza-par': return { cap: `¡Casi! La primera cifra no cuenta: para el 2 hay que mirar <b>la última</b>.`, voz: '¡Casi! La primera cifra no cuenta. Para el dos hay que mirar la última.' };
    case 'T5-contiene-5': return { cap: `¡Casi! Tiene un 5, pero <b>el 5 tiene que estar al final</b>.`, voz: '¡Casi! Tiene un cinco, pero el cinco tiene que estar al final.' };
    case 'T10-contiene-0': return { cap: `¡Casi! Tiene un 0, pero no al final. Para el 10, <b>el 0 tiene que ser la última cifra</b>.`, voz: '¡Casi! Tiene un cero, pero no al final. Para el diez, el cero tiene que ser la última cifra.' };
    case 'T10-acaba-5': return { cap: `¡Casi! Acaba en 5: es divisible por 5, <b>pero no por 10</b>.`, voz: '¡Casi! Acaba en cinco: es divisible por cinco, pero no por diez.' };
    case 'T3-acaba-369': return { cap: `¡Casi! Acaba en ${u}, pero para el 3 <b>no importa la última cifra</b>: hay que sumarlas todas.`, voz: `¡Casi! Acaba en ${enPalabras(u)}, pero para el tres no importa la última cifra. Hay que sumarlas todas.` };
    case 'T3-no-acaba-369': return { cap: `¡Casi! No hace falta que acabe en 3, 6 o 9: <b>hay que sumar todas las cifras</b>.`, voz: '¡Casi! No hace falta que acabe en tres, seis o nueve. Hay que sumar todas las cifras.' };
    case 'T3-suma-10': return { cap: `¡Casi! La suma da ${s}, y <b>${s} no está en la tabla del 3</b>.`, voz: `¡Casi! La suma da ${enPalabras(s)}, y ${enPalabras(s)} no está en la tabla del tres.` };
    case 'T3-suma-mal': return { cap: `¡Casi! Vamos a sumar despacio, <b>cifra a cifra</b>.`, voz: '¡Casi! Vamos a sumar despacio, cifra a cifra.' };
    case 'R10-olvida-2-5': return { cap: `¡Casi! Todo número divisible por 10 <b>también lo es por 2 y por 5</b>.`, voz: '¡Casi! Todo número divisible por diez también lo es por dos y por cinco.' };
    case 'R25-olvida-10': return { cap: `¡Casi! Si es divisible por 2 y por 5 a la vez, <b>también lo es por 10</b>.`, voz: '¡Casi! Si es divisible por dos y por cinco a la vez, también lo es por diez.' };
    default: return null;
  }
}

// Paso que enseña el criterio sobre el número.
function pasoCriterio(n, d) {
  const c = cifrasDe(n), u = c[c.length - 1], si = n % d === 0;
  if (d === 3) {
    const s = sumaCifras(n);
    const suma = c.join(' + ');
    return [
      { anim: 'caldero', n, d, cap: `Sumamos las cifras: ${suma} = ${cif(s)}`, voz: `Sumamos las cifras: ${c.map(enPalabras).join(' más ')}. En total, ${enPalabras(s)}.` },
      { anim: 'tabla3', n, d, suma: s, cap: si ? `${cif(s)} <b class="bien">está</b> en la tabla del 3.` : `${cif(s)} <b class="mal">no está</b> en la tabla del 3.`, voz: si ? `${enPalabras(s)} está en la tabla del tres.` : `${enPalabras(s)} no está en la tabla del tres.` },
    ];
  }
  let cap, voz;
  if (d === 2) { cap = `Mira la última cifra: ${cif(u)}. Es <b>${par(u)}</b>.`; voz = `Mira la última cifra: ${enPalabras(u)}. Es ${par(u)}.`; }
  else if (d === 5) {
    cap = si ? `Mira la última cifra: ${cif(u)}. Termina en <b>0 o en 5</b>.` : `Mira la última cifra: ${cif(u)}. No es ni 0 ni 5.`;
    voz = si ? `Mira la última cifra: ${enPalabras(u)}. Termina en cero o en cinco.` : `Mira la última cifra: ${enPalabras(u)}. No es ni cero ni cinco.`;
  } else {
    cap = si ? `Mira la última cifra: ${cif(u)}. Termina en <b>0</b>.` : `Mira la última cifra: ${cif(u)}. No es 0.`;
    voz = si ? 'Mira la última cifra: cero. Termina en cero.' : `Mira la última cifra: ${enPalabras(u)}. No es cero.`;
  }
  return [{ anim: 'lupa', n, d, cap, voz }];
}

function pasoVeredicto(n, d) {
  const si = n % d === 0;
  return {
    anim: 'veredicto', n, d, si,
    cap: si ? `Así que ${num(n)} <b class="bien">es divisible</b> por ${d}.` : `Así que ${num(n)} <b class="mal">no es divisible</b> por ${d}.`,
    voz: si ? `Así que ${paraVoz(n)} es divisible por ${d}.` : `Así que ${paraVoz(n)} no es divisible por ${d}.`,
  };
}
function pasoDivision(n, d) {
  const q = Math.floor(n / d), r = n % d;
  return {
    anim: 'trozos', n, d, cociente: q, resto: r,
    cap: r === 0 ? `Compruébalo: ${num(n)} : ${d} = ${num(q)} y el <b class="bien">resto es 0</b>.` : `Compruébalo: ${num(n)} : ${d} = ${num(q)} y <b class="mal">sobra ${r}</b>.`,
    voz: r === 0 ? `Compruébalo: ${paraVoz(n)} entre ${d} da ${paraVoz(q)}, y el resto es cero.` : `Si lo dividimos, ${paraVoz(n)} entre ${d} da ${paraVoz(q)}, y sobra ${enPalabras(r)}.`,
  };
}

// Explicación de «¿n es divisible por d?» (con mensaje del error si lo hay).
export function guionCriterio(n, d, error = null) {
  const beats = [];
  const m = error && mensajeError(error, n, d);
  if (m) beats.push({ anim: 'aviso', n, d, error, ...m });
  beats.push(...pasoCriterio(n, d), pasoVeredicto(n, d), pasoDivision(n, d));
  return beats;
}
function pasoRelacion(n, id) {
  const m = mensajeError(id, n, 10);
  if (id === 'R10-olvida-2-5') {
    return [
      { anim: 'lupa', n, d: 10, cap: `${num(n)} termina en ${cif(0)}: es divisible por 10.`, voz: `${paraVoz(n)} termina en cero: es divisible por diez.` },
      { anim: 'relacion', n, d: 10, runas: [10, 2, 5], error: id, cap: m.cap.replace('¡Casi! ', ''), voz: m.voz.replace(/^¡Casi! (.)/, (x, l) => 'Y ' + l.toLowerCase()) },
      { anim: 'trozos', n, d: 2, cociente: n / 2, resto: 0, cap: `Compruébalo: ${num(n)} : 2 = ${num(n / 2)} y ${num(n)} : 5 = ${num(n / 5)}. Resto 0 las dos veces.`, voz: `Compruébalo: ${paraVoz(n)} entre dos da ${paraVoz(n / 2)}, y entre cinco da ${paraVoz(n / 5)}. El resto es cero las dos veces.` },
    ];
  }
  return [
    { anim: 'lupa', n, d: 2, cap: `${num(n)} es par y termina en 0: es divisible por 2 <b>y</b> por 5.`, voz: `${paraVoz(n)} es par y termina en cero: es divisible por dos y por cinco.` },
    { anim: 'relacion', n, d: 10, runas: [2, 5, 10], error: id, cap: m.cap.replace('¡Casi! ', ''), voz: m.voz.replace(/^¡Casi! (.)/, (x, l) => 'Y ' + l.toLowerCase()) },
    pasoDivision(n, 10),
  ];
}

// Guion según lo que ha contestado el alumno. Devuelve { titulo, d, error, beats }.
export function guionFallo(q, resp) {
  const n = q.n;
  if (q.tipo === 'sino' || q.tipo === 'suma') {
    const d = q.divisores[0];
    if (resp && resp.sumaMal) return { titulo: `La suma de ${formatear(n)}`, d: 3, error: 'T3-suma-mal', beats: guionCriterio(n, 3, 'T3-suma-mal') };
    const error = resp && resp.si !== undefined ? diagnosticar(n, d, resp.si) : null;
    return { titulo: `¿${formatear(n)} es divisible por ${d}?`, d, error, beats: guionCriterio(n, d, error) };
  }
  if (q.tipo === 'multi') {
    const errores = diagnosticarMulti(n, q.divisores, (resp && resp.marcadas) || []);
    const primero = errores[0] || { d: q.correctas[0] || q.divisores[0], id: null };
    let beats = [];
    for (const e of errores.slice(0, 2)) {
      if (e.id && e.id[0] === 'R') beats.push(...pasoRelacion(n, e.id));
      else beats.push(...guionCriterio(n, e.d, e.id));
    }
    if (!beats.length) beats = guionCriterio(n, primero.d);
    const lista = q.correctas.length ? q.correctas.join(', ') : 'ninguna';
    beats.push({ anim: 'runas', n, d: primero.d, runas: q.correctas, cap: q.correctas.length ? `En ${num(n)} valen las runas: <b class="bien">${q.correctas.map((d) => '÷' + d).join(' ')}</b>` : `${num(n)} no es divisible por ninguna: la respuesta era <b>Ninguna</b>.`, voz: q.correctas.length ? `En ${paraVoz(n)} valen estas runas: ${lista}.` : `${paraVoz(n)} no es divisible por ninguna. La respuesta era ninguna.` });
    return { titulo: `Las runas de ${formatear(n)}`, d: primero.d, error: primero.id, errores, beats };
  }
  if (q.tipo === 'falta') {
    const con = (c) => Number(q.patron.replace('_', c));
    const mal = resp && resp.cifra !== undefined && resp.cifra !== q.correcta ? resp.cifra : null;
    const d = q.divisores.find((k) => mal !== null && con(mal) % k !== 0) || q.divisores[0];
    const beats = [];
    let error = null;
    if (mal !== null) {
      error = diagnosticar(con(mal), d, true);
      beats.push({ anim: 'numero', n: con(mal), d, cap: `Con un ${cif(mal)} quedaría ${num(con(mal))}.`, voz: `Con un ${enPalabras(mal)} quedaría ${paraVoz(con(mal))}.` });
      beats.push(...guionCriterio(con(mal), d, error).filter((b) => b.anim !== 'trozos'));
    }
    beats.push({ anim: 'numero', n, d: q.divisores[0], cap: `La buena era el ${cif(q.correcta)}: ${num(n)}.`, voz: `La buena era el ${enPalabras(q.correcta)}: ${paraVoz(n)}.` });
    for (const k of q.divisores) beats.push(...pasoCriterio(n, k), pasoDivision(n, k));
    return { titulo: `La cifra que falta en ${q.patron.replace('_', '◻')}`, d, error, beats };
  }
  if (q.tipo === 'intruso') {
    const d = q.divisores[0], elegido = resp && resp.n;
    const bueno = q.numeros[q.raro];
    const beats = [];
    let error = null;
    if (elegido && elegido !== bueno) {
      error = diagnosticar(elegido, d, q.buscaNo); // creyó lo contrario de lo que es
      beats.push({ anim: 'numero', n: elegido, d, cap: `Has tocado ${num(elegido)}.`, voz: `Has tocado ${paraVoz(elegido)}.` });
      beats.push(...guionCriterio(elegido, d, error).filter((b) => b.anim !== 'trozos'));
    }
    beats.push({ anim: 'numero', n: bueno, d, cap: q.buscaNo ? `El intruso era ${num(bueno)}.` : `El único divisible era ${num(bueno)}.`, voz: q.buscaNo ? `El intruso era ${paraVoz(bueno)}.` : `El único divisible era ${paraVoz(bueno)}.` });
    beats.push(...pasoCriterio(bueno, d), pasoDivision(bueno, d));
    return { titulo: q.texto, d, error, beats };
  }
  if (q.tipo === 'porque') {
    const d = q.divisores[0];
    return { titulo: q.texto, d, error: null, beats: [
      { anim: 'aviso', n, d, cap: `¡Casi! La razón es esta:`, voz: '¡Casi! La razón es esta.' },
      ...pasoCriterio(n, d), pasoVeredicto(n, d),
    ] };
  }
  if (q.tipo === 'construye') {
    const dado = resp && resp.n;
    const beats = [];
    let error = null, d = q.divisores[0];
    if (dado) {
      const falla = q.divisores.find((k) => dado % k !== 0);
      if (falla) {
        d = falla; error = diagnosticar(dado, d, true);
        beats.push({ anim: 'numero', n: dado, d, cap: `Has formado ${num(dado)}.`, voz: `Has formado ${paraVoz(dado)}.` });
        beats.push(...guionCriterio(dado, d, error).filter((b) => b.anim !== 'trozos'));
      } else {
        beats.push({ anim: 'numero', n: dado, d, cap: `¡Casi! ${num(dado)} sirve, pero se puede formar <b>uno mayor</b>.`, voz: `¡Casi! ${paraVoz(dado)} sirve, pero se puede formar uno mayor.` });
      }
    }
    beats.push({ anim: 'numero', n: q.solucion, d, cap: `El mayor posible es ${num(q.solucion)}.`, voz: `El mayor posible es ${paraVoz(q.solucion)}.` });
    for (const k of q.divisores) beats.push(...pasoCriterio(q.solucion, k));
    return { titulo: q.texto, d, error, beats };
  }
  // modo experto: cuánto sobra
  const d = q.divisores[0], u = n % 10, r = n % d, s = sumaCifras(n);
  let cap, voz;
  if (d === 10) { cap = `Al dividir entre 10 sobra <b>la última cifra</b>: ${cif(u)}.`; voz = `Al dividir entre diez sobra la última cifra: ${enPalabras(u)}.`; }
  else if (d === 5) { cap = u >= 5 ? `Para el 5: la última cifra menos 5. ${u} − 5 = ${cif(r)}.` : `Para el 5, si la última cifra es menor que 5, sobra ella: ${cif(r)}.`; voz = u >= 5 ? `Para el cinco: la última cifra menos cinco. ${enPalabras(u)} menos cinco, ${enPalabras(r)}.` : `Para el cinco, si la última cifra es menor que cinco, sobra ella: ${enPalabras(r)}.`; }
  else if (d === 2) { cap = r ? `Como ${num(n)} es impar, sobra ${cif(1)}.` : `Como ${num(n)} es par, sobra ${cif(0)}.`; voz = r ? `Como es impar, sobra uno.` : 'Como es par, sobra cero.'; }
  else { cap = `La suma es ${cif(s)}. Pasada la tabla del 3 más cercana, sobran ${cif(r)}.`; voz = `La suma es ${enPalabras(s)}. Desde el número anterior de la tabla del tres sobran ${enPalabras(r)}.`; }
  return { titulo: q.texto, d, error: null, beats: [{ anim: d === 3 ? 'caldero' : 'lupa', n, d, cap, voz }, pasoDivision(n, d)] };
}

// Criterio completo (texto de libro) para la ayuda y la pantalla de reglas.
export const REGLAS = {
  2: 'Un número es divisible por 2 si su última cifra es 0, 2, 4, 6 u 8, es decir, si es par.',
  3: `Un número es divisible por 3 si la suma de sus cifras está en la tabla del 3: ${TABLA_TEXTO}.`,
  5: 'Un número es divisible por 5 si termina en 0 o en 5.',
  10: 'Un número es divisible por 10 si termina en 0.',
};

// Resumen en una frase de por qué (para el marcador y el modo clase).
export function resumen(n, d) {
  const u = n % 10, s = sumaCifras(n), si = n % d === 0;
  if (d === 3) return `${cifrasDe(n).join(' + ')} = ${s} ${si ? 'está' : 'no está'} en la tabla del 3`;
  if (d === 2) return `acaba en ${u}: ${par(u)}`;
  return `acaba en ${u}`;
}
export { correctasDe };
