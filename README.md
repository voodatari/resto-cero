# Resto Cero (v1.2)

### ▶️ [Jugar ahora: voodatari.github.io/resto-cero](https://voodatari.github.io/resto-cero/)

Repositorio: https://github.com/voodatari/resto-cero

Videojuego 3D de aula para practicar los **criterios de divisibilidad por 2, 3, 5 y 10** (5.º de Primaria). Funciona en el navegador (pizarra digital, ordenador, tablet y móvil), sin instalar nada y sin cuentas: el progreso se guarda en el propio dispositivo.

> Necesita un navegador actual con WebGL 2.

## Cómo se juega

Los Restitos llegan con un número. Lanza la runa que corresponda antes de que lleguen hasta Cero:

| Tecla | Acción |
|---|---|
| `2` `3` `5` `0` | runas ÷2, ÷3, ÷5, ÷10 |
| `N` | No / Ninguna |
| `Espacio` / `Intro` | ¡Lanzar! |
| `1`-`4` | opciones (en la suma mágica, cada cifra en orden) |
| `P` | usar el poder |
| `Esc` | pausa |
| flechas | pasos de la explicación |

En táctil se usan los botones. También vale un mando (X = ÷2, Y = ÷3, B = ÷5, RB = ÷10, LB = No, RT = lanzar, LT = poder, Start = pausa).

- **Aventura:** 6 mundos con 3 etapas cortas y un jefe gigante. Se preguntan los cuatro criterios desde el principio; según avanzas hay más cifras y más prisa. El mapa, **Divisores**, es una tabla del 1 al 100 que se va iluminando.
- **Poder:** 5 aciertos seguidos en el mismo nivel dan uno. Toca el rayo para barrer a los enemigos y saltar la pregunta.
- **Contrarreloj, Muerte súbita, Práctica, Reto del día** y **Código del profe** (todos juegan lo mismo).
- **Pizarra 2-4 jugadores** (cada uno con su pregunta y a su ritmo; cada 3 aciertos, un ataque que congela 3 s al rival que elijas), **Clase con la mano** y **¿Cuánto sobra?**
- **Tienda, Restidex, logros, ranking** del aparato e **informe para el profe** que se copia al terminar.

## Música

El juego trae una pista de Pixabay por mundo, menú, jefe y final. Para volver a bajarlas o cambiarlas:

1. Descarga o clona este repositorio y haz doble clic en [`descargar-musica.bat`](descargar-musica.bat) (Windows).
2. Los MP3 quedan en la carpeta `music/` que está junto al `.bat`. Si Pixabay no deja bajarlos solos, se abre cada página: pulsa «Download» y el script recoge el archivo.
3. Vuelve a subir la carpeta `music/` para que suene también en la web.

## Para el profe

- En **Práctica**, al fallar, el juego explica ese error concreto (voz Piper o la del navegador, o solo texto). En Opciones se puede activar en todas las partidas.
- En el 3 se usa la tabla del 3 hasta 30; las sumas de cifras nunca pasan de 30.
- Práctica → «Crear código para la clase» da un código corto que los alumnos escriben en «Más modos → Código del profe».

## Para desarrolladores

Web estática (HTML + CSS + módulos JS, sin compilación) con three.js r187 en `js/lib`. Necesita un servidor HTTP:

```
node herramientas/servidor-local.js
```

| Archivo | Contenido |
|---|---|
| `js/preguntas.js` · `js/guiones.js` | generador y textos de las explicaciones (puros, probables con Node) |
| `js/juego.js` | oleadas, actividades, especiales, jefes y modos |
| `js/escena.js` · `js/mundos.js` · `js/modelos.js` | todo lo 3D |
| `js/mapa.js` | el mapa «Divisores» |
| `js/etiquetas.js` · `js/explicaciones.js` | textos HTML anclados y reproductor |
| `js/grupo.js` | pizarra y clase con la mano |
| `js/audio.js` · `js/voz.js` | sonido y voz |
| `js/progreso.js` · `js/main.js` | guardado y pantallas |

Historial en [CHANGELOG.md](CHANGELOG.md) · diseño en [GDD.md](GDD.md) · créditos en [CREDITOS.md](CREDITOS.md).
