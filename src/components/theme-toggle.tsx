import * as React from "react"
import { Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"

function getInitialTheme() {
  if (typeof window === "undefined") return false

  const stored = localStorage.getItem("fitium-theme")
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches

  return stored ? stored === "dark" : prefersDark
}

function ThemeToggle() {
  const [dark, setDark] = React.useState(getInitialTheme)

  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])

  function toggleTheme() {
    const next = !dark
    setDark(next)
    localStorage.setItem("fitium-theme", next ? "dark" : "light")
  }

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  )
}

export { ThemeToggle }
