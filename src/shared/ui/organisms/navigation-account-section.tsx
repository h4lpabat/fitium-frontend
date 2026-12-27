import { LogIn, LogOut } from "lucide-react";
import { Link } from "react-router-dom";

import { Avatar, AvatarFallback } from "@/shared/ui/atoms/avatar";
import {
  NavLinkItem,
  navLinkItemClassName,
} from "@/shared/ui/molecules/nav-link-item";
import {
  accountNavigation,
  matchesPath,
} from "@/shared/ui/organisms/main-nav-items";
import { formatPersonName, isPersonNameParticle } from "@/shared/utils/display-text";
import { getInitials } from "@/shared/utils/initials";

/** Current account as the menus show it; supplied by the app, never read here. */
type AccountSession = {
  /** Signed-in user's raw name (formatted only for display), or `null` when there is no session. */
  userName: string | null;
  isLoggingOut: boolean;
  /**
   * Starts the logout. `closeMenu` closes the open menu: call it right before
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

type NavigationAccountSectionProps = {
  pathname: string;
  accountSession: AccountSession;
  /** Closes the menu that contains the section. */
  onCloseMenu: () => void;
};

/** "Mi cuenta" block shared by the desktop popover and the mobile menu. */
function NavigationAccountSection({
  pathname,
  accountSession,
  onCloseMenu,
}: NavigationAccountSectionProps) {
  const { userName, isLoggingOut, onLogout } = accountSession;
  const displayedUserName = formatPersonName(userName);
  const isLoginActive = pathname === "/login";

  return (
    <div className="rounded-xl bg-muted/30 p-1.5">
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
              <p className="text-xs text-muted-foreground">Sesión activa</p>
            </div>
          </div>

          {accountNavigation.map((navigationItem) => (
            <NavLinkItem
              key={navigationItem.to}
              to={navigationItem.to}
              label={navigationItem.label}
              icon={navigationItem.icon}
              isActive={matchesPath(pathname, navigationItem)}
              onNavigate={onCloseMenu}
            />
          ))}

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={() => onLogout(onCloseMenu)}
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
            onClick={onCloseMenu}
            className={navLinkItemClassName(isLoginActive)}
          >
            <LogIn className="size-4" aria-hidden="true" />
            Iniciar sesión
          </Link>
        </>
      )}
    </div>
  );
}

export {
  type AccountSession,
  NavigationAccountSection,
  type NavigationAccountSectionProps,
};
