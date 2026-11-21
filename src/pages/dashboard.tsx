import type { LucideIcon } from "lucide-react";
import {
  CreditCard,
  Layers,
  Package,
  ReceiptText,
  Users,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";

import { PageHeader } from "@/components/page-header";
import { QuickLinkCard } from "@/components/quick-link-card";
import { Button } from "@/components/ui";
import { useAuthStore } from "@/store/auth.store";

type QuickLink = {
  to: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

const quickLinks: QuickLink[] = [
  {
    to: "/cajas",
    title: "Caja",
    description: "Abre y cierra turnos, y consulta el historial de cajas.",
    icon: Wallet,
  },
  {
    to: "/ventas",
    title: "Ventas",
    description: "Registra y revisa las ventas del gimnasio.",
    icon: ReceiptText,
  },
  {
    to: "/membresias",
    title: "Membresías",
    description: "Gestiona altas, renovaciones y vencimientos.",
    icon: CreditCard,
  },
  {
    to: "/clientes",
    title: "Clientes",
    description: "Consulta la base de clientes y sus datos de contacto.",
    icon: Users,
  },
  {
    to: "/productos",
    title: "Productos e inventario",
    description: "Controla el catálogo de productos y las existencias.",
    icon: Package,
  },
  {
    to: "/planes",
    title: "Planes",
    description: "Define los planes y beneficios disponibles.",
    icon: Layers,
  },
];

function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const firstName = user?.name.trim().split(/\s+/)[0];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        description={
          firstName
            ? `Hola, ${firstName}. Accede rápidamente a los módulos principales de Fitium.`
            : "Accede rápidamente a los módulos principales de Fitium."
        }
        action={
          <Button
            asChild
            className="bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]"
          >
            <Link to="/cajas">
              <Wallet />
              Ir a caja
            </Link>
          </Button>
        }
      />

      <section aria-labelledby="quick-access-title" className="space-y-4">
        <div className="space-y-1">
          <h2
            id="quick-access-title"
            className="text-lg font-semibold tracking-tight"
          >
            Accesos rápidos
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Los módulos principales de Fitium, a un clic.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quickLinks.map((link) => (
            <QuickLinkCard key={link.to} {...link} />
          ))}
        </div>
      </section>
    </div>
  );
}

export { Dashboard };
