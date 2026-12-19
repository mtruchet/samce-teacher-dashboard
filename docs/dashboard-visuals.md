# El panel, visualmente

La landing y el panel son el mismo sistema corriendo en dos escalas. Este
documento existe porque el sistema visual estaba repartido entre los
comentarios de una docena de hojas de estilo, y por eso `Panel.tsx` llegó a
usar dos clases que no existían en ninguna parte —`.contenido` y
`.identificador`— y a fallar en silencio.

## Dos escalas del mismo sistema

**Set expresivo**, la página pública. Cuerpo de 19px, escala tipográfica fluida
(`--paso-*`), aire entre secciones de 72 a 128px.

**Set productivo**, el panel. Cuerpo de 14px, escala fija (`--panel-*`), aire
entre bloques de 32px y filas de 40px.

Un docente entra al panel muchas veces por cuatrimestre a hacer siempre lo
mismo, durante hora y media, con una comisión entera rindiendo. Cuarenta filas a
la altura de la landing miden el doble de una pantalla.

### Lo que no cambia

IBM Plex Sans, que es la única familia del sistema, con los mismos tres pesos.
Los datos que se comparan en columna se alinean con sus cifras tabulares
(`.cifra`), sin necesidad de una segunda tipografía. El celeste `#008cb2` con su rol
único: acción y estado activo, nunca decoración ni texto de cuerpo. En todo el
panel aparece **una sola vez**, en la marca viva del pulso. La pizarra. La
escalera de superficies. Las sombras. La prohibición de líneas horizontales de
separación. La ausencia de semáforo.

### Lo que sí cambia

La escala tipográfica, el ancho de página (1080 px como máximo, `--ancho-panel`)
y el aire vertical.

## Los datos son del backend

El panel no inventa nada. Pide `GET /monitored-quizzes/{id}/sessions` cada cinco
segundos y muestra lo que el backend registró: cuando un alumno inicia el intento en el aula virtual,
el complemento avisa y la sesión aparece sola. Mientras el docente lee el detalle
de una sesión cerrada que ya no se consulta (cerrada hace rato y sin aviso
pendiente), la lista de atrás se pide cada 30 segundos; al volver a la lista se
pide en el momento y se retoma la de cinco.

En la ruta va la evaluación. Los cursos autorizados salen del JWT de sesión, así
que un docente no puede pedir las sesiones de un curso ajeno cambiando un número.

Ese mismo pedido es la prueba de vida del canal. Si el backend deja de
responder, el estado lo dice en lugar de seguir mostrando datos viejos como si
fueran de ahora. El pulso cuenta los segundos hasta la próxima actualización y,
si el plazo pasa sin respuesta, dice «En vivo, actualizando…». Para los lectores
de pantalla tiene su propia región viva, «Estado de la pantalla», que anuncia
una sola vez el corte («No se pudo actualizar esta pantalla. Se sigue
intentando.») y una sola vez la vuelta («La pantalla se volvió a actualizar.»).
La cuenta regresiva no se anuncia.

Si un dato que el panel no esperaba hace fallar el dibujo, la pantalla no queda
en blanco: dice «No se pudo mostrar esta pantalla. Recargá la página.»
(`LimiteDeError`).

## La columna «Análisis»

Desde el Sprint 4 la lista tiene una columna «Análisis», después del alumno. Dice
lo que el docente ve del análisis de cada sesión, y nunca el índice de
integridad, ni en el texto, ni en un `title`, ni en un atributo.

- **Con alertas:** el nivel de riesgo de la sesión, que es el más alto entre los
  de sus alertas («Riesgo alto», «Riesgo medio» o «Riesgo bajo»), con el medidor
  de tres segmentos del detalle, y debajo cuántas alertas tiene y de dónde
  salieron («2 alertas: en toda la sesión y en un momento de la sesión»). Si el
  último cálculo no se pudo hacer, un renglón aparte lo dice, sin ocultar el
  nivel.
