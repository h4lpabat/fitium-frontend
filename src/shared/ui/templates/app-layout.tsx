import { useEffect, useRef } from "react"
import { Link, Outlet, useLocation } from "react-router-dom"

import { BrandLogo } from "@/shared/ui/atoms/brand-logo"
import { MainNav } from "@/shared/ui/organisms/main-nav"
import type { AccountSession } from "@/shared/ui/organisms/navigation-account-section"
import { MobileNavigationMenu } from "@/shared/ui/organisms/mobile-navigation-menu"
import { ThemeToggle } from "@/shared/ui/molecules/theme-toggle"
import { shouldKeepFocus } from "@/shared/utils/navigation-state"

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

    if (!isInitialMount && (!routeChanged || shouldKeepFocus(location.state))) {
      return
    }

    const heading = mainRef.current?.querySelector<HTMLElement>("h1")

    if (heading) {
      heading.tabIndex = -1
      heading.focus()
      return
    }

    mainRef.current?.focus()
  }, [location.key, location.state])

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

      <header className="sticky top-0 z-10 bg-gradient-to-b from-background via-background/90 to-background/0 px-4 pt-3 pb-3 sm:px-6 sm:pt-4">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 rounded-2xl bg-card/80 px-4 py-2 xl:py-3 shadow-sm ring-1 ring-black/[0.04] backdrop-blur-xl dark:ring-white/[0.06]">
          <Link
            to="/"
            className="rounded-full focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <BrandLogo />
          </Link>

          <div className="hidden xl:contents">
            <MainNav accountSession={accountSession} />
            <ThemeToggle />
          </div>
          <div className="xl:hidden">
            <MobileNavigationMenu accountSession={accountSession} />
          </div>
        </div>
      </header>

      {/* The title takes focus only to be announced: it is not a control, so no outline. */}
      <main
        id="contenido-principal"
        ref={mainRef}
        tabIndex={-1}
        className="w-full flex-1 px-4 py-6 sm:px-6 sm:py-10 outline-none [&_h1]:outline-none"
      >
        {/* Padding outside the max width, as in the header, so both edges line up. */}
        <div className="mx-auto w-full max-w-6xl">
          <Outlet />
        </div>
      </main>

      <footer className="px-4 sm:px-6 pb-8 text-sm text-muted-foreground">
        <div className="mx-auto w-full max-w-6xl">
          Fierki · Gestión integral del gimnasio
        </div>
      </footer>
    </div>
  )
}

export { AppLayout, type AppLayoutProps }
