# panel docente: estado al cierre del Sprint 4

El panel muestra todas las sesiones de una evaluación con lo que el análisis encontró en cada una, y el detalle de una sesión con su historia completa.

- **Columna «Análisis» de la lista:** el nivel de riesgo de la sesión con su medidor, la cantidad y el origen de sus alertas o, sin alertas, el estado de su análisis. Una alerta nueva o que sube se anuncia a los lectores de pantalla.
- **Resumen de la evaluación:** siete tarjetas, los tres niveles y los cuatro estados del análisis, cada una con su filtro.
- **Filtros, búsqueda y orden:** por nivel y por estado, por nombre del alumno y por hora de inicio o nivel, guardados en la dirección, con «N de M sesiones» y «Quitar filtros».
- **Detalle de la sesión:** cómo cambió el riesgo, el historial de alertas, las seis métricas del cierre en palabras y los momentos para revisar, cada uno con su fila en el registro.
- **Una sola estética:** la misma escala de letra, espacios, foco y tonos de nivel en la lista, el resumen y el detalle (`docs/sistema-visual.md`), sin saltos al filtrar y con el detalle en orden de lectura.
- **Accesibilidad:** la marca no depende solo del color, foco visible y nunca tapado, controles de 44 px con el dedo, colores forzados sin saltos y contraste AA.
- **Pruebas:** 41 archivos de pruebas de componentes, la prueba del contrato con las respuestas que genera el backend y las pruebas de navegador de Playwright en la CI, con Node 22.

## Pull requests del sprint

Los 6 PR fusionados desde el cierre del Sprint 3 (`gh pr list --state merged`), en hora de Argentina:

- #28: nivel de riesgo, alertas y marca en la lista de sesiones (HU03_T02, 11/11/2026)
- #29: filtros, búsqueda y orden de la lista de sesiones (HU04_T02, 11/11/2026)
- #30: tarjetas del resumen de la evaluación arriba de la lista (HU03_T03, 11/11/2026)
- #31: evolución del riesgo, historial, métricas y momentos para revisar en el detalle (HU05_T02, 11/11/2026)
- #32: revisión del panel del Sprint 4, una sola estética, sin saltos y en orden de lectura (HU03_T02, HU03_T03, HU04_T02 y HU05_T02, 13/11/2026)
- #33: correcciones del cierre del Sprint 4, sin cambios visuales (HU03_T02, HU03_T03, HU04_T02 y HU05_T02, 30/11/2026)

## Lo que se probó

Los casos CP27 a CP37 se ejecutaron sobre la réplica local del Campus Virtual y quedaron aprobados, y los casos de los sprints anteriores se volvieron a ejecutar y aprobaron. En la validación inicial del 26/11/2026, tres docentes supervisaron desde el panel las 18 sesiones de la jornada y no dejaron propuestas de cambio.
