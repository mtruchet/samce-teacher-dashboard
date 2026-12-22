# Capturas del manual del docente

Las 17 capturas que pide `../teacher-manual.md`, en el orden en que aparecen. Cada archivo va en esta misma carpeta con el nombre exacto de la tabla.

**Condiciones para todas**, salvo que la ficha diga otra cosa.

- Réplica local, con la institución configurada en el complemento (barra y pie con el logo de la UTN San Francisco).
- Panel abierto como «Docente de Prueba», entrando por «Panel SAMCE (todos mis cursos)».
- Ventana del navegador de **1366 × 900 px**, zoom al 100 %, como la evidencia de HU07_T02 y HU09_T03.
- Nombres de alumnos solo de las cuentas de prueba. Ninguna captura muestra el índice de integridad.
- Recorte al contenido que dice la ficha, con unos 20 px de fondo alrededor. La barra superior aparece solo donde la ficha lo pide.

| # | Archivo | Pantalla | Qué tiene que verse | Ancho |
|:-:|---|---|---|---|
| 1 | `01-access-from-the-course.png` | Campus local, página del curso «Sistemas de Información II», como Docente de Prueba | El menú «Más» de la barra del curso desplegado, con el mouse sobre «Panel de supervisión SAMCE» para que el campus la resalte. Recortar a la barra del curso y el menú abierto | 1366 |
| 2 | `02-top-bar.png` | Panel, «Todos mis cursos» | Solo la barra superior entera: logo de la institución, «SAMCE», «Todos mis cursos», «Historial», «Hola, Docente de Prueba» y «Salir» | 1366 |
| 3 | `03-course-exams.png` | Panel, curso «Sistemas de Información II» | Las fichas de los exámenes del curso («Primer Parcial», «Segundo Parcial (réplica del campus)») con sus recuentos («N entregadas», y «N sin entregar» si hay). El camino de enlaces y el título del curso arriba | 1366 |
| 4 | `04-summary-and-filters.png` | Panel, examen «Primer Parcial», sin filtros | El recuadro de control entero: «Resumen de la evaluación» con las siete tarjetas, los cuatro controles («Nivel de riesgo», «Estado», «Buscar alumno», «Ordenar por») y el botón «Exportar N sesiones». Que se vea también el título del examen con el aviso «En vivo, se actualiza en N s» a la derecha | 1366 |
| 5 | `05-filtered-list.png` | Panel, mismo examen, después de hacer clic en la tarjeta «Riesgo alto» | La tarjeta «Riesgo alto» marcada, el selector «Nivel de riesgo» en «Riesgo alto», el renglón «N de M sesiones» con «Quitar filtros» y las primeras filas de la lista filtrada. **El texto del manual cita «27 de 123 sesiones» como ejemplo**: si la cifra real es otra, avisar para ajustarla | 1366 |
| 6 | `06-in-progress-and-finished-lists.png` | Panel, un examen con al menos una sesión en curso y varias finalizadas, sin filtros | Las dos listas «En curso» y «Finalizadas» con su cifra. Que al menos una fila tenga «Captura incompleta», una «intento 2 de 2» (o similar) y, si la hay, una «sin entregar». Columnas «Alumno», «Análisis», «Empezó», «Transcurrido» o «Duración», «Detalle». Hace falta un alumno rindiendo en ese momento (rendidor local) | 1366 |
| 7 | `07-detail-with-two-alerts.png` | Detalle de una sesión finalizada con dos alertas, una «En toda la sesión» y otra «En un momento de la sesión» | La cabecera (nombre del alumno, «Entregó», «Empezó el … a las …», «Duró …», «Exportar esta sesión») y el recuadro «Análisis de la sesión» con la frase «Hay 2 alertas para revisar.» y las dos tarjetas con sus explicaciones. Cortar antes de «Cómo cambió el riesgo» | 1366 |
| 8 | `08-risk-evolution-and-alert-history.png` | Mismo detalle de la captura 7 | Los apartados «Cómo cambió el riesgo» (la escalera con al menos dos niveles) e «Historial de alertas» (al menos dos entradas, una plegada en «Ver la explicación») | 1366 |
| 9 | `09-metrics.png` | Mismo detalle de la captura 7 | El apartado «Métricas de la sesión» con las seis métricas y sus valores | 1366 |
| 10 | `10-moments-and-event-log.png` | Detalle de una sesión con al menos un pegado y una salida de la ventana | El encabezado «Registro de eventos» con la cuenta («N eventos, de HH:MM a HH:MM»), «Momentos para revisar» con dos o tres momentos y sus «Ver en el registro», «Lo más reciente va arriba.» y las primeras 8 a 10 filas de la tabla («Hora», «Qué pasó», «Detalle») | 1366 |
| 11 | `11-history.png` | Panel, «Historial», sin tocar los controles (últimos 90 días, todos los cursos) | La barra con «Historial» marcado, el camino «Todos mis cursos», el título «Historial», los controles «Desde», «Hasta», «Buscar alumno» y «Curso», el renglón «N de M sesiones» con «Exportar N sesiones» y las primeras 5 o 6 filas de «Sesiones finalizadas». Conviene que una fila sea «Alumno 7001» (alumno sin nombre), que el capítulo 7 menciona | 1366 |
| 12 | `12-export-dialog.png` | Panel, examen «Primer Parcial», después de hacer clic en «Exportar N sesiones» | La ventana de exportación abierta: título «Exportar N sesiones», «¿En qué formato?», las dos opciones con «Archivo CSV» marcada, la nota de qué lleva el archivo y los botones «Cancelar» y «Descargar». Recortar a la ventana con el fondo oscurecido alrededor | 1366 |
| 13 | `13-csv-in-a-spreadsheet.png` | El CSV descargado en la captura 12, abierto en Excel (o en LibreOffice Calc si todavía no hay Excel: avisar, porque la comprobación con Excel está pendiente) | Las primeras columnas («Curso», «Evaluación», «Alumno», «Intento», «Estado», «Inicio», «Fin», «Duración», «Captura», «Nivel de riesgo») y unas 8 filas, con los acentos bien y cada dato en su columna. Si una fila tiene «Sin nombre registrado», mejor | 1366 |
| 14 | `14-sealed-records.png` | Detalle de una sesión sellada que **nunca se verificó** | El recuadro «Integridad de los registros» con «Registros sellados», la bajada «“Verificar” comprueba que sean los mismos que se sellaron en la Blockchain Federal Argentina.», el botón «Verificar» y, debajo, el texto del alcance (en Railway suma *La consulta a la red la hace este navegador…*), «Descargar el comprobante», «Comprobarlo en bfa.ar» y «Ver la huella» plegado | 1366 |
| 15 | `15-intact-result.png` | La misma sesión de la captura 14, después de hacer clic en «Verificar» | El recuadro con «Íntegro», «Los registros de esta sesión son los mismos que se sellaron.», la fecha de verificación (*Verificado el … a las ….* en local, o *Lo verificaste vos el … a las …, desde este navegador.* en Railway) y «Huella sellada el … a las … en la Blockchain Federal Argentina.». En Railway suma también *La consulta a la red la hace este navegador…*. Si la sesión elegida es anterior al sellado y muestra además «Se selló bastante después de que terminó el examen…», sirve igual: el texto lo explica | 1366 |
| 16 | `16-altered-result.png` | **Solo en local.** Una sesión sellada con un evento cambiado a propósito en la base (como CP46), antes de restaurar la base | El recuadro con «Alterado», «Los registros guardados cambiaron después de que se sellaron.» y «Habla de los datos guardados en el sistema, no de lo que hizo el alumno en el examen.», con las dos fechas. Sin el índice ni datos de la base a la vista | 1366 |
| 17 | `17-not-sealed-yet.png` | Detalle de una sesión que terminó hace menos de 15 minutos | El recuadro con «Todavía sin sellar», «Los registros se sellan después de que termina el examen, a partir de los 15 minutos y cuando está su análisis.» y «Se sella desde las HH:MM.», sin botón | 1366 |

