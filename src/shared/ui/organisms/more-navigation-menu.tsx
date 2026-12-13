import { Ellipsis, LogIn, LogOut } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { Avatar, AvatarFallback } from "@/shared/ui/atoms/avatar";
import { Button } from "@/shared/ui/atoms/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/atoms/popover";
import {
  NavLinkItem,
  navLinkItemClassName,
} from "@/shared/ui/molecules/nav-link-item";
import {
  accountNavigation,
  adminNavigation,
  matchesPath,
} from "@/shared/ui/organisms/main-nav-items";
import { formatPersonName, isPersonNameParticle } from "@/shared/utils/display-text";
import { getInitials } from "@/shared/utils/initials";
import { cn } from "@/shared/utils/utils";

/** Current account as the menu shows it; supplied by the app, never read here. */
type AccountSession = {
  /** Signed-in user's raw name (formatted only for display), or `null` when there is no session. */
  userName: string | null;
  isLoggingOut: boolean;
  /**
   * Starts the logout. `closeMenu` closes the popover: call it right before
   * navigating away so the menu is not left open.
   */
  onLogout: (closeMenu: () => void) => void;
};

/** Initials from the first word and the next non-particle words ("María de la Cruz" -> "MC"). */
function getUserInitials(displayedUserName: string) {
  const significantWords = displayedUserName
    .split(" ")
    .filter((word, wordIndex) => wordIndex === 0 || !isPersonNameParticle(word));

  return getInitials(significantWords.join(" "));
}

type MoreNavigationMenuProps = {
  pathname: string;
  accountSession: AccountSession;
};

function MoreNavigationMenu({
  pathname,
  accountSession,
}: MoreNavigationMenuProps) {
  const { userName, isLoggingOut, onLogout } = accountSession;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const displayedUserName = formatPersonName(userName);

  const isAdminActive = adminNavigation.some((navigationItem) =>
    matchesPath(pathname, navigationItem),
  );
  const isAccountActive =
    accountNavigation.some((navigationItem) =>
      matchesPath(pathname, navigationItem),
    ) || pathname === "/login";
  const isMoreActive = isAdminActive || isAccountActive;
  const isLoginActive = pathname === "/login";
  const handleNavigate = () => setIsMenuOpen(false);
  const handleLogoutButtonClick = () => onLogout(() => setIsMenuOpen(false));

  return (
    <Popover open={isMenuOpen} onOpenChange={setIsMenuOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "shrink-0 rounded-full",
            isMoreActive &&
              "border-secondary-foreground/40 bg-secondary text-secondary-foreground",
          )}
          aria-label="Más: administración y cuenta"
        >
          <Ellipsis />
          <span className="hidden sm:inline">Más</span>
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        aria-label="Más opciones"
        sideOffset={8}
        className="max-h-[calc(100vh-6rem)] w-72 overflow-y-auto p-2"
      >
        <div className="rounded-xl bg-muted/30 p-1.5">
          <p className="px-2 py-1 text-xs font-medium text-muted-foreground">
            Administración
          </p>
          {adminNavigation.map((navigationItem) => (
            <NavLinkItem
              key={navigationItem.to}
              to={navigationItem.to}
              label={navigationItem.label}
              icon={navigationItem.icon}
              isActive={matchesPath(pathname, navigationItem)}
              onNavigate={handleNavigate}
            />
          ))}
        </div>

        <div className="mt-2 rounded-xl bg-muted/30 p-1.5">
          <p className="px-2 py-1 text-xs font-medium text-muted-foreground">
            Mi cuenta
          </p>

          {userName ? (
            <>
              <div className="mb-1 flex items-center gap-2 rounded-xl bg-card/70 px-2 py-2">
                <Avatar size="sm">
                  <AvatarFallback>{getUserInitials(displayedUserName)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{displayedUserName}</p>
                  <p className="text-xs text-muted-foreground">
                    Sesión activa
                  </p>
                </div>
              </div>

              {accountNavigation.map((navigationItem) => (
                <NavLinkItem
                  key={navigationItem.to}
                  to={navigationItem.to}
                  label={navigationItem.label}
                  icon={navigationItem.icon}
                  isActive={matchesPath(pathname, navigationItem)}
                  onNavigate={handleNavigate}
                />
              ))}

              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleLogoutButtonClick}
                className={navLinkItemClassName(false)}
              >
                <LogOut className="size-4" aria-hidden="true" />
                Cerrar sesión
              </button>
            </>
          ) : (
            <>
              <p className="px-2 py-1.5 text-xs leading-relaxed text-muted-foreground">
                Inicia sesión para acceder a tu cuenta.
              </p>
              <Link
                to="/login"
                aria-current={isLoginActive ? "page" : undefined}
                onClick={handleNavigate}
                className={navLinkItemClassName(isLoginActive)}
              >
                <LogIn className="size-4" aria-hidden="true" />
                Iniciar sesión
              </Link>
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export {
  type AccountSession,
  MoreNavigationMenu,
  type MoreNavigationMenuProps,
};
