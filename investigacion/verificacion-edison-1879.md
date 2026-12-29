# Verificación: edison-1879

Comprobado frente a `investigacion/edison-1879.md`, `oficina/GUIA_GUION.md` y las lecciones de `oficina/PROMPT_CONTINUAR.md`.

**Resumen:** 1 error grave y 8 leves. Todo lo demás está bien.

- JSON válido. Están todos los campos: `tema` («EDISON», que no se repite en `oficina/temas.json`), `velocidad` 1.15, `grafias` y `publicacion` completa, con `shorts` 4 = `ganchos` 4. Las mujeres (Mary, Dot, Sarah, la visitante) llevan vestido y `narradora-es`. Todos los `quien` están en `reparto`.
- Recuentos: 57 escenas, 1.549 palabras y 144 frases. Todas las escenas tienen de 1 a 3 frases y de 15 a 40 palabras. No hay frases de 1 o 2 palabras ni cifras dentro de `texto`. Ninguna frase abre con día de la semana más fecha. **Ojo:** 1.549 está en el techo (1.550). Las correcciones de abajo restan unas 4 palabras en total; no hay que añadir más.
- Estructura: el gancho está en la primera frase, la presentación ocupa las escenas 0 y 1, hay prólogo (escenas 2 a 8), 4 capítulos, epílogo y cierre. El cierre dice qué es real y qué es imaginado y pide comentar y suscribirse. La última escena no tiene inserción. Hay una inserción cada 4 o 5 escenas.
- Calendario: día 1 = jueves 4 de diciembre. Todo cuadra: día 2 = viernes 5 (carta de Lowrey), día 4 = domingo 7 (Upton), día 8 = 11 (patente), día 14 = 17 (Herald), día 18 = domingo 21 (Herald, telegrama, Upton), día 22 = Navidad (Batchelor, 34), día 24 = sábado 27 (3.500 $, Rogers, el editor de Filadelfia), día 25 = 28 (Morton), día 26 = 29 (exhibición), día 27 = 30, día 28 = 31, día 29 = 1 de enero, día 30 = 2 de enero.
- Ganchos: 101, 106, 108 y 100 palabras. Empiezan en las escenas 2, 27, 41 y 46: todas tienen personaje en pantalla, ninguna tiene inserción y ninguna es la escena 0. Los rótulos tienen 3 o 4 palabras y van en mayúsculas.
- Datos comprobados frente a la ficha, y bien: Edwin Fox (no «Marshall»), el Herald del 21 con más de una página, el «trocito de papel» y el «otoño italiano», el telegrama a Londres, la carta de Upton («algo grande»), los 8 retos de Sawyer, Morton en el Times, las 152 y 208 horas, los 3.500 $ del sábado 27, las 53 lámparas (25 + 8 + 20), «Edison's Great Work» el 1 de enero, «Crowding Edison» y el cierre del laboratorio al público el **2 de enero de 1880** con la orden de dejar encendidas la casa y las farolas, la patente **223.898** del **27 de enero de 1880** y los 27 días, la frase de los «extravagantes» (enero de 1880, no la Nochevieja), los 300.000 $, los 20 $ de Boehm, Jehl con 19 años, Swan (más de 700 personas, febrero de 1879) y Woodward y Evans (1874).
- Mitos, bien tratados: «inventó la bombilla» se desmiente en las escenas 2 a 4 y 54; las «10.000 maneras», en la 6 (sin fuente, 1910, baterías); el saboteador no tiene nombre ni se atribuye a Sawyer ni a las compañías de gas (escenas 46 y 47); los trenes van «llenos», sin decir «especiales» (41); los 3.000 visitantes y la ropa de gala van con «se habla de» y «según cuentan» (42); las 14 horas y no 40 (6); que Fox prometiera esperar va con «se cuenta» (24).
- Pensamientos: los que inventan hechos llevan «imagino» (15, 18, 21, 23, 30, 35) o se presentan como apuesta (33). El cierre (55) y la descripción dicen que los pensamientos y las escenas de cada día son imaginados.
- Grafías: todos los nombres escritos como suenan tienen su entrada.
- Props y emojis: todos los props están en la guía. Ninguna escena con cámara `cerca` tiene más de un personaje. No hay ZWJ ni emojis prohibidos.

## Errores

### Grave

1. **Escena 39 (día 26, 29 de diciembre). Cita del Herald con una cifra mal traducida.**
   - **Problema:** «cada tren de la noche deja por lo menos un par de docenas de visitantes». El original que copia la ficha dice «every train set down **a couple of score** at least». Una *score* es una veintena, así que son unos **cuarenta**, no veinticuatro. El error viene de la traducción de la ficha (sección 3, 29 de diciembre, y sección 10).
   - **Corrección (texto nuevo exacto):** «Abro las puertas al público. El Jérald escribe que cada tren de la noche deja por lo menos unos cuarenta visitantes.»
   - Corregir también la traducción de la ficha: «por lo menos un par de veintenas (unos cuarenta)».

### Leves

