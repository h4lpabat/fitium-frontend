import { Ellipsis } from "lucide-react";
import { useState } from "react";

import { useWideScreenChange } from "@/shared/hooks/use-wide-screen-change";
import { Button } from "@/shared/ui/atoms/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/atoms/popover";
import {
  accountNavigation,
  adminNavigation,
  matchesPath,
} from "@/shared/ui/organisms/main-nav-items";
import {
  type AccountSession,
  NavigationAccountSection,
} from "@/shared/ui/organisms/navigation-account-section";
import { NavigationLinkGroup } from "@/shared/ui/organisms/navigation-link-group";
import { cn } from "@/shared/utils/utils";

type MoreNavigationMenuProps = {
  pathname: string;
  accountSession: AccountSession;
};

function MoreNavigationMenu({
  pathname,
  accountSession,
}: MoreNavigationMenuProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isMoreActive =
    pathname === "/login" ||
    [...adminNavigation, ...accountNavigation].some((navigationItem) =>
      matchesPath(pathname, navigationItem),
    );
  const handleMenuClose = () => setIsMenuOpen(false);

  // Narrow screens hide the button and the popover would lose its anchor.
  useWideScreenChange((isWideScreen) => {
    if (!isWideScreen) handleMenuClose();
  });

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
          aria-label="Más: catálogos y cuenta"
        >
          <Ellipsis />
          Más
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        aria-label="Más opciones"
        sideOffset={8}
        className="max-h-[calc(100vh-6rem)] w-72 space-y-2 overflow-y-auto p-2"
      >
        <NavigationLinkGroup
          title="Catálogos"
          navigationItems={adminNavigation}
          pathname={pathname}
          onNavigate={handleMenuClose}
        />
        <NavigationAccountSection
          pathname={pathname}
          accountSession={accountSession}
          onCloseMenu={handleMenuClose}
        />
      </PopoverContent>
    </Popover>
  );
}

export { MoreNavigationMenu, type MoreNavigationMenuProps };
