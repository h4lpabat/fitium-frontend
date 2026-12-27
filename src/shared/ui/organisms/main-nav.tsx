import { Link, useLocation } from "react-router-dom";

import {
  matchesPath,
  primaryNavigation,
} from "@/shared/ui/organisms/main-nav-items";
import { MoreNavigationMenu } from "@/shared/ui/organisms/more-navigation-menu";
import type { AccountSession } from "@/shared/ui/organisms/navigation-account-section";
import { cn } from "@/shared/utils/utils";

type MainNavProps = {
  accountSession: AccountSession;
};

/** Full navigation bar for wide screens; narrower ones use `MobileNavigationMenu`. */
function MainNav({ accountSession }: MainNavProps) {
  const { pathname } = useLocation();

  return (
    <div className="flex min-w-0 items-center gap-2">
      <nav aria-label="Navegación principal" className="min-w-0">
        <ul className="flex items-center gap-1 overflow-x-auto rounded-full bg-muted/50 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {primaryNavigation.map((navigationItem) => {
            const Icon = navigationItem.icon;
            const isActive = matchesPath(pathname, navigationItem);

            return (
              <li key={navigationItem.to} className="shrink-0">
                <Link
                  to={navigationItem.to}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-medium pointer-coarse:h-11 whitespace-nowrap transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
                    isActive
                      ? "bg-secondary font-semibold text-secondary-foreground"
                      : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {navigationItem.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <MoreNavigationMenu pathname={pathname} accountSession={accountSession} />
    </div>
  );
}

export { MainNav, type MainNavProps };
