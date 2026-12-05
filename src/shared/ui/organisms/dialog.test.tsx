import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/organisms/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/organisms/dialog"

describe("DialogContent limita la altura (800x600)", () => {
  it("limita altura, cuerpo desplazable y footer fuera del scroll", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo producto</DialogTitle>
            <DialogDescription>desc</DialogDescription>
          </DialogHeader>
          <form data-testid="body">campos</form>
          <DialogFooter>
            <button>Guardar</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
    const content = screen.getByRole("dialog")
    expect(content.className).toContain("max-h-[calc(100svh-2rem)]")
    expect(content.className).toContain("flex-col")
    // El cuerpo (hijo que no es header/footer/cerrar) es la región desplazable
    expect(content.className).toContain(
      "[&>:not([data-slot=dialog-header]):not([data-slot=dialog-footer]):not([data-slot=dialog-close])]:overflow-y-auto"
    )
    // El footer y el header no se encogen ni se desplazan
    const footer = content.querySelector("[data-slot=dialog-footer]")!
    expect(footer.className).toContain("shrink-0")
    expect(footer.className).not.toContain("overflow-y-auto")
    const header = content.querySelector("[data-slot=dialog-header]")!
    expect(header.className).toContain("shrink-0")
  })
})

describe("AlertDialogContent limita la altura (800x600)", () => {
  it("limita altura y desplaza todo salvo el footer", () => {
    render(
      <AlertDialog open>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cerrar</AlertDialogTitle>
            <AlertDialogDescription>desc</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <button>Ok</button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
    const content = screen.getByRole("alertdialog")
    expect(content.className).toContain("max-h-[calc(100svh-2rem)]")
    expect(content.className).toContain("flex-col")
    expect(content.className).toContain(
      "[&>:not([data-slot=alert-dialog-footer])]:overflow-y-auto"
    )
    const footer = content.querySelector("[data-slot=alert-dialog-footer]")!
    expect(footer.className).toContain("shrink-0")
    expect(footer.className).not.toContain("overflow-y-auto")
  })
})
