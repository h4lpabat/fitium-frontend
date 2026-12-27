import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

import { cn } from "@/shared/utils/utils";

function navLinkItemClassName(isActive: boolean) {
  return cn(
    "flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-sm pointer-coarse:min-h-11 transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
    isActive
      ? "bg-secondary font-semibold text-secondary-foreground"
      : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
  );
}

type NavLinkItemProps = {
  to: string;
  label: string;
  icon: LucideIcon;
  isActive: boolean;
  onNavigate: () => void;
};

function NavLinkItem({
  to,
  label,
  icon: Icon,
  isActive,
  onNavigate,
}: NavLinkItemProps) {
  return (
    <Link
      to={to}
      aria-current={isActive ? "page" : undefined}
      onClick={onNavigate}
      className={navLinkItemClassName(isActive)}
    >
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

export { NavLinkItem, navLinkItemClassName, type NavLinkItemProps };