- **Sin alertas:** el estado del último análisis, en tinta media y sin medidor:
  «Sin alertas», «Sin analizar», «No se pudo analizar» o «Análisis no
  disponible». Una sesión sin alertas no tiene nivel y nunca se muestra como
  «Riesgo bajo». Toda sesión recién abierta pasa unos dos minutos por «No se pudo
  analizar», hasta su segundo análisis.
- **Un nivel o un estado que el panel no conoce** (un backend más nuevo) se
  muestra como «Análisis no disponible», sin medidor ni tono. Un origen de alerta
  desconocido se saltea: la cuenta dice «1 alerta», sin los dos puntos.

Debajo del nombre, la fila lleva la marca de captura si la captura quedó
incompleta: «Captura incompleta», la misma para todos los estados (`none`,
`js_disabled`, `no_start`, `gap` —un silencio a mitad de la sesión—, `partial`
—la de eventos perdidos— o un estado que el panel no conoce). La marca no dice cuántos
eventos se perdieron ni lleva `title`: el texto completo está en el aviso del
detalle. «Sin entregar» marca el intento que venció o se dejó sin entregar; su
duración no se muestra, porque su cierre no es cuando el alumno dejó de rendir.

El botón «Ver» de cada fila se nombra con el alumno y las marcas visibles de la
fila, en el orden en que se ven («Ver la sesión de Ana Gómez, intento 12 de 12,
sin entregar»), sin nada del análisis, que tiene su columna. Va en la columna
«Detalle». Con el mouse, toda la fila abre la sesión: el clic no hace nada si
salió del botón o si hay texto seleccionado. La fila no suma un control (sin
`tabindex`, `role` ni teclado): «Ver» sigue siendo el único para el teclado y
el lector de pantalla.

En el diseño angosto (760 px o menos) no hay rótulos de columna, así que cada
dato lleva el suyo, solo a la vista: «Empezó», «Duró» o «Lleva», y «sin
duración» en lugar del «—» de un intento sin entregar.

La marca no depende solo del color: el rótulo escrito, el medidor con segmentos
llenos (forma, no tono) y un borde a la izquierda de la celda. En escala de
grises se distingue igual. El medidor es decorativo y va oculto para los
lectores de pantalla, porque el rótulo ya lo dice. Pinta con los tonos de las
alertas del detalle (`--alerta-tono-*`), nunca con los `--nivel-*`.

Una alerta nueva se anuncia a los lectores de pantalla con una frase corta («Nueva
alerta en la sesión de Ana Gómez: riesgo medio.»), en una región que solo
contiene esa frase, así no se relee la lista. Una sesión que entra a la lista por
«Ver más sesiones» no se anuncia.

Arriba de la lista va el resumen de la evaluación (HU03_T03), dentro de la
lámina de control que se describe más abajo.

## El orden de la lista

**El orden predeterminado nunca es por riesgo ni por índice.** Una lista ordenada
por índice es un ranking, y el primer puesto de ese ranking es una acusación, con
los colores que sea. El orden lo decide el backend: en curso primero, y dentro de
cada grupo de la más reciente a la más antigua. Dice qué mirar primero, no quién
está peor. El docente puede pedir que se agrupe por nivel; a igual nivel decide la
hora de inicio.

## El resumen de la evaluación

Arriba de la lista de sesiones de un examen hay una sola lámina, la de control
(`.lamina.control`), con tres renglones separados por aire y sin líneas: el
resumen, la barra de filtros y el renglón del resultado, que está siempre
(vacío sin filtro).

El resumen son siete tarjetas con recuentos sobre **toda** la evaluación (hasta
1000 sesiones), no sobre la página ni el filtro, siempre en este orden: Riesgo
alto, Riesgo medio, Riesgo bajo, Sin alertas, Sin analizar, No se pudo analizar y
Análisis no disponible. Suman el total.

- **Son recuentos:** sin nombres, sin índice y sin promedios, en un orden fijo que
  no depende de los números. Contar y agrupar sí, elegir y comparar no.
