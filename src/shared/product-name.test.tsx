/// <reference types="node" />
import { readFileSync } from "node:fs";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentTitle } from "@/shared/hooks/use-document-title";

const BRAND_SYMBOL_START = "M18.5 34a18.5 18.5 0 0 1 18.5 18.5v60";

describe("product name", () => {
  it("names the window after the screen and the product", () => {
    const { rerender } = renderHook(({ title }) => useDocumentTitle(title), {
      initialProps: { title: "Caja" as string | undefined },
    });
    expect(document.title).toBe("Caja · Fierki");

    rerender({ title: undefined });
    expect(document.title).toBe("Fierki");
  });

  it("names the page before the app loads and the desktop window", () => {
    expect(readFileSync("index.html", "utf8")).toContain("<title>Fierki</title>");

    const desktopConfig = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8"));
    expect(desktopConfig.productName).toBe("Fierki");
    expect(desktopConfig.app.windows[0].title).toBe("Fierki");
  });

  it("greets people in Spanish on the home screen", () => {
    expect(readFileSync("src/features/dashboard/pages/dashboard-page.tsx", "utf8")).toContain('title="Inicio"');
  });

  it("uses the product symbol as the browser tab icon", () => {
    expect(readFileSync("public/favicon.svg", "utf8")).toContain(BRAND_SYMBOL_START);
  });

  it.each([
    "src/shared/ui/templates/app-layout.tsx",
    "src/features/auth/components/login-form.tsx",
    "src/features/auth/components/forgot-password-form.tsx",
    "src/features/auth/pages/forgot-password-page.tsx",
    "src/shared/ui/atoms/brand-logo.tsx",
  ])("does not show the previous name in %s", (sourcePath) => {
    expect(readFileSync(sourcePath, "utf8")).not.toMatch(/fitium/i);
  });
});
