# panel docente: estado al cierre del Sprint 5

El panel acompaña al docente también después del examen: reúne las sesiones finalizadas en un historial, las exporta y comprueba que sus registros no cambiaron desde que se sellaron.

- **Historial:** las sesiones finalizadas de todas las evaluaciones del docente, de la que terminó último a la más vieja, con un rango de fechas (los últimos 90 días por omisión), la búsqueda por alumno y el filtro por curso, guardados en la dirección. Cada fila abre el detalle de siempre y, al volver, el historial queda como estaba.
- **Exportación:** la lista de una evaluación, el historial o una sola sesión, en CSV o en PDF. Salen todas las sesiones que cumplen los filtros, hasta las 1000 más recientes, con el nombre del alumno y nunca con su número del campus.
- **Integridad de los registros:** un apartado del detalle que dice si la sesión está sellada en la Blockchain Federal Argentina y, con «Verificar», si sus registros son los mismos que se sellaron («Íntegro» o «Alterado»). Ofrece el comprobante, el enlace a la página de la red y la huella. Una caída de la red no tapa un «Alterado» anterior.
- **Relevo por el navegador:** la API de la red solo acepta conexiones desde Argentina, así que el panel abierto le lleva los pedidos al backend desplegado afuera. Pasan solo huellas y recibos. La huella de una sesión se publica mientras algún docente de su curso tiene el panel abierto, y cada docente ve solo sus verificaciones.
- **Institución configurable:** la barra y el pie muestran el logo, el nombre, el sitio y el contacto cargados en el complemento. La página pública es la del producto, con un selector para universidades y para organizaciones y empresas.
- **Seguridad:** una política de seguridad de contenido que solo permite el backend, el campus y la red de sellado de cada instalación, las cabeceras de `vercel.json` y la revisión de dependencias en la CI, que corre también todos los lunes.
- **Fechas y horas:** siempre en hora de Argentina, y «sin registrar» cuando no llegó el aviso de inicio de una sesión.
- **Manual del docente:** ocho secciones y 17 capturas de la réplica local (`docs/teacher-manual/teacher-manual.md`).
- **Pruebas:** 773 pruebas en 56 archivos, con las respuestas de contrato que genera el backend, y 218 pruebas de navegador de Playwright en verde y 12 omitidas (las de capturas). Las dos corren en la CI, con Node 22.

## Pull requests del sprint

Los 13 PR fusionados desde el cierre del Sprint 4 (`gh pr list --state merged`), en hora de Argentina:

- #35: sección «Historial» del panel (HU07_T02, 13/12/2026)
- #36: apartado «Integridad de los registros» (HU09_T03, 13/12/2026)
- #37: el panel le lleva al backend los pedidos a la red de sellado (HU09_T03, 13/12/2026)
- #38: exportar la lista, el historial o una sesión, en CSV o en PDF (HU08_T02, 13/12/2026)
- #39: la institución del campus en el panel, y la página pública para universidades y organizaciones (TT_S5_06, 13/12/2026)
- #40: política de seguridad de contenido, cabeceras y dependencias al día (TT_S6_02, 13/12/2026)
- #41: nombres de archivo de la documentación en minúsculas y en inglés (15/12/2026)
- #42: correcciones de la revisión en el relevo, la verificación y el límite de pedidos (HU08_T02 y HU09_T03, 18/12/2026)
- #43: manual del docente (TT_S6_05, 18/12/2026)
- #44: el manual explica que la huella se publica con un docente del curso conectado (TT_S6_05, 18/12/2026)
- #45: correcciones del cierre en el historial, la exportación y el relevo (HU07_T02, HU08_T02 y HU09_T03, 18/12/2026)
- #46: correcciones del cierre en las sesiones sin aviso de inicio, el historial, la integridad y la portada (HU07_T02, HU09_T03 y TT_S5_06, 18/12/2026)
- #47: correcciones finales de la integridad de los registros y del manual (HU09_T03 y TT_S6_05, 23/12/2026)

## Lo que se probó

Los casos CP38 a CP47 se ejecutaron sobre la réplica local del Campus Virtual y quedaron aprobados: CP38 a CP40 del historial, CP41 a CP43 de la exportación y CP44 a CP47 de la integridad de los registros. Los casos CP08 a CP37 de los sprints anteriores se volvieron a ejecutar y aprobaron.
