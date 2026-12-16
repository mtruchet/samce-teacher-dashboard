# Sistema visual del panel docente

Investigación y decisiones de estética. El objetivo es un panel limpio, simple, informativo y con identidad propia, que no se vea como una plantilla de administración más.

---

## 1. El punto de partida: qué tiene que comunicar

Antes de elegir una tipografía o un color conviene fijar qué debe transmitir la interfaz, porque de ahí sale todo lo demás.

El SAMCE muestra evidencia sobre la conducta de personas durante un examen. El propio proyecto establece que **las alertas son información de apoyo, no sanciones automáticas**, y que la no invasividad es su criterio rector. Eso tiene una consecuencia estética directa: **el panel no puede verse como una herramienta de vigilancia**. Nada de rojos de alarma por todas partes, nada de estética de sala de control, nada de lenguaje que dé por culpable a nadie.

La investigación académica sobre paneles de analítica educativa refuerza esto. La aceptación de estas herramientas depende de que el propósito pedagógico se perciba como legítimo, y se recomienda presentar **indicadores concisos a nivel de sesión** en lugar de volcar datos crudos, porque eso reduce la intrusión sin quitarle utilidad al docente.

Traducido a decisiones: pocos números, bien elegidos y bien explicados. Un tono sobrio y profesional, más cercano a un instrumento de medición que a un tablero de seguridad.

---

## 2. Tipografía

### Por qué importa más de lo que parece

La tipografía es hoy **el principal elemento que separa un diseño con identidad de uno genérico**. Es lo más resistente a la salida automática, porque una combinación distintiva de familia, escala y espaciado requiere criterio. La contracara es que casi toda interfaz moderna usa Inter o la fuente del sistema, y eso produce el aire de plantilla que queremos evitar.

Hay una tensión real: Inter es objetivamente excelente para datos, y a la vez es la más vista.

### Lo que un panel de datos necesita

Tres condiciones técnicas, independientemente del gusto:

**Cifras tabulares.** Que todos los números ocupen el mismo ancho, para que las columnas queden alineadas y no bailen al actualizarse. En un panel que refresca en tiempo cuasi real, sin esto los números tiemblan.

**Altura de equis generosa.** Que las minúsculas sean altas respecto de las mayúsculas, para que las etiquetas pequeñas se lean sin agrandar todo.

**Formas inequívocas.** Que se distingan el uno, la ele y la i mayúscula, y el cero de la o. En una pantalla que muestra legajos, confundir un cero con una o es un problema real.

### Propuesta

**IBM Plex Sans** para todo. Una sola familia en todo el sistema.

El razonamiento: fue diseñada específicamente para interfaces donde la exactitud de los datos importa, y resuelve bien el caso de los caracteres confundibles a tamaño chico. Tiene cifras tabulares. Y tiene algo que Inter deliberadamente no tiene: **carácter propio**. Sus detalles la hacen reconocible sin volverla decorativa, que es exactamente el punto medio que necesitamos.

Los identificadores y los códigos se alinean en columna con las cifras tabulares de la misma familia (`font-variant-numeric: tabular-nums`, la clase `.cifra`). Una segunda tipografía para eso sumaba peso al bundle y otra escala que mantener, sin resolver nada que la primera no resolviera.

La familia completa incluye además una variante con serifas, útil si más adelante hace falta un registro más institucional para documentos exportados.

**Alternativa a considerar:** si se prefiere alinear con el Campus Virtual, ese sitio usa Roboto y Open Sans. Ganaría coherencia institucional, pero son dos de las tipografías más usadas del mundo y el panel se vería considerablemente más común.

### Escala

Un error habitual es usar la misma proporción entre todos los tamaños. Conviene una escala con saltos deliberados: un salto grande entre el título de la página y el resto, y saltos chicos dentro del contenido. Eso crea jerarquía sin necesidad de recargar.

Para el texto grande de la página pública hay que **reducir el espaciado entre letras**, porque el espaciado por defecto, pensado para tamaños de lectura, queda suelto en titulares.

### Medidas del texto

