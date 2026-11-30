import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { Landing } from "./Landing";

describe("Landing", () => {
  it("la bajada del panel dice «la hora exacta», como la tarjeta de muestra («A las 10:42»)", () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    );
    expect(screen.getByText(/las alertas con la hora exacta en que pasaron/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/minuto exacto/);
    expect(container.textContent).toMatch(/A las 10:42/);
  });
});
