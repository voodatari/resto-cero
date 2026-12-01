// Resto Cero · Pantallas, menús y flujo.
import * as Es from './escena.js?v=1.2.4';
import * as Et from './etiquetas.js?v=1.2.4';
import * as Ex from './explicaciones.js?v=1.2.4';
import * as J from './juego.js?v=1.2.4';
import * as Gr from './grupo.js?v=1.2.4';
import * as Mapa from './mapa.js?v=1.2.4';
import * as Pr from './progreso.js?v=1.2.4';
import { sfx, musica, volumenes, precargarMusica } from './audio.js?v=1.2.4';
import { MUNDOS, configEtapa, configLibre, codificarReto, descodificarReto, semillaDelDia, formatear, DIVISORES } from './preguntas.js?v=1.2.4';
import { runa, ICONOS, COLOR } from './iconos.js?v=1.2.4';
import { sinScroll, ajustarVisibles } from './ajuste.js?v=1.2.4';

const VERSION = '1.2.4';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const P = Pr.P;
const html = document.documentElement;
const tactil = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let pantalla = 'p-carga';
let ultima = null; // última partida (para repetir)

// ---------- pantallas ----------
function ver(id) {
  if (pantalla === 'p-mapa' && id !== 'p-mapa') Mapa.cerrar();
  pantalla = id;
  $$('.pantalla').forEach((p) => p.classList.toggle('activa', p.id === id));
  ajustar();
}
function ajustar() {
  requestAnimationFrame(() => { ajustarVisibles(); if (pantalla === 'p-mapa') Mapa.reencuadrar(); medirMargenes(); });
}
function medirMargenes() {
  if (pantalla === 'p-juego') {
    const hud = $('#hud-arriba').getBoundingClientRect(), barra = $('#barra').getBoundingClientRect();
    Es.margenes(hud.bottom, barra.height);
  } else if (pantalla === 'p-pizarra') {
    const c = $('#p-pizarra .pz-columnas');
    if (c) { Es.margenes($('#p-pizarra .pz-arriba').getBoundingClientRect().bottom, innerHeight - c.getBoundingClientRect().top); Gr.recolocarPizarra(); }
  } else if (pantalla === 'p-clase') {
    const a = $('#p-clase .cl-arriba'), b = $('#p-clase .cl-abajo');
    if (a && b) Es.margenes(a.getBoundingClientRect().bottom * 0.75, innerHeight - b.getBoundingClientRect().top);
  } else if (pantalla === 'p-tienda') margenesDePanel($('#tienda'));
  else if (pantalla === 'p-menu' && menuApretado()) { if (Es.E.vista !== 'tienda') Es.vista('tienda'); margenesDePanel($('#p-menu .panel')); }
  else {
    if (pantalla === 'p-menu' && Es.E.vista !== 'menu') Es.vista('menu');
    Es.margenes(0, 0);
  }
}
// Pantallas estrechas o muy bajas: Cero se encuadra en el hueco que deja el panel (encima o al lado).
const menuApretado = () => innerHeight > innerWidth * 1.05 || innerHeight < 520;
function margenesDePanel(panel) {
  const r = panel.getBoundingClientRect();
  if (innerHeight > innerWidth * 1.05) Es.margenes(0, innerHeight - r.top); else Es.margenes(0, 0, innerWidth - r.left);
}
addEventListener('resize', () => { ajustar(); setTimeout(ajustar, 300); });

// ---------- opciones aplicadas ----------
const calidad = () => (P.opciones.calidad === 'auto' ? (tactil() || (navigator.hardwareConcurrency || 8) <= 4 ? 'baja' : 'alta') : P.opciones.calidad);
const aspecto = () => ({ gorro: P.tienda.gorro, color: (Pr.TIENDA.color.find((c) => c.id === P.tienda.color) || Pr.TIENDA.color[0]).hex });
const vozActiva = () => P.opciones.voz > -40;
function aplicarVolumen() { volumenes({ musica: P.opciones.musica, efectos: P.opciones.efectos, voz: P.opciones.voz }); }
function decir(texto) { if (vozActiva() && window.Voz && window.Voz.estado() === 'lista') window.Voz.decir(texto); }

let vozPedida = false;
function cargarVoz() {
  if (!window.Voz || !vozActiva() || window.Voz.estado() === 'lista') return;
  if (vozPedida && window.Voz.estado() === 'cargando') return;
  vozPedida = true;
  const aviso = $('#voz-carga'), barra = $('#voz-carga-barra');
  if (window.Voz.motor() === 'piper') aviso.classList.add('activa');
  window.Voz.iniciar((f) => { barra.style.transform = `scaleX(${f || 0})`; })
    .then(() => { aviso.classList.remove('activa'); pintarNotaVoz(); })
    .catch(() => { aviso.classList.remove('activa'); pintarNotaVoz(); });
}

// ---------- mundo 3D ----------
async function mundo(clave) {
  if (Es.E.clave !== clave || !Es.E.mundo) {
    const capa = $('#cargando');
    const t = setTimeout(() => capa.classList.add('activa'), 120);
    await Es.prepararMundo(clave, aspecto(), (f) => { $('#mundo-barra').style.transform = `scaleX(${f})`; });
    clearTimeout(t); capa.classList.remove('activa');
  } else await Es.prepararMundo(clave, aspecto());
  Es.E.estela = P.tienda.estela;
}

// ---------- menú ----------
function menu() {
  J.salir(); Gr.terminarPizarra(); Gr.terminarClase(); Es.fiesta(false);
  Es.heroeLevantar(); Es.vista(menuApretado() ? 'tienda' : 'menu');
  musica('menu');
  $('#i-nombre').value = P.nombre;
  $('#menu-gemas').innerHTML = `${ICONOS.gema} ${P.gemas}`;
  ver('p-menu');
  cargarVoz();
}
async function menuDesdeJuego() {
  J.salir(); Gr.terminarPizarra(); Gr.terminarClase();
  menu();
}
$('#i-nombre').addEventListener('input', (e) => { P.nombre = e.target.value.slice(0, 16); Pr.guardar(); });
$('#i-nombre').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