El panel usa `--medida-panel` (62rem); `--medida` (68ch) es de la landing. Con la letra de 14 px del panel, 68ch daban unos 520 px, y las explicaciones del análisis saltaban de renglón a mitad de una lámina de unos 1030 px, con media lámina vacía. La medida del panel va en rem para que el borde derecho del texto sea el mismo con letra de 13, 14 o 19 px, y los párrafos largos llevan `text-wrap: pretty` para que el último renglón no quede con una palabra sola.

El panel mide como máximo 1080 px (`--ancho-panel`); ese tope es lo que deja el texto en un largo legible. Ensanchar el panel obliga a volver a poner una medida en el texto.

El título de la vista (el nombre del curso, del examen o del alumno) llega hasta 40ch y nunca ocupa el lugar del indicador «En vivo»: un nombre de examen de unos 36 caracteres entra en un renglón.

---

## 3. Color

### Por qué no verde, amarillo y rojo

El impulso natural para tres niveles de riesgo es verde, amarillo y rojo. Es una mala idea por dos razones independientes.

**Accesibilidad.** El rojo y el verde son precisamente la combinación que no distingue la forma más común de daltonismo, que afecta a alrededor de uno de cada doce varones. Un docente con esa condición vería dos estados idénticos.

**Tono.** El rojo de alarma contradice el planteo del proyecto. Un nivel alto no significa que alguien copió: significa que conviene mirar esa sesión.

### El criterio correcto

Los niveles tienen que distinguirse **por luminosidad, no solo por tono**. La prueba práctica es convertir la interfaz a escala de grises: si los tres niveles siguen siendo distinguibles, funciona.

Y el color **nunca puede ser el único portador del significado**. Cada nivel lleva además su etiqueta escrita y su icono. Así funciona para quien no distingue colores, para quien imprime en blanco y negro, y para quien mira la pantalla de reojo.

La combinación segura para todos los tipos de daltonismo es azul y naranja, no rojo y verde.

### Propuesta

Una escala de un solo tono que se intensifica, en lugar de tres colores distintos:

| Nivel | Tratamiento | Icono | Luminosidad |
|---|---|---|---|
| Bajo | Fondo muy claro, texto oscuro, sin borde | Círculo | Muy alta |
| Medio | Fondo tenue con borde definido | Círculo con punto | Media |
| Alto | Fondo saturado, texto claro, borde marcado | Círculo con anillo | Baja |

Esto se lee como una progresión de intensidad, que es exactamente lo que un índice de integridad es. Y evita el gesto de "esto está mal" que carga el rojo.

**Cómo quedó en el panel.** Todo lo que dice un nivel usa los tonos de las alertas (`--alerta-tono-*`), de frío y suave a cálido e intenso, asignados en un solo lugar (`src/styles/nivel.css`). El tono acompaña: el nivel va siempre con su palabra («Riesgo alto») y con un medidor de tres segmentos que se llenan de a uno. La guía del panel (`docs/dashboard-visuals.md`) describe las piezas.

**Color de marca:** el celeste institucional del Campus Virtual, `#008cb2`. No es una elección arbitraria ni genérica: es el color real de la casa. Da coherencia con el entorno del que el docente viene, y ancla el panel en la institución en lugar de en cualquier plantilla.

Para el énfasis y las acciones, el azul profundo del pie del campus, `#114C5E`, funciona como color de apoyo.

El naranja queda reservado para lo que requiere atención, sin ser una falla.

---

## 4. Iconos

Tres familias serias, con perfiles distintos:

**Lucide** es la más extendida y viene por defecto con el conjunto de componentes más popular. Precisamente por eso es la que más contribuye al aire genérico.

**Tabler** está pensada para paneles de administración, con trazo consistente y algo más fino, lo que da una sensación más liviana.

**Phosphor** ofrece seis pesos por icono, desde muy fino hasta relleno, además de una variante de dos tonos. Esa variedad permite construir jerarquía con los propios iconos: finos para lo secundario, rellenos para lo que importa.

