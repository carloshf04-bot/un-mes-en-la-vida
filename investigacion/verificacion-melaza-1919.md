# Verificación: melaza-1919

Comprobado frente a `investigacion/melaza-1919.md` y `oficina/GUIA_GUION.md`.

**Resumen:** 0 errores graves y 4 leves. Todo lo demás está bien.

- JSON válido. Están todos los campos: `tema` («REPARTIDOR DE BOSTON», que no se repite en `oficina/temas.json`), `velocidad` 1.15 y `publicacion` completa, con `shorts` 4 = `ganchos` 4.
- Recuentos: 55 escenas, 1.531 palabras y 140 frases. Todas las escenas tienen 2 o 3 frases. No hay ninguna frase de 1 o 2 palabras ni ninguna cifra dentro de `texto`.
- Estructura: hay 4 capítulos (escenas 2, 15, 20 y 25) y los días son coherentes (el día 6 es domingo y hay misa; día 10 = 26 de diciembre; día 17 = 2 de enero; día 30 = 15 de enero). Ninguna escena empieza con día de la semana más fecha. El gancho está en la primera frase. El cierre dice qué es inventado y qué es real, y pide comentar y suscribirse. La última escena no tiene inserción.
- Grafías: todos los nombres escritos «como suenan» tienen su entrada en `grafias`.
- Ganchos: 109, 98, 112 y 97 palabras. Ninguno empieza en la escena 0 ni en una escena con inserción, y todos empiezan con un personaje en pantalla.
- Plano:
  - No hay ningún lugar `ciudad`.
  - Todos los exteriores de invierno tienen nieve o `nevado: true`. Abril y «hoy» no la llevan, como debe ser.
  - Todas las escenas con cámara `cerca` tienen un solo personaje.
  - Las mujeres llevan vestido y `narradora-es`.
  - Todos los personajes de las escenas están en `reparto`.
  - Todos los props están en la guía, y `bandera-eeuu` tiene 48 estrellas, válida para 1919.
  - Los emojis son simples y de época.
- Datos: todos están en la ficha. Los dudosos van suavizados: «dicen» (velocidad de la ola, puerto marrón «hasta el verano», prisa por la Ley Seca), «más de mil testigos», «más de medio millón de dólares», «poco después de mediodía» y «un vapor del Caribe». Se respeta el mito de los quince metros.
- Contenido: nada gráfico. A los niños reales solo se les nombra en el cierre. Las personas reales (Leeman, Ogden, Coolidge) aparecen solo con hechos documentados. La cita de Ogden va marcada como «(resumen)». El narrador inventado se avisa en el cierre y en la descripción.

## Errores (todos leves)

1. **Escena 16 (Nochebuena). Dato meteorológico sin respaldo.**
   - **Problema:** «con la nieve hasta los tobillos» afirma una nevada que no está en la ficha. La ficha solo documenta las tormentas del 13 y del 26 de diciembre. Una búsqueda rápida no lo confirma ni lo desmiente.
   - **Corrección (texto nuevo exacto):** «A medianoche vamos a misa con el frío metido en los huesos. Mi padre, Cármine, es estibador y casi nunca habla. Esa noche me pone la mano en el hombro.»
   - El fondo puede quedarse en `nevado: true` sin `clima: "nieve"`, o dejarse como está: la norma de invierno se cumple igual.

2. **Escena 31 (15 de enero). Exageración.**
   - **Problema:** «Después de semanas de hielo». La ficha habla de «días muy fríos» (de unos −17 °C a unos 5 °C «en esos días»), no de semanas.
   - **Corrección (texto nuevo exacto):** «El quince de enero amanece templado, a unos cinco grados. Después de días de hielo, la gente sale a comer al sol en los muelles.»

3. **Escena 38 (inicio del gancho 3, «LOS PRIMEROS EN LLEGAR»). La primera frase depende del contexto.**
   - **Problema:** «Los primeros en llegar…» no dice adónde llegan, así que el short arranca sin que se sepa qué ha pasado. Además, «Fláerti nunca volverá a llamarlos marineritos» remite a la escena 27, que no sale en el short.
   - **Corrección (texto nuevo exacto):** «Cuando revienta el tanque de melaza, los primeros en llegar son los cadetes del Nantáquet, el buque escuela amarrado al lado. Bajan corriendo y se meten en la melaza para sacar a la gente. Fláerti nunca volverá a llamarlos marineritos.»
   - Esta corrección deja la escena en unas 117 palabras de gancho (de 38 a 41), todavía dentro del margen de 95 a 120.

4. **Escena 27 (el Nantucket amarrado). Prop que no encaja.**
   - **Problema:** `bergantin` es, según la guía, un bergantín «con velas cuadras medio rotas, a la deriva» y va con `mar`. Aquí representa un buque escuela amarrado y en buen estado, sobre `rio`. Visualmente sugiere un barco abandonado.
   - **Corrección:** quitar `bergantin` y dejar `barco` (vapor), o poner `velero` como buque escuela quieto. El texto no cambia.

## Observación (no es error)

- El clímax cae en la semana 4 y no en la 2 o la 3, como dice la guía. Es inevitable por la fecha real (15 de enero) y así lo planteaba la ficha. Se acepta.

## Corregido (Dirección)
Aplicadas las cuatro correcciones: 16, 31 y 38 con el texto propuesto; 27 con `velero` en lugar de `bergantin`.
