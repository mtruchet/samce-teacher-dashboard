# Manual del docente. Panel de supervisión SAMCE

Este manual explica cómo usar el panel de SAMCE durante un examen y después de él. Está escrito para el docente que toma exámenes en el aula virtual y no necesita conocimientos técnicos.

Los nombres de botones, secciones y estados se citan entre comillas «», tal como aparecen en el panel. Los avisos completos que muestra el panel se citan en cursiva.

## 1. Qué hace SAMCE y qué no

SAMCE acompaña al docente con información sobre cómo se rindió un examen en el aula virtual. Mientras el alumno rinde, el sistema registra cómo usa la página del examen, por ejemplo cuándo escribe, pega un texto o pasa a otra ventana. Cada uno de esos hechos es un evento. Un modelo de Machine Learning analiza ese registro y, cuando algo se aparta de la forma habitual de resolver un examen, muestra una alerta explicada en palabras.

Cada intento de un alumno en un examen es una sesión. En el aula virtual los exámenes son cuestionarios, y el panel también los llama evaluaciones, como en «Resumen de la evaluación».

Qué hace SAMCE.

- Registra cada intento de los cuestionarios del curso, sin que haya que activar nada por examen ni por alumno.
- Muestra en una sola pantalla quién está rindiendo, quién terminó y qué sesiones tienen alertas.
- Explica cada alerta en palabras simples, con lo que se observó y, si fue un hecho puntual, la hora y la pregunta, para que el docente sepa qué mirar.
- Sella el registro de cada sesión en la Blockchain Federal Argentina, para poder comprobar que nadie lo modificó después.
- Permite descargar los resultados en un archivo para imprimir o archivar.

Qué no hace SAMCE.

- No decide si un alumno se copió. No sanciona ni pone notas.
- No usa cámara ni micrófono, y no lee el contenido de las respuestas.
- No arma una clasificación de alumnos sospechosos. La lista sigue la hora de inicio, y solo agrupa las sesiones por nivel de riesgo si el docente lo elige.

**Las alertas son información de apoyo, nunca una sanción ni una prueba.** Una alerta dice que algo de la sesión conviene mirarlo, y por qué. Puede haber motivos legítimos detrás de cualquier señal, como una falla técnica, un corte de conexión o una forma personal de trabajar. La decisión sobre qué hacer con esa información es siempre del docente.

El alumno sabe que el examen tiene supervisión. Antes de la primera pregunta lee un aviso de monitoreo que explica qué se registra y qué no, y recién después de aceptarlo puede empezar. Durante el examen nada lo interrumpe.

## 2. Entrar al panel

Al panel se entra siempre desde el aula virtual, con la sesión que el docente ya tiene abierta en el campus. No hay un usuario ni una contraseña propios del panel.

Para entrar desde un curso.

1. Abrí el curso en el aula virtual.
2. En la barra del curso, abrí «Más».
3. Elegí «Panel de supervisión SAMCE».

![Figura 1. Acceso al Panel desde el Menú «Más» del Curso.](screenshots/01-access-from-the-course.png)

Para ver todos los cursos juntos, el bloque «Navegación» del aula virtual tiene, dentro de «Área personal», la opción «Panel SAMCE (todos mis cursos)». Abre el panel con la lista de todos los cursos del docente, sin pasar antes por ninguno.

Mientras el panel confirma el ingreso aparece *Verificando el acceso*. Si se recarga esa pantalla o se vuelve atrás, aparece *No pudimos validar el acceso*. Es lo esperable, porque el enlace de ingreso vence al minuto y se borra de la dirección apenas se abre. Alcanza con volver al aula virtual y entrar de nuevo.

### Qué cursos se ven

El panel muestra solo los cursos en los que el aula virtual habilita al docente a verlo. Esa lista la decide el campus en cada ingreso.

- Si el docente pierde el permiso en un curso, ese curso deja de aparecer la próxima vez que entre desde el aula virtual.
- Cada ingreso dura como máximo ocho horas. Al vencer, el panel muestra *Tu sesión venció* y lleva al aula virtual en 4 segundos, o antes con «Ir ahora al aula virtual».
- Un enlace del panel guardado en favoritos o copiado en una pestaña nueva no abre el panel. Muestra *Al panel se entra desde el aula virtual* y lleva al campus.

