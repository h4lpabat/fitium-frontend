import {
  changeStatusPlan,
  editPlan,
  getMembershipPlans,
  getPlanErrorMessage,
  type MembershipPlan,
} from "@/api/membership-plan.api";
import { useSafeStatusToggle } from "@/hooks/use-safe-status-toggle";
import {
  planColumns,
  planGlobalFilterFn,
} from "@/columns/membership-plan.columns";
import {
  planFeatures,
  type PlanTableMeta,
} from "@/columns/membership-plan.features";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-view";
import { TablePagination } from "@/components/table-pagination";
import {
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertTitle,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Input,
  Label,
  Spinner,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { NumericInput } from "@/components/ui/numeric-input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTable } from "@tanstack/react-table";
import { cn } from "cn";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Ban,
  CheckCircle2,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Tag,
  TriangleAlert,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";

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

function PlanEditDialog({
  open,
  onOpenChange,
  plan,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: MembershipPlan | null;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const queryClient = useQueryClient();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PlanFormValues>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      name: "",
      price: undefined,
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (open && plan) {
      reset({
        name: plan.name,
        price: plan.price,
      });
    }
  }, [open, plan, reset]);

  const mutation = useMutation({
    mutationFn: ({ name, price }: PlanFormValues) => {
      if (!plan) {
        throw new Error("No se identificó el plan que se intenta editar.");
      }

      return editPlan(plan.id, name, price);
    },
    onSuccess: (_plan, values) => {
      toast.success("Plan actualizado", {
        description: `El nombre se cambió a "${values.name}".`,
      });
      void queryClient.invalidateQueries({ queryKey: ["plans"] });
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("No se pudo actualizar el plan", {
        description: getPlanErrorMessage(
          error,
          "Revisa el nombre o precio e inténtalo de nuevo.",
        ),
      });
    },
  });

  function onSubmit(values: PlanFormValues) {
    if (mutation.isPending) {
      return;
    }

    mutation.mutate(values);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          reset();
          mutation.reset();
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Editar plan</DialogTitle>
          <DialogDescription>
            Cambia el nombre con el que se muestra esta plan.
          </DialogDescription>
        </DialogHeader>

        <form id="plan-edit-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="plan-edit-name">Nombre del plan</Label>
              <div className="relative">
                <Tag
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="plan-edit-name"
                  type="text"
                  placeholder="Ej. Mensual, Anaul…"
                  className="pl-9"
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={
                    errors.name ? "plan-edit-name-error" : undefined
                  }
                  readOnly={mutation.isPending}
                  autoFocus
                  {...register("name")}
                />
              </div>
              {errors.name ? (
                <p
                  id="plan-edit-name-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="price-edit-name">Precio del plan</Label>
              <div className="relative">
                <Tag
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Controller
                  control={control}
                  name="price"
                  render={({ field }) => (
                    <NumericInput
                      id="price-edit-name"
                      className="pl-9"
                      aria-invalid={errors.price ? true : undefined}
                      aria-describedby={
                        errors.price ? "plan-edit-price-error" : undefined
                      }
                      readOnly={mutation.isPending}
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                      ref={field.ref}
                    />
                  )}
                />
              </div>
              {errors.price ? (
                <p
                  id="plan-edit-price-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.price.message}
                </p>
              ) : null}
            </div>

            {mutation.isError ? (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>No pudimos editar el plan</AlertTitle>
                <AlertDescription>
                  {getPlanErrorMessage(
                    mutation.error,
                    "Revisa el nombre e inténtalo de nuevo.",
                  )}
                </AlertDescription>
              </Alert>
            ) : null}
          </div>
        </form>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" type="button">
              Cancelar
            </Button>
          </DialogClose>
          <Button
            form="plan-edit-form"
            type="submit"
            className={cn(
              "bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]",
              (mutation.isPending || isSubmitting) &&
                "pointer-events-none opacity-50",
            )}
            disabled={!plan}
            aria-disabled={mutation.isPending || isSubmitting || !plan}
          >
            {mutation.isPending ? <Spinner className="text-current" /> : null}
            {mutation.isPending ? "Guardando…" : "Guardar cambios"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PlanStatusDialog({
  open,
  onOpenChange,
  plan,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: MembershipPlan | null;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const queryClient = useQueryClient();
  const isDeactivating = plan?.status === true;

  const mutation = useSafeStatusToggle({
    queryKey: ["plans"],
    // No hay GET /membership-plans/:id: se vuelve a pedir la lista completa.
    getCurrentStatus: async (id) => {
      const plans = await queryClient.fetchQuery({
        queryKey: ["plans"],
        queryFn: getMembershipPlans,
        staleTime: 0,
      });
      return plans.find((item) => item.id === id)?.status ?? null;
    },
    toggleStatus: changeStatusPlan,
    onToggled: () => {
      toast.success(isDeactivating ? "Plan desactivado" : "Plan activado", {
        description: isDeactivating
          ? "El plan dejó de estar disponible para crear membresias."
          : "El plan volvió a estar disponible para crear membresias.",
      });
      onOpenChange(false);
    },
    onAlreadyInTarget: () => {
      toast.info(
        isDeactivating
          ? "Este plan ya estaba desactivado"
          : "Este plan ya estaba activo",
        {
          description:
            "Alguien lo cambió antes. No se hizo ningún cambio y la lista se actualizó.",
        },
      );
      onOpenChange(false);
    },
    onNotFound: () => {
      toast.warning("Este plan ya no existe", {
        description: "No se hizo ningún cambio y la lista se actualizó.",
      });
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("No se pudo cambiar el estado del plan", {
        description: getPlanErrorMessage(
          error,
          "No se pudo cambiar el estado. Inténtalo de nuevo.",
        ),
      });
    },
  });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          mutation.reset();
        }
        onOpenChange(nextOpen);
      }}
    >
      <AlertDialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <AlertDialogHeader>
          <AlertDialogMedia
            className={
              isDeactivating ? undefined : "bg-success/10 text-success"
            }
          >
            {isDeactivating ? <Ban /> : <CheckCircle2 />}
          </AlertDialogMedia>
          <AlertDialogTitle>
            {isDeactivating ? "Desactivar plan" : "Activar plan"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isDeactivating
              ? "Dejará de aparecer al vender. Las membresias asociadas se conservan."
              : "Volverá a estar disponible para crear membresias."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <p className="text-sm text-balance">
          ¿Seguro que deseas {isDeactivating ? "desactivar" : "activar"} el plan{" "}
          <span className="font-semibold">{plan?.name}</span>?
        </p>

        {mutation.isError ? (
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertTitle>No pudimos cambiar el estado</AlertTitle>
            <AlertDescription>
              {getPlanErrorMessage(
                mutation.error,
                "No se pudo cambiar el estado. Inténtalo de nuevo.",
              )}
            </AlertDescription>
          </Alert>
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={mutation.isPending}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            variant={isDeactivating ? "destructive" : "default"}
            disabled={!plan}
            aria-disabled={mutation.isPending || !plan}
            className={cn(
              mutation.isPending && "pointer-events-none opacity-50",
            )}
            onClick={(event) => {
              event.preventDefault();

              if (mutation.isPending || !plan) {
                return;
              }

              mutation.mutate({ id: plan.id, seenStatus: plan.status });
            }}
          >
            {mutation.isPending ? (
              <Spinner className="text-current" />
            ) : isDeactivating ? (
              <Ban />
            ) : (
              <CheckCircle2 />
            )}
            {mutation.isPending
              ? "Guardando…"
              : isDeactivating
                ? "Desactivar"
                : "Activar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function getPageItems(
  currentPage: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis",
    totalPages,
  ];
}

function MembershipPlanTable({
  plans,
  onEditPlan,
  onChangePlanStatus,
  isStatusChangeDisabled,
}: {
  plans: MembershipPlan[];
  onEditPlan: PlanTableMeta["onEditPlan"];
  onChangePlanStatus: PlanTableMeta["onChangePlanStatus"];
  isStatusChangeDisabled: boolean;
}) {
  const [globalFilter, setGlobalFilter] = useState("");

  const table = useTable({
    features: planFeatures,
    columns: planColumns,
    data: plans,
    getRowId: (row) => row.id,
    globalFilterFn: planGlobalFilterFn,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    autoResetPageIndex: false,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
    },
    enableSortingRemoval: false,
    sortDescFirst: false,
    meta: {
      onEditPlan,
      onChangePlanStatus,
      isStatusChangeDisabled,
    },
  });

  const pagination = table.state.pagination;
  const pageCount = Math.max(1, table.getPageCount());
  const pageIndex = Math.min(pagination.pageIndex, pageCount - 1);
  const pageSize = pagination.pageSize;
  const currentPage = pageIndex + 1;
  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageRows = table.getRowModel().rows;
  const rangeStart = filteredCount === 0 ? 0 : pageIndex * pageSize + 1;
  const rangeEnd = Math.min((pageIndex + 1) * pageSize, filteredCount);
  const pageItems = getPageItems(currentPage, pageCount);

  const hasSearch = globalFilter.trim().length > 0;
  const emptyTitle = hasSearch ? "Sin resultados" : "Sin planes";
  const emptyDescription = hasSearch
    ? "No hay planes que coincidan con la búsqueda."
    : "No hay planes para mostrar.";

  function goToPage(nextPage: number) {
    table.setPageIndex(Math.min(Math.max(nextPage, 0), pageCount - 1));
  }

  return (
    <section
      data-slot="data-table"
      className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="space-y-1">
          <h2 className="text-base font-medium tracking-tight">
            Listado de planes
          </h2>
          <p className="text-sm text-muted-foreground">
            Gestiona los planes disponibles para crear membresias.
          </p>
        </div>

        <div className="relative w-full sm:w-56">
          <Search
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={globalFilter}
            onChange={(event) => {
              setGlobalFilter(event.target.value);
              table.setPageIndex(0);
            }}
            placeholder="Buscar planes…"
            aria-label="Buscar planes"
            className="pl-9"
          />
        </div>
      </header>

      {pageRows.length === 0 ? (
        <div className="px-5 pb-5">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Search aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>{emptyTitle}</EmptyTitle>
              <EmptyDescription>{emptyDescription}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <>
          <Table containerClassName="rounded-none bg-transparent shadow-none ring-0">
            <TableCaption className="sr-only">Listado de planes</TableCaption>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();

                    return (
                      <TableHead
                        key={header.id}
                        className={
                          header.column.columnDef.meta?.headerClassName
                        }
                        aria-sort={
                          canSort
                            ? sorted === "asc"
                              ? "ascending"
                              : sorted === "desc"
                                ? "descending"
                                : "none"
                            : undefined
                        }
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="-ml-1 inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-left font-medium transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            <table.FlexRender header={header} />
                            {sorted === "asc" ? (
                              <ArrowUp
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            ) : sorted === "desc" ? (
                              <ArrowDown
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            ) : (
                              <ArrowUpDown
                                className="size-3.5 text-muted-foreground/70"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ) : (
                          <table.FlexRender header={header} />
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {pageRows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cell.column.columnDef.meta?.className}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <TablePagination
            currentPage={currentPage}
            pageCount={pageCount}
            pageItems={pageItems}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            total={filteredCount}
            onPageChange={(page) => goToPage(page - 1)}
          />
        </>
      )}
    </section>
  );
}

function MembershipPlanList() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlan | null>(null);
  const actionTriggerRef = useRef<HTMLElement | null>(null);
  const createButtonRef = useRef<HTMLButtonElement>(null);

  const openEditDialog = useCallback(
    (plan: MembershipPlan, trigger?: HTMLElement | null) => {
      actionTriggerRef.current = trigger ?? null;
      setSelectedPlan(plan);
      setIsEditOpen(true);
    },
    [],
  );

  const openStatusDialog = useCallback(
    (plan: MembershipPlan, trigger?: HTMLElement | null) => {
      actionTriggerRef.current = trigger ?? null;
      setSelectedPlan(plan);
      setIsStatusOpen(true);
    },
    [],
  );

  const restoreActionFocus = useCallback((event: Event) => {
    event.preventDefault();
    actionTriggerRef.current?.focus();
  }, []);

  const restoreCreateFocus = useCallback((event: Event) => {
    event.preventDefault();
    createButtonRef.current?.focus();
  }, []);

  const { data, error, isError, isFetching, isPending, isSuccess, refetch } =
    useQuery({
      queryKey: ["plans"],
      queryFn: getMembershipPlans,
      retry: false,
    });

  const plans = useMemo(() => data ?? [], [data]);
  const activeCount = useMemo(
    () => plans.filter((c) => c.status).length,
    [plans],
  );
  const inactiveCount = plans.length - activeCount;

  let content: ReactNode;

  if (isPending) {
    content = (
      <LoadingState
        title="Cargando planes"
        description="Estamos consultando el catálogo de planes registrados."
      />
    );
  } else if (isError) {
    content = (
      <ErrorState
        title="No pudimos cargar los planes"
        description={getPlanErrorMessage(
          error,
          "Revisa tu conexión e inténtalo de nuevo.",
        )}
        actions={
          <Button onClick={() => void refetch()} disabled={isFetching}>
            {isFetching ? <Spinner className="text-current" /> : <RotateCcw />}
            Reintentar
          </Button>
        }
      />
    );
  } else if (plans.length === 0) {
    content = (
      <EmptyState
        icon={Layers}
        title="Todavía no hay planes"
        description="Crea tu primer plan para empezar a organizar las membresias."
      />
    );
  } else {
    content = (
      <MembershipPlanTable
        plans={plans}
        onEditPlan={openEditDialog}
        onChangePlanStatus={openStatusDialog}
        isStatusChangeDisabled={isFetching}
      />
    );
  }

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

      {isSuccess && plans.length > 0 ? (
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
            hint="Disponibles en inventario"
            icon={Tag}
          />
          <StatCard
            label="Planes inactivos"
            value={inactiveCount}
            hint="Ocultos o pausados"
            icon={Tag}
          />
        </section>
      ) : null}

      {content}

      {/* <CategoryCreateDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onCloseAutoFocus={restoreCreateFocus}
      />
*/}
      <PlanEditDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        plan={selectedPlan}
        onCloseAutoFocus={restoreActionFocus}
      />

      <PlanStatusDialog
        open={isStatusOpen}
        onOpenChange={setIsStatusOpen}
        plan={selectedPlan}
        onCloseAutoFocus={restoreActionFocus}
      />
    </div>
  );
}

export { MembershipPlanList };
