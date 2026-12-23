import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import App from "./App";
import * as authService from "./services/authService";
import * as sesionesService from "./services/sesionesService";
import { pagina, simularSesiones } from "./test/fabricas";

const SESION = {
  token: "session-jwt",
  username: "docente.demo",
  displayName: "Docente de Prueba",
  role: "docente",
  courseId: 2,
  courseName: "Sistemas de Información II",
};

function guardarSesion() {
  sessionStorage.setItem("samce_session", JSON.stringify(SESION));
}

describe("Enrutado y acceso", () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.history.pushState({}, "", "/");
    vi.restoreAllMocks();
    // Sin estos, el panel sale a buscar de verdad contra localhost:8080 y la
    // prueba pasa o falla según si el backend está levantado en la máquina de
    // quien la corre. Cada prueba que necesite otra respuesta la pisa.
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([]);
    simularSesiones([]);
    vi.spyOn(sesionesService, "traerEventos").mockResolvedValue([]);
    // El apartado «Análisis de la sesión» hace su propia consulta: sin esta simulación sale a buscar al backend de verdad.
    vi.spyOn(sesionesService, "traerAnalisis").mockResolvedValue({
      state: "not_analyzed", reason: null, calculated_at: null, alerts: [],
    });
  });

  it("muestra la página pública en la raíz", async () => {
    render(<App />);

    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(/sin vigilar a nadie/i);
    // El nombre del ítem aparece dos veces a propósito: en el paso escrito y en
    // el menú dibujado. Si alguna vez queda uno solo, el instructivo perdió una
    // de las dos mitades.
    expect(screen.getAllByText(/Panel de supervisión SAMCE/i)).toHaveLength(2);
  });

  it("presenta en la página pública las dos tecnologías del sistema", async () => {
    render(<App />);

    expect(await screen.findByRole("heading", { name: /El alumno sabe, y acepta/i })).toBeInTheDocument();
    expect(screen.getByText(/Machine Learning y Blockchain/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /se puede probar/i })).toBeInTheDocument();
  });

  it("declara en la página pública qué no hace el sistema", async () => {
    render(<App />);

    // Sin la sección de límites, el aviso al alumno es el único lugar donde la
    // página dice qué queda fuera del registro. Si esto se cae, la declaración
    // desaparece entera.
    expect(await screen.findByText(/no se lee lo que escribís/i)).toBeInTheDocument();
    expect(screen.getByText(/Sin cámara, sin micrófono/i)).toBeInTheDocument();
  });

  it("canjea el token de lanzamiento y entra al panel", async () => {
    window.history.pushState({}, "", "/auth/callback?token=un-token-de-lanzamiento");
    // El canje queda pendiente hasta soltarlo: si contestara enseguida, según el orden en que corren las
    // pruebas (con --sequence.shuffle --sequence.seed=33, por ejemplo) la pantalla ya pasaba al panel antes
    // de que la prueba alcanzara a ver «Verificando el acceso».
    let soltar: (() => void) | undefined;
    vi.spyOn(authService, "verifyMoodleLaunch").mockImplementation(
      () =>
        new Promise((resolve) => {
          soltar = () => {
            guardarSesion();
            resolve(SESION);
          };
        })
    );

    render(<App />);

    expect(await screen.findByText(/Verificando el acceso/i)).toBeInTheDocument();
    await waitFor(() => expect(soltar).toBeDefined());
    soltar!();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Escuchando el aula virtual/i })
      ).toBeInTheDocument();
    });
    expect(authService.verifyMoodleLaunch).toHaveBeenCalledWith("un-token-de-lanzamiento");
  });

  // Como corre de verdad: main.tsx monta la app dentro de <StrictMode>, y ahí
  // React hace setup, cleanup y setup de cada efecto. El resto de las pruebas
  // monta <App /> pelado, así que no veía que el canje quedara sin nadie
  // escuchando su resultado y la pantalla clavada en «Verificando el acceso».
  it("dentro de StrictMode el traspaso entra igual al panel, y el token se canjea una sola vez", async () => {
    window.history.pushState({}, "", "/auth/callback?token=un-token-de-lanzamiento");
    vi.spyOn(authService, "verifyMoodleLaunch").mockImplementation(async () => {
      guardarSesion();
      return SESION;
    });

    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Escuchando el aula virtual/i })
      ).toBeInTheDocument();
    });
    expect(authService.verifyMoodleLaunch).toHaveBeenCalledTimes(1);
  });

  it("dentro de StrictMode un traspaso rechazado muestra el error y no se queda verificando", async () => {
    window.history.pushState({}, "", "/auth/callback?token=un-token-invalido");
    vi.spyOn(authService, "verifyMoodleLaunch").mockRejectedValue(new Error("401"));

    render(
      <StrictMode>
        <App />
      </StrictMode>
    );

    await waitFor(() => {
      expect(screen.getByText(/No pudimos validar el acceso/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Verificando el acceso/i)).not.toBeInTheDocument();
  });

  // El docente se arrepiente y se va mientras el canje sigue en vuelo: cuando el
  // servidor por fin contesta, no tiene que empujarlo al panel. Se desmonta el
  // árbol y no se usa `history.back()` a propósito: volver atrás en jsdom mueve
  // la dirección pero no desmonta la pantalla, así que no ejercita la guarda.
  it("si se sale de la pantalla antes de que el canje conteste, no entra al panel solo", async () => {
    window.history.pushState({}, "", "/auth/callback?token=un-token-de-lanzamiento");
    let contestar: (() => void) | undefined;
    vi.spyOn(authService, "verifyMoodleLaunch").mockImplementation(
      () =>
        new Promise((resolve) => {
          contestar = () => {
            guardarSesion();
            resolve(SESION);
          };
        })
    );

    const { unmount } = render(
      <StrictMode>
        <App />
      </StrictMode>
    );
    await waitFor(() => {
      expect(screen.getByText(/Verificando el acceso/i)).toBeInTheDocument();
    });

    unmount();
    contestar!();
    await waitFor(() => expect(authService.verifyMoodleLaunch).toHaveBeenCalled());

    expect(window.location.pathname).toBe("/auth/callback");
  });

  it("explica en castellano qué hacer cuando el traspaso falla, sin mostrar el error técnico", async () => {
    window.history.pushState({}, "", "/auth/callback?token=un-token-invalido");
    vi.spyOn(authService, "verifyMoodleLaunch").mockRejectedValue(
      new Error("moodle launch verification failed with status 401"),
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/No pudimos validar el acceso/i)).toBeInTheDocument();
    });
    const motivo = screen.getByText(/vence al minuto/i);
    expect(motivo).toHaveTextContent(/se borra de la dirección apenas se abre/);
    // El backend no impide usar el enlace dos veces mientras dura: no se lo promete.
    expect(motivo).not.toHaveTextContent(/una vez/);
    // El mensaje del backend no debe llegar a la pantalla del docente.
    expect(screen.queryByText(/status 401/i)).not.toBeInTheDocument();
  });

  it("avisa igual cuando la dirección llega sin token", async () => {
    window.history.pushState({}, "", "/auth/callback");

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/No pudimos validar el acceso/i)).toBeInTheDocument();
    });
  });

  it("no deja entrar al panel sin sesión, y explica adónde va", async () => {
    window.history.pushState({}, "", "/panel");

    render(<App />);

    // No salta a otra página sin avisar: dice qué pasó y adónde lleva.
    expect(
      await screen.findByRole("heading", { name: /Al panel se entra desde el aula virtual/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Escuchando el aula virtual/i })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ir ahora al aula virtual/i })).toBeInTheDocument();
  });

  it.each(["/panel", "/panel/historial"])("con la sesión iniciada, %s le pregunta al backend si hay algo para llevar a la red de sellado", async (ruta) => {
    vi.spyOn(sesionesService, "traerHistorial").mockResolvedValue({ sessions: [], total: 0, truncated: false });
    const pedidos = vi.fn(async (url: string) => {
      void url;
      return new Response(JSON.stringify({ error: "the backend does not need a relay" }), { status: 404 });
    });
    vi.stubGlobal("fetch", pedidos);
    guardarSesion();
    window.history.pushState({}, "", ruta);
    render(<App />);
    await waitFor(() => expect(pedidos.mock.calls.map(([url]) => url)).toContainEqual(expect.stringMatching(/\/network-relay\/next$/)));
  });

  it("expulsa del panel cuando la sesión guardada está rota", async () => {
    // Un objeto verdadero pero sin los campos de una sesión: antes alcanzaba
    // para abrir el área privada.
    sessionStorage.setItem("samce_session", JSON.stringify({ algo: "raro" }));
    window.history.pushState({}, "", "/panel");

    render(<App />);

    expect(
      await screen.findByRole("heading", { name: /Al panel se entra desde el aula virtual/i })
    ).toBeInTheDocument();
    expect(sessionStorage.getItem("samce_session")).toBeNull();
  });

  it("deja entrar al panel con una sesión guardada y muestra su identidad", async () => {
    guardarSesion();
    window.history.pushState({}, "", "/panel");

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /Escuchando el aula virtual/i })
      ).toBeInTheDocument();
    });
    // La barra muestra el nombre real, no el usuario ni el id, y al lado el
    // atajo a todos sus cursos. La materia es el título de la pantalla, y con
    // eso alcanza: repetirla en la barra no agregaba nada.
    expect(screen.getByText("Docente de Prueba")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Todos mis cursos/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sistemas de Información II" })).toBeInTheDocument();
    // El rol no se muestra: al panel solo entra quien tiene la capacidad.
    expect(screen.queryByText(/^docente$/)).not.toBeInTheDocument();
  });

  it("dice que todavía no hay ningún examen en curso", async () => {
    guardarSesion();
    window.history.pushState({}, "", "/panel");

    render(<App />);

    // Sin sesiones que listar, lo que corresponde es decir que se está
    // esperando, no simular una tabla vacía.
    await waitFor(() => {
      expect(screen.getByText(/todavía no hay ningún examen en curso/i)).toBeInTheDocument();
    });
  });

  it("expulsa del panel cuando el backend rechaza la sesión", async () => {
    guardarSesion();
    // Un 401 del backend llega al panel como SesionVencida. Que pase después de
    // un rato mirando —el token dura ocho horas— lo cubre la prueba de punta a
    // punta; acá lo que importa es qué hace el panel cuando llega.
    vi.spyOn(sesionesService, "traerExamenes").mockRejectedValue(
      new sesionesService.SesionVencida(),
    );
    window.history.pushState({}, "", "/panel?examen=1");

    render(<App />);

    expect(await screen.findByRole("heading", { name: /Tu sesión venció/i })).toBeInTheDocument();
    // No se queda diciendo que es un problema de red sobre una lista congelada.
    expect(screen.queryByText(/No se pudo actualizar/i)).not.toBeInTheDocument();
    // Y la sesión que ya no vale no queda guardada en el navegador.
    expect(sessionStorage.getItem("samce_session")).toBeNull();
  });

  it("si el servidor no contesta al entrar, no afirma que no hay exámenes", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockRejectedValue(new Error("sin red"));
    window.history.pushState({}, "", "/panel");

    render(<App />);

    expect(
      await screen.findByText(/Todavía no se pudo traer la información del servidor/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /Escuchando el aula virtual/i })
    ).not.toBeInTheDocument();
  });

  it("con el lanzamiento general muestra todos los cursos y de cuál es cada fila", async () => {
    // El token del enlace general trae la lista de cursos en vez de uno solo.
    sessionStorage.setItem(
      "samce_session",
      JSON.stringify({
        token: "session-jwt",
        username: "docente.demo",
        displayName: "Docente de Prueba",
        role: "docente",
        courseId: 0,
        courseName: "",
        courses: [
          { id: 2, name: "Sistemas de Información II" },
          { id: 3, name: "Bases de Datos" },
        ],
      }),
    );
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 1, closed_sessions: 0, abandoned_sessions: 0 },
      { id: 2, moodle_course_id: 3, moodle_quiz_id: 9, name: "Final", created_at: "2026-08-26T14:00:00Z", open_sessions: 1, closed_sessions: 0, abandoned_sessions: 0 },
    ]);
    vi.spyOn(sesionesService, "traerSesiones").mockImplementation(async (examenId: number) => pagina([
      {
        id: examenId,
        moodle_attempt_id: 7000 + examenId,
        moodle_user_id: 40 + examenId,
        student_name: examenId === 1 ? "Ana Gómez" : "Bruno Pérez",
        status: "open" as const,
        started_at: "2026-08-26T14:02:00Z",
      },
    ]));
    window.history.pushState({}, "", "/panel");

    render(<App />);

    // Primer escalón: sus cursos, con lo que está pasando en cada uno. Salen
    // del token, así que aparecen todos y no sólo los que tienen examen.
    const suCurso = await screen.findByRole("button", { name: /Sistemas de Información II/i, });
    expect(suCurso).toHaveTextContent(/1 rindiendo/);
    expect(screen.getByRole("button", { name: /Bases de Datos/i })).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    // Estando en el general, el atajo del encabezado no sale al campus: lleva a
    // este mismo primer escalón, así que es un botón y no un enlace.
    expect(screen.queryByRole("link", { name: /Todos mis cursos/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Todos mis cursos/i })).toBeInTheDocument();

    // Segundo escalón: los exámenes de ese curso, y sólo de ese curso.
    fireEvent.click(suCurso);
    expect(await screen.findByRole("button", { name: /Primer Parcial/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Final/i })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sistemas de Información II" })).toBeInTheDocument();

    // Tercer escalón: recién acá, los alumnos rindiendo.
    fireEvent.click(screen.getByRole("button", { name: /Primer Parcial/i }));
    expect(await screen.findByText("Ana Gómez")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Primer Parcial" })).toBeInTheDocument();

    // Y el rastro deja volver a cualquier escalón anterior. Se lo busca dentro
    // del rastro porque la barra tiene otro botón que lleva al mismo lado.
    const rastro = screen.getByRole("navigation", { name: /Dónde estás/i });
    fireEvent.click(within(rastro).getByRole("button", { name: "Todos mis cursos" }));
    expect(await screen.findByRole("button", { name: /Bases de Datos/i })).toBeInTheDocument();
  });

  it("marca en la fila la sesión que quedó sin entregar", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 0, closed_sessions: 1, abandoned_sessions: 1 },
    ]);
    simularSesiones([
      { id: 1, moodle_attempt_id: 7001, moodle_user_id: 41, student_name: "Ana Gómez", status: "closed", started_at: "2026-08-26T14:02:00Z", closed_at: "2026-08-26T15:00:00Z" },
      { id: 2, moodle_attempt_id: 7002, moodle_user_id: 42, student_name: "Bruno Pérez", status: "abandoned", started_at: "2026-08-26T14:03:00Z", closed_at: "2026-08-26T15:10:00Z" },
    ]);
    window.history.pushState({}, "", "/panel");

    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: /Primer Parcial/i }));

    // Las dos están finalizadas y van en la misma lista: lo que cambia es la
    // fila, no el grupo. Y la que entregó no lleva ninguna marca, porque la
    // entrega es lo que se espera y no hay nada que aclarar.
    const bruno = (await screen.findByText("Bruno Pérez")).closest("tr");
    expect(bruno).toHaveTextContent(/sin entregar/);
    const ana = (await screen.findByText("Ana Gómez")).closest("tr");
    expect(ana).not.toHaveTextContent(/sin entregar/);
  });

  it("solo pide las sesiones del examen que se está mirando, no las de todos", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 1, closed_sessions: 0, abandoned_sessions: 0 },
      { id: 2, moodle_course_id: 2, moodle_quiz_id: 2, name: "Segundo Parcial", created_at: "2026-08-27T14:00:00Z", open_sessions: 0, closed_sessions: 3, abandoned_sessions: 1 },
    ]);
    const traer = simularSesiones([
      { id: 1, moodle_attempt_id: 7001, moodle_user_id: 41, student_name: "Ana Gómez", status: "open", started_at: "2026-08-26T14:02:00Z" },
    ]);
    window.history.pushState({}, "", "/panel");

    render(<App />);

    // En la lista de exámenes los recuentos vienen con cada examen: no hace
    // falta pedir ninguna sesión.
    //
    // Las tres entregadas y la abandonada se cuentan por separado. Sumadas
    // decían «4 entregadas», y la cuarta es justamente la que no se entregó:
    // un número redondo a costa de afirmar en pantalla algo que no pasó.
    const segundo = await screen.findByRole("button", { name: /Segundo Parcial/i });
    expect(segundo).toHaveTextContent(/3 entregadas/);
    expect(segundo).toHaveTextContent(/1 sin entregar/);
    expect(segundo).not.toHaveTextContent(/4 entregadas/);
    expect(traer).not.toHaveBeenCalled();

    // Al entrar a uno se piden las de ese, y solo esas.
    fireEvent.click(await screen.findByRole("button", { name: /Primer Parcial/i }));
    expect(await screen.findByText("Ana Gómez")).toBeInTheDocument();
    expect(traer).toHaveBeenCalledWith(1, 50, expect.anything(), expect.any(AbortSignal));
    expect(traer.mock.calls.every(([examen]) => examen === 1)).toBe(true);
  });

  it("pide las sesiones de a 50 y «Ver más» pide otras 50", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 0, closed_sessions: 60, abandoned_sessions: 0 },
    ]);
    const cincuenta = Array.from({ length: 50 }, (_, i) => ({
      id: i + 1, moodle_attempt_id: 7000 + i, moodle_user_id: 100 + i, student_name: `Alumno ${i + 1}`,
      status: "closed" as const, started_at: "2026-08-26T14:02:00Z", closed_at: "2026-08-26T14:40:00Z",
    }));
    const traer = simularSesiones(cincuenta);
    window.history.pushState({}, "", "/panel?examen=1");

    render(<App />);

    const verMas = await screen.findByRole("button", { name: /Ver más sesiones/i });
    expect(traer).toHaveBeenCalledWith(1, 50, expect.anything(), expect.any(AbortSignal));

    fireEvent.click(verMas);
    await waitFor(() => expect(traer).toHaveBeenCalledWith(1, 100, expect.anything(), expect.any(AbortSignal)));
  });

  it("aclara cuando el examen tiene más sesiones de las que el backend devuelve por pedido", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 0, closed_sessions: 1200, abandoned_sessions: 0 },
    ]);
    const mil = Array.from({ length: 1000 }, (_, i) => ({
      id: i + 1, moodle_attempt_id: 7000 + i, moodle_user_id: 100 + i, student_name: `Alumno ${i + 1}`,
      status: "closed" as const, started_at: "2026-08-26T14:02:00Z", closed_at: "2026-08-26T14:40:00Z",
    }));
    simularSesiones(mil);
    window.history.pushState({}, "", "/panel?examen=1");

    render(<App />);

    expect(await screen.findByText(/Se muestran las 1\.000 sesiones más recientes de 1\.200/)).toBeInTheDocument();
    // Dibuja mil filas: con toda la suite corriendo a la vez pasaba los cinco segundos.
  }, 30_000);

  it("marca «Captura incompleta» en la lista de sesiones que no la tuvieron, y no en las que sí", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 2, closed_sessions: 0, abandoned_sessions: 0 },
    ]);
    simularSesiones([
      { id: 1, moodle_attempt_id: 7001, moodle_user_id: 41, student_name: "Ana Gómez", status: "open", started_at: "2026-08-26T14:02:00Z", capture: { state: "ok" } },
      { id: 2, moodle_attempt_id: 7002, moodle_user_id: 42, student_name: "Bruno Pérez", status: "open", started_at: "2026-08-26T14:01:00Z", capture: { state: "none" } },
    ]);
    window.history.pushState({}, "", "/panel?examen=1");

    render(<App />);

    expect(await screen.findByText("Ana Gómez")).toBeInTheDocument();
    expect(screen.getAllByText("Captura incompleta")).toHaveLength(1);
    const filaBruno = screen.getByText("Bruno Pérez").closest("tr")!;
    expect(within(filaBruno).getByText("Captura incompleta")).toBeInTheDocument();
    const filaAna = screen.getByText("Ana Gómez").closest("tr")!;
    expect(within(filaAna).queryByText("Captura incompleta")).not.toBeInTheDocument();
  });

  it("marca también la sesión con eventos perdidos, sin la cantidad", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 0, closed_sessions: 1, abandoned_sessions: 0 },
    ]);
    simularSesiones([
      {
        id: 3, moodle_attempt_id: 7003, moodle_user_id: 43, student_name: "Carla Díaz", status: "closed",
        started_at: "2026-08-26T14:00:00Z", closed_at: "2026-08-26T14:40:00Z",
        capture: { state: "partial", dropped_events: 16, last_event_at: "2026-08-26T14:39:30Z" },
      },
    ]);
    window.history.pushState({}, "", "/panel?examen=1");

    render(<App />);

    const fila = (await screen.findByText("Carla Díaz")).closest("tr")!;
    const marca = within(fila).getByText("Captura incompleta");
    // Sin title: el texto completo está en el detalle. El botón «Ver» suma la marca a su nombre.
    expect(marca).not.toHaveAttribute("title");
    expect(within(fila).getByRole("button", { name: "Ver la sesión de Carla Díaz, captura incompleta" })).toBeInTheDocument();
    expect(fila.textContent).not.toContain("16");
  });

  it("no ofrece «Ver más» si entraron todas", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 1, closed_sessions: 0, abandoned_sessions: 0 },
    ]);
    simularSesiones([
      { id: 1, moodle_attempt_id: 7001, moodle_user_id: 41, student_name: "Ana Gómez", status: "open", started_at: "2026-08-26T14:02:00Z" },
    ]);
    window.history.pushState({}, "", "/panel?examen=1");

    render(<App />);

    expect(await screen.findByText("Ana Gómez")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ver más sesiones/i })).not.toBeInTheDocument();
  });

  it("desde un curso el encabezado ofrece todos sus cursos, y es un enlace al campus", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 0, closed_sessions: 0, abandoned_sessions: 0 },
    ]);
    simularSesiones([
      { id: 1, moodle_attempt_id: 7001, moodle_user_id: 41, student_name: "Ana Gómez", status: "open", started_at: "2026-08-26T14:02:00Z" },
    ]);
    window.history.pushState({}, "", "/panel");

    render(<App />);

    const salto = await screen.findByRole("link", { name: /Todos mis cursos/i });
    // Va al campus y no a la API: el token nuevo lo tiene que firmar Moodle,
    // que es el único que sabe en qué cursos da clase el docente.
    expect(salto).toHaveAttribute("href", expect.stringContaining("/local/samce/launch_global.php"));
    // Y el encabezado no repite el nombre de la materia, que ya es el título de
    // la pantalla: ese rótulo además no llevaba a ninguna parte, porque entrando
    // desde un curso este ya es el primer escalón.
    expect(screen.getByRole("heading", { name: "Sistemas de Información II" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Sistemas de Información II" })
    ).not.toBeInTheDocument();
    // Y mirando un curso solo, su nombre no se repite en cada fila.
    expect(screen.queryByRole("columnheader", { name: "Curso" })).not.toBeInTheDocument();
  });

  it("lista las sesiones que devuelve el backend", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 1, closed_sessions: 1, abandoned_sessions: 0 },
    ]);
    simularSesiones([
      { id: 1, moodle_attempt_id: 7001, moodle_user_id: 41, student_name: "Ana Gómez", status: "open", started_at: "2026-08-26T14:02:00Z" },
      { id: 2, moodle_attempt_id: 7002, moodle_user_id: 42, student_name: "Bruno Pérez", status: "closed", started_at: "2026-08-26T14:01:00Z", closed_at: "2026-08-26T14:40:00Z" },
    ]);
    window.history.pushState({}, "", "/panel");

    render(<App />);

    // La ficha adelanta lo que hay adentro, para no tener que entrar a cada
    // examen a ver si pasa algo.
    const ficha = await screen.findByRole("button", { name: /Primer Parcial/i });
    expect(ficha).toHaveTextContent(/1 rindiendo/);
    expect(ficha).toHaveTextContent(/1 entregada/);

    // Y al elegirlo se ven sus sesiones.
    fireEvent.click(ficha);
    // El alumno se identifica por su id del aula virtual, que es el puente
    // hacia el campus: el panel no guarda nombres.
    expect(await screen.findByText("Ana Gómez")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Finalizadas/i })).toBeInTheDocument();
    // Cada alumno aparece una sola vez, así que el número de intento —que es un
    // identificador interno de Moodle— no hace falta para distinguirlos.
    expect(screen.queryByText(/^intento \d+$/)).not.toBeInTheDocument();
  });

  it("aclara con qué número de intento va cada alumno que rindió más de una vez", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 0, closed_sessions: 0, abandoned_sessions: 0 },
    ]);
    // El 41 rindió dos veces. Los identificadores de Moodle vienen desordenados
    // y salteados a propósito: el número que se muestra no sale de ahí.
    simularSesiones([
      { id: 1, moodle_attempt_id: 90004, moodle_user_id: 41, student_name: "Ana Gómez", status: "open", started_at: "2026-08-26T15:00:00Z" },
      { id: 2, moodle_attempt_id: 7001, moodle_user_id: 41, student_name: "Ana Gómez", status: "closed", started_at: "2026-08-26T14:00:00Z", closed_at: "2026-08-26T14:30:00Z" },
      { id: 3, moodle_attempt_id: 8002, moodle_user_id: 42, student_name: "Bruno Pérez", status: "open", started_at: "2026-08-26T14:10:00Z" },
    ]);
    window.history.pushState({}, "", "/panel?examen=1");

    render(<App />);

    // Se numeran por orden de comienzo, no por el identificador de Moodle: el
    // que empezó a las 14 es el primero aunque su id sea el más chico.
    expect(await screen.findByText(/intento 1 de 2/)).toBeInTheDocument();
    expect(screen.getByText(/intento 2 de 2/)).toBeInTheDocument();
    expect(screen.queryByText(/90004|7001|8002/)).not.toBeInTheDocument();
    // Al que rindió una sola vez no se le aclara nada.
    expect(screen.queryByText(/de 1$/)).not.toBeInTheDocument();
  });

  it("cae en el número del aula virtual cuando el nombre no llegó", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 0, closed_sessions: 0, abandoned_sessions: 0 },
    ]);
    // Una sesión registrada antes de que el aula virtual empezara a mandar el
    // nombre. La fila tiene que seguir sirviendo: sin identificar al alumno no
    // hay nada que supervisar.
    simularSesiones([
      { id: 1, moodle_attempt_id: 7001, moodle_user_id: 41, student_name: "", status: "open", started_at: "2026-08-26T14:02:00Z" },
      { id: 2, moodle_attempt_id: 7002, moodle_user_id: 42, student_name: "Bruno Pérez", status: "open", started_at: "2026-08-26T14:03:00Z" },
    ]);
    window.history.pushState({}, "", "/panel?examen=1");

    render(<App />);

    expect(await screen.findByText("Alumno 41")).toBeInTheDocument();
    expect(screen.getByText("Bruno Pérez")).toBeInTheDocument();
    // Y el que sí tiene nombre no arrastra su número del campus: el docente no
    // conoce los identificadores internos de Moodle, y el panel no enlaza a
    // ellos, así que ahí abajo no decía nada.
    expect(screen.queryByText(/Alumno 42/)).not.toBeInTheDocument();
  });

  it("desde una sesión se puede ver lo que pasó durante el intento", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 0, closed_sessions: 0, abandoned_sessions: 0 },
    ]);
    simularSesiones([
      { id: 5, moodle_attempt_id: 7001, moodle_user_id: 41, student_name: "Ana Gómez", status: "open", started_at: "2026-08-26T14:02:00Z" },
    ]);
    const traerEventos = vi.spyOn(sesionesService, "traerEventos").mockResolvedValue([
      { id: 1, seq: 1, type: "focus_lost", occurred_at: "2026-08-26T14:03:00Z", received_at: "2026-08-26T14:03:01Z", data: {} },
    ]);
    window.history.pushState({}, "", "/panel?examen=1");

    render(<App />);

    fireEvent.click(await screen.findByRole("button", { name: /Ver la sesión de Ana Gómez/i }));

    expect(within(await screen.findByRole("table", { name: /^Eventos de la sesión/ })).getByText("Pasó a otra ventana")).toBeInTheDocument();
    // Se pide por el examen y la sesión que se eligieron, y la dirección lo recuerda.
    expect(traerEventos).toHaveBeenCalledWith(1, 5, 0, expect.any(AbortSignal));
    expect(window.location.search).toContain("sesion=5");
    // El rastro dice dónde está parado el docente y deja volver.
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ana Gómez");
    fireEvent.click(screen.getByRole("button", { name: "Primer Parcial" }));
    expect(await screen.findByRole("heading", { name: /En curso/i })).toBeInTheDocument();
    expect(window.location.search).not.toContain("sesion");
  });

  it("una sesión que no es del examen cae a la lista, sin pedirle nada al backend", async () => {
    guardarSesion();
    vi.spyOn(sesionesService, "traerExamenes").mockResolvedValue([
      { id: 1, moodle_course_id: 2, moodle_quiz_id: 1, name: "Primer Parcial", created_at: "2026-08-26T14:00:00Z", open_sessions: 0, closed_sessions: 0, abandoned_sessions: 0 },
    ]);
    simularSesiones([
      { id: 5, moodle_attempt_id: 7001, moodle_user_id: 41, student_name: "Ana Gómez", status: "open", started_at: "2026-08-26T14:02:00Z" },
    ]);
    const traerEventos = vi.spyOn(sesionesService, "traerEventos").mockResolvedValue([]);
    window.history.pushState({}, "", "/panel?examen=1&sesion=999");

    render(<App />);

    expect(await screen.findByRole("heading", { name: /En curso/i })).toBeInTheDocument();
    expect(traerEventos).not.toHaveBeenCalled();
  });

  it("redirige al inicio cualquier dirección desconocida", async () => {
    window.history.pushState({}, "", "/una-ruta-que-no-existe");

    render(<App />);

    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(/sin vigilar a nadie/i);
  });
});