### La barra y el pie

La barra superior está en todas las pantallas del panel.

- A la izquierda, el logo o el nombre de la institución, y la marca SAMCE.
- «Todos mis cursos» vuelve a la lista de cursos. Si se entró desde un curso, pasa otra vez por el aula virtual para traer los demás.
- «Historial» abre las sesiones de exámenes anteriores (sección 6).
- A la derecha, el saludo con el nombre del docente y «Salir».

Al pie de cada pantalla están «El proyecto», «Cómo funciona», con una explicación breve, y «La institución», con su sitio y su contacto.

![Figura 2. Barra Superior con la Institución, «Todos mis cursos», «Historial» y «Salir».](screenshots/02-top-bar.png)

## 3. Seguir un examen en curso

Todas las fechas y horas del panel, los cortes de día del historial y los archivos exportados se muestran siempre en hora de Argentina (UTC-3), sin importar la zona horaria configurada en la computadora del docente.

### Elegir el curso y el examen

Si se entró por «Panel SAMCE (todos mis cursos)», la primera pantalla es «Todos mis cursos». Cada curso es una ficha que dice cuántas sesiones tiene en cada estado, por ejemplo «2 rindiendo», «22 entregadas» o «1 sin entregar», o «sin sesiones todavía» si no tuvo actividad.

Al elegir un curso aparecen sus exámenes, con el mismo recuento. Si se entró desde un curso, el panel empieza directamente en esta pantalla.

Encima del título, una línea de enlaces muestra el camino recorrido, por ejemplo «Todos mis cursos», el curso y el examen. Cada enlace vuelve a esa pantalla.

![Figura 3. Exámenes de un Curso con su Recuento de Sesiones.](screenshots/03-course-exams.png)

Si todavía nadie rindió, el panel muestra *Escuchando el aula virtual*. No hace falta preparar nada. En cuanto un alumno inicia el intento, su sesión aparece sola.

### La pantalla del examen

Las pantallas de los cursos y de los exámenes, y el detalle de una sesión mientras el alumno rinde, se actualizan solas cada 5 segundos. Arriba a la derecha, el aviso *En vivo, se actualiza en 3 s* cuenta los segundos hasta la próxima actualización. Si la conexión falla, dice *No se pudo actualizar esta pantalla. Reintentando.* y lo que se ve es lo último que llegó.

![Figura 4. Resumen de la Evaluación, Filtros y Botón de Exportar.](screenshots/04-summary-and-filters.png)

**El resumen de la evaluación.** El recuadro «Resumen de la evaluación» cuenta todas las sesiones del examen.

- Tres tarjetas cuentan las sesiones con alertas en cada nivel, «Riesgo alto», «Riesgo medio» y «Riesgo bajo».
- Cuatro tarjetas cuentan las sesiones sin alertas, según el estado de su análisis, «Sin alertas», «Sin analizar», «No se pudo analizar» y «Análisis no disponible» (sección 4).

Cada tarjeta es también un filtro. Al hacer clic en una, la lista muestra solo esas sesiones y se quitan los demás filtros, salvo el orden. Al hacer clic otra vez se quita ese filtro.

**Los filtros.** Debajo del resumen hay cuatro controles.

- «Nivel de riesgo», con «Todos», «Riesgo alto», «Riesgo medio» y «Riesgo bajo».
- «Estado», con «Todas», «En curso» y «Finalizadas».
- «Buscar alumno», que busca por nombre o apellido mientras se escribe. No hace falta escribir las tildes. Por ejemplo, «nunez» encuentra a «Núñez».
- «Ordenar por», con «Hora de inicio», que es el orden con que abre la pantalla, o «Nivel de riesgo», que agrupa las sesiones por nivel y, dentro de cada nivel, respeta la hora de inicio.

Con un filtro puesto, debajo de los controles aparece cuántas sesiones cumplen el filtro sobre el total del examen, por ejemplo «27 de 123 sesiones», junto al botón «Quitar filtros». Los filtros se conservan mientras se actualiza la pantalla, al abrir una sesión y al volver.

![Figura 5. Lista Filtrada por «Riesgo alto», con «27 de 123 sesiones» y «Quitar filtros».](screenshots/05-filtered-list.png)

