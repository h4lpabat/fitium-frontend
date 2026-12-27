import { useId } from "react";

import { NavLinkItem } from "@/shared/ui/molecules/nav-link-item";
import {
  matchesPath,
  type NavigationItem,
} from "@/shared/ui/organisms/main-nav-items";

type NavigationLinkGroupProps = {
  title: string;
  navigationItems: NavigationItem[];
  pathname: string;
  onNavigate: () => void;
};

/** Titled list of links inside a menu. */
function NavigationLinkGroup({
  title,
  navigationItems,
  pathname,
  onNavigate,
}: NavigationLinkGroupProps) {
  const titleId = useId();

  return (
    <div className="rounded-xl bg-muted/30 p-1.5">
      <p
        id={titleId}
        className="px-2 py-1 text-xs font-medium text-muted-foreground"
      >
        {title}
      </p>
      <ul aria-labelledby={titleId}>
        {navigationItems.map((navigationItem) => (
          <li key={navigationItem.to}>
            <NavLinkItem
              to={navigationItem.to}
              label={navigationItem.label}
              icon={navigationItem.icon}
              isActive={matchesPath(pathname, navigationItem)}
              onNavigate={onNavigate}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

export { NavigationLinkGroup, type NavigationLinkGroupProps };