// ---------- historia ----------
const VINETAS = [
  { texto: 'En el reino de <b>Divisoria</b>, los números viven en paz mientras sus divisiones son exactas.', dibujo: () => `<div class="cuenta"><i>12</i> : <i>3</i> = <i>4</i> · resto 0</div>${img('r-baba')}${img('r-seta')}${img('r-pajaro')}` },
  { texto: 'Pero el <b>Rey Resto</b> ha soltado a los <b>Restitos</b>, hechos de lo que sobra en las divisiones.', noche: true, dibujo: () => `${img('r-cuernos', 'chico')}${img('j-demonio', 'grande')}${img('r-fantasma', 'chico')}` },
  { texto: 'Tú eres <b>Cero</b>, aprendiz de las cuatro Runas. Devuelve cada número a su <b>resto cero</b>.', dibujo: () => `<div class="cuenta">${DIVISORES.map((d, i) => `<span style="animation-delay:${i * 0.15}s">${runa(d)}</span>`).join('')}</div>${img('cero', 'grande')}` },
];
const img = (m, clase = '') => `<img class="${clase}" src="${Es.miniatura(m, { tam: 220 })}" alt="">`;
let vineta = 0, despuesHistoria = null;
async function historia(despues = menu) {
  despuesHistoria = despues;
  await Es.cargarEspecies();
  const { cargarVarios } = await import('./modelos.js?v=1.2.4');
  await cargarVarios(['j-demonio']);
  vineta = 0;
  ver('p-historia');
  pintarVineta();
}
function pintarVineta() {
  const v = VINETAS[vineta];
  $('#historia-dibujo').className = 'historia-dibujo' + (v.noche ? ' noche' : '');
  $('#historia-dibujo').innerHTML = v.dibujo();
  $('#historia-texto').innerHTML = `<span>${v.texto}</span>`;
  $('#historia-puntos').innerHTML = VINETAS.map((_, i) => `<i class="${i === vineta ? 'activo' : ''}"></i>`).join('');
  $('#b-historia-seguir').textContent = vineta === VINETAS.length - 1 ? '¡Vamos!' : 'Seguir';
  decir(v.texto.replace(/<[^>]+>/g, ''));
  ajustar();
}
function finHistoria() { P.historiaVista = true; Pr.guardar(); if (window.Voz) window.Voz.parar(); (despuesHistoria || menu)(); }
$('#b-historia-seguir').addEventListener('click', () => { if (vineta < VINETAS.length - 1) { vineta++; pintarVineta(); } else finHistoria(); });
$('#b-historia-saltar').addEventListener('click', finHistoria);

// ---------- Aventura: la Criba ----------
let mundoSel = 1;
const ETAPAS = ['Etapa 1', 'Etapa 2', 'Etapa 3', 'Jefe'];
function ultimoAbierto() { let m = 1; while (m < 6 && Pr.mundoAbierto(m + 1)) m++; return m; }
async function aventura(m = null) {
  J.salir();
  if (!P.historiaVista) return historia(() => aventura());
  await mundo('prados');
  musica('menu');
  mundoSel = m || ultimoAbierto();
  ver('p-mapa');
  Mapa.abrir(mundoSel, aspecto());
  pintarMapa();
  Mapa.conquistar().then(() => ajustar());
}
function pintarMapa() {
  const M = MUNDOS[mundoSel - 1];
  $('#criba-patrones').innerHTML = DIVISORES.map((d) => `<button type="button" data-d="${d}" aria-label="Ver el patrón del ${d}">${runa(d)}</button>`).join('');
  $('#criba-mundos').innerHTML = MUNDOS.map((x) => `<button type="button" data-m="${x.id}" aria-pressed="${x.id === mundoSel}" ${Pr.mundoAbierto(x.id) ? '' : 'disabled'} aria-label="${x.nombre}">${Pr.mundoAbierto(x.id) ? x.id : ICONOS.candado}</button>`).join('');
  const cifras = M.cifras.flat(), menos = Math.min(...cifras), mas = Math.max(...cifras);
  $('#criba-mundo').innerHTML = `<h3>${M.nombre}</h3><p>${DIVISORES.map((d) => runa(d)).join('')}<span>números de ${menos === mas ? menos : `${menos} a ${mas}`} cifras</span></p>`;
  $('#criba-etapas').innerHTML = [1, 2, 3, 4].map((e) => {
    const n = Pr.estrellasDe(mundoSel, e);
    return `<button type="button" data-e="${e}" class="${e === 4 ? 'jefe' : ''}" ${Pr.etapaAbierta(mundoSel, e) ? '' : 'disabled'}><b>${e === 4 ? 'Jefe' : e}</b><span class="estrellas">${[1, 2, 3].map((k) => ICONOS.estrella.replace('class="ico"', `class="ico ${k <= n ? 'si' : ''}"`)).join('')}</span></button>`;
  }).join('');
  ajustar();
}
$('#p-mapa').addEventListener('click', (e) => {
  const m = e.target.closest('[data-m]'), et = e.target.closest('[data-e]'), d = e.target.closest('[data-d]');
  if (m && !m.disabled) { mundoSel = Number(m.dataset.m); Mapa.irAMundo(mundoSel); pintarMapa(); }
  else if (et && !et.disabled) jugarAventura(mundoSel, Number(et.dataset.e));
  else if (d) { Mapa.verPatron(Number(d.dataset.d)); }
});

async function jugarAventura(m, e) {
  const M = MUNDOS[m - 1];
  const nombre = `${M.nombre} · ${ETAPAS[e - 1]}`;
  await mundo(M.clave);
  ultima = () => jugarAventura(m, e);
  musica(M.clave);
  empezar({ modo: 'aventura', mundo: m, etapa: e, jefe: e === 4, cfg: configEtapa(m, e), total: e === 4 ? 0 : [5, 5, 6][e - 1], vidas: e === 4 ? 5 : 4, nombreModo: nombre });
}
function empezar(op) {
  Gr.terminarPizarra(); Gr.terminarClase();
  ver('p-juego');
  J.empezar({ vozActiva: vozActiva(), camJefe: !tactil() && P.opciones.camJefe, ...op });
  ajustar();
}