- **Dos renglones de sentido:** las tres de nivel llevan la marca de nivel (borde
  de tarjeta, fondo al 8 % del tono y `RotuloNivel`); las cuatro de estado van en
  un renglón más liviano, en `--sup-2` con `--anillo`, sin marca ni tono. En
  escritorio los tres niveles ocupan todo el ancho en tres columnas y los cuatro
  estados van debajo, en un renglón de cuatro. Debajo de 760 px los tres niveles
  siguen en un renglón y los cuatro estados pasan a dos por dos.
- **Cada tarjeta es un filtro:** queda marcada (`aria-pressed`) mientras su
  filtro está en la dirección. Tocar una sin marcar deja solo su filtro y conserva
  el orden, así «N de M sesiones» coincide con el número de la tarjeta. Tocar la
  marcada borra solo su filtro.
- **Tonos:** los de las alertas (`--alerta-tono-*`), como en la lista y el
  detalle, con el número, el rótulo y el medidor al lado, para que no dependan
  solo del color. El tono lo pone `data-nivel` desde `src/styles/nivel.css`, el
  único lugar que asigna `--tono`.
- **No es una región viva:** los números cambian en silencio en cada
  actualización. Lo que se anuncia al elegir una tarjeta es «N de M sesiones».
- **No hay tarjetas de en curso ni de finalizadas:** ese número ya está en la
  cabecera de cada grupo, y repetirlo arriba sería el mismo dato en dos lugares.

## Los filtros de la lista

Debajo del resumen, en la misma lámina, una barra con cuatro controles: «Nivel de
riesgo» (Todos, Riesgo alto, Riesgo medio, Riesgo bajo), «Estado» (en curso o
finalizadas), «Buscar alumno» por nombre o apellido y «Ordenar por» (Hora de
inicio, el predeterminado, o Nivel de riesgo). La barra no tiene lámina propia.

- **El selector y la tarjeta son dos caminos al mismo filtro:** dicen lo mismo
  («Riesgo alto») y se reflejan entre sí.
- **Nivel y análisis se excluyen:** elegir un nivel en el selector borra el
  filtro de estado del análisis, y elegir una tarjeta de estado deja el selector
  en «Todos». Nunca se piden los dos juntos.
- **Todo vive en la dirección de la página** (`filtrosDeLaDireccion.ts`): la
  elección sobrevive a la actualización automática, al botón Atrás y a la vuelta
  por las migas. Otra evaluación abre sin filtros. La búsqueda espera a que el
  docente deje de escribir. El enlace reproduce la vista dentro de la misma
  pestaña o en una abierta desde el panel, no en otra pestaña cualquiera ni en
  otro navegador: la sesión del docente vive en `sessionStorage`, que es de cada
  pestaña.
- **El renglón de resultado** está siempre: sin filtro queda vacío, y así la
  lámina mide lo mismo con o sin filtro. Con un filtro dice «N de M sesiones» (N,
  las que cumplen el filtro; M, el total de la evaluación) y, al lado, el único
  «Quitar filtros», que borra los filtros, conserva el orden y deja el foco en el
  selector de nivel. La cifra se anuncia una vez por vista y solo cuando el
  docente filtra: abrir un enlace que ya trae un filtro, Atrás o el refresco no
  anuncian nada. Si el canal está sin conexión y la vista pedida no llegó, el
  renglón dice «Todavía no se pudo traer esta búsqueda. Abajo se ve la anterior.»
  en lugar de la cifra, sin anunciarlo (el corte ya lo anuncia el pulso).
- **Los grupos no dependen del filtro:** «En curso» se dibuja siempre y
  «Finalizadas» si el examen tiene alguna. El que queda sin filas lo dice adentro:
  «No hay sesiones en curso.», «Ninguna sesión en curso coincide con el filtro.»
  o «Ninguna sesión finalizada coincide con el filtro.» (si todavía faltan
  páginas, «Se ven con «Ver más sesiones».»). Con un filtro, cada
  grupo cuenta sus filas solo cuando están cargadas todas las coincidencias; si
  no, la cabecera va sin cifra y la única es «N de M sesiones».