### Las listas «En curso» y «Finalizadas»

Las sesiones se reparten en dos listas. «En curso» reúne a quienes están rindiendo ahora, y «Finalizadas» a quienes entregaron o dejaron el intento sin entregar. Cada lista dice cuántas sesiones tiene, y cada fila es una sesión con estos datos.

- «Alumno», con el nombre y el apellido tal como figuran en el campus. Si el campus no tiene el nombre del alumno, la fila dice «Alumno» seguido del número con que el aula virtual lo identifica, por ejemplo «Alumno 7001».
- «Análisis», con el nivel de riesgo de la sesión y cuántas alertas tiene, o el estado del análisis si no tiene alertas (sección 4).
- «Empezó», con la hora de inicio. Si fue otro día, lleva también la fecha. Si no llegó el aviso de inicio y la sesión se registró recién al terminar, dice «sin registrar».
- «Transcurrido» en las sesiones en curso, o «Duración» en las finalizadas. Las sesiones sin aviso de inicio no llevan duración.
- «Detalle», con el botón «Ver», que abre la sesión. Hacer clic en cualquier parte de la fila hace lo mismo.

Debajo del nombre pueden aparecer tres marcas.

- «intento 2 de 3» cuando el alumno rindió más de una vez el mismo examen.
- «sin entregar» cuando el alumno no entregó el intento, porque se le terminó el tiempo o no lo envió. Esa fila no lleva duración.
- «Captura incompleta» cuando una parte de la sesión no quedó registrada.

![Figura 6. Listas «En curso» y «Finalizadas» con la Marca de Intento.](screenshots/06-in-progress-and-finished-lists.png)

**La marca de captura incompleta** avisa que el registro de esa sesión tiene un hueco, por ejemplo porque no se recibieron eventos durante unos minutos o porque una página del examen se abrió sin que el registro arrancara. No es una acusación. Puede deberse a una falla técnica, a una extensión del navegador o a la configuración del equipo. El detalle de la sesión explica qué pasó en cada caso. La Figura 11 muestra la marca en dos filas del historial.

La pantalla muestra primero 50 sesiones, contando las dos listas y empezando por las que están en curso. El botón «Ver más sesiones» muestra las siguientes. Sin filtros, mientras no se vean todas, la cifra de cada lista dice cuántas se ven de cuántas hay. Por ejemplo, con un alumno rindiendo y 120 finalizadas, «Finalizadas» dice «49 de 120», como en la Figura 6. Con un filtro puesto, la cifra de cada lista aparece cuando ya se ven todas las sesiones que lo cumplen.

Un examen puede mostrar hasta 1000 sesiones. Si tiene más, la lista lo avisa cuando ya se ven las 1000, con *Se muestran las 1.000 sesiones más recientes de 1.250.*, y la ventana de exportación dice *La evaluación tiene 1.250 sesiones. El archivo sale solo de las 1.000 más recientes.*

## 4. Leer una alerta

### Los niveles de riesgo

Cada alerta tiene uno de tres niveles. El nivel siempre está escrito y va acompañado de un medidor de tres segmentos, para que no dependa del color.

| Nivel | Medidor | Qué indica |
|---|---|---|
| «Riesgo alto» | tres segmentos llenos | Lo que se observó se aparta bastante de lo habitual. Es lo primero que conviene mirar |
| «Riesgo medio» | dos segmentos llenos | Lo que se observó se aparta de lo habitual de forma moderada |
| «Riesgo bajo» | un segmento lleno | Hay algo distinto de lo habitual, pero leve |

El nivel de una sesión es el más alto entre los de sus alertas, y nunca baja durante el examen.

Una sesión sin alertas no tiene nivel y nunca figura como «Riesgo bajo». En su lugar, la lista dice cómo está su análisis.

- «Sin alertas». Se analizó y no surgió nada para revisar.
- «Sin analizar». Todavía no hubo un análisis.
- «No se pudo analizar». No hubo actividad suficiente para analizarla, por ejemplo porque la sesión recién empieza o porque la captura quedó incompleta. Toda sesión recién empezada pasa unos dos minutos en este estado.
- «Análisis no disponible». El análisis no estaba funcionando en ese momento. El registro de eventos se puede ver igual.