// ---------- configuración de modos ----------
const sel = { divisores: [2, 3, 5, 10], minutos: 2, cifrasMin: 2, cifrasMax: 4, tipos: ['sino', 'multi', 'falta'], trampas: 1, jugadores: 2, nombres: ['Jugador 1', 'Jugador 2', 'Jugador 3', 'Jugador 4'], tipoPz: 'sino', segundos: 5, equipos: 2 };
const NOMBRE_TIPO = { sino: 'Sí / No', multi: 'Runas múltiples', suma: 'Suma mágica', falta: 'Cifra que falta', intruso: 'El intruso', construye: 'Construye', porque: '¿Por qué?' };
const chips = (grupo, lista, activos, etiqueta) => `<div class="fichas-op">${lista.map((v) => `<button type="button" class="chip-op" data-chip="${grupo}" data-v="${v}" aria-pressed="${activos.includes(v)}">${etiqueta(v)}</button>`).join('')}</div>`;
const uno = (grupo, lista, activo, etiqueta) => chips(grupo, lista, [activo], etiqueta);
const grupo = (titulo, cuerpo) => `<div class="grupo"><label>${titulo}</label>${cuerpo}</div>`;
const paso = (clave, texto) => `<div class="paso"><button type="button" data-paso="${clave}:-1">−</button><b>${texto}</b><button type="button" data-paso="${clave}:1">+</button></div>`;
const runasChips = () => grupo('Runas', chips('div', DIVISORES, sel.divisores, (d) => `${runa(d)}`));
let configActual = null;
function configurar(modo) {
  configActual = modo;
  const titulos = { crono: 'Contrarreloj', subita: 'Muerte súbita', practica: 'Práctica', codigo: 'Código del profe', pizarra: 'Pizarra', clase: 'Clase con la mano', experto: '¿Cuánto sobra?' };
  let c = `<h2 class="h-panel">${titulos[modo]}</h2>`;
  if (modo === 'crono') c += grupo('Tiempo', uno('min', [1, 2, 3], sel.minutos, (v) => `${v} min`)) + runasChips();
  if (modo === 'subita') c += '<p class="nota">Un fallo y se acaba. Cada vez hay menos tiempo.</p>' + runasChips();
  if (modo === 'practica') {
    const v = vertical(), que = !v || pestPractica === 'que', como = !v || pestPractica === 'como';
    c += '<p class="nota">Sin prisa y con explicación siempre. No puntúa.</p>' + (v ? pestanas('pestpr', [['que', 'Qué practicar'], ['como', 'Actividades']], pestPractica) : '')
      + (que ? runasChips()
        + grupo('Cifras', `<div class="fila-botones">${paso('cifrasMin', `de ${sel.cifrasMin}`)}${paso('cifrasMax', `a ${sel.cifrasMax}`)}</div>`)
        + grupo('Trampas', uno('trampas', [0, 1, 2], sel.trampas, (x) => ['Ninguna', 'Algunas', 'Muchas'][x])) : '')
      + (como ? grupo('Actividades', chips('tipo', Object.keys(NOMBRE_TIPO), sel.tipos, (t) => NOMBRE_TIPO[t]))
        + `<div class="grupo"><button type="button" class="btn btn-morado" data-accion="codigo">Crear código para la clase</button><div class="codigo-grande" id="codigo-creado"></div></div>` : '');
  }
  if (modo === 'codigo') c += `<p class="nota">Escribe el código que te dé tu profe: todos jugaréis los mismos números.</p><input class="entrada" id="i-codigo" maxlength="9" autocomplete="off" autocapitalize="characters" placeholder="ABC-DE-FG"><p class="error-campo" id="error-codigo"></p>`;
  if (modo === 'pizarra') {
    if (!Gr.pizarraPosible()) c += '<p class="nota">Este modo necesita una pantalla grande en horizontal (la pizarra digital).</p>';
    else c += grupo('Jugadores', uno('jug', [2, 3, 4], sel.jugadores, (v) => v))
      + `<div class="rejilla-2">${Array.from({ length: sel.jugadores }, (_, i) => `<label class="campo-nombre"><input data-nombre="${i}" maxlength="12" value="${esc(sel.nombres[i])}"></label>`).join('')}</div>`
      + grupo('Preguntas', uno('tipoPz', ['sino', 'multi'], sel.tipoPz, (v) => NOMBRE_TIPO[v]))
      + grupo('Tiempo', uno('min', [1, 2, 3], sel.minutos, (v) => `${v} min`)) + runasChips()
      + '<p class="nota">Cada 3 aciertos ganas un ataque: elige a qué rival congelar durante 3 segundos.</p>';
  }
  if (modo === 'clase') c += '<p class="nota">Sale un número y la clase responde con los dedos: 2, 3, 5 o los diez para el 10. Puño = ninguna.</p>' + runasChips()
    + grupo('Cifras (como mucho)', uno('cmax', [2, 3, 4], Math.min(4, sel.cifrasMax), (v) => v))
    + grupo('Cuenta atrás', uno('seg', [3, 5, 8, 12], sel.segundos, (v) => `${v} s`))
    + grupo('Marcador de equipos', uno('eq', [0, 2, 3, 4], sel.equipos, (v) => v || 'No'));
  if (modo === 'experto') c += '<p class="nota">Sin dividir: ¿cuánto sobra? Usa el criterio de cada runa.</p>' + runasChips();
  c += `<div class="fila-botones"><button type="button" class="btn btn-gris" data-ir="${['crono', 'subita', 'practica'].includes(modo) ? 'menu' : 'mas'}">Volver</button>${modo === 'pizarra' && !Gr.pizarraPosible() ? '' : '<button type="button" class="btn btn-oro" data-accion="jugar">Empezar</button>'}</div>`;
  $('#config').innerHTML = c;
  ver('p-config');
}
$('#config').addEventListener('click', (e) => {
  const pr = e.target.closest('[data-pestpr]');
  if (pr) { pestPractica = pr.dataset.pestpr; configurar(configActual); return; }
  const chip = e.target.closest('[data-chip]'), p = e.target.closest('[data-paso]'), a = e.target.closest('[data-accion]');
  if (chip) {
    const g = chip.dataset.chip, v = chip.dataset.v;
    const alternar = (lista, x) => { const i = lista.indexOf(x); if (i >= 0) { if (lista.length > 1) lista.splice(i, 1); } else lista.push(x); };
    if (g === 'div') { alternar(sel.divisores, Number(v)); sel.divisores.sort((x, y) => x - y); }
    if (g === 'tipo') alternar(sel.tipos, v);
    if (g === 'min') sel.minutos = Number(v);
    if (g === 'trampas') sel.trampas = Number(v);
    if (g === 'jug') sel.jugadores = Number(v);
    if (g === 'tipoPz') sel.tipoPz = v;
    if (g === 'cmax') sel.cifrasMax = Number(v);
    if (g === 'seg') sel.segundos = Number(v);
    if (g === 'eq') sel.equipos = Number(v);
    const antes = $('#codigo-creado') ? $('#codigo-creado').textContent : '';
    configurar(configActual);
    if (antes && $('#codigo-creado')) $('#codigo-creado').textContent = '';
  }
  if (p) {
    const [k, d] = p.dataset.paso.split(':');
    sel[k] = Math.max(2, Math.min(6, sel[k] + Number(d)));
    if (sel.cifrasMin > sel.cifrasMax) sel[k === 'cifrasMin' ? 'cifrasMax' : 'cifrasMin'] = sel[k];
    configurar(configActual);
  }
  if (a && a.dataset.accion === 'codigo') {
    const tipos = sel.tipos.filter((t) => (t !== 'suma' || sel.divisores.includes(3)) && (t !== 'multi' || sel.divisores.length > 1));
    const cod = codificarReto({ divisores: sel.divisores, cifrasMin: sel.cifrasMin, cifrasMax: sel.cifrasMax, tipos: tipos.length ? tipos : ['sino'], trampas: sel.trampas, semilla: Math.floor(Math.random() * 1024) });
    $('#codigo-creado').textContent = cod;
    ajustar();
  }
  if (a && a.dataset.accion === 'jugar') jugarModo(configActual);
});
$('#config').addEventListener('input', (e) => {
  if (e.target.dataset.nombre !== undefined) sel.nombres[Number(e.target.dataset.nombre)] = e.target.value;
  if (e.target.id === 'i-codigo') $('#error-codigo').textContent = '';
});
$('#config').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'i-codigo') jugarModo('codigo'); });