- **La búsqueda** junta los espacios seguidos y los tabuladores en uno solo y
  quita los de los bordes: «Sofía  Herrera» encuentra a «Sofía Herrera».
- **Una sesión de la dirección que no es de la evaluación** (de otro examen,
  inexistente o escrita a mano) se saca de la dirección, y sobre la lista se lee
  «Esa sesión no es de esta evaluación o ya no está disponible.». El aviso se va
  con la próxima navegación y no vuelve con la actualización automática.

Todo se resuelve en el backend sobre toda la evaluación. Con una sesión abierta en
el detalle, la lista se pide sin filtrar, para que el detalle no se quede con una
copia vieja.

## El detalle de la sesión

Tres láminas, una debajo de la otra: «Análisis de la sesión», la que manda,
«Integridad de los registros» y «Registro de eventos», en segundo plano. Cada dato se lee completo en un solo
lugar.

- **El veredicto** es la frase de arriba («Hay 2 alertas para revisar.») y el
  único lugar que dice que no hay alertas, que la sesión no se pudo analizar o que
  el análisis no está disponible. Ningún apartado de abajo lo repite. Con una
  sola alerta dice «Hay una alerta para revisar.». Sin alertas, la bajada dice
  «Se analizó todo el examen.», o «Se analizó lo que se registró hasta que el
  intento quedó sin entregar.» en un intento sin entregar.
- **El aviso de captura**, si la captura quedó incompleta, va antes del análisis
  y dice qué pasó y qué no quedó registrado, sin sugerir qué hacer. Con eventos
  perdidos: «Se perdió parte del registro de esta sesión. Puede deberse a una
  falla técnica.», sin decir cuántos. Con un estado que el panel no conoce: «Puede
  que parte de esta sesión no haya quedado registrada, por ejemplo por una falla
  técnica.».
- **Una tarjeta por alerta vigente**, con `RotuloNivel` y el origen al lado, y la
  explicación del motor. Es el único lugar donde se lee completa la explicación
  vigente. La muestra de la portada (`MuestraAlerta`) dibuja sus alertas de
  ejemplo con esta misma tarjeta: si el panel cambia, la portada cambia con él.
- **«Cómo cambió el riesgo»** es una escalera de pastillas, de izquierda a
  derecha: el primer paso dice desde el inicio («Desde el inicio: sin alertas») y
  cada paso siguiente es una subida del nivel de la sesión, con «Análisis de las
  HH:MM» arriba y el rótulo del nivel debajo; si el análisis es de otro día que
  el comienzo de la sesión, dice «Análisis del 4/11 a las 00:53» (lo mismo en el
  historial). En una sesión anterior al historial, el primer paso dice «Desde el
  inicio: el recorrido anterior no quedó guardado». Debajo de 480 px pasa a una
  columna. Es el único lugar que dice cómo cambió el nivel de la sesión.
- **«Historial de alertas»**: cada aparición o subida de nivel de cada alerta,
  con la hora del análisis en su renglón, el rótulo con el origen y la
  explicación. Si la explicación es idéntica a la vigente, va plegada detrás de
  «Ver la explicación». Si la última entrada de un origen tiene el mismo nivel que
  la alerta vigente y otra explicación, lleva el aviso «Un análisis posterior
  reemplazó esta explicación por otra, sin cambiar el nivel de riesgo.» y queda
  abierta. En una sesión anterior al historial, una nota dice «Esta sesión es
  anterior al historial: de cada alerta quedó solo su último análisis.».
- **«Métricas de la sesión»**: seis, como rótulo y valor, sin cajas, solo con la
  sesión analizada y finalizada. Con la sesión abierta y analizada, una línea
  dice que se muestran al terminar. Si la sesión no se pudo analizar o no se
  analizó, abierta o terminada, el apartado no se dibuja, porque el veredicto ya
  lo dice. Nunca muestran un valor
  esperado ni una comparación.
