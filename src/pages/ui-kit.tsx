import * as React from "react";
import {
  Activity,
  Bell,
  CalendarDays,
  Check,
  CircleAlert,
  CreditCard,
  Download,
  Dumbbell,
  Inbox,
  Info,
  Pencil,
  Trash2,
  TriangleAlert,
  UserPlus,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { formatCurrency } from "@/lib/format";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  Badge,
  Button,
  Calendar,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  DataTable,
  DatePicker,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Spinner,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Toggle,
  type DataTableColumn,
} from "@/components/ui";
import { formatDate } from "@/lib/format";

type MemberStatus = "Activo" | "Pausado" | "Inactivo";

type Member = {
  id: string;
  name: string;
  initials: string;
  email: string;
  plan: "Mensual" | "Trimestral" | "Anual";
  status: MemberStatus;
  joinedAt: string;
};

const initialDate = new Date();

const members: Member[] = [
  {
    id: "m-01",
    name: "Lucía Fernández",
    initials: "LF",
    email: "lucia@fitium.app",
    plan: "Anual",
    status: "Activo",
    joinedAt: "12 sep 2026",
  },
  {
    id: "m-02",
    name: "Marcos Rivas",
    initials: "MR",
    email: "marcos@fitium.app",
    plan: "Trimestral",
    status: "Activo",
    joinedAt: "03 ago 2026",
  },
  {
    id: "m-03",
    name: "Elena Ortega",
    initials: "EO",
    email: "elena@fitium.app",
    plan: "Mensual",
    status: "Pausado",
    joinedAt: "27 jul 2026",
  },
  {
    id: "m-04",
    name: "Javier Molina",
    initials: "JM",
    email: "javier@fitium.app",
    plan: "Anual",
    status: "Activo",
    joinedAt: "18 jun 2026",
  },
  {
    id: "m-05",
    name: "Sara Vidal",
    initials: "SV",
    email: "sara@fitium.app",
    plan: "Trimestral",
    status: "Inactivo",
    joinedAt: "02 may 2026",
  },
  {
    id: "m-06",
    name: "Diego Serrano",
    initials: "DS",
    email: "diego@fitium.app",
    plan: "Mensual",
    status: "Activo",
    joinedAt: "21 abr 2026",
  },
  {
    id: "m-07",
    name: "Nerea Campos",
    initials: "NC",
    email: "nerea@fitium.app",
    plan: "Anual",
    status: "Pausado",
    joinedAt: "09 mar 2026",
  },
  {
    id: "m-08",
    name: "Álvaro Peña",
    initials: "AP",
    email: "alvaro@fitium.app",
    plan: "Mensual",
    status: "Activo",
    joinedAt: "15 feb 2026",
  },
];

function StatusBadge({ status }: { status: MemberStatus }) {
  if (status === "Activo") {
    return <Badge variant="success">Activo</Badge>;
  }

  if (status === "Pausado") {
    return <Badge variant="warning">Pausado</Badge>;
  }

  return (
    <Badge
      variant="outline"
      className="border-transparent bg-muted text-muted-foreground"
    >
      Inactivo
    </Badge>
  );
}

function DeleteMemberDialog({ member }: { member: Member }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Eliminar ${member.name}`}
        >
          <Trash2 />
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <Trash2 />
          </AlertDialogMedia>
          <AlertDialogTitle>Eliminar socio</AlertDialogTitle>
          <AlertDialogDescription>
            Esta acción quitará a {member.name} de la base de socios. No se
            puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive">Eliminar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const columns: DataTableColumn<Member>[] = [
  {
    id: "name",
    header: "Socio",
    sortable: true,
    sortValue: (member) => member.name,
    cell: (member) => (
      <div className="flex items-center gap-3">
        <Avatar>
          <AvatarFallback>{member.initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="font-medium">{member.name}</p>
          <p className="text-xs text-muted-foreground">{member.email}</p>
        </div>
      </div>
    ),
  },
  {
    id: "plan",
    header: "Plan",
    headerClassName: "hidden md:table-cell",
    className: "hidden md:table-cell",
    cell: (member) => <Badge variant="secondary">{member.plan}</Badge>,
  },
  {
    id: "status",
    header: "Estado",
    cell: (member) => <StatusBadge status={member.status} />,
  },
  {
    id: "joinedAt",
    header: "Alta",
    headerClassName: "hidden lg:table-cell",
    className: "hidden lg:table-cell",
    sortable: true,
    sortValue: (member) => member.joinedAt,
    cell: (member) => (
      <span className="text-muted-foreground">{member.joinedAt}</span>
    ),
  },
  {
    id: "actions",
    header: <span className="sr-only">Acciones</span>,
    headerClassName: "w-24 text-right",
    className: "text-right",
    cell: (member) => (
      <div className="flex items-center justify-end gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Editar ${member.name}`}
        >
          <Pencil />
        </Button>
        <DeleteMemberDialog member={member} />
      </div>
    ),
  },
];