async function jugarModo(modo) {
  const libre = (tipos, extra = {}) => configLibre({ divisores: sel.divisores.slice(), cifrasMin: 2, cifrasMax: 4, tipos, trampas: 2, ...extra });
  const repetir = () => jugarModo(modo);
  if (modo === 'crono') {
    await mundo('prados'); musica('prados'); ultima = repetir;
    empezar({ modo, cfg: libre(['sino', 'multi', 'falta', 'intruso']), duracion: sel.minutos * 60, vidas: 0, nombreModo: `Contrarreloj ${sel.minutos} min` });
  } else if (modo === 'subita') {
    await mundo('volcan'); musica('volcan'); ultima = repetir;
    empezar({ modo, cfg: libre(['sino', 'multi', 'falta', 'intruso']), vidas: 1, nombreModo: 'Muerte súbita' });
  } else if (modo === 'practica') {
    await mundo('mercado'); musica('mercado'); ultima = repetir;
    const cfg = configLibre({ divisores: sel.divisores.slice(), cifrasMin: sel.cifrasMin, cifrasMax: sel.cifrasMax, tipos: sel.tipos.slice(), trampas: sel.trampas });
    empezar({ modo, cfg, vidas: 0, nombreModo: 'Práctica' });
  } else if (modo === 'dia') {
    await mundo('cruce'); musica('cruce'); ultima = repetir;
    const cfg = configLibre({ divisores: DIVISORES.slice(), cifrasMin: 2, cifrasMax: 4, tipos: ['sino', 'multi', 'falta', 'intruso', 'porque'], trampas: 1 });
    const fecha = new Date().toLocaleDateString('es-ES');
    empezar({ modo, cfg, semilla: semillaDelDia(), total: 20, vidas: 0, nombreModo: `Reto del día ${fecha}`, fecha });
  } else if (modo === 'codigo') {
    const texto = $('#i-codigo') ? $('#i-codigo').value : ultimoCodigo;
    const d = descodificarReto(texto);
    if (!d) { $('#error-codigo').textContent = 'Ese código no es válido. Revísalo.'; return; }
    ultimoCodigo = texto;
    await mundo('ciudadela'); musica('ciudadela'); ultima = repetir;
    const cfg = configLibre(d);
    empezar({ modo, cfg, semilla: d.semilla + 5000, total: 20, vidas: 0, nombreModo: `Reto ${texto.toUpperCase()}` });
  } else if (modo === 'experto') {
    await mundo('muelle'); musica('muelle'); ultima = repetir;
    empezar({ modo, cfg: libre(['sino']), total: 20, vidas: 3, nombreModo: '¿Cuánto sobra?' });
  } else if (modo === 'pizarra') {
    if (!Gr.pizarraPosible()) return;
    await mundo('pizarra'); musica('ciudadela'); ultima = repetir;
    J.salir();
    ver('p-pizarra');
    Gr.empezarPizarra({ nombres: sel.nombres.slice(0, sel.jugadores).map((n, i) => n.trim() || `Jugador ${i + 1}`), minutos: sel.minutos, tipo: sel.tipoPz, divisores: sel.divisores.slice() });
    ajustar();
  } else if (modo === 'clase') {
    await mundo('prados'); musica(null); ultima = repetir;
    J.salir();
    ver('p-clase');
    Gr.empezarClase({ divisores: sel.divisores.slice(), cifras: Math.min(4, Math.max(2, sel.cifrasMax)), segundos: sel.segundos, equipos: sel.equipos });
    ajustar();
  }
}
let ultimoCodigo = '';
new MutationObserver(() => { if (pantalla === 'p-clase') requestAnimationFrame(medirMargenes); }).observe($('#p-clase'), { childList: true });

Gr.avisos({
  salir: () => menuDesdeJuego(),
  fin: (orden) => celebrar(`¡Gana ${orden[0].nombre}!`, '', () => {
    $('#resultado').innerHTML = `<h2 class="h-panel">¡Gana ${esc(orden[0].nombre)}!</h2><div class="tabla-ranking">${orden.map((p, i) => `<div style="border:.18rem solid ${p.color}"><b>${i + 1}.º</b><span>${esc(p.nombre)}<small>${p.aciertos} aciertos</small></span><b>${p.puntos}</b></div>`).join('')}</div>
      <div class="fila-botones"><button type="button" class="btn btn-gris" data-ir="menu">Menú</button><button type="button" class="btn btn-oro" data-res="repetir">Revancha</button></div>`;
    ver('p-resultado');
  }),
});