- **«Integridad de los registros»** (HU09) dice si los registros de la sesión
  siguen siendo los que se sellaron en la Blockchain Federal Argentina. Tiene la
  forma del veredicto, con el botón «Verificar» al costado y, debajo, cómo
  comprobarlo sin SAMCE: el comprobante, la página de la red y la huella.
  - **Solo «Alterado» dice que algo cambió**, y habla de los datos guardados, no
    del alumno. Lleva la pizarra de la marca y un eslabón cortado: nunca el color
    ni la marca de un nivel de riesgo. «Íntegro» lleva el verde de «sin alertas».
    Los demás estados son neutros.
  - «No se pudo consultar la red» aclara que no quiere decir que algo haya
    cambiado, y el botón pasa a «Reintentar». La fecha va como «Último intento»,
    porque no se verificó nada.
  - Sin sello («Todavía sin sellar», con desde cuándo se sella) o con el sello en
    curso no hay botón. La pantalla vuelve a mirar cada minuto hasta que se sella.
    Si la sesión terminó y el backend no dice desde cuándo, no insiste: no hay
    ningún sello que esperar.
  - Mientras el estado no llega dice «Cargando el estado del sello…». «No se pudo
    traer» queda para cuando el pedido falló.
  - Al entrar muestra la última verificación. Si nunca se verificó no hay ninguna
    fecha: la del sello la dice la red, y recién se sabe al verificar. Con el
    relevo, el backend no le muestra a nadie una verificación guardada, porque la
    trajo el navegador de quien la pidió (AU77). El panel le recuerda a cada
    docente, en su navegador, la última que hizo él de esa sesión, y lo aclara:
    «Lo verificaste vos el … a las …, desde este navegador» (AU81,
    `verificacionPropia.ts`). Los demás docentes ven la sesión sin verificar.
  - El resultado de apretar el botón se anuncia a los lectores de pantalla. El
    código de la razón nunca se muestra, y tampoco se ofrece el documento sellado:
    lo entrega quien audita.
  - Con el backend alojado fuera de Argentina, el panel abierto le lleva los
    pedidos a la red de sellado, que solo contesta desde el país
    (`services/relevo.ts`). No se ve ni se avisa: trabaja mientras el docente usa
    el panel.
- **«Momentos para revisar»** va dentro de la lámina del registro, arriba de la
  tabla, como su índice: cada pegado y cada salida de la ventana o de la pantalla
  completa, de lo más viejo a lo más nuevo, con el mismo ícono y el mismo nombre
  que su fila, y «Ver en el registro» para ir a ella. Sin eventos no se dibuja.
  Si no hubo momentos, lo dice con las palabras de las métricas y según cuánto
  se sabe: «No pegó texto, no estuvo en otra ventana ni en otra pestaña…» con
  la sesión terminada, «Hasta ahora no pegó texto…» con la sesión abierta, y
  «En lo que quedó registrado, no pegó texto…» con el registro incompleto.
- **La hora de cada fila es la de llegada al servidor** (`received_at`). La del
  reloj del alumno (`occurred_at`) queda en el `title` de esa hora como un dato
  de apoyo solo para quien pasa el mouse: no es confiable (el reloj del equipo
  puede estar corrido) y no se lee con el teclado ni con un lector de pantalla,
  así que nada de lo que el docente necesita puede depender de ella. La marca
  de captura de la lista no lleva `title`: su texto completo está en el detalle.
- **La cabecera del registro** dice cuántos eventos hay y cuándo llegaron: «217
  eventos, de 09:11 a 09:27», o «40 eventos, llegaron a las 03:50» si todos caen
  en el mismo minuto («llegó», con uno solo). Habla de la llegada porque esa es
  la hora que muestra.
- **Si el registro no se pudo traer** y no hay ninguna fila, el aviso dice «No se
  pudo traer el registro de eventos.» y, según el caso, «Se sigue intentando.» o
  «Volvé a entrar a la sesión para pedirlo de nuevo.». Con filas en pantalla,
  dice que lo que se ve es lo último que llegó.
- **Las duraciones en palabras** («un minuto y 16 segundos», «una hora») salen
  de un solo formateador, el mismo en el registro y en las métricas
  (`duracionEnPalabras`). La forma corta de la lista («45 min», «2 h 5 min») es
  `duracionCompacta`.