**Propuesta: Phosphor**, en peso regular como base y relleno para los estados activos. La razón no es el tamaño del catálogo sino los pesos: dan una herramienta de jerarquía que las otras no tienen, y alejan el resultado del aspecto por defecto.

**Regla de uso:** los iconos acompañan al texto, no lo reemplazan. Un icono solo, sin etiqueta, obliga a adivinar. La única excepción razonable son las acciones universalmente conocidas.

---

## 5. Lo que separa un diseño cuidado de uno genérico

Cinco cosas concretas, que valen más que cualquier elección de paleta:

**Espaciado con intención.** El sello del diseño automático es que todo tiene el mismo relleno y el mismo redondeo. Un sistema real varía deliberadamente: más aire alrededor de lo importante, menos entre elementos relacionados. El espacio en blanco agrupa mejor que las líneas divisorias.

**Restricción.** Lo simple se percibe como más cuidado que lo decorado. Menos bordes, menos sombras, menos cajas dentro de cajas. Si algo se puede quitar sin perder claridad, se quita.

**Jerarquía por tamaño y peso, no por color.** El color se reserva para el significado, que en este panel es el nivel de riesgo. Si además se usa para decorar, el significado se diluye.

**Asimetría cuando ayuda.** Todo centrado y en cuadrícula perfecta se ve inerte. Romper la simetría donde mejora la lectura da vida sin costar usabilidad.

**Movimiento breve y con motivo.** Una transición corta al cambiar de estado ayuda a entender qué pasó. La animación decorativa sobra, y en un panel que se actualiza solo, molesta.

---

## 6. La página pública

Es la primera impresión del proyecto y la que se muestra en la defensa, así que merece más cuidado que una pantalla interna.

Una idea que la diferencia: **mostrar el sistema en lugar de describirlo**. En vez de un bloque de texto explicando qué es un índice de integridad, una muestra real de cómo se ve una sesión en el panel, con datos de ejemplo. Se entiende en dos segundos lo que tres párrafos no logran.

El bloque de lo que el sistema **no** hace merece tratamiento visual propio, no una lista al pie. Es el argumento diferencial del proyecto frente a las herramientas de supervisión invasivas, y conviene que se vea.

Sobre el fondo: los degradados suaves y las formas geométricas grandes son el recurso más usado y el más reconocible como plantilla. Un fondo sobrio con una sola idea gráfica fuerte rinde más.

---

## 7. Decisiones a tomar

| Decisión | Propuesta | Alternativa |
|---|---|---|
| Tipografía | IBM Plex Sans | Roboto y Open Sans, por coherencia con el campus |
| Color de marca | Celeste institucional `#008cb2` | Una paleta propia del producto |
| Niveles de riesgo | Escala de intensidad: los tonos de las alertas, con palabra y medidor | Verde, amarillo y rojo, con sus problemas |
| Iconos | Phosphor | Tabler, si se prefiere trazo más fino |
| Componentes | Escritos a mano con piezas compartidas | Una librería de componentes |

La última se resolvió escribiendo los componentes a mano, con un juego chico de piezas compartidas (láminas, marca de nivel, apartados, botón de texto) que describe `docs/dashboard-visuals.md`.

---

## 8. La armonía del panel

Revisión de noviembre (Sprint 4): la lista, el detalle y el nivel de exámenes se armaron en momentos distintos y cada uno había resuelto por su cuenta la letra, el aire, los radios y los controles. Esta sección fija una sola receta por rol. Un cambio que no entre en ella se discute antes de escribirlo.

### Escala por rol

Siete pasos, dos pesos (400 y 600) y un interlineado múltiplo de 5. El 500 queda solo para la barra oscura, `.boton-secundario` y las piezas de la portada que ya lo usan; el aviso del pulso va en 600. El 700 no se usa. Las dos reglas las vigila `src/estilos.test.ts`.

