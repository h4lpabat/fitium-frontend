import { Dumbbell } from "lucide-react"
import { useEffect, useRef } from "react"
import { Link, Outlet, useLocation } from "react-router-dom"

import { MainNav } from "@/shared/ui/organisms/main-nav"
import type { AccountSession } from "@/shared/ui/organisms/more-navigation-menu"
import { ThemeToggle } from "@/shared/ui/molecules/theme-toggle"

type AppLayoutProps = {
  accountSession: AccountSession
}

function AppLayout({ accountSession }: AppLayoutProps) {
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const previousRouteKey = useRef(location.key)
  const hasMounted = useRef(false)

  useEffect(() => {
    const isInitialMount = !hasMounted.current
    const routeChanged = previousRouteKey.current !== location.key

    hasMounted.current = true
    previousRouteKey.current = location.key

    // Respect form autoFocus when the view is loaded directly.
    if (
      isInitialMount &&
      document.activeElement &&
      document.activeElement !== document.body
    ) {
      return
    }

    if (!isInitialMount && !routeChanged) {
      return
    }

    const heading = mainRef.current?.querySelector<HTMLElement>("h1")

    if (heading) {
      heading.tabIndex = -1
      heading.focus()
      return
    }

    mainRef.current?.focus()
  }, [location.key])

  return (
    <div className="flex min-h-svh flex-col bg-background font-sans text-foreground">
      <a
        href="#contenido-principal"
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
        }}
        className="sr-only rounded-lg focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-lg focus:ring-2 focus:ring-ring focus:outline-none"
      >
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-10 bg-gradient-to-b from-background via-background/90 to-background/0 px-6 pt-4 pb-3">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-card/80 px-4 py-3 shadow-sm ring-1 ring-black/[0.04] backdrop-blur-xl dark:ring-white/[0.06]">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-full text-sm font-semibold tracking-tight focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span className="grid size-8 place-items-center rounded-full bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
              <Dumbbell className="size-4" aria-hidden="true" />
            </span>
            Fitium
          </Link>

          <MainNav accountSession={accountSession} />
          <ThemeToggle />
        </div>
      </header>

      <main
        id="contenido-principal"
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-6 py-10 outline-none"
      >
        <Outlet />
      </main>

      <footer className="mx-auto w-full max-w-6xl px-6 pb-8 text-sm text-muted-foreground">
        Fitium · Gestión integral del gimnasio
      </footer>
    </div>
  )
}

export { AppLayout, type AppLayoutProps }
