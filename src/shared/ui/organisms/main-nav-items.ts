import type { LucideIcon } from "lucide-react";
import {
  CreditCard,
  Dumbbell,
  KeyRound,
  Layers,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  Tags,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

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

export {
  accountNavigation,
  adminNavigation,
  matchesPath,
  primaryNavigation,
  type NavigationItem,
};