**Las que piden preparar algo antes.**

- La 6 necesita un alumno rindiendo en ese momento y la 17 una sesión recién terminada. Se pueden sacar en la misma tanda del rendidor local, una mientras rinde y la otra al entregar.
- La 16 se saca en la ventana en que la base tiene el evento cambiado y antes de restaurarla.
- La 14 necesita una sesión sellada que nadie haya verificado. Conviene sacarla antes que la 15, sobre la misma sesión.

**Si una cifra o un texto real no coincide con el ejemplo del manual** (la 4, la 5 o los ejemplos de horas), se ajusta el texto del manual a la captura, no al revés.

## Cómo se tomaron (15/12/2026)

En la réplica local, con el panel de `main` (`6b7f4a5`), Chromium de Playwright en español de Argentina a 1366 × 900 y la institución de TT_S6_01 cargada en el complemento (nombre, sitio, contacto y el logo `utn-frsf-blanco.png`). Al terminar, la institución volvió a quedar sin configurar. Cada recorte es la parte de la página que pide la ficha, con unos 20 px alrededor.

| # | Qué se usó | Diferencia con la ficha |
|:-:|---|---|
| 1 | Retomada el 16/12 (ver abajo) | |
| 2 | «Todos mis cursos» | Recortada el 16/12 a 1120 px de ancho (ver abajo) |
| 3 | Retomada el 16/12 (ver abajo) | |
| 4 y 5 | Retomadas el 16/12 (ver abajo) | La ficha pedía «Primer Parcial», que no tiene ninguna sesión con «Riesgo alto» (0 alto, 0 medio, 3 bajo). Se usa la réplica |
| 6 | La réplica con Tomás Molina rindiendo (intento 17, rendidor local) y «Finalizadas» con «49 de 120» | Recortada el 16/12 (ver abajo). La réplica no tiene ninguna sesión «sin entregar» |
| 7 a 10 | Retomadas el 16/12 (ver abajo) | |
| 11 | Historial sin tocar los controles (16/09/2026 a 15/12/2026), recortado el 16/12 a 1120 px de ancho (ver abajo) | El docente tiene un solo curso, así que no aparece el control «Curso». No hay ninguna sesión sin nombre en la base local, así que tampoco hay una fila «Alumno 7001» |
| 13 | El CSV de las 119 sesiones de la réplica (el de la primera captura 12) abierto en Excel, con Windows en la configuración de Argentina solo mientras corría Excel | Con Excel, no con LibreOffice. No hay filas «Sin nombre registrado» |
| 14 y 15 | Martín Ríos, intento 24 de 25, del 15/12/2026 a las 19:28 (sesión 989, la de las primeras 7 a 10), sellada y sin verificar antes | Ninguna |
| 12 y 16 | Retomadas el 16/12 (ver abajo) | |
| 17 | Valentina Castro, intento 22, entregada a las 20:52 (sesión 1007, rendidor local) | Ninguna |

