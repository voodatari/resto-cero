// Resto Cero · Fábrica de efectos de sonido. Cada efecto se construye por capas (golpe grave, cuerpo, brillo, ruido),
// con reverberación y saturación, se calcula UNA vez al arrancar (OfflineAudioContext) y se normaliza para que suene
// con cuerpo. Durante la partida solo se reproduce el resultado: no cuesta nada.
const SR = 44100;
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

// azar fijo: el sonido es siempre el mismo
function azar(s) { return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------- piezas ----------
function taller(c) {
  const r = azar(12345);
  const ruidoBuf = c.createBuffer(1, SR * 3, SR);
  const rd = ruidoBuf.getChannelData(0);
  for (let i = 0; i < rd.length; i++) rd[i] = r() * 2 - 1;
  const salida = c.createGain();
  salida.connect(c.destination);
  // reverberación: respuesta al impulso generada
  const sala = c.createConvolver();
  const dur = 1.3, ir = c.createBuffer(2, Math.floor(SR * dur), SR);
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  sala.buffer = ir;
  const retorno = c.createGain(); retorno.gain.value = 0.9;
  sala.connect(retorno).connect(salida);

  // envolvente + salida (con envío a la sala y panorama)
  const env = (t, { vol = 0.5, ataque = 0.004, dur: d = 0.2, sosten = 0, eco = 0, pan = 0 }) => {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + ataque);
    if (sosten) g.gain.setValueAtTime(vol, t + ataque + sosten);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + sosten + d);
    let fin = g;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); fin = p; }
    fin.connect(salida);
    if (eco) { const s = c.createGain(); s.gain.value = eco; fin.connect(s).connect(sala); }
    return g;
  };
  const filtro = (tipo, f, q = 0.7) => { const x = c.createBiquadFilter(); x.type = tipo; x.frequency.value = f; x.Q.value = q; return x; };
  const curva = (k) => { const n = 1024, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; a[i] = Math.tanh(k * x) / Math.tanh(k); } return a; };
  const saturar = (k) => { const w = c.createWaveShaper(); w.curve = curva(k); w.oversample = '2x'; return w; };

  // tono: onda con barrido de afinación, desafinación en varias voces, vibrato, filtro y saturación
  const tono = (t, o) => {
    const largo = (o.ataque ?? 0.004) + (o.sosten || 0) + (o.dur ?? 0.2);
    const g = env(t, o);
    let entrada = g;
    if (o.sat) { const w = saturar(o.sat); w.connect(entrada); entrada = w; }
    if (o.lp) { const f = filtro('lowpass', o.lp, o.q ?? 1); if (o.lp2) { f.frequency.setValueAtTime(o.lp, t); f.frequency.exponentialRampToValueAtTime(o.lp2, t + largo); } f.connect(entrada); entrada = f; }
    for (const des of o.voces || [0]) {
      const x = c.createOscillator();
      x.type = o.tipo || 'sine';
      x.frequency.setValueAtTime(o.f, t);
      if (o.a) x.frequency.exponentialRampToValueAtTime(o.a, t + (o.barrido ?? largo));
      x.detune.value = des;
      if (o.vibrato) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vibrato[0]; lg.gain.value = o.vibrato[1]; l.connect(lg).connect(x.frequency); l.start(t); l.stop(t + largo + 0.05); }
      if (o.fm) { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = o.f * o.fm[0]; mg.gain.setValueAtTime(o.f * o.fm[1], t); mg.gain.exponentialRampToValueAtTime(1, t + largo); m.connect(mg).connect(x.frequency); m.start(t); m.stop(t + largo + 0.05); }
      x.connect(entrada);
      x.start(t); x.stop(t + largo + 0.05);
    }
  };
  // ruido filtrado con barrido
  const ruido = (t, o) => {
    const largo = (o.ataque ?? 0.004) + (o.sosten || 0) + (o.dur ?? 0.2);
    const s = c.createBufferSource(); s.buffer = ruidoBuf;
    const f = filtro(o.tipo || 'bandpass', o.f || 1000, o.q ?? 0.8);
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.a) f.frequency.exponentialRampToValueAtTime(o.a, t + (o.barrido ?? largo));
    s.connect(f);
    let n = f;
    if (o.sat) { const w = saturar(o.sat); n.connect(w); n = w; }
    n.connect(env(t, o));
    s.start(t, r() * 1.5); s.stop(t + largo + 0.05);
  };
  // campana (parciales no armónicos, como un metal o cristal)
  const campana = (t, f, o = {}) => {
    const parciales = o.parciales || [[1, 1], [2.01, 0.55], [2.98, 0.32], [4.17, 0.2], [5.43, 0.12]];
    for (const [k, v] of parciales) tono(t, { f: f * k, vol: (o.vol ?? 0.3) * v, dur: (o.dur ?? 0.8) / Math.sqrt(k), eco: o.eco ?? 0.35, pan: o.pan || 0 });
  };
  // metales: sierras desafinadas con el filtro que se abre
  const metal = (t, midi, d, vol = 0.3) => {
    tono(t, { f: mtof(midi), tipo: 'sawtooth', voces: [-9, 0, 8], vol: vol * 0.55, ataque: 0.02, sosten: d * 0.55, dur: d * 0.45, lp: 900, lp2: 3800, eco: 0.3 });
    tono(t, { f: mtof(midi - 12), tipo: 'square', vol: vol * 0.3, ataque: 0.02, sosten: d * 0.5, dur: d * 0.4, lp: 1400, eco: 0.2 });
  };
  const bombo = (t, vol = 0.9, f = 130) => { tono(t, { f, a: 40, barrido: 0.12, vol, dur: 0.34, sat: 2.2 }); ruido(t, { tipo: 'lowpass', f: 900, vol: vol * 0.45, dur: 0.06 }); };
  const plato = (t, vol = 0.18, d = 0.9) => { ruido(t, { tipo: 'highpass', f: 6500, vol, dur: d, eco: 0.4 }); ruido(t, { f: 9500, q: 2, vol: vol * 0.7, dur: d * 0.6, pan: 0.3 }); };
  return { c, r, tono, ruido, campana, metal, bombo, plato };
}

