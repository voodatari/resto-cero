# Resto Cero · GDD (una página)

**Qué es.** Videojuego 3D de aula (5.º de Primaria) para dominar y automatizar los criterios de divisibilidad por 2, 3, 5 y 10. Pizarra digital, ordenadores, tablets e iPhone.

**Fantasía.** Eres **Cero**, aprendiz de los cuatro Guardianes de las Runas. El Rey Resto ha soltado a los Restitos (lo que sobra en las divisiones). Devuelve cada número a su resto cero.

**Principio.** Cada acción enseña el porqué: lupa en la última cifra, caldero que suma las cifras, el número partido en *d* trozos iguales y, si sobra, un Restito con el resto.

## Bucle

Llega un número → eliges runa(s) o «No» → se ve el criterio → trozos exactos (acierto) o Restito que ataca (fallo) → explicación narrada del error concreto.

## Funcionalidades

| Funcionalidad | Estado |
|---|---|
| Generador de preguntas con trampas etiquetadas, equilibrio, memoria y adaptación (`preguntas.js`) | hecho, probado con 1,2 M de preguntas |
| 6 mundos × (3 etapas + jefe), final con diploma | hecho |
| 7 actividades (sí/no, runas múltiples, suma mágica, cifra que falta, intruso, ¿por qué?, construye) | hecho |
| Especiales: gemelos, camaleón, gigante, escudado, frenesí | hecho |
| La Criba (mapa 1-100) con melodía y «lupa de patrones» | hecho |
| Explicaciones animadas y narradas + versión de texto | hecho |
| Contrarreloj, muerte súbita, práctica, reto del día, código del profe, pizarra 2-4, clase con la mano, ritmo de restos, ¿cuánto sobra? | hecho |
| Tienda, Restidex (16 especies + brillantes), logros, ranking local, informe copiable | hecho |
| Música definitiva (Pixabay) | pendiente: suena la de Palabrones |

## Los cuatro Guardianes

| Runa | Guardián | Color y forma | Efecto en cada lanzamiento |
|---|---|---|---|
| ÷2 | Pareja (gemelos) | azul, rombo | lupa en la última cifra; si es par sale su gemela |
| ÷3 | Calderona | verde, triángulo | las cifras saltan al caldero y se suman |
| ÷5 | Mano | naranja, pentágono | lupa; cinco dedos que se cierran en un puño |
| ÷10 | Diezmo | morado, círculo | lupa; el 0 gira como un anillo |

## Decisiones y cambios respecto al documento de partida

| Decisión | Por qué |
|---|---|
| **El 3 solo usa la tabla del 3 hasta 30**: «está en la tabla del 3», suma de cifras ≤ 30 (también en el mundo 6) y nunca «¿es múltiplo de 3?» | indicación del profe: aún no se ha visto el concepto general de múltiplo |
| En el ÷3, los «sí» sin trampa pueden acabar en cualquier cifra | limitarlos a 3, 6 y 9 enseñaría justo el error `T3-acaba-369` |
| **Caldero tapado** (mundo 5, etapa 2+): el alumno dice cuánto suman | es la única forma de detectar de verdad `T3-suma-mal` |
| **Lupa de patrones** en la Criba | comparar las columnas del 2, 5 y 10 con las diagonales del 3 |
| **Progresión rápida y mezclada** (etapas de 7-9, jefes de 6, repaso desde el mundo 2) | pedido del profe: muchas preguntas seguidas del mismo divisor aburrían |
| Cero usa el aspecto del héroe de Palabrones y los efectos de sonido van por capas y más fuertes | pedido del profe |
| El cartel del número va **al lado** del Restito, nunca encima | pedido del profe: lo tapaba |
| Islas flotantes con el camino en diagonal (no un camino que avanza) | los números se separan bien en la pizarra y no se parece a Palabrones |
| Jefe: un escudo por golpe (9), no «un escudo por runa correcta» | enseñar solo las runas que valen daría la respuesta |
| Clase con la mano: solo números con respuesta única con los dedos | con 30 habría que enseñar 2, 3, 5 y 10 a la vez; si vale el 10, diez dedos |
| Reto del día y código: serie entera generada al empezar, sin repeticiones de fallos ni «¿Por qué?» | si no, cada alumno acababa con preguntas distintas |
| Pizarra: el número se ve una sola vez, enorme, arriba | cuatro etiquetas iguales se tapaban |
| Modo experto: se abre con 8 de las 16 especies | es «la mitad de la Restidex» |

## Descartado

- **Una etiqueta por carril en la pizarra:** descartada tras probarla (se solapaban).
- **Cámara isométrica:** no llegó a probarse; la cámara en diagonal ya separa bien los números.
- **Truco de experto del 3** (saltarse 3, 6 y 9): opcional en el documento; no incluido.
- **Ambientación propia alrededor de cada zona de la Criba:** no hecha; cada mundo tiene su bandera y su baldosa de jefe.

## Ideas para más adelante

- Panel del profe que lea varios «informes» pegados y resuma los errores de la clase.
- Fantasma del mejor intento en Contrarreloj.