// ---------- resultados ----------
let ultimoInforme = '';
J.alFin((r) => {
  const { op, informe } = r;
  let posicion = null, primeraRey = false;
  if (op.modo === 'aventura' && r.victoria) {
    primeraRey = Pr.ganarEtapa(op.mundo, op.etapa, r.estrellas) && op.mundo === 6 && op.etapa === 4;
  }
  const tabla = { crono: 'crono', subita: 'subita', dia: 'dia', codigo: 'reto', experto: 'experto' }[op.modo];
  if (tabla) posicion = Pr.anotarRanking(tabla, r.puntos, op.modo === 'crono' ? `${op.duracion / 60} min` : op.modo === 'codigo' ? op.nombreModo.slice(5) : op.modo === 'dia' ? op.fecha : `${informe.aciertos} aciertos`);
  Pr.guardar();
  ultimoInforme = informe.texto(r.puntos);
  const rey = op.modo === 'aventura' && op.mundo === 6 && op.etapa === 4 && r.victoria;
  const puntuacion = () => (rey ? final(r, primeraRey) : mostrarResultado(r, posicion));
  if (!r.victoria) return puntuacion();
  const titulo = rey ? '¡Resto cero!' : op.modo === 'aventura' ? (op.jefe ? '¡Jefe vencido!' : '¡Etapa superada!') : op.modo === 'practica' ? '¡Buena práctica!' : '¡Partida terminada!';
  const sub = op.modo === 'aventura' ? estrellasHtml(r.estrellas) : '';
  J.salir();
  Es.heroeLevantar(); Es.vista('final'); Es.fiesta(true);
  celebrar(titulo, sub, puntuacion);
});
const estrellasHtml = (n) => `<div class="res-estrellas">${[1, 2, 3].map((k) => ICONOS.estrella.replace('class="ico"', `class="ico ${k <= n ? 'si' : ''}"`)).join('')}</div>`;
// La celebración se ve entera; la puntuación sale al tocar (se ignoran los toques del primer instante).
let despuesCelebra = null, celebraDesde = 0;
function celebrar(titulo, sub, despues) {
  despuesCelebra = despues; celebraDesde = performance.now();
  $('#celebra-titulo').textContent = titulo;
  $('#celebra-sub').innerHTML = sub;
  ver('p-celebra');
}
function seguirCelebra() {
  if (!despuesCelebra || performance.now() - celebraDesde < 900) return;
  const f = despuesCelebra;
  despuesCelebra = null;
  sfx.clic();
  f();
}
$('#p-celebra').addEventListener('click', seguirCelebra);
function barraCriterio([d, [a, t]]) {
  const pct = Math.round((a / t) * 100);
  return `<div class="inf-fila">${runa(Number(d))}<div class="inf-barra"><i style="width:${pct}%;background:${COLOR[d]}"></i></div><b>${pct}%</b></div>`;
}
function mostrarResultado(r, posicion) {
  const { op, informe } = r;
  const titulo = op.modo === 'aventura' ? (r.victoria ? (op.jefe ? '¡Jefe vencido!' : '¡Etapa superada!') : '¡Casi! Inténtalo otra vez') : op.modo === 'practica' ? 'Buena práctica' : '¡Partida terminada!';
  const errores = Object.entries(informe.errores).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const siguiente = op.modo === 'aventura' && r.victoria && (op.etapa < 4 || op.mundo < 6);
  const nuevos = r.restitos.filter((x) => x.nuevo).length;
  $('#resultado').innerHTML = `<h2 class="h-panel">${titulo}</h2>
    ${op.modo === 'aventura' && r.victoria ? `<div class="res-estrellas">${[1, 2, 3].map((k) => ICONOS.estrella.replace('class="ico"', `class="ico ${k <= r.estrellas ? 'si' : ''}"`)).join('')}</div>` : ''}
    <div class="res-cuerpo">
      <div class="res-lado">
        <div class="res-cifras">
          <div><b>${r.puntos}</b><span>puntos</span></div>
          <div><b>${informe.aciertos}/${informe.total}</b><span>aciertos</span></div>
          <div><b>${informe.tiempoMedio.toFixed(1).replace('.', ',')} s</b><span>por pregunta</span></div>
          <div><b>${r.gemas}</b><span>gemas</span></div>
        </div>
      </div>
      <div class="informe">
        <h3>Tu informe</h3>
        ${Object.entries(informe.porDivisor).map(barraCriterio).join('') || '<p>Sin respuestas todavía.</p>'}
        <ul>${errores.length ? errores.map(([id, n]) => `<li>${Pr.fraseError(id, n)}</li>`).join('') : informe.total ? '<li>¡Ningún error típico!</li>' : ''}</ul>
      </div>
    </div>
    <div class="res-extra">${posicion ? `<span class="logro">Puesto ${posicion} del ranking</span>` : ''}${nuevos ? `<span>${nuevos} Restito${nuevos > 1 ? 's' : ''} nuevo${nuevos > 1 ? 's' : ''}</span>` : ''}${r.logros.map((l) => `<span class="logro">${l.nombre}</span>`).join('')}</div>
    <div class="fila-botones">
      <button type="button" class="btn btn-gris" data-res="${op.modo === 'aventura' ? 'mapa' : 'menu'}">${op.modo === 'aventura' ? 'Divisores' : 'Menú'}</button>
      <button type="button" class="btn btn-azul" data-res="repetir">Repetir</button>
      ${siguiente ? '<button type="button" class="btn btn-oro" data-res="siguiente">Siguiente</button>' : ''}
    </div>
    <button type="button" class="btn-mini" data-res="copiar">Copiar informe para el profe</button>`;
  siguienteAccion = () => (op.etapa < 4 ? jugarAventura(op.mundo, op.etapa + 1) : aventura(op.mundo + 1));
  mundoVuelta = op.mundo;
  ver('p-resultado');
  musica('menu');
}
let siguienteAccion = null, mundoVuelta = 1;
$('#p-resultado').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-res]');
  if (!b) return;
  const a = b.dataset.res;
  if (a === 'copiar') { copiar(ultimoInforme, b); return; }
  Es.fiesta(false);
  if (a === 'repetir' && ultima) { Gr.terminarPizarra(); ultima(); }
  else if (a === 'siguiente') siguienteAccion();
  else if (a === 'mapa') aventura(mundoVuelta);
  else menu();
});
async function copiar(texto, boton) {
  let ok = false;
  try { await navigator.clipboard.writeText(texto); ok = true; } catch (e) {
    const t = document.createElement('textarea'); t.value = texto; document.body.appendChild(t); t.select();
    try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    t.remove();
  }
  const antes = 'Copiar informe para el profe';
  boton.textContent = ok ? '¡Informe copiado!' : 'No se pudo copiar';
  setTimeout(() => { boton.textContent = antes; }, 2200);
}

// ---------- final del juego ----------
function final(r, primera) {
  const total = Pr.totalEstrellas();
  $('#diploma').innerHTML = `<h2>¡Resto cero!</h2><p>Has vencido al Rey Resto y Divisoria vuelve a la paz.</p>
    <p>Diploma de <b>Guardián de las Cuatro Runas</b> para</p><p class="dip-nombre">${esc(P.nombre.trim() || 'Anónimo')}</p>
    <div class="res-estrellas">${[1, 2, 3].map((k) => ICONOS.estrella.replace('class="ico"', `class="ico ${k <= r.estrellas ? 'si' : ''}"`)).join('')}</div>
    <p>${total} de 72 estrellas · ${Pr.especiesConseguidas()} de 16 Restitos${primera ? ' · +200 gemas' : ''}</p>
    <p>${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
    <div class="fila-botones"><button type="button" class="btn btn-gris" data-fin="menu">Menú</button><button type="button" class="btn btn-oro" data-fin="informe">Ver mi informe</button></div>`;
  ver('p-final');
  Es.vista('final');
  Es.fiesta(true);
  musica('final');
  decir('¡Enhorabuena! Has vencido al Rey Resto. Divisoria vuelve a la paz.');
  $('#diploma').onclick = (e) => {
    const b = e.target.closest('[data-fin]');
    if (!b) return;
    Es.fiesta(false);
    if (b.dataset.fin === 'menu') menu(); else mostrarResultado(r, null);
  };
}
Es.ponerAlFuego(() => sfx.fuego());

// ---------- tienda ----------
let tipoTienda = 'gorro';
function tienda() {
  Es.vista('tienda');
  const items = Pr.TIENDA[tipoTienda];
  $('#tienda').innerHTML = `<h2 class="h-panel">Tienda de Cero</h2><p class="gemas-total">${ICONOS.gema} ${P.gemas}</p>
    <div class="pestanas">${[['gorro', 'Gorros'], ['color', 'Colores'], ['estela', 'Estelas']].map(([k, n]) => `<button type="button" data-pest="${k}" aria-pressed="${k === tipoTienda}">${n}</button>`).join('')}</div>
    <div class="tienda-lista">${items.map((it) => {
    const tiene = P.tienda.comprado.includes(it.id) || it.precio === 0, puesto = P.tienda[tipoTienda] === it.id;
    return `<button type="button" class="articulo ${puesto ? 'puesto' : ''} ${!tiene && P.gemas < it.precio ? 'caro' : ''}" data-art="${it.id}">${it.hex ? `<i style="background:${it.hex}"></i>` : ''}<span>${it.nombre}</span><small>${puesto ? 'Puesto' : tiene ? 'Tuyo' : `${it.precio} gemas`}</small></button>`;
  }).join('')}</div>
    <p class="nota">Solo cambia el aspecto: no da ventajas.</p>
    <button type="button" class="btn btn-gris" data-ir="menu">Volver</button>`;
  ver('p-tienda');
}
$('#tienda').addEventListener('click', (e) => {
  const p = e.target.closest('[data-pest]'), a = e.target.closest('[data-art]');
  if (p) { tipoTienda = p.dataset.pest; tienda(); }
  if (a) {
    if (Pr.comprar(tipoTienda, a.dataset.art)) { sfx.moneda(); Es.aspectoHeroe(aspecto()); Es.E.estela = P.tienda.estela; Es.heroeCelebra(); if (tipoTienda === 'estela') Es.lanzarRuna(DIVISORES[Math.floor(Math.random() * 4)], Es.E.heroe.grupo.position.clone().add({ x: 2.5, y: 3, z: -4 }), null, 0.7); }
    else sfx.fallo();
    tienda();
  }
});