| Rol | Letra / peso / interlineado | Dónde |
|---|---|---|
| Vista | `--panel-curso`, de 24 a 28 px / 600 / `--panel-alto-curso` 35 (30 bajo 760 px) | el título de la vista (`.panel__curso`) |
| Cifra | `--panel-cifra`, de 20 a 24 px / 600 / `--panel-alto-cifra` 30 (25 bajo 760 px) | el número de las tarjetas del resumen |
| Pieza | 17 / 600 / `--panel-alto-pieza` 25, con `--track-titulo` | título de lámina, nombre de la ficha de examen |
| Frase | `--panel-frase` 15 / 600 / `--panel-alto` 20, con `--track-titulo` | la frase del veredicto: entre el título de su lámina y la bajada |
| Cuerpo | 14 / 400 o 600 / `--panel-alto` 20 | título de apartado, el hecho y la lista del análisis, las migas |
| Fila | 13 / 400 en tinta-media o 600 en tinta / 20 | celdas, rótulo del nivel, notas, métricas, ficha de la sesión, «N de M», vacíos, botón de texto |
| Nota | 12 / 400 en tinta-media / 20 | horas, cuentas, encabezados del registro y etiquetas (estos dos en 600) |
| Rótulo de columna | 11 / 600 / mayúsculas con `--track-rotulo` | solo los encabezados de la tabla de la lista (los rótulos de los filtros van en nota, 12 / 600, minúscula inicial) |

**Excepción: el pie.** El pie es el de la landing y el panel lo comparte entero (`Pie.tsx`), así que conserva sus mayúsculas: los títulos de columna («El proyecto») y los rótulos («Autor 1», «Se registra solo») van en mayúsculas con `--track-rotulo`. No hay una variante del panel: cuando el pie estuvo escrito dos veces, ya se había despegado. Sus tintas siguen un solo criterio: blanco solo para el nombre del sistema; `--tinta-clara-media` para los títulos de columna y todo lo que se lee (nombres, frases, enlaces, la dirección); `--tinta-clara-suave` (4,72:1 sobre la pizarra) para los rótulos y la bajada. Cada renglón, en un múltiplo de 5: 25 para los enlaces, 20 para los renglones chicos y los títulos, 15 para los rótulos.

El título de la vista le saca siempre 4 px a la cifra, a cualquier ancho. Los renglones de esos dos roles van en rem, como su letra (35 y 30 px con la letra predeterminada): si la persona agranda la letra del navegador, el renglón crece con ella y un título de dos renglones no se pisa. `.panel` declara la letra y el renglón de base (14/20): nada dentro del panel hereda los 19/30 de la landing.

### Ritmo

- Del encabezado al primer bloque: 32 px. En el detalle, la ficha de la sesión es parte del encabezado: va a `--e2` del nombre, y el análisis es la primera lámina.
- Entre láminas: `--e6` (24 px), en la lista y en el detalle.
- Del título de una lámina a su contenido: `--e4` (16 px). Del título de un apartado a su contenido: `--e3` (12 px); entre apartados, 32 px.
- Relleno de lámina: `--e5`/`--e6` en escritorio; a los costados nunca menos de `--e4`. Margen de página en el teléfono: `--e4`.
- Lo anidado nunca lleva más relleno que su contenedor.
- El pie de una tabla («Ver más sesiones», «Mostrar 50 más»): `--e6` de aire y sin línea.
- El texto detrás de una marca vertical arranca a marca + `--e3`.

### Superficies

Un rol, un radio. El peso de una lámina lo dan la sombra y el fondo, nunca el radio.

