import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/molecules/tabs";

describe("Tabs", () => {
  it("la pestaña activa usa el verde suave, no el verde sólido de la acción principal", () => {
    render(
      <Tabs defaultValue="abiertas">
        <TabsList>
          <TabsTrigger value="abiertas">Abiertas</TabsTrigger>
          <TabsTrigger value="cerradas">Cerradas</TabsTrigger>
        </TabsList>
      </Tabs>,
    );

    const activeTab = screen.getByRole("tab", { name: "Abiertas" });
    expect(activeTab).toHaveAttribute("data-state", "active");
    expect(activeTab.className).toContain("data-[state=active]:bg-secondary");
    expect(activeTab.className).not.toContain("data-[state=active]:bg-primary");
  });
});