// ---------- Restidex ----------
let fichaSel = '2-1';
const pista = (d, r) => {
  if (d === 2) return 'Vive en los números impares: mira la última cifra.';
  if (d === 3) return `Su suma de cifras va ${r} por encima de la tabla del 3.`;
  if (d === 5) return `Vive en números que terminan en ${r} o en ${r + 5}.`;
  return `Vive en números que terminan en ${r}.`;
};
const ejemplos = (d, r) => (d === 3 ? [r === 1 ? 13 : 14, r === 1 ? 211 : 212, r === 1 ? 1204 : 1205] : d === 2 ? [7, 53, 1009] : [10 + r, 20 + r + (d === 5 ? 5 : 0), 1000 + r]);
async function restidex() {
  await Es.cargarEspecies();
  const n = Pr.especiesConseguidas();
  $('#restidex').innerHTML = `<h2 class="h-panel">Restidex · ${n} de 16</h2>
    <div class="dex">${Pr.ESPECIES.map(([d, r]) => {
    const k = `${d}-${r}`, f = P.restidex[k];
    return `<button type="button" data-dex="${k}" class="${f && f.brillante ? 'brillante' : ''}" aria-pressed="${k === fichaSel}"><img alt="" src="${Es.miniatura(Es.MODELO_ESPECIE[k], { tam: 128, silueta: !f, tinte: f && f.brillante ? '#ffd23f' : null })}"><span>÷${d} · ${r}</span></button>`;
  }).join('')}</div>
    <div class="dex-ficha" id="dex-ficha"></div>
    <p class="nota">Repara Restitos acertando «No» cuando un número no es divisible.</p>
    <button type="button" class="btn btn-gris" data-ir="menu">Volver</button>`;
  pintarFicha();
  ver('p-restidex');
}
function pintarFicha() {
  const [d, r] = fichaSel.split('-').map(Number), f = P.restidex[fichaSel];
  const ej = ejemplos(d, r);
  $('#dex-ficha').innerHTML = f
    ? `<b>Restito resto ${r} del ${d}${f.brillante ? ' · brillante' : ''}</b><span>Vive en ${ej.map(formatear).join(', ')}… ¿qué tienen en común?</span><span>${pista(d, r)}</span><span>Reparado ${f.n} ${f.n === 1 ? 'vez' : 'veces'} · el último en ${formatear(f.ej[f.ej.length - 1])}</span>`
    : `<b>Restito desconocido</b><span>Le sobra ${r} al dividir entre ${d}.</span><span>Descúbrelo diciendo «No» al número adecuado.</span>`;
}
$('#restidex').addEventListener('click', (e) => {
  const b = e.target.closest('[data-dex]');
  if (!b) return;
  fichaSel = b.dataset.dex;
  $$('#restidex [data-dex]').forEach((x) => x.setAttribute('aria-pressed', x === b));
  sfx.boing();
  pintarFicha();
  ajustar();
});

function logros() {
  $('#logros').innerHTML = `<h2 class="h-panel">Logros</h2><div class="logros-lista">${Object.entries(Pr.LOGROS).map(([id, l]) => `<div class="logro ${P.logros[id] ? 'si' : ''}">${P.logros[id] ? ICONOS.estrella : ICONOS.candado}<span>${l.nombre}<small>${l.texto} · ${l.gemas} gemas</small></span></div>`).join('')}</div>
    <button type="button" class="btn btn-gris" data-ir="menu">Volver</button>`;
  ver('p-logros');
}
let tablaSel = 'crono';
function ranking() {
  const TABLAS = [['crono', 'Contrarreloj'], ['subita', 'Súbita'], ['dia', 'Del día'], ['reto', 'Códigos'], ['experto', 'Restos']];
  const l = (P.ranking[tablaSel] || []).slice(0, 8);
  $('#ranking').innerHTML = `<h2 class="h-panel">Ranking de este aparato</h2>
    <div class="pestanas">${TABLAS.map(([k, n]) => `<button type="button" data-tabla="${k}" aria-pressed="${k === tablaSel}">${n}</button>`).join('')}</div>
    <div class="tabla-ranking">${Array.from({ length: 8 }, (_, i) => (l[i] ? `<div><b>${i + 1}</b><span>${esc(l[i].nombre)}<small>${esc(l[i].detalle || '')}</small></span><b>${l[i].puntos}</b></div>` : `<div class="vacia"><b>${i + 1}</b><span>—</span><b></b></div>`)).join('')}</div>
    <p class="nota">Solo se guardan las partidas con nombre.</p>
    <button type="button" class="btn btn-gris" data-ir="menu">Volver</button>`;
  ver('p-ranking');
}
$('#ranking').addEventListener('click', (e) => { const b = e.target.closest('[data-tabla]'); if (b) { tablaSel = b.dataset.tabla; ranking(); } });