| Rol | Fondo | Borde | Sombra | Radio |
|---|---|---|---|---|
| Página del panel | `--sup-3` (la landing sigue en `--sup-1`/`--sup-2`) | — | — | — |
| Lámina (control, grupos, fichas de examen, espera) | `--sup-1` | `--anillo` | `--elev-2` | `--radio-lamina` 16 |
| Lámina de lectura | `--sup-1` | `--anillo` | `--elev-1` | 16 |
| Lámina de apoyo | `--sup-2` | `--anillo` | — | 16 |
| Ficha de la sesión | ninguno: es un renglón de la cabecera, debajo del nombre y al ras de él | — | — | — |
| Tarjeta (de nivel, de estado, de alerta) | tinte al 8 % o `--sup-2` | `--anillo`, más `--marca-tarjeta` si hay nivel | `--elev-1` al pasar el mouse | 12 |
| Aviso y vacío de página | `--nivel-1-fondo`, o `--sup-1` en el vacío y en el aviso de captura del detalle | 1 px adentro (`--anillo` en los dos de `--sup-1`) | — | 12; 16 en el aviso de captura, que ocupa una fila de la pila de láminas |
| Control (selector, búsqueda, `.boton-secundario`) | `--sup-1` | 1 px adentro en `--borde-control` (3,5:1) | — | `--radio-chip` 6 |
| Etiqueta de estado | `--sup-3`; `--sup-1` en la ficha de la sesión, que va sobre la página | 1 px adentro en `--sup-4`, más un borde transparente | — | 6 |
| Paso de la escalera | `--sup-2` | 1 px adentro en `--sup-4` | — | 6 |
| Renglón con marca | transparente, o `--sup-3` si está destacado | `--marca-renglon` | — | 0 |
| Métrica | transparente | guía de 2 px | — | 0 |
| Botón de texto | transparente; `--sup-3` al pasar el mouse | — | — | 6 |

`--radio-panel` (24 px) queda solo para la landing; ninguna pieza del panel lo usa ni deriva su radio de él.

### Componentes únicos

- **Control de 40 px:** la misma piel en los selectores, la búsqueda y `.boton-secundario`. El texto de los cuatro filtros arranca a `--e2` del borde: los selectores van sin la apariencia del navegador y su flecha es el `CaretDown` de 16 px del sistema de íconos.
- **Etiqueta de estado:** una sola receta, la de `.detalle__estado`. «Entregó» en la lista es la misma etiqueta.
- **Vacío dentro de una lámina:** un renglón de 13/20 en tinta-media, sin caja.
- **Foco:** un solo anillo, `--anillo-foco`. Ninguna pieza lleva un contorno celeste propio; las filas del registro conservan el suyo, que marca la fila entera.
- **Íconos de fila:** 16 px, trazo regular.
- **Columna de la hora:** `--columna-hora` (96 px), compartida por el registro y «Momentos para revisar».

### Vetos

- No se sube el tinte del 8 % de las tarjetas ni el del 14 % del medidor.
- Nada de `--tinta-suave` sobre `--sup-4`. Sobre la página (`--sup-3`) da 4,51:1: el mínimo justo, así que lo que va directo sobre la página prefiere `--tinta-media` (7,34:1).
- Sin texto sobre los tonos del nivel.
- No se le quita relleno vertical al botón de texto ni al desplegable.
- Nada por debajo de 11 px.
- Todo contorno hecho con sombra lleva su regla de colores forzados.
- Sin modo oscuro parcial.
- El relleno lateral de una lámina no baja de `--e4`.

---

## Refinamiento de agosto: de landing a documento

Tras relevar galerías de referencia, portales universitarios y sistemas de diseño
institucionales, se aplicaron los siguientes cambios. El diagnóstico de partida fue que la
página estaba bien hecha dentro del género equivocado: su unidad de sentido era el
desplazamiento, cuando debía ser el documento.

**Cuerpo a 19 píxeles, no 16.** Es la decisión de GOV.UK y se nota: el mismo texto se lee
notoriamente más institucional. Las interlíneas van en múltiplos de cinco para que haya un solo
ritmo vertical en toda la página.

**Escala tipográfica fluida declarada por paso**, no por píxel ni por puntos de corte. Los
tamaños se interpolan entre dos extremos, así el resultado no se rompe en la pantalla de una
notebook durante una defensa.

**Tracking escalonado por tamaño.** Los títulos grandes llevan tracking negativo, el cuerpo
nunca. Es lo que separa una tipografía puesta de una compuesta.

**La escalera de superficies.** Cinco escalones derivados del mismo azul institucional. Las
secciones alternan entre ellos, y la banda oscura dejó de ser un elemento aparte para pasar a
ser el extremo de esa escalera. Es lo que separa las secciones sin una sola línea.