## Las que se retomaron el 16/12/2026

Con las ramas de corrección de la auditoría del Sprint 5 en la réplica local (backend con AU80 y la migración 015, panel con P6 y AU81, complemento 0.3.33), la misma institución cargada en el complemento y el mismo navegador y recorte. Al terminar, la institución volvió a quedar sin configurar.

| # | Qué se usó | Por qué se retomó |
|:-:|---|---|
| 7 a 10 | Martín Ríos, intento 26 de 26, del 16/12/2026 a las 09:48 (sesión 1013, rendida con el rendidor local y la misma conducta que la 989) | La 7 de la 989 mostraba la explicación de un cálculo anterior, que corrige AU80: ahora la alerta dice «unos 2 minutos fuera de la ventana» y «alrededor de un minuto», como las métricas. La 8 muestra la entrada del historial con *Un análisis posterior reemplazó esta explicación por otra, sin cambiar el nivel de riesgo.* La 9 y la 10 se retomaron para que las cuatro sean del mismo detalle. La 7 muestra también el aviso «En vivo» de la pantalla |
| 12 | «Segundo Parcial (réplica del campus)», 123 sesiones | La nota del diálogo cambió con P6: «con el nombre y apellido del alumno tal como figura en el campus». La cifra es otra que la de la 4 y la 5 porque la réplica tiene más sesiones |
| 16 | Lucía Fernández, sesión 1011, sellada en la BFA a las 10:01, con un evento cambiado a propósito en la base y restaurado después (volvió a dar «Íntegro») | La anterior era la de TT_S6_01, sin la institución configurada |

## Revisión del 16/12/2026 (tarde)

