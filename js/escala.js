// Resto Cero · Escala de la interfaz (se carga en <head>). Todo el CSS va en rem y el tamaño base sale del ancho y el alto
// VISIBLES (innerWidth/innerHeight): se ve igual con la ventana virtual de Safari, con su barra inferior o con la escala de Windows.
(function () {
  var html = document.documentElement;
  function medir() {
    var w = window.innerWidth, h = window.innerHeight;
    var vertical = h > w * 1.05;
    // Diseño de referencia en rem: 23 × 42 en vertical, 52 × 37 en horizontal y 44 × 26 en pantallas bajas.
    var base = vertical ? Math.min(w / 23, h / 42) : h < 560 ? Math.min(w / 44, h / 24) : Math.min(w / 52, h / 37);
    base = Math.max(9, Math.min(base, 34));
    html.style.fontSize = base.toFixed(2) + 'px';
    html.style.setProperty('--alto', h + 'px');
    html.style.setProperty('--ancho', w + 'px');
    html.classList.toggle('vertical', vertical);
    html.classList.toggle('horizontal', !vertical);
    html.classList.toggle('bajo', !vertical && h < 560);
    var tactil = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    html.classList.toggle('tactil', tactil);
    var sMin = Math.min(screen.width || 9999, screen.height || 9999);
    html.classList.toggle('movil', tactil && sMin <= 600);
  }
  medir();
  window.addEventListener('resize', medir);
  window.addEventListener('orientationchange', function () { setTimeout(medir, 250); });
})();
