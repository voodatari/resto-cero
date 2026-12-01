# Resto Cero · GDD (una página)

**Qué es.** Videojuego 3D de aula (5.º de Primaria) para dominar y automatizar los criterios de divisibilidad por 2, 3, 5 y 10. Pizarra digital, ordenadores, tablets e iPhone.

**Fantasía.** Eres **Cero**, aprendiz de los cuatro Guardianes de las Runas. El Rey Resto ha soltado a los Restitos (lo que sobra en las divisiones). Devuelve cada número a su resto cero.

**Principio.** Cada acción enseña el porqué sin tapar nada: lupa en la última cifra, suma de las cifras y, si sobra, un Restito con el resto.

## Bucle

Llega un número → eliges runa(s) o «No» → se ve el criterio → el enemigo estalla (acierto) o salta un Restito que ataca (fallo) → en Práctica, explicación narrada del error. Cada 5 aciertos seguidos, un poder.

## Funcionalidades

| Funcionalidad | Estado |
|---|---|
| Generador de preguntas con trampas etiquetadas, equilibrio, memoria y adaptación (`preguntas.js`) | hecho, probado con 1,2 M de preguntas |
| 6 mundos × (3 etapas + jefe), final con diploma | hecho |
| 7 actividades (sí/no, runas múltiples, suma mágica, cifra que falta, intruso, ¿por qué?, construye) | hecho |
| Especiales: gemelos, camaleón, gigante, escudado, frenesí | hecho |
| Poder (5 aciertos seguidos; cada nivel empieza sin ninguno) | hecho |
| «Divisores» (mapa 1-100) con melodía y «lupa de patrones» | hecho |
| Explicaciones animadas y narradas + versión de texto | hecho |
| Contrarreloj, muerte súbita, práctica, reto del día, código del profe, pizarra 2-4, clase con la mano, ¿cuánto sobra? | hecho |
| Tienda, Restidex (16 especies + brillantes), logros, ranking local, informe copiable | hecho |
| Música definitiva (Pixabay) | hecho (9 pistas) |

## Las cuatro runas

| Runa | Color y forma | Efecto en cada lanzamiento |
|---|---|---|
| ÷2 | azul, rombo | lupa en la última cifra |
| ÷3 | verde, triángulo | las cifras se van sumando |
| ÷5 | naranja, pentágono | lupa en la última cifra |
| ÷10 | morado, círculo | lupa en la última cifra |

## Dificultad de la Aventura

| Mundo | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| Cifras (etapa 1 → jefe) | 2 → 2-3 | 2-3 → 3 | 3 → 3-4 | 3-4 → 4-5 | 4-5 | 4-5 → 5-6 |

La velocidad sube de ×1 (primera etapa) a ×1,3 (último jefe) y un 3 % más con cada pregunta de la etapa. Además suben las trampas (0 → 40 %), aparecen formatos y especiales nuevos y los jefes aceleran en sus fases.

## Decisiones y cambios respecto al documento de partida

| Decisión | Por qué |
|---|---|
| **El 3 solo usa la tabla del 3 hasta 30**: «está en la tabla del 3», suma de cifras ≤ 30 (también en el mundo 6) y nunca «¿es múltiplo de 3?» | indicación del profe: aún no se ha visto el concepto general de múltiplo |
| En el ÷3, los «sí» sin trampa pueden acabar en cualquier cifra | limitarlos a 3, 6 y 9 enseñaría justo el error `T3-acaba-369` |
| **Caldero tapado** (mundo 5, etapa 2+): el alumno dice cuánto suman | es la única forma de detectar de verdad `T3-suma-mal` |
| **Lupa de patrones** en el mapa | comparar las columnas del 2, 5 y 10 con las diagonales del 3 |
| **Los cuatro criterios desde la primera etapa**, etapas de 5, 5 y 6 y jefes de 4 escudos | pedido del profe: las etapas largas y de un solo divisor aburrían |
| La dificultad sube sobre todo con las cifras y la velocidad (sin quitar trampas, formatos ni especiales) | pedido del profe; el 3 mantiene la suma ≤ 30 |
| El poder no está en Práctica, Reto del día ni Código | en los retos toda la clase compara los mismos números |
| Explicaciones solo en Práctica de serie, sin Guardianes en pantalla | pedido del profe |
| Pocos carteles, pequeños y nunca sobre los enemigos; logros al terminar | pedido del profe: demasiado aviso y tapaba |
| Jefes gigantes con cámara baja; el tamaño se calcula según la pantalla | pedido del profe, como en Palabrones |
| Quitado «Ritmo de restos» | pedido del profe: no aportaba |
| Cero usa el aspecto del héroe de Palabrones y los efectos de sonido van por capas y más fuertes | pedido del profe |
| El cartel del número va **al lado** del Restito, nunca encima | pedido del profe: lo tapaba |
| Islas flotantes con el camino en diagonal (no un camino que avanza) | los números se separan bien en la pizarra y no se parece a Palabrones |
| Jefe: un escudo por golpe (4), no «un escudo por runa correcta» | enseñar solo las runas que valen daría la respuesta |
| Clase con la mano: solo números con respuesta única con los dedos | con 30 habría que enseñar 2, 3, 5 y 10 a la vez; si vale el 10, diez dedos |
| Reto del día y código: serie entera generada al empezar, sin repeticiones de fallos ni «¿Por qué?» | si no, cada alumno acababa con preguntas distintas |
| Pizarra: cada jugador con su pregunta en su tarjeta y a su ritmo (v1.2.3; antes un número común enorme arriba) | lo pidió el profe: el rápido gana más puntos, y el panel común tapaba a los magos |
| Modo experto: se abre con 8 de las 16 especies | es «la mitad de la Restidex» |

## Descartado

- **Una etiqueta por carril en la pizarra:** descartada tras probarla (se solapaban).
- **Cámara isométrica:** no llegó a probarse; la cámara en diagonal ya separa bien los números.
- **Truco de experto del 3** (saltarse 3, 6 y 9): opcional en el documento; no incluido.
- **Ambientación propia alrededor de cada zona del mapa:** no hecha; cada mundo tiene su bandera y su baldosa de jefe.

## Ideas para más adelante

- Panel del profe que lea varios «informes» pegados y resuma los errores de la clase.
- Fantasma del mejor intento en Contrarreloj.