2. **Escena 37 (día 25). El capítulo de la semana 4 empieza tarde.**
   - **Problema:** `"capitulo": "Nochevieja en Menlo Park"` está en el día 25, así que la semana 3 dura 10 días (del 15 al 24) y la 4 solo 6. La semana 4 debería empezar el día 22.
   - **Corrección:** quitar `capitulo` de la escena 37 y ponérselo a la escena 33 (día 22, Navidad), con el mismo nombre. El texto no cambia. La lista de capítulos de `publicacion.descripcion` sigue valiendo.

3. **Escena 6. Anacronismo en la voz.**
   - **Problema:** Edison habla en diciembre de 1879 y dice en presente «Lo más antiguo es de mil novecientos diez». En 1879 la frase de las diez mil maneras todavía no existe.
   - **Corrección (texto nuevo exacto):** «Aquella lámpara aguantó unas catorce horas, no las cuarenta que contarán algunos. Me atribuirán una frase sobre diez mil maneras que no funcionan, y no tiene fuente. Lo más antiguo saldrá en mil novecientos diez, y hablará de baterías.»

4. **Escena 16. Anacronismo.**
   - **Problema:** «Por él sabemos cómo vivíamos aquí.» En 1879 nadie lo sabe por Jehl: su libro es de 1937 a 1941.
   - **Corrección (texto nuevo exacto):** «El más joven es Fráncis Yel, de diecinueve años. Entró en febrero y lo apunta todo en un diario. Años después, por él se sabrá cómo vivíamos aquí.»

5. **Escena 23 (día 11, 14 de diciembre). Edad de William mal calculada en la tarjeta.**
   - **Problema:** la inserción dice «William Leslie, de 14 meses». Nació el 26 de octubre de 1878, así que el 14 de diciembre de 1879 tiene **13 meses**. Cumple 14 el 26 de diciembre. El texto («poco más de un año») está bien.
   - **Corrección:** `"nombre": "William Leslie, de 13 meses"`.

6. **Escena 43 (gancho 3). El filamento parece de hilo.**
   - **Problema:** «Solo un hilo de carbono en herradura» puede hacer pensar en el hilo de algodón de octubre (escenas 5 a 7). Las lámparas de la Nochevieja son de **cartulina** en herradura (ficha, sección 1).
   - **Corrección (texto nuevo exacto):** «La gente se pega al vidrio, buscando la llama. No hay llama. Solo una herradura de cartulina hecha carbón, que brilla en el vacío.»

7. **Escena 44 (gancho 3). Emoji engañoso y palabra imprecisa.**
   - **Problema:** 🏮 es un farolillo japonés de papel rojo, no una farola de Nueva Jersey. Además, el texto dice «ocho en el despacho», pero el recuento del Herald es «en la oficina y la contaduría», y en la escena 48 «mi despacho» es el despacho privado de Edison.
   - **Corrección:** en la inserción, `"icono": "🏘️"` para «20 en la calle y en algunas casas». Texto nuevo exacto: «En el laboratorio arden veinticinco lámparas, ocho en la oficina y veinte por la calle y algunas casas. Cincuenta y tres en total, según el recuento del Jérald.»

8. **Escena 46 (gancho 4). Pensamiento que añade un dato.**
   - **Problema:** «Es lo que más temía.» dice como hecho que Edison esperaba un sabotaje. No consta y no lleva aviso.
   - **Corrección (texto nuevo exacto):** «En plena Nochevieja, alguien intenta dejar mi luz a oscuras con un cortocircuito. Imagino que me lo temía. Y varias lámparas acaban en bolsillos ajenos.»

9. **Escena 53 (epílogo). Dato que no está en la ficha.**
   - **Problema:** «bambú, que dura mucho más». La ficha solo dice que en 1880 cambian la cartulina por bambú y no da su duración.
   - **Corrección (texto nuevo exacto):** «Ese mismo año cambiamos la cartulina por bambú. Y en mil ochocientos ochenta y dos abrimos la planta eléctrica de la calle Perl, en Niu Iork.»

## Observaciones (no son errores)

- **Suelo nevado:** la ficha dice que no hay dato del tiempo de esa Nochevieja y que no hay que inventar nieve. El guion pone `nevado: true` en todos los exteriores, como pide la lección «Invierno con `nevado: true`», y la descripción avisa de que la nieve es decorado. Se acepta.
- **Escena 52:** abre con fecha («El veintisiete de enero de mil ochocientos ochenta…»), pero sin día de la semana. La regla no la prohíbe.
- **Escena 31:** la carta de Sawyer al Sun está fechada el 21 y se cuenta el 22, sin dar fecha en el texto. La tarjeta dice «fechada el 21». Vale.
- **Campos `publicacion.tituloCorto` y `publicacion.capituloInicial`:** no aparecen en la guía, pero los usan `app/scripts/shorts.mjs` y `app/scripts/publicacion.mjs`. Son válidos. Convendría documentarlos en la guía.
- **Escena 0:** el protagonista está en `x` 0.5 (≥ 0.3).
