import * as React from "react"
import { Moon, Sun } from "lucide-react"

import { useTheme } from "@/shared/hooks/use-theme"
import { Button } from "@/shared/ui/atoms/button"

function ThemeToggle() {
  const { isDark, setIsDark } = useTheme()

  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark)
  }, [isDark])

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => setIsDark(!isDark)}
      aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
    >
      {isDark ? <Sun /> : <Moon />}
    </Button>
  )
}

export { ThemeToggle }