## El historial

«Historial», en la barra, abre `/panel/historial` (HU07): las sesiones finalizadas de todas las evaluaciones del
docente, de la que cerró último a la más vieja. Entrando por el enlace general reúne todos sus cursos; desde un
curso, ese solo.

- **Cada fila** dice el alumno, el estado («Entregó» o «Sin entregar»), la evaluación y el curso, el análisis con la
  misma marca de la lista, cuándo empezó y cuándo terminó, y la captura incompleta si la hubo. No lleva «intento N de
  M», que se cuenta dentro de una evaluación y se ve al abrirla, ni el índice de integridad. El cierre de un intento
  sin entregar es cuando el aula virtual procesó el abandono, no cuando el alumno dejó de rendir.
- **Los controles** son «Desde», «Hasta», «Buscar alumno» y, con varios cursos, «Curso». Sin tocarlos muestra los
  últimos 90 días, por el día de cierre en la hora de Argentina, que es la de todas las fechas del panel y la de lo
  exportado, esté donde esté el navegador. Viven en la dirección (`desde`, `hasta`, `q`,
  `curso`, en `controlesDelHistorial.ts`) y lo predeterminado no se escribe. Una fecha que no existe o un curso ajeno
  en la dirección se ignoran.
- **Abrir una fila** lleva al detalle de siempre, en su evaluación, y las migas empiezan por «Historial». Al volver,
  por ahí o con Atrás, están el mismo rango, la misma búsqueda, el mismo curso, las mismas filas cargadas, la misma
  altura de la página y el foco en la fila de la que se salió. Lo que no va en la dirección viaja en el estado de la
  entrada del navegador (`vueltaAlHistorial.ts`).
- **No se actualiza sola:** son sesiones terminadas. Pide al entrar y al cambiar un control; la búsqueda espera a que
  el docente deje de escribir. Mientras llega la respuesta, la lista anterior se ve atenuada y la cifra no se muestra.
- **Lo que dice:** «N de M sesiones»; «Ninguna sesión finalizada coincide. Probá con otras fechas o con otra
  búsqueda.»; con las fechas al revés, «La fecha «Desde» es posterior a «Hasta». Cambiá una de las dos.»; y, si el
  rango pasa el tope del backend, «El rango tiene más de 1000 sesiones. Solo se consideran las 1000 más recientes.
  Acotá las fechas para incluir las anteriores.», con búsqueda o sin ella, porque busca dentro de esas 1000. Si no
  pudo traerlo, «No se pudo traer el historial.» con «Reintentar».
- **Un límite conocido:** el detalle se abre por el camino de la evaluación. Si la evaluación no está entre las 200 más
  recientes de los cursos del docente, la sesión aparece en el historial pero no se puede abrir: el panel muestra las
  evaluaciones del curso, sin aviso. Si la evaluación está pero la sesión no está entre las 1000 de su lista, el panel
  muestra esa lista con el aviso de que la sesión no está disponible.

## Exportar

«Exportar N sesiones», en la lámina de control de la lista y en la del historial, y «Exportar esta sesión», en la ficha
del detalle (HU08). Los tres abren el mismo diálogo (`DialogoExportar`).

- **Exporta lo que dicen los controles, entero:** las sesiones que cumplen los filtros y la búsqueda, también las que
  no se ven por «Ver más». N es el total de esa vista. Mientras la lista no es la de los controles, o sin ninguna
  sesión, el botón queda deshabilitado.
- **Una sola elección, el formato:** CSV, marcado, o PDF. La próxima vez vuelve a CSV. El diálogo dice qué lleva el
  archivo y, si hay más de 1000 sesiones, que sale solo de las más recientes: un filtro busca dentro de esas.
- **El archivo lo arma el backend**, con su nombre. El panel lo trae con el ingreso en la cabecera y se lo da al
  navegador (`descarga.ts`). Cerrar el diálogo mientras se prepara cancela el pedido.