**Guías verticales.** La prohibición es de líneas horizontales, así que las verticales quedan
disponibles: separan columnas y dan armazón de grilla. Es el mismo criterio del sistema Geist.

**Elevación en capas con una sola fuente de luz.** Tres niveles, cada uno apilando varias
sombras con desplazamiento horizontal cero y opacidad baja, tintadas hacia el azul y nunca
hacia el negro. Las capturas llevan además un anillo interior semitransparente en lugar de un
borde gris sólido, porque el anillo se adapta al fondo sobre el que esté.

**Cabecera de dos filas que se contrae.** La institucional arriba, la de servicio abajo con la
navegación y el acceso. El acceso vive ahí y está disponible siempre, en vez de ser la
recompensa de llegar al final.

**Estado de sección activa.** La navegación marca cuál se está mirando. Es lo que distingue una
barra de navegación real de un puñado de enlaces, y necesita `scroll-margin-top` en cada
destino para que el título no quede tapado al saltar.

**Pie-directorio de cuatro columnas.** Ninguno de los portales relevados cierra repitiendo el
botón del encabezado: cierran con un directorio. Incluye los responsables reales del proyecto,
los datos de la institución y la fecha de última actualización, que es la señal más barata de que
hay alguien detrás.

**Epígrafes de procedencia.** Cada captura dice qué es, de dónde salió y con qué versión. Es lo
que convierte una ilustración en un documento.

**Presupuesto de movimiento corto y explícito.** Ciento cuarenta milisegundos para cambios de
estado, doscientos veinte para entradas, nada por encima de trescientos. Las transiciones
enumeran sus propiedades y nunca usan el atajo que las abarca todas.

**Desplazamiento suave solo para quien no pidió movimiento reducido.** Un desplazamiento
animado largo puede provocar mareo real a personas con trastorno vestibular. En un sistema cuyo
argumento es el respeto, esto no es opcional.

**Anillo de foco de dos capas**, con la capa interior del color de la superficie para que se
recorte contra cualquier fondo, incluido el oscuro.

---

## Lista de control de accesibilidad

Lo que el panel tiene que cumplir en cada pantalla. Si un cambio rompe alguna, se corrige antes de entrar.

- **R1.** Anillo `:focus-visible` de dos capas, que ningún `box-shadow` pisa.
- **R2.** `outline: 2px solid transparent`, nunca `none`.
- **R3.** El orden de Tab sigue al de lectura, sin `tabindex` positivos.
- **R4.** Nada enfocado queda debajo de la barra fija.
- **R5.** Las regiones vivas hablan solo por una acción del docente o por una novedad real.
- **R6.** Un anuncio repetido se relee, con `<span key>`.
- **R7.** Cada `status` lleva solo su frase.
- **R8.** Un h1, h2 por sección y h3 dentro, sin saltos.
- **R9.** A 390 px no hay desplazamiento lateral, y los niveles van en un renglón.
- **R10.** En colores forzados se ven el foco, el medidor, la tarjeta elegida y los bordes de los controles, también los de «Salir», «Todos mis cursos» y la barra; las migas van en `LinkText` y subrayadas.
- **R11.** El nivel nunca va solo por color: palabra, número y medidor.
- **R12.** Contraste de 4,5:1 en la tinta y de 3:1 en los bordes y en el segmento lleno contra el vacío, sobre el fondo real.
- **R13.** Objetivos de 24×24 como mínimo; con puntero grueso, los controles chicos miden 44 px de alto.
- **R14.** `aria-pressed` en las tarjetas, y «Quitar filtros» visible con un filtro activo.
- **R15.** `prefers-reduced-motion` sin transiciones.

R1, R4, R9, R10 y R13 solo se pueden comprobar en un navegador: las verifica `npm run test:navegador` (`pruebas-navegador/a11y.spec.ts` y, para los 44 px, `areas-de-toque.spec.ts`; Chromium a 390 y 1280 px, con el backend simulado), que también corre en la CI.