Ninguno de estos estados es una señal sobre el alumno.

En una sesión con alertas, si el último análisis no se pudo hacer, debajo del nivel se lee, por ejemplo, «Último análisis: no se pudo analizar». El nivel sigue siendo el mismo.

### El origen de una alerta

Cada alerta dice de dónde sale, y una sesión tiene como máximo una alerta de cada origen.

- «En toda la sesión». El análisis tuvo en cuenta el examen completo y encontró que varias señales juntas se apartan de lo habitual.
- «En un momento de la sesión». Un hecho puntual llamó la atención, por ejemplo pegar de una sola vez un texto largo.

En la lista, el origen va debajo del nivel, por ejemplo «1 alerta: en un momento de la sesión» o «2 alertas: en toda la sesión y en un momento de la sesión».

### La explicación

Cada alerta viene con una explicación escrita en palabras simples. La primera oración, en negrita, dice el hecho. Las alertas de toda la sesión agregan la lista de lo que más se notó. Un ejemplo de alerta de un momento de la sesión.

> **A las 10:09, en la pregunta 5, pegó de una sola vez un texto bastante largo en una respuesta que todavía estaba vacía, algo poco común en un examen.**

Y un ejemplo de alerta de toda la sesión.

> **Este examen se desarrolló de una forma muy distinta a lo que suele verse en una evaluación.**
>
> Lo que más se notó
>
> - En total, estuvo unos 2 minutos fuera de la ventana del examen, de los 25 minutos que duró.
> - La vez más larga fue de alrededor de un minuto.
> - En general, se tomó más tiempo que la mayoría para responder.

Cuando ninguna de esas señales se aparta por sí sola de lo habitual, la explicación termina con *Ninguna de estas cosas es rara por sí sola. Lo poco común es que se den juntas.*

La hora y la pregunta que menciona la explicación coinciden con las de su fila en el registro de eventos, y en «Momentos para revisar» ese momento tiene el botón «Ver en el registro» (sección 5).

![Figura 7. Detalle de una Sesión con Dos Alertas.](screenshots/07-detail-with-two-alerts.png)

## 5. Revisar una sesión

Al hacer clic en «Ver», se abre el detalle de la sesión. El título es el nombre del alumno. Debajo, una línea resume el intento.

- El estado, «Rindiendo ahora», «Entregó» o «Sin entregar».
- El número de intento, si hubo más de uno, por ejemplo «Intento 2 de 3».
- Cuándo empezó, por ejemplo «Empezó el 16/12/2026 a las 09:48», y si entregó, cuánto duró, como «Duró 25 min». Si no se registró el aviso de inicio, dice *No se registró cuándo empezó* y no muestra la duración.
- El botón «Exportar esta sesión» (sección 7).

Si la captura quedó incompleta, un aviso arriba de todo explica qué no quedó registrado y por qué pudo pasar.

El detalle tiene tres recuadros, de arriba abajo. «Análisis de la sesión», «Integridad de los registros» (sección 8) y «Registro de eventos». Para volver a la lista se usa el camino de enlaces de arriba o el botón Atrás del navegador, y la lista vuelve al mismo lugar.

### Análisis de la sesión

Empieza con una frase que resume el análisis, por ejemplo *Hay 2 alertas para revisar.*, *No hay alertas para revisar.* o *Esta sesión no se pudo analizar.* Mientras el alumno rinde, al lado del título se ve la hora del último análisis, por ejemplo «Analizada a las 10:06». Debajo va una tarjeta por cada alerta, con su nivel, su origen y su explicación completa.

Cuando una sesión no se pudo analizar, el panel lo aclara así. *Esto no indica ningún problema en el examen. Abajo está todo lo que se registró.*

**Cómo cambió el riesgo.** Una fila de recuadros, de izquierda a derecha, muestra los niveles que tomó la sesión durante el examen, cada uno con la hora del análisis que registró el cambio. Por ejemplo, «Desde el inicio: sin alertas», luego «Análisis de las 10:06» con «Riesgo bajo» y después «Análisis de las 10:10» con «Riesgo alto».

