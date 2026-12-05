import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { Alert, AlertDescription } from "@/shared/ui/organisms/alert"
import { Calendar } from "@/shared/ui/molecules/calendar"
import { Card, CardTitle } from "@/shared/ui/atoms/card"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/atoms/popover"

describe("Alert: rol según la variante", () => {
  it("destructive usa role=alert", () => {
    render(<Alert variant="destructive">Error</Alert>)
    expect(screen.getByRole("alert")).toHaveTextContent("Error")
  })

  it.each(["default", "success", "info", "warning"] as const)(
    "%s usa role=status (no asertivo)",
    (variant) => {
      render(
        <Alert variant={variant}>
          <AlertDescription>Aviso</AlertDescription>
        </Alert>
      )
      expect(screen.getByRole("status")).toHaveTextContent("Aviso")
      expect(screen.queryByRole("alert")).toBeNull()
    }
  )

  it("sin variante usa role=status", () => {
    render(<Alert>Nota</Alert>)
    expect(screen.getByRole("status")).toBeInTheDocument()
  })

  it("la prop role explícita manda sobre el valor por defecto", () => {
    render(
      <Alert variant="info" role="alert">
        Urgente
      </Alert>
    )
    expect(screen.getByRole("alert")).toHaveTextContent("Urgente")
    render(
      <Alert variant="destructive" role="status">
        Suave
      </Alert>
    )
    expect(screen.getByRole("status")).toHaveTextContent("Suave")
  })
})

describe("CardTitle: encabezado opcional", () => {
  it("por defecto sigue siendo un div sin rol de encabezado", () => {
    render(
      <Card>
        <CardTitle>Título</CardTitle>
      </Card>
    )
    expect(screen.queryByRole("heading")).toBeNull()
    expect(screen.getByText("Título").tagName).toBe("DIV")
  })

  it.each(["h2", "h3"] as const)(
    "as=%s renderiza ese encabezado con el mismo estilo",
    (tag) => {
      render(<CardTitle as={tag}>Título</CardTitle>)
      const heading = screen.getByRole("heading", { name: "Título" })
      expect(heading.tagName.toLowerCase()).toBe(tag)
      expect(heading).toHaveAttribute("data-slot", "card-title")
      expect(heading.className).toContain("font-medium")
    }
  )
})

describe("PopoverContent: nombre accesible", () => {
  it("aria-label da nombre al diálogo", () => {
    render(
      <Popover open>
        <PopoverTrigger>Abrir</PopoverTrigger>
        <PopoverContent aria-label="Más opciones">x</PopoverContent>
      </Popover>
    )
    expect(
      screen.getByRole("dialog", { name: "Más opciones" })
    ).toBeInTheDocument()
  })

  it("aria-labelledby da nombre al diálogo", () => {
    render(
      <Popover open>
        <PopoverTrigger>Abrir</PopoverTrigger>
        <PopoverContent aria-labelledby="t">
          <span id="t">Elegir fecha</span>
        </PopoverContent>
      </Popover>
    )
    expect(
      screen.getByRole("dialog", { name: "Elegir fecha" })
    ).toBeInTheDocument()
  })
})

describe("Calendar: días de otros meses", () => {
  it("no atenúa con opacidad el texto de días fuera del mes", () => {
    render(<Calendar month={new Date(2026, 10, 1)} />)
    const outside = document.querySelector("td[data-outside]")
    expect(outside).not.toBeNull()
    expect(outside!.className).not.toMatch(/muted-foreground\/\d+/)
  })
})
