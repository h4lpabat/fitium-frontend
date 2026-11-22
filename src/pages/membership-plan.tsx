import { zodResolver } from "@hookform/resolvers/zod";
import { Layers, Plus, Tag } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";

import {
  changeStatusPlan,
  editPlan,
  getMembershipPlans,
  getPlanErrorMessage,
  type MembershipPlan,
} from "@/api/membership-plan.api";
import { queryKeys } from "@/api/query-keys";
import {
  getPlanSearchText,
  planColumns,
  planFeatures,
  type PlanTableMeta,
} from "@/columns/membership-plan.columns";
import { ListDataTable } from "@/components/data-table/list-data-table";
import { FormDialog } from "@/components/dialogs/form-dialog";
import {
  StatusToggleDialog,
  type StatusToggleEntity,
  type StatusToggleItem,
} from "@/components/dialogs/status-toggle-dialog";
import { FormField } from "@/components/form/form-field";
import { NumericField } from "@/components/form/numeric-field";
import { PageHeader } from "@/components/page-header";
import { QueryStateView } from "@/components/query-state-view";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/state-view";
import { Button, Input } from "@/components/ui";
import { usePlansQuery } from "@/hooks/queries/use-plans-query";
import { useListTable } from "@/hooks/use-list-table";
import { useResetOnOpen } from "@/hooks/use-reset-on-open";
import { useToastMutation } from "@/hooks/use-toast-mutation";
import { hasChanges } from "@/lib/form/has-changes";

/** Encabezado de la tabla: destino del foco si la fila ya no existe o tras reintentar. */
const LIST_HEADING_ID = "planes-listado";
const focusListHeading = () => document.getElementById(LIST_HEADING_ID);

// ---------------------------------------------------------------------------
// Editar
// ---------------------------------------------------------------------------

const planSchema = z.object({
  name: z
    .string("El nombre es obligatorio.")
    .trim()
    .min(1, "El nombre es obligatorio.")
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(50, "El nombre no puede tener más de 50 caracteres."),

  price: z
    .number({
      error: (issue) =>
        issue.input === undefined || issue.input === null
          ? "Ingresa el precio."
          : "Escribe un precio válido en pesos enteros, sin centavos.",
    })
    .int("El precio debe ser un número entero, sin centavos.")
    .positive("El precio debe ser mayor que cero."),
});

type PlanFormValues = z.infer<typeof planSchema>;

const EMPTY_VALUES: Partial<PlanFormValues> = { name: "", price: undefined };