Al aplicar la revisión del manual (redacción, coherencia con el panel y capturas) se retomaron cinco capturas y se recortaron tres, con el panel de la rama de corrección en `:5173`, el backend en `:8080` y el campus en `:8000`, como Docente de Prueba, Chromium de Playwright en español de Argentina a 1366 × 900 y el mismo recorte de 1120 px. Ninguna de las retomadas muestra la barra superior, así que no hizo falta cargar la institución en el complemento. **No se cambió ningún dato**: solo se navegó, se abrió el menú del campus, se hizo clic en una tarjeta del resumen y se abrió el detalle de una sesión. El guion quedó en el borrador de la sesión (`capturas.mjs`, sobre `apoyo.mjs` de `cierre_sprint5/casos`).

| # | Qué se hizo | Por qué |
|:-:|---|---|
| 1 | Retomada en el curso «Sistemas de Información II», con el menú «Más» abierto y el mouse sobre «Panel de supervisión SAMCE» | La opción no se distinguía de las otras ocho y el ojo iba al recuadro de «Más». La copia de `Anexos IA/evidencia/TT_S6_05_manual_docente/` (lámina 34) se reemplazó por esta |
| 3 | Retomada, «Segundo Parcial (réplica del campus)» con 123 entregadas | Que las cifras del examen sean las mismas en las figuras 3, 4, 5 y 12 |
| 4 | Retomada, «Exportar 123 sesiones». Las tarjetas suman 123 (27 + 11 + 30 + 44 + 0 + 11 + 0) | La 4 decía 119 y la 12, al lado del texto de la sección 7, 123 |
| 5 | Retomada después de hacer clic en «Riesgo alto», «27 de 123 sesiones», hasta la cuarta fila | Lo mismo. El texto del manual cita ahora «27 de 123 sesiones» |
| 7 | Retomada sobre la misma sesión 1013 (Martín Ríos, intento 26 de 26) | Ya no muestra el aviso «En vivo», que desaparece cuando la sesión terminó hace rato. Las 8, 9 y 10 siguen siendo las de la mañana del 16/12, del mismo detalle y sin cambios |
| 2 | Recortada de la toma del 15/12, de x = 123 a x = 1243 | Medía 1366 px con dos franjas vacías y no se leía. Queda a la misma escala que las de 1120 px |
| 6 | Recortada de la toma del 15/12 hasta la tercera fila de «Finalizadas» (480 px de alto) | Medía 1250 px, casi una página. La marca «Captura incompleta» se ve ahora en la Figura 11, y el texto lo dice |
| 11 | Recortada de la toma del 15/12, de x = 123 a x = 1243 | Lo mismo que la 2 |

La Figura 6 conserva «49 de 120» con un alumno rindiendo (121 sesiones en ese momento), que el texto usa como ejemplo. La 13 sigue siendo el archivo de las 119 sesiones del 15/12, que no muestra la cifra.

**Para la tanda del 28/12 sobre la réplica de Railway** (especificación, paso 3), que reemplaza a estas capturas locales salvo la 16 (que también conviene retomar en local a `deviceScaleFactor: 2` para mantener resolución uniforme en el PDF). Lo dejó la revisión del 16/12.

- Sacarlas con `deviceScaleFactor: 2` y la misma ventana de 1366 × 900. A escala 1x y 16 cm de ancho quedan en unos 178 ppp, y la letra se ve borrosa impresa.
- En la captura 14 sobre Railway, esperar la primera respuesta de `/network-relay/next` antes de fotografiar para que aparezca el párrafo *La consulta a la red la hace este navegador…*.
- Insertarlas en el PDF con una escala fija de 1120 px = 16 cm para todas, sin estirar las angostas. La 12 queda en unos 7,7 cm, centrada, y la 13 a 16 cm.
- Que los datos parezcan un examen real. Nada de «(réplica del campus)» en el nombre del examen, intentos como «26 de 26» ni duraciones de 30 segundos. Conviene un examen con 1 a 3 intentos por alumno y duraciones de 20 a 60 minutos, como el del 26/11.
- En la 9, un texto pegado de largo no redondo (la local dice «999 letras», que delata el rendidor).
- En la 10, si se puede, que se vea la fila «Pegó un texto» o una línea «sin eventos recibidos entre …», que el texto explica.
- En la 6, un examen en el que la fila con «Captura incompleta» quede entre las primeras cinco, y así la figura vuelve a mostrar las dos marcas.
- Repasar las 17 contra `main` del 24/12 antes del PR. Trece se tomaron el 15/12 sobre `main` `6b7f4a5`.