// ---------- opciones ----------
const db = (v) => (v <= -40 ? 'No' : `${v} dB`);
let pestOpciones = 'sonido', pestPractica = 'que';
const vertical = () => html.classList.contains('vertical') || html.classList.contains('bajo'); // pantallas estrechas o bajas: pestañas
const pestanas = (clave, lista, activa) => `<div class="pestanas">${lista.map(([k, n]) => `<button type="button" data-${clave}="${k}" aria-pressed="${k === activa}">${n}</button>`).join('')}</div>`;
function opciones() {
  const o = P.opciones;
  const deslizador = (k, nombre) => `<div class="ajuste"><span>${nombre}<output id="o-${k}">${db(o[k])}</output></span><input type="range" min="-40" max="0" step="2" value="${o[k]}" data-vol="${k}" aria-label="${nombre}"></div>`;
  const seg = (k, nombre, lista, nota = '') => `<div class="ajuste"><span>${nombre}</span><div class="segmentos">${lista.map(([v, t]) => `<button type="button" data-seg="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${t}</button>`).join('')}</div>${nota}</div>`;
  const interruptor = (k, nombre, sub) => `<button type="button" class="ajuste interruptor" data-int="${k}" aria-pressed="${!!o[k]}"><span class="tit">${nombre}<small>${sub}</small></span><i></i></button>`;
  const motor = window.Voz ? window.Voz.motor() : 'piper';
  const v = vertical(), son = !v || pestOpciones === 'sonido', jue = !v || pestOpciones === 'juego';
  $('#opciones').innerHTML = `<h2 class="h-panel">Opciones</h2>${v ? pestanas('pestop', [['sonido', 'Sonido y voz'], ['juego', 'Juego y pantalla']], pestOpciones) : ''}<div class="opciones-rejilla">
    ${son ? `${deslizador('musica', 'Música')}${deslizador('efectos', 'Efectos')}${deslizador('voz', 'Voz')}
    <div class="ajuste"><span>Qué voz</span><div class="segmentos"><button type="button" data-motor="piper" aria-pressed="${motor === 'piper'}">Piper</button><button type="button" data-motor="web" aria-pressed="${motor === 'web'}">Navegador</button><button type="button" data-motor="probar">Probar</button></div><div class="voz-nota" id="voz-nota"><span data-v="piper">Voz de mujer, la de los otros juegos. Descarga unos 80 MB la primera vez.</span><span data-v="cargando">Cargando la voz…</span><span data-v="web">La voz del dispositivo. No descarga nada.</span><span data-v="sinvoz">No hay voz en español en este navegador. Se lee en silencio.</span></div></div>
    ` : ''}${jue ? `
    ${seg('explicar', 'Explicar los fallos', [['no', 'No'], ['practica', 'En Práctica'], ['siempre', 'Siempre']])}
    ${interruptor('vozExplica', 'Explicación animada', 'Con voz y paso a paso (si no, solo texto)')}
    ${seg('calidad', 'Gráficos', [['auto', 'Auto'], ['baja', 'Ligeros'], ['alta', 'Bonitos']], '<small>Cambiarlos recarga la página.</small>')}
    ${interruptor('retro', 'Look retro', 'Pixelado de tele antigua (recarga)')}
    ${seg('velocidad', 'Velocidad de los Restitos', [[0.7, 'Lenta'], [1, 'Normal'], [1.3, 'Rápida']])}
    ${tactil() ? '' : interruptor('camJefe', 'Cámara de jefe', 'Cambia de punto de vista')}` : ''}
    </div>
    <div class="fila-botones"><button type="button" class="btn btn-rojo" data-motor="borrar">Borrar mi progreso</button><button type="button" class="btn btn-gris" data-ir="menu">Volver</button></div>`;
  ver('p-opciones');
  pintarNotaVoz();
}
function pintarNotaVoz() {
  const n = $('#voz-nota');
  if (!n || !window.Voz) return;
  const m = window.Voz.motor(), e = window.Voz.estado();
  const v = m === 'web' ? (e === 'error' ? 'sinvoz' : 'web') : e === 'cargando' ? 'cargando' : 'piper';
  n.querySelectorAll('span').forEach((s) => s.classList.toggle('activo', s.dataset.v === v));
}
$('#opciones').addEventListener('input', (e) => {
  const k = e.target.dataset.vol;
  if (!k) return;
  P.opciones[k] = Number(e.target.value);
  $(`#o-${k}`).textContent = db(P.opciones[k]);
  aplicarVolumen(); Pr.guardar();
  if (k === 'efectos') sfx.moneda();
});
let borrarArmado = 0;
$('#opciones').addEventListener('click', (e) => {
  const pe = e.target.closest('[data-pestop]');
  if (pe) { pestOpciones = pe.dataset.pestop; opciones(); return; }
  const s = e.target.closest('[data-seg]'), i = e.target.closest('[data-int]'), m = e.target.closest('[data-motor]');
  if (s) {
    const k = s.dataset.seg, v = k === 'velocidad' ? Number(s.dataset.v) : s.dataset.v;
    P.opciones[k] = v; Pr.guardar();
    if (k === 'calidad') location.reload(); else opciones();
  }
  if (i) {
    const k = i.dataset.int;
    P.opciones[k] = !P.opciones[k]; Pr.guardar();
    if (k === 'retro') location.reload(); else opciones();
  }
  if (m) {
    const a = m.dataset.motor;
    if (a === 'probar') {
      if (!window.Voz) return;
      cargarVoz();
      window.Voz.iniciar().then(() => { pintarNotaVoz(); window.Voz.decir('Un número es divisible por cinco si termina en cero o en cinco.'); }).catch(pintarNotaVoz);
      pintarNotaVoz();
    } else if (a === 'borrar') {
      if (Date.now() - borrarArmado < 4000) { Pr.borrarTodo(); location.reload(); }
      else { borrarArmado = Date.now(); m.textContent = 'Pulsa otra vez para borrar'; ajustar(); }
    } else {
      window.Voz.fijarMotor(a); vozPedida = false; cargarVoz(); opciones();
    }
  }
});

// ---------- navegación ----------
function ir(a) {
  sfx.clic();
  if (a === 'menu') return menu();
  if (a === 'aventura') return aventura();
  if (['crono', 'subita', 'practica', 'codigo', 'pizarra', 'clase'].includes(a)) return configurar(a);
  if (a === 'dia') return jugarModo('dia');
  if (a === 'experto') return configurar('experto');
  if (a === 'mas') {
    const exp = Pr.expertoAbierto();
    $('#p-mas [data-ir="experto"]').disabled = !exp;
    $('#mas-experto').textContent = exp ? 'Modo experto: adivina el resto' : `Se abre con 8 Restitos (tienes ${Pr.especiesConseguidas()})`;
    $('#mas-pizarra').textContent = Gr.pizarraPosible() ? 'A la vez, en la pantalla grande' : 'Solo en pantalla grande y horizontal';
    return ver('p-mas');
  }
  if (a === 'tienda') return tienda();
  if (a === 'restidex') return restidex();
  if (a === 'logros') return logros();
  if (a === 'ranking') return ranking();
  if (a === 'opciones') return opciones();
  if (a === 'historia') return historia(menu);
  if (a === 'creditos') return ver('p-creditos');
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]');
  if (b && !b.disabled) ir(b.dataset.ir);
});

// ---------- barra de juego y pausa ----------
$('#barra').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled || e.button > 0) return;
  if (b.classList.contains('ficha') || b.classList.contains('hueco')) return; // se gestionan al soltar (clic o arrastre)
  e.preventDefault();
  J.entrada(b.dataset.a);
});
$('#barra').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  if (b.classList.contains('ficha') || b.classList.contains('hueco')) { if (!J.reciénArrastrado()) J.entrada(b.dataset.a); }
  else if (e.detail === 0) J.entrada(b.dataset.a); // activado con el teclado
});
$('#b-terminar').addEventListener('click', () => J.entrada('terminar'));
// El poder responde al tocar (sin esperar al clic); con teclado llega como clic.
$('#b-poder').addEventListener('pointerdown', (e) => { e.preventDefault(); J.entrada('poder'); });
$('#b-poder').addEventListener('click', (e) => { if (e.detail === 0) J.entrada('poder'); });
function pausa(si) {
  if (si && (!J.J.activo || Ex.abierta())) return;
  J.pausar(si);
  if (si && window.Voz) window.Voz.parar();
  $('#pausa').classList.toggle('activa', si);
  if (si) { sinScroll($('#pausa .panel')); }
}
$('#b-pausa').addEventListener('click', () => pausa(true));
$('#b-seguir').addEventListener('click', () => pausa(false));
$('#b-reiniciar').addEventListener('click', () => { pausa(false); J.salir(); if (ultima) ultima(); });
$('#b-abandonar').addEventListener('click', () => { pausa(false); const m = J.J.op; J.salir(); if (m && m.modo === 'aventura') aventura(m.mundo); else menu(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && pantalla === 'p-juego' && J.J.activo && !Ex.abierta()) pausa(true); });

