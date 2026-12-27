import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ThemeToggle } from "./theme-toggle";

import indexHtml from "../../../../index.html?raw";

const THEME_STORAGE_KEY = "fitium-theme";

function mockSystemPrefersDark(prefersDark: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches: query.includes("dark") ? prefersDark : !prefersDark,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as MediaQueryList,
  );
}

function runIndexHtmlThemeScript() {
  const inlineScript = indexHtml.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  if (!inlineScript) throw new Error("index.html has no inline theme script");
  new Function(inlineScript)();
}

describe("ThemeToggle", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it("abre en modo oscuro cuando la persona nunca eligió un modo, aunque el equipo prefiera claro", () => {
    mockSystemPrefersDark(false);

    render(<ThemeToggle />);

    expect(document.documentElement).toHaveClass("dark");
    expect(
      screen.getByRole("button", { name: "Cambiar a modo claro" }),
    ).toBeInTheDocument();
  });

  it("respeta el modo claro que la persona eligió antes", () => {
    mockSystemPrefersDark(true);
    localStorage.setItem(THEME_STORAGE_KEY, "light");

    render(<ThemeToggle />);

    expect(document.documentElement).not.toHaveClass("dark");
    expect(
      screen.getByRole("button", { name: "Cambiar a modo oscuro" }),
    ).toBeInTheDocument();
  });

  it("al cambiar a claro guarda la elección", async () => {
    mockSystemPrefersDark(false);
    const user = userEvent.setup();

    render(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: "Cambiar a modo claro" }));

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
    expect(document.documentElement).not.toHaveClass("dark");
  });

  it("follows a change made in another tab", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    render(<ThemeToggle />);

    localStorage.setItem(THEME_STORAGE_KEY, "light");
    fireEvent(window, new StorageEvent("storage", { key: THEME_STORAGE_KEY }));

    expect(document.documentElement).not.toHaveClass("dark");
  });

  it("keeps every toggle on the page in step", async () => {
    localStorage.setItem("fitium-theme", "dark");
    const user = userEvent.setup();
    render(
      <>
        <ThemeToggle />
        <ThemeToggle />
      </>,
    );

    await user.click(
      screen.getAllByRole("button", { name: "Cambiar a modo claro" })[0],
    );

    expect(
      screen.getAllByRole("button", { name: "Cambiar a modo oscuro" }),
    ).toHaveLength(2);
    expect(document.documentElement).not.toHaveClass("dark");
  });
});

describe("index.html: tema antes de cargar la app", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it("pinta en oscuro desde el primer cuadro si no hay elección guardada", () => {
    runIndexHtmlThemeScript();

    expect(document.documentElement).toHaveClass("dark");
  });

  it("pinta en claro si la persona eligió claro", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");

    runIndexHtmlThemeScript();

    expect(document.documentElement).not.toHaveClass("dark");
  });
});
