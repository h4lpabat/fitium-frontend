import type { LucideIcon } from "lucide-react";
import {
  CreditCard,
  Dumbbell,
  Ellipsis,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Package,
  ReceiptText,
  Settings,
  Tags,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { logout } from "@/api/auth.api";
import {
  Avatar,
  AvatarFallback,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth.store";

type NavigationItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  aliases?: string[];
};

const primaryNavigation: NavigationItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/cajas", label: "Caja", icon: Wallet, aliases: ["/abrir", "/cerrar"] },
  { to: "/ventas", label: "Ventas", icon: ReceiptText },
  { to: "/membresias", label: "Membresías", icon: CreditCard },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/productos", label: "Productos e inventario", icon: Package },
  { to: "/planes", label: "Planes", icon: Layers },
];

const adminNavigation: NavigationItem[] = [
  { to: "/administracion", label: "Administración", icon: Settings, end: true },
  { to: "/categorias", label: "Categorías", icon: Tags, end: true },
  { to: "/rutinas", label: "Rutinas", icon: Dumbbell, end: true },
];

const accountNavigation: NavigationItem[] = [
  { to: "/mi-cuenta", label: "Mi cuenta", icon: UserRound, end: true },
  {
    to: "/mi-cuenta/contrasena",
    label: "Cambiar contraseña",
    icon: KeyRound,
    end: true,
  },
];

function matchesPath(pathname: string, item: NavigationItem) {
  if (item.end) {
    return pathname === item.to;
  }

  return (
    pathname === item.to ||
    pathname.startsWith(`${item.to}/`) ||
    Boolean(
      item.aliases?.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`),
      ),
    )
  );
}

function getInitials(name?: string) {
  if (!name) {
    return "?";
  }

  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function secondaryLinkClass(active: boolean) {
  return cn(
    "flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
    active
      ? "bg-card text-foreground shadow-xs"
      : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
  );
}

function SecondaryLink({
  item,
  pathname,
  onNavigate,
}: {
  item: NavigationItem;
  pathname: string;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  const active = matchesPath(pathname, item);

  return (
    <Link
      to={item.to}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={secondaryLinkClass(active)}
    >
      <Icon className="size-4" aria-hidden="true" />
      {item.label}
    </Link>
  );
}

function MainNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [moreOpen, setMoreOpen] = useState(false);

  const adminActive = adminNavigation.some((item) =>
    matchesPath(pathname, item),
  );
  const accountActive =
    accountNavigation.some((item) => matchesPath(pathname, item)) ||
    pathname === "/login";
  const moreActive = adminActive || accountActive;

  async function handleLogout() {
    let revoked = false;

    try {
      // Revoca la sesión en el backend antes de borrar los tokens locales.
      await logout();
      revoked = true;
    } catch {
      // Aunque falle la red, la sesión local se cierra para no dejar la UI
      // en un estado autenticado sin tokens utilizables.
    } finally {
      if (revoked) {
        toast.success("Sesión cerrada", {
          description: "Has cerrado sesión correctamente.",
        });
      } else {
        toast.error("No se pudo revocar la sesión en el servidor", {
          description: "La sesión local se cerró de todos modos.",
        });
      }

      clearSession();
      queryClient.clear();
      setMoreOpen(false);
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="order-last flex w-full min-w-0 items-center gap-2 xl:order-none xl:w-auto">
      <nav
        aria-label="Navegación principal"
        className="min-w-0 flex-1 xl:flex-none"
      >
        <ul className="flex items-center gap-1 overflow-x-auto rounded-full bg-muted/50 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {primaryNavigation.map((item) => {
            const Icon = item.icon;
            const active = matchesPath(pathname, item);

            return (
              <li key={item.to} className="shrink-0">
                <Link
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <Popover open={moreOpen} onOpenChange={setMoreOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "shrink-0 rounded-full",
              moreActive && "border-primary/40 bg-primary/10 text-foreground",
            )}
            aria-label="Más: administración y cuenta"
          >
            <Ellipsis />
            <span className="hidden sm:inline">Más</span>
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          sideOffset={8}
          className="max-h-[calc(100vh-6rem)] w-72 overflow-y-auto p-2"
        >
          <div className="rounded-xl bg-muted/30 p-1.5">
            <p className="px-2 py-1 text-xs font-medium text-muted-foreground">
              Administración
            </p>
            {adminNavigation.map((item) => (
              <SecondaryLink
                key={item.to}
                item={item}
                pathname={pathname}
                onNavigate={() => setMoreOpen(false)}
              />
            ))}
          </div>

          <div className="mt-2 rounded-xl bg-muted/30 p-1.5">
            <p className="px-2 py-1 text-xs font-medium text-muted-foreground">
              Mi cuenta
            </p>

            {user ? (
              <>
                <div className="mb-1 flex items-center gap-2 rounded-xl bg-card/70 px-2 py-2">
                  <Avatar size="sm">
                    <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Sesión activa
                    </p>
                  </div>
                </div>

                {accountNavigation.map((item) => (
                  <SecondaryLink
                    key={item.to}
                    item={item}
                    pathname={pathname}
                    onNavigate={() => setMoreOpen(false)}
                  />
                ))}

                <button
                  type="button"
                  onClick={handleLogout}
                  className={secondaryLinkClass(false)}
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
                  aria-current={pathname === "/login" ? "page" : undefined}
                  onClick={() => setMoreOpen(false)}
                  className={secondaryLinkClass(pathname === "/login")}
                >
                  <LogIn className="size-4" aria-hidden="true" />
                  Iniciar sesión
                </Link>
              </>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export { MainNav };