- Es un `<dialog>` modal: el foco entra en el formato, no sale del diálogo, y al cerrarse (también con Escape) vuelve al
  botón.

## La institución y la página pública

- **La barra y el pie muestran la institución que configuró el campus** en el complemento (TT_S5_05): su logo, o su
  nombre si no hay logo o si no carga (hasta los 620 px de ancho ese nombre no entra en la barra y queda solo en el pie), y
  en el pie su nombre, su sitio y su contacto. Llega en el ingreso y se guarda con
  la sesión. Sin institución, la barra empieza en «SAMCE» y la columna del pie no está. Ningún dato de una institución
  está fijo en el panel; de la UTN queda solo el crédito de autoría. El logo se pide al campus, así que va sobre la
  pizarra de la barra: conviene uno claro y con fondo transparente.
- **La página pública es la del producto.** El selector «Universidades» / «Organizaciones y empresas» cambia las palabras
  y los ejemplos (`src/pages/vocabularioLanding.ts`) y queda en la dirección, `?para=organizaciones`. También
  cambian el título de la pestaña y, en la barra de la alerta de muestra, los nombres de la evaluación y de la materia.
  Las explicaciones de esa alerta son las del panel, que dice «examen» para todos, así que no cambian. El vocabulario
  del panel tampoco.

## Las piezas del panel

Una sola forma para cada cosa. Las clases viven en `src/styles/base.css`, el tono
en `src/styles/nivel.css` y los tokens en `src/styles/tokens.css`; `RotuloNivel` y
`ExplicacionDelMotor` son componentes.

**Tres láminas, y ninguna más.**

- `.lamina`: la principal, en `--sup-1` con `--anillo`, `--elev-2` y
  `--radio-lamina`, el mismo radio de las otras dos. La usan la lámina de control de la evaluación y cada grupo de
  sesiones.
- `.lamina--lectura`: la que manda en el detalle, con `--radio-lamina` y
  `--elev-1`. Es «Análisis de la sesión».
- `.lamina--apoyo`: el segundo plano, en `--sup-2` con `--anillo` y sin
  elevación. Es el registro de eventos, con «Momentos para revisar» adentro.

Adentro de una lámina no hay más cajas: las métricas son renglones y los momentos
son un apartado.

**La marca de nivel.** `[data-nivel]` asigna `--tono` en `nivel.css`, y todo lo
que dice un nivel pinta con ese tono. La marca es un borde a la izquierda, con
dos anchos: `--marca-renglon` (3 px, la clase `.marca-nivel`) en la celda de la
lista y en los renglones del historial, y `--marca-tarjeta` (4 px) en las
tarjetas de alerta y del resumen. La fila destacada del registro usa el ancho de
renglón en `--tinta-media`, porque un evento no tiene nivel. `RotuloNivel`
es el único rótulo de nivel: el medidor, «Riesgo alto» en `--tinta` y, si hace
falta, una línea vertical y el origen. Las sesiones y las tarjetas sin nivel no
llevan marca ni fondo teñido.

**Los apartados.** `.apartado` agrupa lo que va dentro de una lámina, y
`.apartado__titulo` es su h3: 14 px, 600, en minúscula inicial, como una frase.
`.apartado__nota` es la línea suelta que acompaña.

**La escala de títulos.** `.lamina__titulo` (17 px, 600), `.apartado__titulo` (14
px, 600) y, adentro de una alerta, el rótulo de la lista que escribe el motor
(«Lo que más se notó», 13 px).

**La explicación del motor.** `ExplicacionDelMotor` es la única forma de mostrar
un texto del motor: el hecho en negrita, las notas con el ícono de información,
el rótulo de la lista y sus viñetas. Tiene dos variantes, `tarjeta` y `historial`, que
es un paso de letra más chica con la misma estructura.

**El botón de texto.** `.boton-texto` (13 px, 600, subrayado en
`--tinta-tenue`, fondo `--sup-3` al pasar) es «Ver», «Ver en el registro» y
«Quitar filtros». No pisa el anillo de foco.

