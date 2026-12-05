import type { LucideIcon } from "lucide-react";
import { CalendarDays, Dumbbell, Flame, Timer, TrendingUp } from "lucide-react";

import { PageHeader } from "@/shared/ui/atoms/page-header";
import { StatCard } from "@/shared/ui/atoms/stat-card";
import { Badge } from "@/shared/ui/atoms/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/atoms/card";

type Routine = {
  name: string;
  description: string;
  level: "Principiante" | "Intermedio" | "Avanzado";
  duration: string;
  frequency: string;
  icon: LucideIcon;
};

const routines: Routine[] = [
  {
    name: "Fuerza · Tren superior",
    description: "Empuje y tracción con mancuernas, press y remo.",
    level: "Intermedio",
    duration: "45 min",
    frequency: "3 sesiones / semana",
    icon: Dumbbell,
  },
  {
    name: "Full body express",
    description: "Circuito de cuerpo completo para días de poco tiempo.",
    level: "Principiante",
    duration: "30 min",
    frequency: "2 sesiones / semana",
    icon: Timer,
  },
  {
    name: "Hipertrofia · Piernas",
    description: "Sentadilla, peso muerto y trabajo accesorio de glúteo.",
    level: "Avanzado",
    duration: "60 min",
    frequency: "2 sesiones / semana",
    icon: Flame,
  },
];

function levelVariant(level: Routine["level"]) {
  if (level === "Avanzado") return "warning" as const;
  if (level === "Intermedio") return "info" as const;

  return "success" as const;
}

export default function RoutinesPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Rutinas"
        description="Catálogo de rutinas de ejemplo para organizar el entrenamiento de los socios."
        action={<Badge variant="secondary">Próximamente</Badge>}
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Rutinas activas"
          value="12"
          hint="+2 este mes"
          icon={Dumbbell}
        />
        <StatCard
          label="Sesiones programadas"
          value="86"
          hint="Semana del 2 de noviembre"
          icon={CalendarDays}
        />
        <StatCard
          label="Cumplimiento medio"
          value="78 %"
          hint="Últimos 30 días"
          icon={TrendingUp}
        />
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">
            Rutinas destacadas
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Cada tarjeta muestra el enfoque, la duración y la frecuencia de una
            rutina de ejemplo.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {routines.map((routine) => {
            const Icon = routine.icon;

            return (
              <Card key={routine.name}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-xl bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    {routine.name}
                  </CardTitle>
                  <CardDescription>{routine.description}</CardDescription>
                </CardHeader>

                <CardContent>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={levelVariant(routine.level)}>
                      {routine.level}
                    </Badge>
                    <Badge variant="outline">{routine.duration}</Badge>
                    <Badge variant="secondary">{routine.frequency}</Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
