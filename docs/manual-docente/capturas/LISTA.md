# Capturas del manual del docente

Las 17 capturas que pide `../manual-docente.md`, en el orden en que aparecen. Cada archivo va en esta misma carpeta con el nombre exacto de la tabla.

**Condiciones para todas**, salvo que la ficha diga otra cosa.

- Réplica local, con la institución configurada en el complemento (barra y pie con el logo de la UTN San Francisco).
- Panel abierto como «Docente de Prueba», entrando por «Panel SAMCE (todos mis cursos)».
- Ventana del navegador de **1366 × 900 px**, zoom al 100 %, como la evidencia de HU07_T02 y HU09_T03.
- Nombres de alumnos solo de las cuentas de prueba. Ninguna captura muestra el índice de integridad.
- Recorte al contenido que dice la ficha, con unos 20 px de fondo alrededor. La barra superior aparece solo donde la ficha lo pide.

| # | Archivo | Pantalla | Qué tiene que verse | Ancho |
|:-:|---|---|---|---|
| 1 | `01_acceso_desde_el_curso.png` | Campus local, página del curso «Sistemas de Información II», como Docente de Prueba | El menú «Más» de la barra del curso desplegado, con «Panel de supervisión SAMCE» visible. Recortar a la barra del curso y el menú abierto | 1366 |
| 2 | `02_barra_superior.png` | Panel, «Todos mis cursos» | Solo la barra superior entera: logo de la institución, «SAMCE», «Todos mis cursos», «Historial», «Hola, Docente de Prueba» y «Salir» | 1366 |
| 3 | `03_examenes_del_curso.png` | Panel, curso «Sistemas de Información II» | Las fichas de los exámenes del curso («Primer Parcial», «Segundo Parcial (réplica del campus)») con sus recuentos («N entregadas», y «N sin entregar» si hay). El camino de enlaces y el título del curso arriba | 1366 |
| 4 | `04_resumen_y_filtros.png` | Panel, examen «Primer Parcial», sin filtros | El recuadro de control entero: «Resumen de la evaluación» con las siete tarjetas, los cuatro controles («Nivel de riesgo», «Estado», «Buscar alumno», «Ordenar por») y el botón «Exportar N sesiones». Que se vea también el título del examen con el aviso «En vivo, se actualiza en N s» a la derecha | 1366 |
| 5 | `05_lista_filtrada.png` | Panel, mismo examen, después de hacer clic en la tarjeta «Riesgo alto» | La tarjeta «Riesgo alto» marcada, el selector «Nivel de riesgo» en «Riesgo alto», el renglón «N de M sesiones» con «Quitar filtros» y las primeras filas de la lista filtrada. **El texto del manual cita «12 de 45 sesiones» como ejemplo**: si la cifra real es otra, avisar para ajustarla | 1366 |
| 6 | `06_listas_en_curso_y_finalizadas.png` | Panel, un examen con al menos una sesión en curso y varias finalizadas, sin filtros | Las dos listas «En curso» y «Finalizadas» con su cifra. Que al menos una fila tenga «Captura incompleta», una «intento 2 de 2» (o similar) y, si la hay, una «sin entregar». Columnas «Alumno», «Análisis», «Empezó», «Transcurrido» o «Duración», «Detalle». Hace falta un alumno rindiendo en ese momento (rendidor local) | 1366 |
| 7 | `07_detalle_con_dos_alertas.png` | Detalle de una sesión finalizada con dos alertas, una «En toda la sesión» y otra «En un momento de la sesión» | La cabecera (nombre del alumno, «Entregó», «Empezó el … a las …», «Duró …», «Exportar esta sesión») y el recuadro «Análisis de la sesión» con la frase «Hay 2 alertas para revisar.» y las dos tarjetas con sus explicaciones. Cortar antes de «Cómo cambió el riesgo» | 1366 |
| 8 | `08_evolucion_e_historial.png` | Mismo detalle de la captura 7 | Los apartados «Cómo cambió el riesgo» (la escalera con al menos dos niveles) e «Historial de alertas» (al menos dos entradas, una plegada en «Ver la explicación») | 1366 |
| 9 | `09_metricas.png` | Mismo detalle de la captura 7 | El apartado «Métricas de la sesión» con las seis métricas y sus valores | 1366 |
| 10 | `10_momentos_y_registro.png` | Detalle de una sesión con al menos un pegado y una salida de la ventana | El encabezado «Registro de eventos» con la cuenta («N eventos, de HH:MM a HH:MM»), «Momentos para revisar» con dos o tres momentos y sus «Ver en el registro», «Lo más reciente va arriba.» y las primeras 8 a 10 filas de la tabla («Hora», «Qué pasó», «Detalle») | 1366 |
| 11 | `11_historial.png` | Panel, «Historial», sin tocar los controles (últimos 90 días, todos los cursos) | La barra con «Historial» marcado, el camino «Todos mis cursos», el título «Historial», los controles «Desde», «Hasta», «Buscar alumno» y «Curso», el renglón «N de M sesiones» con «Exportar N sesiones» y las primeras 5 o 6 filas de «Sesiones finalizadas». Conviene que una fila sea «Alumno 7001» (alumno sin nombre), que el capítulo 7 menciona | 1366 |
| 12 | `12_ventana_de_exportacion.png` | Panel, examen «Primer Parcial», después de hacer clic en «Exportar N sesiones» | La ventana de exportación abierta: título «Exportar N sesiones», «¿En qué formato?», las dos opciones con «Archivo CSV» marcada, la nota de qué lleva el archivo y los botones «Cancelar» y «Descargar». Recortar a la ventana con el fondo oscurecido alrededor | 1366 |
| 13 | `13_csv_en_una_planilla.png` | El CSV descargado en la captura 12, abierto en Excel (o en LibreOffice Calc si todavía no hay Excel: avisar, porque la comprobación con Excel está pendiente) | Las primeras columnas («Curso», «Evaluación», «Alumno», «Intento», «Estado», «Inicio», «Fin», «Duración», «Captura», «Nivel de riesgo») y unas 8 filas, con los acentos bien y cada dato en su columna. Si una fila tiene «Sin nombre registrado», mejor | 1366 |
| 14 | `14_registros_sellados.png` | Detalle de una sesión sellada que **nunca se verificó** | El recuadro «Integridad de los registros» con «Registros sellados», la bajada «“Verificar” comprueba que sean los mismos que se sellaron en la Blockchain Federal Argentina.», el botón «Verificar» y, debajo, el texto del alcance, «Descargar el comprobante», «Comprobarlo en bfa.ar» y «Ver la huella» plegado | 1366 |
| 15 | `15_resultado_integro.png` | La misma sesión de la captura 14, después de hacer clic en «Verificar» | El recuadro con «Íntegro», «Los registros de esta sesión son los mismos que se sellaron.», «Verificado el … a las ….» y «Huella sellada el … a las … en la Blockchain Federal Argentina.». Si la sesión elegida es anterior al sellado y muestra además «Se selló bastante después de que terminó el examen…», sirve igual: el texto lo explica | 1366 |
| 16 | `16_resultado_alterado.png` | **Solo en local.** Una sesión sellada con un evento cambiado a propósito en la base (como CP46), antes de restaurar la base | El recuadro con «Alterado», «Los registros guardados cambiaron después de que se sellaron.» y «Habla de los datos guardados en el sistema, no de lo que hizo el alumno en el examen.», con las dos fechas. Sin el índice ni datos de la base a la vista | 1366 |
| 17 | `17_todavia_sin_sellar.png` | Detalle de una sesión que terminó hace menos de 15 minutos | El recuadro con «Todavía sin sellar», «Los registros se sellan después de que termina el examen, a partir de los 15 minutos y cuando está su análisis.» y «Se sella desde las HH:MM.», sin botón | 1366 |

**Las que piden preparar algo antes.**

- La 6 necesita un alumno rindiendo en ese momento y la 17 una sesión recién terminada. Se pueden sacar en la misma tanda del rendidor local, una mientras rinde y la otra al entregar.
- La 16 se saca en la ventana en que la base tiene el evento cambiado y antes de restaurarla.
- La 14 necesita una sesión sellada que nadie haya verificado. Conviene sacarla antes que la 15, sobre la misma sesión.

**Si una cifra o un texto real no coincide con el ejemplo del manual** (la 4, la 5 o los ejemplos de horas), se ajusta el texto del manual a la captura, no al revés.