// ---------- recetas: [duración, volumen final (pico), empuje (saturación final), construcción] ----------
const NOTA = { 2: 72, 3: 76, 5: 79, 10: 84 };
export const RECETAS = {
  clic: [0.12, 0.5, 1, (s) => { s.tono(0, { f: 1500, a: 700, vol: 0.7, dur: 0.07, tipo: 'triangle' }); s.ruido(0, { tipo: 'highpass', f: 3000, vol: 0.35, dur: 0.025 }); }],
  paso: [0.14, 0.34, 1, (s) => { s.ruido(0, { tipo: 'lowpass', f: 900, vol: 0.7, dur: 0.09 }); s.tono(0, { f: 150, a: 70, vol: 0.6, dur: 0.08 }); }],
  tic: [0.12, 0.5, 1, (s) => { s.tono(0, { f: 2100, a: 1500, vol: 0.7, dur: 0.05, tipo: 'square', lp: 5000 }); s.ruido(0, { f: 4000, q: 4, vol: 0.5, dur: 0.03 }); }],
  lupa: [0.6, 0.55, 1.4, (s) => { s.tono(0, { f: 700, a: 2600, barrido: 0.2, vol: 0.4, dur: 0.24, tipo: 'sine', eco: 0.5 }); s.campana(0.16, 2349, { vol: 0.22, dur: 0.35 }); s.ruido(0, { f: 3000, a: 8000, q: 3, vol: 0.2, dur: 0.2 }); }],
  lanzar: [0.9, 0.82, 2, (s) => {
    s.ruido(0, { f: 350, a: 5200, q: 1.3, vol: 0.85, ataque: 0.07, dur: 0.3, eco: 0.35 });
    s.tono(0, { f: 130, a: 900, barrido: 0.28, tipo: 'sawtooth', voces: [-14, 14], vol: 0.35, ataque: 0.02, dur: 0.3, lp: 700, lp2: 5000, eco: 0.25 });
    s.tono(0, { f: 90, a: 45, vol: 0.5, dur: 0.2 });
    for (let i = 0; i < 6; i++) s.campana(0.12 + i * 0.045, 1800 + i * 330, { vol: 0.09, dur: 0.25, pan: (i % 2 ? 0.6 : -0.6) });
  }],
  partir: [1.3, 0.95, 2.6, (s) => {
    s.bombo(0, 1, 160);
    s.ruido(0, { tipo: 'lowpass', f: 7000, a: 300, barrido: 0.4, vol: 0.95, dur: 0.42, sat: 2, eco: 0.3 });
    s.tono(0, { f: 95, a: 34, vol: 0.9, dur: 0.5, sat: 1.6 });
    for (let i = 0; i < 16; i++) s.campana(0.02 + s.r() * 0.32, 1400 + s.r() * 3600, { vol: 0.07, dur: 0.22, pan: s.r() * 1.6 - 0.8, parciales: [[1, 1], [2.76, 0.4]] });
  }],
  // acierto de una runa: golpe, nota de la runa en campana y metal brillante
  acierto2: [1.4, 0.86, 1.7, (s) => acorde(s, 2)], acierto3: [1.4, 0.86, 1.7, (s) => acorde(s, 3)],
  acierto5: [1.4, 0.86, 1.7, (s) => acorde(s, 5)], acierto10: [1.4, 0.86, 1.7, (s) => acorde(s, 10)],
  runa2: [0.8, 0.7, 1.5, (s) => marcar(s, 2)], runa3: [0.8, 0.7, 1.5, (s) => marcar(s, 3)],
  runa5: [0.8, 0.7, 1.5, (s) => marcar(s, 5)], runa10: [0.8, 0.7, 1.5, (s) => marcar(s, 10)],
  // fallo: se nota, pero sin reñir
  fallo: [1.1, 0.85, 2, (s) => {
    s.bombo(0, 0.8, 100);
    s.tono(0, { f: mtof(55), a: mtof(51), barrido: 0.25, tipo: 'sawtooth', voces: [-18, 18], vol: 0.5, ataque: 0.015, sosten: 0.1, dur: 0.18, lp: 1500, lp2: 500, eco: 0.25 });
    s.tono(0.24, { f: mtof(49), a: mtof(44), barrido: 0.45, tipo: 'sawtooth', voces: [-18, 18], vol: 0.55, ataque: 0.02, sosten: 0.16, dur: 0.32, lp: 1200, lp2: 300, vibrato: [7, 6], eco: 0.3 });
  }],
  boing: [0.9, 0.85, 1.6, (s) => {
    s.tono(0, { f: 120, a: 620, barrido: 0.14, vol: 0.8, dur: 0.22, tipo: 'triangle', eco: 0.2 });
    s.tono(0.12, { f: 560, a: 170, barrido: 0.4, vol: 0.7, sosten: 0.05, dur: 0.42, vibrato: [22, 110], tipo: 'sine', eco: 0.35 });
    s.tono(0.12, { f: 1120, a: 340, barrido: 0.4, vol: 0.22, dur: 0.35, vibrato: [22, 190], tipo: 'square', lp: 2500 });
  }],
  golpe: [1.0, 0.97, 3, (s) => {
    s.bombo(0, 1, 190);
    s.tono(0, { f: 75, a: 30, vol: 1, dur: 0.55, sat: 3 });
    s.ruido(0, { tipo: 'lowpass', f: 2600, a: 180, vol: 0.95, dur: 0.28, sat: 3, eco: 0.3 });
    s.ruido(0, { f: 3200, q: 1.5, vol: 0.4, dur: 0.07 });
    s.tono(0.01, { f: 330, a: 110, vol: 0.35, dur: 0.18, tipo: 'square', lp: 1800, sat: 2 });
  }],
  burbuja: [0.35, 0.72, 1.5, (s) => { s.tono(0, { f: 260, a: 880, barrido: 0.11, vol: 0.8, dur: 0.16, eco: 0.25 }); s.tono(0, { f: 520, a: 1760, barrido: 0.11, vol: 0.2, dur: 0.1 }); s.ruido(0.09, { f: 2400, q: 2, vol: 0.25, dur: 0.04 }); }],
  hervor: [1.3, 0.85, 1.8, (s) => {
    for (let i = 0; i < 22; i++) { const t = i * 0.038 + s.r() * 0.02, f = 220 + s.r() * 520 + i * 18; s.tono(t, { f, a: f * 2.6, barrido: 0.09, vol: 0.38, dur: 0.12, eco: 0.2, pan: s.r() - 0.5 }); }
    s.ruido(0, { f: 1200, a: 4500, vol: 0.28, ataque: 0.2, dur: 0.7, eco: 0.3 });
    for (const [i, m] of [0, 4, 7, 12].entries()) s.campana(0.55 + i * 0.07, mtof(76 + m), { vol: 0.2, dur: 0.6 });
  }],
  humo: [1.2, 0.8, 1.5, (s) => {
    s.ruido(0, { tipo: 'lowpass', f: 3500, a: 260, vol: 0.9, ataque: 0.05, dur: 0.75, eco: 0.35 });
    s.tono(0, { f: 240, a: 70, vol: 0.5, sosten: 0.1, dur: 0.45, tipo: 'triangle' });
  }],
  rugido: [2.2, 0.97, 2.8, (s) => {
    s.tono(0, { f: 92, a: 52, barrido: 1.2, tipo: 'sawtooth', voces: [-25, 0, 22], vol: 0.6, ataque: 0.1, sosten: 0.55, dur: 0.7, lp: 1100, lp2: 380, q: 5, fm: [0.37, 0.9], sat: 3, eco: 0.5 });
    s.tono(0, { f: 46, a: 30, vol: 0.9, ataque: 0.1, sosten: 0.6, dur: 0.7, sat: 2 });
    s.ruido(0, { f: 520, a: 240, q: 2.2, vol: 0.55, ataque: 0.14, sosten: 0.4, dur: 0.7, sat: 3, eco: 0.4 });
  }],
  escudo: [1.5, 0.95, 2.2, (s) => {
    s.bombo(0, 0.9, 150);
    s.ruido(0, { tipo: 'highpass', f: 2800, vol: 0.8, dur: 0.22, eco: 0.5 });
    for (const [t, f, p] of [[0, 740, -0.5], [0.02, 988, 0.5], [0.06, 1480, 0], [0.1, 1976, -0.3], [0.15, 2637, 0.4]]) s.campana(t, f, { vol: 0.28, dur: 0.9, pan: p });
    s.tono(0, { f: 900, a: 120, barrido: 0.3, tipo: 'square', vol: 0.3, dur: 0.32, lp: 3000 });
  }],
  moneda: [0.8, 0.7, 1.3, (s) => { s.campana(0, mtof(88), { vol: 0.5, dur: 0.2 }); s.campana(0.085, mtof(95), { vol: 0.55, dur: 0.6 }); }],
  frenesi: [1.8, 0.92, 1.9, (s) => {
    s.ruido(0, { f: 400, a: 8000, q: 2, vol: 0.55, ataque: 0.35, dur: 0.25, eco: 0.4 });
    [0, 4, 7, 12, 16, 19, 24].forEach((m, i) => { s.metal(i * 0.075, 67 + m, 0.16, 0.4); s.campana(i * 0.075, mtof(79 + m), { vol: 0.14, dur: 0.35 }); });
    s.bombo(0.52, 1); s.plato(0.52, 0.3, 1.1); s.metal(0.52, 79, 0.8, 0.4); s.metal(0.52, 83, 0.8, 0.3); s.metal(0.52, 86, 0.8, 0.3);
  }],
  fanfarria: [3.2, 0.95, 1.9, (s) => {
    const m = [[0, 67, 0.14], [0.16, 72, 0.14], [0.32, 76, 0.14], [0.48, 79, 0.28], [0.8, 76, 0.14], [0.96, 79, 1.1]];
    for (const [t, n, d] of m) { s.metal(t, n, d, 0.55); s.bombo(t, 0.55, 110); }
    for (const n of [60, 64, 67, 72]) s.metal(0.96, n, 1.15, 0.3);
    s.plato(0.96, 0.35, 1.8);
    for (let i = 0; i < 8; i++) s.campana(1.05 + i * 0.07, mtof(84 + PENTA[i]), { vol: 0.16, dur: 0.6, pan: i % 2 ? 0.5 : -0.5 });
  }],
  derrota: [2.4, 0.82, 1.6, (s) => {
    for (const [t, n, d] of [[0, 64, 0.28], [0.32, 60, 0.28], [0.64, 57, 0.9]]) { s.metal(t, n, d, 0.5); s.metal(t, n - 5, d, 0.25); }
    s.bombo(0.64, 0.7, 90);
  }],
  fuego: [1.9, 0.9, 2.2, (s) => {
    s.tono(0, { f: 500, a: 1900, barrido: 0.4, vol: 0.2, ataque: 0.05, dur: 0.36, vibrato: [28, 30] });
    s.bombo(0.42, 1, 170);
    s.ruido(0.42, { tipo: 'lowpass', f: 5000, a: 300, vol: 0.8, dur: 0.55, sat: 2, eco: 0.5 });
    for (let i = 0; i < 40; i++) s.ruido(0.55 + s.r() * 0.8, { f: 2500 + s.r() * 5000, q: 6, vol: 0.18 + s.r() * 0.2, dur: 0.025, pan: s.r() * 1.8 - 0.9, eco: 0.3 });
  }],
  // marimba de la Criba (se afina al reproducir)
  baldosa: [1.0, 0.72, 1.3, (s) => { const f = mtof(72); s.tono(0, { f, vol: 0.8, dur: 0.55, eco: 0.4 }); s.tono(0, { f: f * 3.93, vol: 0.3, dur: 0.12 }); s.tono(0, { f: f * 9.2, vol: 0.1, dur: 0.04 }); s.ruido(0, { f: 3000, q: 1, vol: 0.2, dur: 0.02 }); }],
};
function acorde(s, d) {
  const n = NOTA[d];
  s.bombo(0, 0.75, 140);
  for (const [i, m] of [0, 4, 7, 12].entries()) { s.campana(i * 0.045, mtof(n + m), { vol: 0.3, dur: 1.0, pan: [-0.5, 0.3, -0.2, 0.5][i] }); }
  s.metal(0.02, n - 12, 0.42, 0.45); s.metal(0.02, n - 5, 0.42, 0.28);
  s.plato(0.01, 0.2, 0.7);
  for (let i = 0; i < 7; i++) s.campana(0.16 + i * 0.05, mtof(n + 12 + PENTA[i]), { vol: 0.07, dur: 0.3, pan: i % 2 ? 0.7 : -0.7 });
}
function marcar(s, d) {
  const n = NOTA[d];
  s.campana(0, mtof(n), { vol: 0.55, dur: 0.55 });
  s.tono(0, { f: mtof(n - 12), tipo: 'triangle', vol: 0.5, dur: 0.22, eco: 0.2 });
  s.ruido(0, { f: 2000, a: 7000, q: 2, vol: 0.25, dur: 0.1 });
  s.bombo(0, 0.35, 120);
}

// Calcula un efecto: lo dibuja, le da cuerpo (saturación suave) y lo lleva al volumen pedido.
export async function fabricar(nombre) {
  const [dur, pico, empuje, receta] = RECETAS[nombre];
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const c = new C(2, Math.ceil(SR * dur), SR);
  receta(taller(c));
  const buf = await new Promise((ok, mal) => { c.oncomplete = (e) => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.then) p.then(ok, mal); });
  let max = 1e-6;
  for (let k = 0; k < buf.numberOfChannels; k++) { const d = buf.getChannelData(k); for (let i = 0; i < d.length; i++) max = Math.max(max, Math.abs(d[i])); }
  const norma = Math.tanh(empuje), cola = Math.floor(SR * 0.04);
  for (let k = 0; k < buf.numberOfChannels; k++) {
    const d = buf.getChannelData(k);
    for (let i = 0; i < d.length; i++) {
      let v = (Math.tanh((d[i] / max) * empuje) / norma) * pico;
      if (i > d.length - cola) v *= (d.length - i) / cola; // sin chasquido al final
      d[i] = v;
    }
  }
  return buf;
}