**Historial de alertas.** Muestra cada vez que una alerta apareció o subió de nivel, con la hora del análisis, el nivel, el origen y la explicación que tenía en ese momento. Cuando esa explicación es la misma de la tarjeta de arriba, queda plegada en «Ver la explicación», para no leerla dos veces.

Si un análisis posterior cambió la explicación sin cambiar el nivel, la entrada conserva la que tenía y lo aclara con *Un análisis posterior reemplazó esta explicación por otra, sin cambiar el nivel de riesgo.* En las sesiones rendidas antes de que existiera el historial aparece la nota *Esta sesión es anterior al historial: de cada alerta quedó solo su último análisis.*

![Figura 8. Apartados «Cómo cambió el riesgo» e «Historial de alertas».](screenshots/08-risk-evolution-and-alert-history.png)

**Métricas de la sesión.** Cuando la sesión terminó y quedó analizada, el apartado muestra seis datos del propio alumno, sin compararlo con los demás.

- «El mayor tiempo seguido en otra ventana o pestaña»
- «Velocidad de escritura»
- «El texto pegado más largo»
- «El mayor tiempo sin mover el mouse»
- «Tiempo típico por pregunta»
- «El mayor tiempo sin recibir datos del examen»

Mientras el alumno rinde se lee *Las métricas se muestran cuando la sesión termina.* Si no se pudieron calcular, se lee *Las métricas no están disponibles para esta sesión.*

![Figura 9. Métricas de una Sesión Finalizada.](screenshots/09-metrics.png)

### Registro de eventos

El registro muestra todo lo que quedó guardado durante el intento, una fila por evento. Junto al título se lee cuántos eventos hay y entre qué horas llegaron, por ejemplo «339 eventos, de 09:48 a 10:13».

**Momentos para revisar.** Arriba de la tabla, una lista corta reúne tres tipos de momentos que conviene mirar.

- Los textos pegados, como «Pegó un texto».
- Las salidas de la ventana o de la pestaña, como «Pasó a otra ventana» o «El examen dejó de verse en pantalla».
- Las salidas de la pantalla completa, «Salió de pantalla completa».

Cada momento tiene el botón «Ver en el registro», que lleva a su fila y la resalta 2 segundos. Si no hubo ninguno, la lista lo dice, por ejemplo *No pegó texto, no estuvo en otra ventana ni en otra pestaña y no salió de pantalla completa.*

**La tabla.** Tiene tres columnas, «Hora», «Qué pasó» y «Detalle». Lo más reciente va arriba. La hora es la que anotó SAMCE al recibir cada evento, con segundos. Al pasar el mouse sobre la hora se ve la que marcaba el reloj de la computadora del alumno, que puede no estar en hora. Cuando no llegó nada durante más de un minuto, una línea lo marca, por ejemplo «sin eventos recibidos entre 09:58 y 10:01».

Algunos eventos habituales son estos.

- «Abrió el examen»
- «Aceptó el aviso de monitoreo»
- «Escribió»
- «Tiempo en una pregunta»
- «Movimiento del mouse»
- «Pegó un texto»
- «Pasó a otra ventana»
- «Volvió a la ventana del examen»
- «Se cortó la conexión»

El registro nunca guarda el texto que el alumno escribió o pegó, solo su largo.

La tabla muestra primero los 50 eventos más recientes y lo dice, por ejemplo *Se ven los 50 eventos más recientes de 339.* Los botones «Mostrar 50 más» y «Mostrar todos» muestran el resto.

![Figura 10. Momentos para Revisar y Registro de Eventos.](screenshots/10-moments-and-event-log.png)

## 6. Consultar exámenes anteriores

«Historial», en la barra superior, reúne las sesiones finalizadas de todos los exámenes de los cursos del docente, ordenadas por la hora en que terminaron, de la más reciente a la más antigua. Si se entró desde un curso, muestra solo las de ese curso. A diferencia de la pantalla de un examen, el historial no se actualiza solo, porque son sesiones terminadas.

![Figura 11. Historial con el Rango de Fechas y la Búsqueda.](screenshots/11-history.png)

**Los controles.**

