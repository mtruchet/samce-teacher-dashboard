/**
 * Las palabras de la página pública para cada público (TT_S5_06). SAMCE se instala igual en una universidad que en una
 * organización que capacita con Moodle: cambian las palabras y los ejemplos, no lo que hace.
 *
 * Van frases y no palabras sueltas porque cambia el género («los exámenes», «las evaluaciones»). Es solo de esta
 * página: el panel dice «alumno» y «examen» para todos, y la alerta de muestra es la del panel, con su texto.
 */
export type Publico = "universidades" | "organizaciones";

export const PUBLICOS: ReadonlyArray<{ valor: Publico; texto: string }> = [
  { valor: "universidades", texto: "Universidades" },
  { valor: "organizaciones", texto: "Organizaciones y empresas" },
];

/** El público, en la dirección: `?para=organizaciones`. Así se puede compartir cada variante. */
export const PARAMETRO_DEL_PUBLICO = "para";

/** El público que dice la dirección. Sin nada, o con algo que no se conoce, universidades. */
export const leerPublico = (parametros: URLSearchParams): Publico =>
  parametros.get(PARAMETRO_DEL_PUBLICO) === "organizaciones" ? "organizaciones" : "universidades";

const UNIVERSIDADES = {
  /** El título de la pestaña; este es el mismo de index.html. */
  titulo: "SAMCE — Panel Docente",
  losExamenes: "los exámenes",
  unExamen: "un examen",
  elExamen: "el examen",
  elExamenCompleto: "el examen completo",
  esteExamen: "Este examen",
  tuExamen: "Tu examen",
  tusExamenes: "tus exámenes",
  elAlumno: "el alumno",
  ElAlumno: "El alumno",
  delAlumno: "del alumno",
  /** Quién pide una comprobación. */
  paraQue: "Para un reclamo, para una mesa de examen o para una auditoría",
  delCampus: "del aula virtual",
  variasMaterias: "¿Varias materias?",
  // Los ejemplos.
  campus: "CAMPUS VIRTUAL",
  direccion: "campus.ejemplo.edu.ar/course/view.php?id=2",
  materia: "Sistemas de Información II",
  evaluacion: "Primer Parcial",
};

export type Vocabulario = typeof UNIVERSIDADES;

export const VOCABULARIO: Record<Publico, Vocabulario> = {
  universidades: UNIVERSIDADES,
  organizaciones: {
    titulo: "SAMCE — Panel de supervisión",
    losExamenes: "las evaluaciones",
    unExamen: "una evaluación",
    elExamen: "la evaluación",
    elExamenCompleto: "la evaluación completa",
    esteExamen: "Esta evaluación",
    tuExamen: "Tu evaluación",
    tusExamenes: "tus evaluaciones",
    elAlumno: "el participante",
    ElAlumno: "El participante",
    delAlumno: "del participante",
    paraQue: "Para un reclamo, para una certificación o para una auditoría",
    delCampus: "del campus",
    variasMaterias: "¿Varias capacitaciones?",
    campus: "CAMPUS DE CAPACITACIÓN",
    direccion: "campus.ejemplo.com/course/view.php?id=2",
    materia: "Seguridad e Higiene en el Trabajo",
    evaluacion: "Evaluación final",
  },
};
