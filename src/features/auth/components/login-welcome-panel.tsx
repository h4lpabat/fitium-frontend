import { IdCard, Package, Wallet, type LucideIcon } from "lucide-react";

import { BarbellIllustration } from "@/features/auth/components/barbell-illustration";
import { IconTile } from "@/shared/ui/atoms/icon-tile";

type WelcomeTask = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const WELCOME_TASKS: WelcomeTask[] = [
  {
    icon: Wallet,
    title: "Caja y ventas",
    description: "Cobra y cuadra el dinero de cada turno.",
  },
  {
    icon: IdCard,
    title: "Membresías",
    description: "Mira quién está al día y a quién se le vence.",
  },
  {
    icon: Package,
    title: "Inventario",
    description: "Controla entradas, salidas y existencias.",
  },
];

const WELCOME_TITLE_ID = "login-welcome-title";

/** Desktop-only companion of the login form: phones go straight to the form. */
function LoginWelcomePanel() {
  return (
    <section
      aria-labelledby={WELCOME_TITLE_ID}
      className="hidden flex-col justify-between gap-10 overflow-hidden rounded-2xl bg-card p-10 shadow-sm ring-1 ring-black/[0.03] lg:flex dark:ring-white/[0.04]"
    >
      <h2
        id={WELCOME_TITLE_ID}
        className="max-w-sm text-3xl font-semibold tracking-tight text-balance"
      >
        Abre la caja y empieza el día
      </h2>

      {/* The bar enters from the panel edge, so it cancels the left padding. */}
      <BarbellIllustration className="-ml-10" />

      <ul className="space-y-5">
        {WELCOME_TASKS.map((task) => (
          <li key={task.title} className="flex items-center gap-4">
            <IconTile icon={task.icon} />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold">{task.title}</p>
              <p className="text-sm text-muted-foreground">
                {task.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export { LoginWelcomePanel };