- «Desde» y «Hasta» fijan el rango de fechas. Sin tocarlos, el historial muestra los últimos 90 días.
- «Buscar alumno» busca por nombre o apellido en todos los exámenes a la vez, sin necesidad de tildes.
- «Curso» aparece cuando se entró por «Panel SAMCE (todos mis cursos)» y el docente tiene más de un curso, con «Todos» o uno en particular.

Debajo de los controles se lee cuántas sesiones se ven sobre el total, por ejemplo «50 de 146 sesiones». Si nada coincide, el panel dice *Ninguna sesión finalizada coincide. Probá con otras fechas o con otra búsqueda.* Si la fecha «Desde» es posterior a «Hasta», el panel avisa *La fecha «Desde» es posterior a «Hasta». Cambiá una de las dos.*

**La lista.** El recuadro «Sesiones finalizadas» tiene las columnas «Alumno», «Evaluación», «Análisis», «Empezó», «Terminó» y «Detalle». Debajo del nombre se lee «Entregó» o «Sin entregar», y la evaluación va con el nombre de su curso. Si no se registró el aviso de inicio, «Empezó» muestra «sin registrar». La columna «Análisis» y la marca de captura incompleta se leen igual que en la pantalla del examen. El historial muestra de a 50 sesiones, con «Ver más sesiones» para ver las siguientes.

**El tope.** El historial considera hasta 1000 sesiones por rango. Si el rango tiene más, avisa *El rango tiene más de 1000 sesiones. Solo se consideran las 1000 más recientes. Acotá las fechas para incluir las anteriores.* La búsqueda también se hace dentro de esas 1000.

**Abrir una sesión.** Cada fila abre el mismo detalle que se describe en la sección 5. El camino de enlaces empieza por «Historial», y al volver por ahí o con el botón Atrás, el historial conserva las fechas, la búsqueda, el curso y la fila de la que se salió.

**Cuándo una sesión no se abre desde el historial.** El detalle se abre dentro del examen al que pertenece la sesión, y eso pide dos condiciones.

- El examen tiene que estar entre los 200 más recientes de los cursos del docente. Si es más antiguo, el panel muestra los exámenes del curso en lugar del detalle.
- La sesión tiene que estar entre las 1000 que muestra la lista de su examen. Si no lo está, el panel vuelve a esa lista con el aviso *Esa sesión no es de esta evaluación o ya no está disponible.*

## 7. Exportar

Los resultados se pueden descargar en un archivo desde tres lugares.

- «Exportar esta sesión», en el detalle, descarga una sola sesión.
- «Exportar 123 sesiones», en la pantalla de un examen, descarga todas las sesiones que cumplen los filtros puestos, también las que no se ven en pantalla.
- «Exportar 146 sesiones», en el historial, descarga todas las sesiones del rango, la búsqueda y el curso elegidos.

El número del botón es la cantidad de sesiones que va a tener el archivo. Sin sesiones, el botón no se puede usar. Si hay más de 1000, el archivo sale solo de las 1000 más recientes y la ventana de exportación lo avisa.

Al hacer clic, una ventana pregunta *¿En qué formato?* y ofrece dos opciones.

- «Archivo CSV», para abrir en una planilla, como Excel. Viene marcada de entrada.
- «Documento PDF», para imprimir o adjuntar a un acta. Una sola sesión sale como una ficha, y varias, como una tabla que dice además con qué filtros se pidió.

«Descargar» prepara el archivo y lo guarda en la carpeta de descargas del navegador. Mientras tanto se lee *Preparando el archivo…*. Si algo falla aparece *No se pudo preparar el archivo.* y el botón pasa a decir «Reintentar». «Cancelar» cierra la ventana sin descargar nada. Si se pidieron muchas exportaciones seguidas, aparece *Hiciste muchos pedidos seguidos. Esperá unos segundos y probá de nuevo.*, a veces con la cantidad exacta de segundos.

![Figura 12. Ventana de Exportación con las Dos Opciones de Formato.](screenshots/12-export-dialog.png)

**Qué lleva el archivo.** Una fila por sesión, con estos datos.

- El curso, la evaluación, el alumno y el intento.
- El estado, el inicio, el fin y la duración.
- Si la captura estuvo completa.
- El nivel de riesgo y la cantidad de alertas.
- El nivel y la explicación de cada alerta.
- El estado del análisis.

