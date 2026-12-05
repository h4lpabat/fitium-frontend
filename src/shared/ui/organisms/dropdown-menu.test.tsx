import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/organisms/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/molecules/select"

describe("indicador de foco en menús (WCAG 1.4.11)", () => {
  it("DropdownMenuItem resaltado por teclado tiene anillo visible", async () => {
    const user = userEvent.setup()
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Acciones</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Editar</DropdownMenuItem>
          <DropdownMenuItem variant="destructive">
            Desactivar producto
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
    await user.click(screen.getByText("Acciones"))
    await user.keyboard("{ArrowDown}")
    const edit = screen.getByRole("menuitem", { name: "Editar" })
    expect(edit).toHaveAttribute("data-highlighted")
    expect(edit.className).toContain("focus:ring-2")
    expect(edit.className).toContain("focus:ring-inset")
    expect(edit.className).toContain("focus:ring-ring")

    await user.keyboard("{ArrowDown}")
    const destructive = screen.getByRole("menuitem", {
      name: "Desactivar producto",
    })
    expect(destructive).toHaveAttribute("data-highlighted")
    expect(destructive.className).toContain("focus:ring-2")
    expect(destructive.className).toContain("focus:ring-destructive")
  })

  it("SelectItem tiene anillo visible al resaltarse", async () => {
    const user = userEvent.setup()
    render(
      <Select>
        <SelectTrigger>
          <SelectValue placeholder="Elige" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">Opción A</SelectItem>
          <SelectItem value="b">Opción B</SelectItem>
        </SelectContent>
      </Select>
    )
    screen.getByRole("combobox").focus()
    await user.keyboard("{Enter}")
    const opt = await screen.findByRole("option", { name: "Opción A" })
    expect(opt.className).toContain("focus:ring-2")
    expect(opt.className).toContain("focus:ring-inset")
    expect(opt.className).toContain("focus:ring-ring")
  })
})
