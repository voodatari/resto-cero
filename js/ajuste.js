// Resto Cero · Ninguna pantalla con scroll: el contenido de cada panel se reduce con zoom (búsqueda binaria) hasta que cabe.
// El zoom va en los hijos del panel (.ajustar), nunca en el panel: su tamaño máximo no cambia.
export function sinTransiciones(fn) {
  const h = document.documentElement;
  h.classList.add('sin-trans');
  try { fn(); } finally { void h.offsetHeight; h.classList.remove('sin-trans'); }
}
export function sinScroll(panel) {
  if (!panel || !panel.clientHeight) return 1;
  let zoom = 1;
  sinTransiciones(() => {
    const hijos = [...panel.children];
    const poner = (z) => hijos.forEach((h) => { h.style.zoom = z === 1 ? '' : z; });
    const cabe = () => panel.scrollHeight <= panel.clientHeight + 1 && panel.scrollWidth <= panel.clientWidth + 1;
    poner(1);
    if (cabe()) return;
    let a = 15, b = 49; // zoom = k/50
    while (a < b) {
      const m = Math.ceil((a + b) / 2);
      poner(m / 50);
      if (cabe()) a = m; else b = m - 1;
    }
    zoom = Math.max(0.3, (a - 1) / 50); // un escalón de margen
    poner(zoom);
  });
  return zoom;
}
export function ajustarVisibles() {
  document.querySelectorAll('.pantalla.activa .ajustar, .capa.activa .ajustar').forEach(sinScroll);
}