El estado, los niveles y las alertas van con las mismas palabras del panel. La captura figura como «Completa» o «Incompleta», y una sesión con su análisis hecho figura como «Analizada». La duración, en cambio, va completa. Donde la lista dice «47 min», el archivo dice «47 minutos y 5 segundos», y donde dice «1 h 12 min», dice «una hora y 12 minutos». Si una sesión no registró su aviso de inicio, las celdas «Inicio» y «Duración» quedan vacías. En el archivo del historial, el intento queda vacío.

El nombre del archivo empieza con «samce» y sigue según de dónde se exportó.

- De la pantalla de un examen, con el nombre del examen y la fecha de la descarga.
- Del detalle, con el nombre del examen y un número que identifica la sesión.
- Del historial, con la palabra «historial» y las dos fechas del rango.

El archivo CSV se abre en un programa de planillas, como Excel, y cada dato queda en su columna.

![Figura 13. Archivo CSV Abierto en una Planilla.](screenshots/13-csv-in-a-spreadsheet.png)

**El nombre de cada alumno.** En el archivo, cada alumno figura con su nombre y apellido, tal como figura en el campus. Si el campus no tiene su nombre, figura como «Sin nombre registrado». El archivo nunca lleva el número que identifica al alumno en el campus, aunque el panel lo muestre en pantalla como «Alumno 7001».

**El archivo descargado lleva el nombre de cada alumno y queda fuera de SAMCE. Su cuidado corre por cuenta del docente y de la institución.**

## 8. Verificar la integridad de los registros

Cada sesión finalizada queda sellada. Pasados 15 minutos del fin del examen y con su análisis terminado, el sistema calcula una huella de los registros de la sesión y la publica en la **Blockchain Federal Argentina**, una red pública donde nadie puede cambiar lo publicado sin que se note. La huella es un código corto que cambia por completo si cambia cualquier dato de la sesión. No lleva ningún dato del alumno.

Verificar consiste en volver a calcular la huella con los registros que hay hoy y compararla con la publicada. Así se sabe si alguien modificó los registros guardados después del sello.

**Qué prueba y qué no.** La verificación prueba que los registros sellados no cambiaron desde la fecha en que se publicó la huella, que se muestra junto al resultado, y no prueba que lo registrado sea cierto ni dice nada de lo anterior a esa fecha.

### Cómo pedirla

El recuadro «Integridad de los registros» está en el detalle de cada sesión, entre el análisis y el registro de eventos. Cuando la sesión ya está sellada y no hay una verificación para mostrar, muestra «Registros sellados» y el botón «Verificar». Al hacer clic, el botón dice «Verificando…» durante unos segundos y después aparece el resultado. Si la sesión ya se verificó antes, el recuadro muestra el último resultado, y «Verificar» lo vuelve a pedir.

En el panel publicado, cada docente ve solo las verificaciones que hizo él. Al volver a abrir el detalle, el recuadro muestra la última que hizo desde ese mismo navegador, con la línea *Lo verificaste vos el 15/12/2026 a las 20:45, desde este navegador.* Otro docente, o el mismo desde otro navegador, ve la sesión como «Registros sellados» hasta que la verifica él.

![Figura 14. Sesión Sellada antes de Verificarla, con el Botón «Verificar».](screenshots/14-sealed-records.png)

### Qué significa cada resultado

| Resultado | Qué significa |
|---|---|
| «Íntegro» | *Los registros de esta sesión son los mismos que se sellaron.* |
| «Alterado» | *Los registros guardados cambiaron después de que se sellaron.* o *La referencia guardada del sello no coincide con lo publicado.* En los dos casos el panel agrega *Habla de los datos guardados en el sistema, no de lo que hizo el alumno en el examen.* |
| «Todavía sin sellar» | La sesión sigue en curso, terminó hace menos de 15 minutos o espera su análisis. No hay nada que verificar todavía. Con la sesión terminada, el panel dice desde qué hora se sella, por ejemplo *Se sella desde las 21:07.*, o *Se sella en cuanto esté el análisis de la sesión.* si esa hora ya pasó. |
| «Sellado en curso» | *La huella de los registros ya está guardada. Falta que la confirme la Blockchain Federal Argentina.* |
| «No se pudo consultar la red» | La red no respondió. *Probá más tarde. No quiere decir que los registros hayan cambiado.* El botón pasa a decir «Reintentar», y la fecha que aparece es la del último intento (*Último intento: el … a las ….* en local, o *Lo intentaste vos el … a las …, desde este navegador.* en el panel publicado). |

