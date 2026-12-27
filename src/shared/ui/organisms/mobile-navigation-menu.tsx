import { Menu, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";

import { useWideScreenChange } from "@/shared/hooks/use-wide-screen-change";
import { Button } from "@/shared/ui/atoms/button";
import { ThemeToggle } from "@/shared/ui/molecules/theme-toggle";
import {
  Dialog,
  DialogClose,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/organisms/dialog";
import {
  adminNavigation,
  primaryNavigation,
} from "@/shared/ui/organisms/main-nav-items";
import {
  type AccountSession,
  NavigationAccountSection,
} from "@/shared/ui/organisms/navigation-account-section";
import { NavigationLinkGroup } from "@/shared/ui/organisms/navigation-link-group";

type MobileNavigationMenuProps = {
  accountSession: AccountSession;
};

/** Where the focus goes when the panel closes. */
type FocusAfterClose = "openButton" | "pageTitle" | "pageContent";

/** Hamburger button and side panel with the whole navigation, for phones and tablets. */
function MobileNavigationMenu({ accountSession }: MobileNavigationMenuProps) {
  const { pathname } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const focusAfterClose = useRef<FocusAfterClose>("openButton");

  // The button is hidden on wide screens, so it cannot take the focus back.
  useWideScreenChange((isWideScreen) => {
    if (!isWideScreen || !isMenuOpen) return;
    focusAfterClose.current = "pageContent";
    setIsMenuOpen(false);
  });

  const handleOpenChange = (isOpen: boolean) => {
    focusAfterClose.current = "openButton";
    setIsMenuOpen(isOpen);
  };
  const handleNavigate = () => {
    focusAfterClose.current = "pageTitle";
    setIsMenuOpen(false);
  };
  const handleCloseAutoFocus = (event: Event) => {
    if (focusAfterClose.current === "openButton") return;

    event.preventDefault();
    const focusTarget = document.querySelector<HTMLElement>(
      focusAfterClose.current === "pageTitle" ? "main h1" : "main",
    );

    // The layout may have focused the title while the closing panel still hid
    // the page from screen readers: focus it again so that it is announced.
    if (focusTarget === document.activeElement) focusTarget?.blur();
    focusTarget?.focus();
  };

  return (
    <Dialog open={isMenuOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Abrir menú">
          <Menu />
        </Button>
      </DialogTrigger>

      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onCloseAutoFocus={handleCloseAutoFocus}
          className="fixed inset-y-0 right-0 z-50 flex w-80 max-w-[calc(100%-3rem)] flex-col bg-popover text-popover-foreground shadow-lg outline-none duration-200 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:animate-in data-[state=open]:slide-in-from-right motion-reduce:animate-none"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3">
            <DialogTitle>Menú</DialogTitle>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <DialogClose asChild>
                <Button variant="ghost" size="icon" aria-label="Cerrar menú">
                  <X />
                </Button>
              </DialogClose>
            </div>
          </div>

          <nav
            aria-label="Navegación principal"
            className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 pb-6"
          >
            <NavigationLinkGroup
              title="Secciones"
              navigationItems={primaryNavigation}
              pathname={pathname}
              onNavigate={handleNavigate}
            />
            <NavigationLinkGroup
              title="Catálogos"
              navigationItems={adminNavigation}
              pathname={pathname}
              onNavigate={handleNavigate}
            />
            <NavigationAccountSection
              pathname={pathname}
              accountSession={accountSession}
              onCloseMenu={handleNavigate}
            />
          </nav>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}

export { MobileNavigationMenu, type MobileNavigationMenuProps };