// ---------- teclado ----------
addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.tagName === 'INPUT') return;
  if (Ex.abierta()) { Ex.tecla(e); return; }
  const k = e.key.toLowerCase();
  if ($('#pausa').classList.contains('activa')) { if (k === 'escape') pausa(false); return; }
  if (pantalla === 'p-juego') {
    if (k === 'escape') return pausa(true);
    if ((k === 'enter' || k === ' ') && document.activeElement && document.activeElement.tagName === 'BUTTON') return;
    if (J.tecla(k)) e.preventDefault();
  } else if (pantalla === 'p-pizarra') { if (k === 'escape') menuDesdeJuego(); else if (Gr.teclaPizarra(k)) e.preventDefault(); }
  else if (pantalla === 'p-clase') { if (k === 'escape') menuDesdeJuego(); else if (k === ' ' || k === 'enter') { e.preventDefault(); const b = $('#p-clase [data-cl="mostrar"]:not(:disabled)') || $('#p-clase [data-cl="siguiente"]'); b && b.click(); } }
  else if (pantalla === 'p-celebra') { if (k === 'enter' || k === ' ' || k === 'escape') { e.preventDefault(); seguirCelebra(); } }
  else if (k === 'escape' && !['p-carga', 'p-menu', 'p-resultado'].includes(pantalla)) menu();
});

// ---------- mando ----------
let antesMando = [];
let foco = 0;
function mando() {
  const g = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null;
  if (!g) return;
  const pulsado = g.buttons.map((b) => b.pressed);
  const eje = g.axes[0] || 0;
  pulsado[14] = pulsado[14] || eje < -0.6; pulsado[15] = pulsado[15] || eje > 0.6;
  const nuevo = (i) => pulsado[i] && !antesMando[i];
  if (nuevo(9)) pausa(!$('#pausa').classList.contains('activa'));
  if (Ex.abierta()) {
    const falsa = (key) => Ex.tecla({ key, preventDefault() {} });
    if (nuevo(0)) falsa('Enter'); if (nuevo(14)) falsa('ArrowLeft'); if (nuevo(15)) falsa('ArrowRight');
  } else if (pantalla === 'p-juego' && !$('#pausa').classList.contains('activa')) {
    if (nuevo(2)) J.tecla('2'); if (nuevo(3)) J.tecla('3'); if (nuevo(1)) J.tecla('5'); if (nuevo(5)) J.tecla('0');
    if (nuevo(4)) J.tecla('n'); if (nuevo(7)) J.tecla('enter'); if (nuevo(6)) J.tecla('p');
    const botones = J.accionesMando();
    if (botones.length) {
      if (nuevo(14) || nuevo(15)) { foco = (foco + (nuevo(15) ? 1 : -1) + botones.length) % botones.length; botones[foco].focus(); }
      if (nuevo(0)) { const b = botones.includes(document.activeElement) ? document.activeElement : botones[0]; J.entrada(b.dataset.a); }
    }
  } else {
    const botones = $$('.pantalla.activa button, .capa.activa button').filter((b) => !b.disabled && b.offsetParent);
    if (botones.length) {
      if (nuevo(14) || nuevo(12) || nuevo(15) || nuevo(13)) { foco = (foco + (nuevo(15) || nuevo(13) ? 1 : -1) + botones.length) % botones.length; botones[foco].focus(); }
      if (nuevo(0)) (botones.includes(document.activeElement) ? document.activeElement : botones[0]).click();
    }
  }
  antesMando = pulsado;
}

// ---------- arranque ----------
async function arrancar() {
  $('#b-pausa').innerHTML = ICONOS.pausa;
  $('#p-mapa [data-ir="menu"]').innerHTML = ICONOS.casa;
  aplicarVolumen();
  precargarMusica();
  const verFps = /[?&]fps/.test(location.search);
  let tMed = 0, tMar = 0;
  try {
    Es.iniciar($('#c3d'), { calidad: calidad(), retro: P.opciones.retro });
  } catch (e) {
    $('#carga-texto').textContent = 'Este navegador no puede dibujar en 3D (WebGL).';
    console.error(e);
    return;
  }
  Es.E.alFalloRetro = () => { P.opciones.retro = false; Pr.guardar(); location.reload(); };
  Es.E.alActualizar = (dt, real) => { J.actualizar(dt, real); Gr.actualizarGrupo(dt); };
  Es.E.alDibujar = (real) => {
    Et.dibujar(real);
    mando();
    tMar += real;
    if (tMar > 0.5) { tMar = 0; medirMargenes(); }
    if (verFps) {
      tMed += real;
      if (tMed > 0.5) { tMed = 0; const s = Es.estadisticas(); $('#medidor').textContent = `${s.fps} fps · ${s.llamadas} llamadas · ${(s.triangulos / 1000).toFixed(0)}k tri · ${innerWidth}×${innerHeight} dpr ${devicePixelRatio} · ${calidad()}`; }
    }
  };
  try {
    await document.fonts.load('700 40px Fredoka');
  } catch (e) { /* se usa la de reserva */ }
  await Es.prepararMundo('prados', aspecto(), (f) => { $('#carga-barra').style.transform = `scaleX(${f})`; });
  Es.E.estela = P.tienda.estela;
  Es.vista('menu', true);
  $('#carga-texto').textContent = 'Todo listo';
  const entrar = $('#b-entrar');
  entrar.disabled = false;
  entrar.addEventListener('click', () => { sfx.clic(); menu(); setTimeout(() => Es.precargarResto(), 1500); }, { once: true });
  ajustar();
}

// gancho de pruebas automáticas
window.__restocero = {
  VERSION, J: J.J, E: Es.E, P,
  ver, menu, aventura, jugarAventura, jugarModo, ir, sel, configurar, historia,
  entrada: J.entrada, tecla: J.tecla,
  mapa: Mapa, escena: Es, explicar: Ex.explicar, abierta: Ex.abierta,
  congelar: (v) => { J.J.congelado = v; },
  estado: () => ({ pantalla, q: J.J.reto && J.J.reto.q, estado: J.J.reto && J.J.reto.estado, vidas: J.J.vidas, puntos: J.J.puntos, hechas: J.J.hechas, explicando: J.J.explicando, activo: J.J.activo }),
  estadisticas: () => Es.estadisticas(),
  pizarra: Gr.pizarra,
};
arrancar();