Si una verificación anterior del mismo sello había dado «Alterado» y en un intento nuevo la red no responde, el recuadro sigue mostrando «Alterado», con las fechas de esa verificación, y aclara *En este intento no se pudo consultar la red. Se sigue mostrando «Alterado», de una verificación anterior. Probá más tarde.* El botón pasa a decir «Reintentar». Cuando la red vuelve a contestar, se muestra el resultado nuevo.

«Alterado» no dice nada del alumno. Indica que los datos guardados en el sistema ya no son los que se sellaron. Si aparece, conviene consultarlo con quien administra SAMCE en la institución.

![Figura 15. Resultado «Íntegro» con la Fecha de la Verificación y la del Sello.](screenshots/15-intact-result.png)

![Figura 16. Resultado «Alterado».](screenshots/16-altered-result.png)

El recuadro se actualiza solo cada minuto mientras la sesión no está sellada, así que si se deja abierto se la ve pasar a «Registros sellados».

En el panel publicado, la huella de una sesión se publica mientras algún docente del curso tiene el panel abierto. Hasta entonces, una sesión recién finalizada figura «Todavía sin sellar» o «Sellado en curso».

![Figura 17. Sesión Recién Finalizada, «Todavía sin sellar».](screenshots/17-not-sealed-yet.png)

### Las líneas que acompañan el resultado

Debajo de «Íntegro» o «Alterado» se leen dos fechas.

- *Verificado el 15/12/2026 a las 20:45.*, cuándo se hizo la verificación. En el panel publicado dice *Lo verificaste vos el 15/12/2026 a las 20:45, desde este navegador.*
- *Huella sellada el 15/12/2026 a las 20:10 en la Blockchain Federal Argentina.*, la fecha del sello según la propia red. Desde esa fecha vale lo que prueba la verificación.

A veces aparece además alguna de estas líneas. Ninguna cambia el resultado. Solo precisan qué cubre el sello.

- *Se selló bastante después de que terminó el examen: no dice nada de lo que pasó entre los dos momentos.* La huella se publicó mucho después del cierre, por ejemplo en sesiones rendidas antes de que existiera el sellado. El sello garantiza los registros desde su fecha, no desde el fin del examen.
- *Se selló sin el análisis del final del examen.* Al sellar todavía no estaba el último análisis, así que la huella cubre los eventos pero no ese análisis.
- *Hay análisis posteriores al sellado, que la huella no cubre.* La sesión se volvió a analizar después del sello. Esos análisis nuevos no están protegidos por la huella.

### El comprobante y la página de la red

En el recuadro de una sesión sellada, tanto antes de verificar como debajo del resultado, se repite qué prueba el sello. En el panel publicado agrega *La consulta a la red la hace este navegador. Una comprobación que no dependa de él se hace en la página de la red, con el documento de la sesión.* Es para quien necesite una prueba independiente, por ejemplo en una auditoría.

Después ofrece tres cosas.

- «Descargar el comprobante» guarda el comprobante del sello que entregó la red. Sirve para que quien audite la sesión compruebe el sello sin depender de SAMCE.
- «Comprobarlo en bfa.ar» abre en otra pestaña la página pública de sello de la Blockchain Federal Argentina (bfa.ar/sello). Esa página pide el comprobante y el documento de la sesión, que entrega quien hace la auditoría con su propia herramienta. Por eso el docente no puede comprobarlo ahí solo con la huella. El panel lo aclara con *Esa página pide el comprobante y el documento sellado de la sesión, que lo entrega quien hace la auditoría.*
- «Ver la huella» despliega el código de la huella, por si alguien lo pide.

Si la verificación no se pudo pedir, por ejemplo por un corte de conexión, el panel dice *No se pudo pedir la verificación. Probá de nuevo.* Si se pidieron muchas verificaciones seguidas, aparece el mismo aviso de esperar de la sección 7. Ninguno de los dos es un resultado sobre los registros.