function MemberForm({ idPrefix }: { idPrefix: string }) {
  const [date, setDate] = React.useState<Date | undefined>(initialDate);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-name`}>Nombre</Label>
          <Input
            id={`${idPrefix}-name`}
            placeholder="Lucía Fernández"
            autoComplete="name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-email`}>Correo</Label>
          <Input
            id={`${idPrefix}-email`}
            type="email"
            placeholder="lucia@fitium.app"
            autoComplete="email"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-plan`}>Plan</Label>
          <Select defaultValue="anual">
            <SelectTrigger id={`${idPrefix}-plan`} className="w-full">
              <SelectValue placeholder="Selecciona un plan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mensual">Mensual</SelectItem>
              <SelectItem value="trimestral">Trimestral</SelectItem>
              <SelectItem value="anual">Anual</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-date`}>Fecha de alta</Label>
          <DatePicker id={`${idPrefix}-date`} value={date} onChange={setDate} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-notes`}>Notas</Label>
        <Textarea
          id={`${idPrefix}-notes`}
          placeholder="Lesión de rodilla, prefiere entrenar por la mañana…"
        />
      </div>

      <div className="flex items-center justify-between gap-4 rounded-xl bg-muted/30 px-4 py-3">
        <div className="space-y-0.5">
          <Label htmlFor={`${idPrefix}-notify`}>Avisos por correo</Label>
          <p className="text-xs text-muted-foreground">
            Recordatorio de renovación de cuota.
          </p>
        </div>
        <Switch id={`${idPrefix}-notify`} defaultChecked />
      </div>
    </div>
  );
}

function NewMemberDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]">
          <UserPlus />
          Nuevo socio
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuevo socio</DialogTitle>
          <DialogDescription>
            Vista de ejemplo sin persistencia. Completa los datos para
            previsualizar el alta.
          </DialogDescription>
        </DialogHeader>

        <MemberForm idPrefix="nuevo-socio" />

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button className="bg-ember text-primary-foreground">
              Guardar cambios
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AgendaCard() {
  const [date, setDate] = React.useState<Date | undefined>(initialDate);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Agenda</CardTitle>
        <CardDescription>
          Calendario mensual y selector de fecha en un popover.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          className="mx-auto"
        />

        <div className="space-y-2">
          <Label htmlFor="agenda-date">Fecha seleccionada</Label>
          <DatePicker id="agenda-date" value={date} onChange={setDate} />
        </div>
      </CardContent>

      <CardFooter className="justify-between">
        <span className="text-sm text-muted-foreground">
          {date ? formatDate(date) : "Sin fecha"}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setDate(initialDate)}
        >
          Hoy
        </Button>
      </CardFooter>
    </Card>
  );
}

function LoadingCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cargando</CardTitle>
        <CardDescription>
          Estados de esqueleto y spinner para contenido diferido.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarFallback>LF</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Spinner />
        </div>
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-3/4" />
      </CardContent>

      <CardFooter>
        <Button variant="outline" size="sm" disabled>
          <Spinner className="text-current" />
          Cargando…
        </Button>
      </CardFooter>
    </Card>
  );
}

function EmptyCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sin rutinas</CardTitle>
        <CardDescription>Estado vacío con acción secundaria.</CardDescription>
      </CardHeader>

      <CardContent>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox />
            </EmptyMedia>
            <EmptyTitle>Sin rutinas asignadas</EmptyTitle>
            <EmptyDescription>
              Cuando crees una rutina para este socio aparecerá aquí.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" size="sm">
              <Dumbbell />
              Crear rutina
            </Button>
          </EmptyContent>
        </Empty>
      </CardContent>
    </Card>
  );
}

function PreferencesCard() {
  const [showMetrics, setShowMetrics] = React.useState(true);
  const [reminders, setReminders] = React.useState(true);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Preferencias</CardTitle>
        <CardDescription>
          Switch y toggle con estados semánticos.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-center justify-between gap-4 rounded-xl bg-muted/30 px-4 py-3">
          <div className="space-y-0.5">
            <Label htmlFor="pref-reminders">Recordatorios</Label>
            <p className="text-xs text-muted-foreground">
              Avisar antes de cada sesión.
            </p>
          </div>
          <Switch
            id="pref-reminders"
            checked={reminders}
            onCheckedChange={setReminders}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Toggle
            pressed={showMetrics}
            onPressedChange={setShowMetrics}
            aria-label="Mostrar métricas"
          >
            <Activity />
            Métricas
          </Toggle>
          <Toggle variant="outline" pressed aria-label="Mostrar avisos">
            <Bell />
            Avisos
          </Toggle>
        </div>
      </CardContent>
    </Card>
  );
}

function TabsCards() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumen del socio</CardTitle>
        <CardDescription>
          Tabs por defecto (pill) y tabs de línea.
        </CardDescription>
        <CardAction>
          <Badge variant="secondary">Anual</Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-5">
        <Tabs defaultValue="resumen">
          <TabsList>
            <TabsTrigger value="resumen">Resumen</TabsTrigger>
            <TabsTrigger value="pagos">Pagos</TabsTrigger>
            <TabsTrigger value="rutinas">Rutinas</TabsTrigger>
          </TabsList>
          <TabsContent value="resumen" className="space-y-2 pt-3">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Lucía entrena tres días por semana y mantiene una racha de seis
              semanas consecutivas.
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="success">Activo</Badge>
              <Badge variant="info">Nuevo</Badge>
            </div>
          </TabsContent>
          <TabsContent value="pagos" className="pt-3">
            <p className="text-sm text-muted-foreground">
              Último pago registrado el 12 de septiembre de 2026.
            </p>
          </TabsContent>
          <TabsContent value="rutinas" className="pt-3">
            <p className="text-sm text-muted-foreground">
              Fuerza · 3 sesiones semanales · nivel intermedio.
            </p>
          </TabsContent>
        </Tabs>

        <Tabs defaultValue="hoy">
          <TabsList variant="line">
            <TabsTrigger value="hoy">Hoy</TabsTrigger>
            <TabsTrigger value="semana">Semana</TabsTrigger>
            <TabsTrigger value="mes">Mes</TabsTrigger>
          </TabsList>
          <TabsContent value="hoy" className="pt-3">
            <p className="text-sm text-muted-foreground">
              Tres sesiones programadas para hoy.
            </p>
          </TabsContent>
          <TabsContent value="semana" className="pt-3">
            <p className="text-sm text-muted-foreground">
              Doce sesiones completadas esta semana.
            </p>
          </TabsContent>
          <TabsContent value="mes" className="pt-3">
            <p className="text-sm text-muted-foreground">
              Ocupación media del 78 % durante el mes.
            </p>
          </TabsContent>
        </Tabs>
      </CardContent>

      <CardFooter>
        <span className="text-sm text-muted-foreground">
          Actualizado hace 2 minutos
        </span>
      </CardFooter>
    </Card>
  );
}

export default function UiKitPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Kit de componentes"
        description="Vista de ejemplo del sistema visual de Fitium. Los componentes siguen las reglas de UI_RULES.md y no guardan datos."
        action={<NewMemberDialog />}
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Socios activos"
          value="248"
          hint="+12 este mes"
          icon={Users}
        />
        <StatCard
          label="Cuotas cobradas"
          value={formatCurrency(18_420)}
          hint="Septiembre 2026"
          icon={CreditCard}
        />
        <StatCard
          label="Sesiones esta semana"
          value="164"
          hint="78 % de ocupación"
          icon={CalendarDays}
        />
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">
            Datos de ejemplo
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Tabla de datos con búsqueda, ordenación, paginación y acciones por
            fila.
          </p>
        </div>

        <DataTable
          data={members}
          columns={columns}
          getRowId={(member) => member.id}
          title="Socios"
          description="Base de socios de ejemplo."
          searchable
          searchValue={(member) => `${member.name} ${member.email}`}
          searchPlaceholder="Buscar socio…"
          pageSize={5}
          initialSort={{ id: "name", direction: "asc" }}
          emptyTitle="Sin socios"
          emptyDescription="Prueba con otro nombre o correo."
          toolbar={
            <Button variant="outline" size="sm">
              <Download />
              Exportar
            </Button>
          }
        />
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">
            Acciones y formularios
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Botones, badges, avatares y controles de formulario con sus estados
            semánticos.
          </p>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[1.1fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Acciones y estados</CardTitle>
              <CardDescription>
                Variantes de botón, badges semánticos y avatares.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="flex flex-wrap gap-2">
                <Button>Guardar cambios</Button>
                <Button variant="outline">Exportar</Button>
                <Button variant="secondary">Duplicar</Button>
                <Button variant="ghost">Cancelar</Button>
                <Button variant="destructive">Eliminar</Button>
                <Button variant="link">Ver detalle</Button>
                <Button variant="ghost" size="icon" aria-label="Editar socio">
                  <Pencil />
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge>Principal</Badge>
                <Badge variant="secondary">Plan anual</Badge>
                <Badge variant="success">Activo</Badge>
                <Badge variant="warning">Pausado</Badge>
                <Badge
                  variant="outline"
                  className="border-transparent bg-muted text-muted-foreground"
                >
                  Inactivo
                </Badge>
                <Badge variant="destructive">Vencido</Badge>
                <Badge variant="info">Nuevo</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <Avatar>
                  <AvatarFallback>LF</AvatarFallback>
                </Avatar>
                <Avatar size="lg">
                  <AvatarFallback>MR</AvatarFallback>
                </Avatar>
                <AvatarGroup>
                  <Avatar>
                    <AvatarFallback>LF</AvatarFallback>
                  </Avatar>
                  <Avatar>
                    <AvatarFallback>MR</AvatarFallback>
                  </Avatar>
                  <Avatar>
                    <AvatarFallback>EO</AvatarFallback>
                  </Avatar>
                  <AvatarGroupCount>+4</AvatarGroupCount>
                </AvatarGroup>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Formulario de alta</CardTitle>
              <CardDescription>
                Controles con label, id y foco visible.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MemberForm idPrefix="formulario" />
            </CardContent>
            <CardFooter className="justify-end gap-2">
              <Button variant="outline">Cancelar</Button>
              <Button>Guardar cambios</Button>
            </CardFooter>
          </Card>
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          <Alert>
            <Check />
            <AlertTitle>Cambios guardados</AlertTitle>
            <AlertDescription>
              La ficha de Lucía Fernández se ha actualizado.
            </AlertDescription>
          </Alert>

          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>No se pudo cobrar</AlertTitle>
            <AlertDescription>
              Revisa el método de pago antes de reintentar.
            </AlertDescription>
          </Alert>

          <Alert variant="warning">
            <TriangleAlert />
            <AlertTitle>Cuota próxima a vencer</AlertTitle>
            <AlertDescription>
              El plan de Elena Ortega se renueva en tres días.
            </AlertDescription>
          </Alert>

          <Alert variant="info">
            <Info />
            <AlertTitle>Sesión reprogramada</AlertTitle>
            <AlertDescription>
              La sesión del viernes pasa al sábado a las 10:00.
            </AlertDescription>
          </Alert>
        </div>
      </section>

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">
            Superficies y navegación
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Tabs, calendario, estados vacíos y de carga.
          </p>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <TabsCards />
          <AgendaCard />
          <PreferencesCard />
          <EmptyCard />
          <LoadingCard />
        </div>
      </section>
    </div>
  );
}