**El botón secundario.** `.boton-secundario` (13 px, 500, 40 px de alto, borde
fino `--borde-control`, como los selectores) es la única forma de traer más:
«Ver más sesiones» en la lista y «Mostrar 50 más» / «Mostrar todos» en el
registro.

**Con el dedo.** Con puntero grueso (`pointer: coarse`), los controles chicos
miden 44 px de alto como mínimo: «Quitar filtros», «Ver la explicación», «Ver en
el registro», «Todos mis cursos», «Salir», las migas y el «Ver» de la fila. Con
mouse conservan su medida.

**Con colores forzados.** «Salir», «Todos mis cursos» y la barra llevan borde,
y las migas van en `LinkText` y subrayadas, para que no se pierdan cuando el
sistema quita las sombras y los fondos.

**La escalera.** `.pasos` es la lista de pastillas de «Cómo cambió el riesgo»,
unidas por una flecha chica oculta para los lectores de pantalla.

**Las mayúsculas espaciadas** van solo en los encabezados de columna de la tabla
de la lista. Los rótulos de los controles de la barra de filtros van en
minúscula inicial, a 12 px y 600. En el detalle no se usan nunca.

**La escala del panel** es fija, con `--panel-*`: `--panel-pieza` (17 px, títulos
de lámina), `--panel-cuerpo` (14), `--panel-fila` (13), `--panel-nota` (12),
`--panel-rotulo` (11) y `--panel-cifra` (de 20 a 24 px según el ancho, el
número de las tarjetas del resumen).

**El movimiento** usa solo `--mov-estado`, `--mov-entrada` y `--curva`, que
valen 0 con movimiento reducido.

## El alumno se ve por su nombre

Desde el Sprint 2 el panel muestra el nombre del alumno, que es lo que el docente
reconoce (`nombreDeAlumno`). En la base no hay un hash: el id de Moodle y el
nombre se guardan cifrados, y el backend los descifra para el docente autorizado.
Si no hay nombre, la fila dice «Alumno» con el número del aula virtual; si no se pudo
descifrar ninguno de los dos, dice «Alumno sin identificar» y la fila aparece
igual, para que el docente sepa que le falta alguien.

## Accesibilidad, con números

Los datos del panel se leen a 8,10:1 o mejor sobre lámina blanca. `--tinta-suave`
(#6a8189) da 4,11:1, por debajo del 4,5 que pide AA para texto chico, así que
los datos usan `--tinta-media` (#3e535b). **La landing todavía usa
`--tinta-suave` en texto de 12px** y conviene revisarlo.

`--nivel-2-fondo` era `#fbeedd`, con 86,9% de luminancia contra el 85,8% de
`--nivel-1-fondo`: en escala de grises eran el mismo tono, y el nivel 2 resultaba
**más claro** que el 1, o sea que el orden estaba invertido. Se corrigió a
`#f2dcbd` (73,7%), que deja doce puntos de distancia y conserva 5,70:1 contra su
propia tinta.

## Reglas verificables

Las cinco primeras se chequean con un grep sobre las hojas del panel. La sexta y
la séptima las comprueba `src/estilos.test.ts`, junto con que nadie apague el
contorno del foco. La octava la cuidan las pruebas del detalle y de la lista.

1. Ninguna línea horizontal de separación.
2. Ningún color literal fuera de los tokens.
3. El celeste solo en acción o estado activo.
4. Ninguna transición sobre `all`: todas enumeran su propiedad.
5. Ninguna declaración de fuente propia.
6. `--tono` solo se asigna en `nivel.css`.
7. Ninguna duración literal en `transition`: solo `--mov-*` y `--curva`.
8. Cada dato completo en un solo lugar: el nivel vigente y su explicación en la
   tarjeta, cómo cambió el nivel en la escalera, las explicaciones pasadas en el
   historial, los estados sin alertas en el veredicto y el total filtrado en «N de
   M sesiones».

La lista de control de accesibilidad (R1 a R15) está en
[`visual-system.md`](visual-system.md#lista-de-control-de-accesibilidad).