function PlanEditDialog({
  open,
  onOpenChange,
  plan,
  returnFocusTo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Plan a editar. */
  plan: MembershipPlan | null;
  returnFocusTo?: () => HTMLElement | null;
}) {
  const formId = "plan-edit-form";

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PlanFormValues>({
    resolver: zodResolver(planSchema),
    defaultValues: EMPTY_VALUES,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  // Al abrir, el formulario parte del nombre y el precio actuales.
  useResetOnOpen(
    open,
    plan ? { name: plan.name, price: plan.price } : EMPTY_VALUES,
    reset,
  );

  const mutation = useToastMutation({
    mutationFn: ({ name, price }: PlanFormValues) => {
      if (!plan) {
        throw new Error("No se identificó el plan que se intenta editar.");
      }
      return editPlan(plan.id, name, price);
    },
    invalidateKeys: [queryKeys.plans.all],
    successToast: (_data, { name }) => ({
      title: "Plan actualizado",
      description: `Los cambios de «${name}» se guardaron.`,
    }),
    errorDisplay: "inline",
    errorFallback: "Revisa el nombre e inténtalo de nuevo.",
    getErrorMessage: getPlanErrorMessage,
    onSuccess: () => onOpenChange(false),
  });

  const pending = mutation.isPending || isSubmitting;

  const onSubmit = handleSubmit((values) => {
    if (mutation.isPending) {
      return;
    }
    // El servidor no se entera de una edición sin cambios (ni de espacios).
    if (
      plan &&
      !hasChanges({ name: plan.name, price: plan.price }, values, {
        trim: true,
      })
    ) {
      toast.info("Sin cambios", {
        description: "El plan conserva el mismo nombre y precio.",
      });
      onOpenChange(false);
      return;
    }
    mutation.mutate(values);
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Editar plan"
      description="Cambia el nombre o el precio de este plan."
      formId={formId}
      onSubmit={onSubmit}
      pending={pending}
      isDirty={isDirty}
      submitLabel="Guardar cambios"
      submitDisabled={!plan}
      errorTitle="No pudimos editar el plan"
      errorMessage={mutation.errorMessage}
      onClosed={() => {
        reset(EMPTY_VALUES);
        mutation.reset();
      }}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusListHeading}
    >
      <FormField
        id="plan-edit-name"
        label="Nombre del plan"
        icon={Tag}
        error={errors.name?.message}
      >
        {(control) => (
          <Input
            {...control}
            type="text"
            placeholder="Ej. Mensual, Anual…"
            readOnly={mutation.isPending}
            autoFocus
            {...register("name")}
          />
        )}
      </FormField>

      <NumericField
        control={control}
        name="price"
        id="plan-edit-price"
        label="Precio del plan"
        icon={Tag}
        readOnly={mutation.isPending}
      />
    </FormDialog>
  );
}

// ---------------------------------------------------------------------------
// Activar / desactivar
// ---------------------------------------------------------------------------

const PLAN_ENTITY: StatusToggleEntity = {
  noun: "plan",
  gender: "masculine",
};

const STATUS_DESCRIPTIONS = {
  deactivate:
    "Dejará de aparecer al vender. Las membresías asociadas se conservan.",
  activate: "Volverá a estar disponible para crear membresías.",
};

const STATUS_SUCCESS_DESCRIPTIONS = {
  deactivate: "El plan dejó de estar disponible para crear membresías.",
  activate: "El plan volvió a estar disponible para crear membresías.",
};

/**
 * Estado real en el servidor antes de cambiarlo; `null` si ya no existe.
 * No hay GET /membership-plans/:id: se vuelve a pedir la lista completa. Se
 * llama directo (sin escribir en la caché de la lista) para que un fallo de la
 * pre-lectura no sustituya la tabla por la pantalla de error.
 */
async function getPlanCurrentStatus(id: string): Promise<boolean | null> {
  const plans = await getMembershipPlans();
  return plans.find((item) => item.id === id)?.status ?? null;
}

// ---------------------------------------------------------------------------
// Tabla
// ---------------------------------------------------------------------------

function MembershipPlanTable({
  plans,
  meta,
  busy,
}: {
  plans: MembershipPlan[];
  meta: PlanTableMeta;
  busy: boolean;
}) {
  const list = useListTable({
    features: planFeatures,
    columns: planColumns,
    data: plans,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getPlanSearchText,
  });

  return (
    <ListDataTable
      list={list}
      title="Listado de planes"
      description="Gestiona los planes disponibles para crear membresías."
      headingProps={{ id: LIST_HEADING_ID, tabIndex: -1 }}
      caption="Listado de planes"
      search={{ label: "Buscar planes", placeholder: "Buscar planes…" }}
      empty={
        list.hasSearch
          ? {
              title: "Sin resultados",
              description: "No hay planes que coincidan con la búsqueda.",
            }
          : {
              title: "Sin planes",
              description: "No hay planes para mostrar.",
            }
      }
      busy={busy}
    />
  );
}

function PlanStats({ plans }: { plans: MembershipPlan[] }) {
  const activeCount = plans.filter((plan) => plan.status).length;

  return (
    <section className="grid gap-4 sm:grid-cols-3">
      <StatCard
        label="Total de planes"
        value={plans.length}
        hint="Planes registrados"
        icon={Layers}
      />
      <StatCard
        label="Planes activos"
        value={activeCount}
        hint="Disponibles para vender"
        icon={Tag}
      />
      <StatCard
        label="Planes inactivos"
        value={plans.length - activeCount}
        hint="Ocultos o pausados"
        icon={Tag}
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------

type OpenDialog = "edit" | "status" | null;

function MembershipPlanList() {
  // "Nuevo plan" está pendiente (diálogo de creación desactivado más abajo).
  // El prefijo "_" evita el aviso de variable sin usar sin cambiar nada.
  const [_isCreateOpen, setIsCreateOpen] = useState(false);
  const createButtonRef = useRef<HTMLButtonElement>(null);

  const query = usePlansQuery();

  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  // Copia tomada al abrir: si la lista se recarga, el diálogo no cambia de texto.
  const [selected, setSelected] = useState<MembershipPlan | null>(null);
  const rowTriggerRef = useRef<HTMLElement | null>(null);

  const openForRow = useCallback(
    (dialog: "edit" | "status", plan: MembershipPlan, trigger: HTMLElement) => {
      rowTriggerRef.current = trigger;
      setSelected(plan);
      setOpenDialog(dialog);
    },
    [],
  );

  const tableMeta = useMemo<PlanTableMeta>(
    () => ({
      onEdit: (plan, trigger) => openForRow("edit", plan, trigger),
      onToggleStatus: (plan, trigger) => openForRow("status", plan, trigger),
    }),
    [openForRow],
  );

  const statusItem = useMemo<StatusToggleItem | null>(
    () =>
      selected
        ? { id: selected.id, name: selected.name, active: selected.status }
        : null,
    [selected],
  );

  const handleOpenChange = (dialog: Exclude<OpenDialog, null>) =>
    (open: boolean) => {
      setOpenDialog(open ? dialog : null);
    };
  const getRowTrigger = () => rowTriggerRef.current;

  // Se usará al reactivar el diálogo de "Nuevo plan" (ver bloque comentado):
  // const restoreCreateFocus = useCallback((event: Event) => {
  //   event.preventDefault();
  //   createButtonRef.current?.focus();
  // }, []);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Planes"
        description="Organiza y clasifica los planes de tu negocio de forma eficiente."
        action={
          <Button
            ref={createButtonRef}
            className="bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]"
            onClick={() => setIsCreateOpen(true)}
          >
            <Plus />
            Nuevo plan
          </Button>
        }
      />

      <QueryStateView
        query={query}
        loadingTitle="Cargando planes"
        loadingDescription="Estamos consultando el catálogo de planes registrados."
        errorTitle="No pudimos cargar los planes"
        getErrorMessage={(error) =>
          getPlanErrorMessage(error, "Revisa tu conexión e inténtalo de nuevo.")
        }
        focusTarget={LIST_HEADING_ID}
        isEmpty={(plans) => plans.length === 0}
        empty={
          <EmptyState
            icon={Layers}
            title="Todavía no hay planes"
            description="Crea tu primer plan para empezar a organizar las membresías."
          />
        }
      >
        {(plans, { isRefreshing }) => (
          <>
            <PlanStats plans={plans} />
            <MembershipPlanTable
              plans={plans}
              meta={tableMeta}
              busy={isRefreshing}
            />
          </>
        )}
      </QueryStateView>

      {/* <CategoryCreateDialog
        open={_isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onCloseAutoFocus={restoreCreateFocus}
      />
*/}
      <PlanEditDialog
        open={openDialog === "edit"}
        onOpenChange={handleOpenChange("edit")}
        plan={selected}
        returnFocusTo={getRowTrigger}
      />

      <StatusToggleDialog
        open={openDialog === "status"}
        onOpenChange={handleOpenChange("status")}
        item={statusItem}
        entity={PLAN_ENTITY}
        descriptions={STATUS_DESCRIPTIONS}
        successDescriptions={STATUS_SUCCESS_DESCRIPTIONS}
        queryKey={queryKeys.plans.all}
        getCurrentStatus={getPlanCurrentStatus}
        toggleStatus={changeStatusPlan}
        getErrorMessage={getPlanErrorMessage}
        returnFocusTo={getRowTrigger}
        fallbackFocus={focusListHeading}
      />
    </div>
  );
}

export { MembershipPlanList };
