import {
  changeStatusCategory,
  createCategory,
  editCategory,
  getCategories,
  getCategoryById,
  getCategoryErrorMessage,
  type Category,
} from "@/api/category.api";
import {
  isNotFoundError,
  useSafeStatusToggle,
} from "@/hooks/use-safe-status-toggle";
import {
  categoryColumns,
  categoryGlobalFilterFn,
} from "@/columns/category.columns";
import {
  categoryFeatures,
  type CategoryTableMeta,
} from "@/columns/category.features";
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
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTable } from "@tanstack/react-table";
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
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";

const categorySchema = z.object({
  name: z
    .string("El nombre es obligatorio.")
    .trim()
    .min(1, "El nombre es obligatorio.")
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(50, "El nombre no puede tener más de 50 caracteres."),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

function CategoryEditDialog({
  open,
  onOpenChange,
  category,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (open && category) {
      reset({
        name: category.name,
      });
    }
  }, [open, category, reset]);

  const mutation = useMutation({
    mutationFn: ({ name }: CategoryFormValues) => {
      if (!category) {
        throw new Error("No se identificó la categoría que se intenta editar.");
      }

      return editCategory(category.id, name);
    },
    onSuccess: (_category, values) => {
      toast.success("Categoría actualizada", {
        description: `El nombre se cambió a "${values.name}".`,
      });
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("No se pudo actualizar la categoría", {
        description: getCategoryErrorMessage(
          error,
          "Revisa el nombre e inténtalo de nuevo.",
        ),
      });
    },
  });

  function onSubmit(values: CategoryFormValues) {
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
          <DialogTitle>Editar categoría</DialogTitle>
          <DialogDescription>
            Cambia el nombre con el que se muestra esta categoría.
          </DialogDescription>
        </DialogHeader>

        <form id="category-edit-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="category-edit-name">
                Nombre de la categoría
              </Label>
              <div className="relative">
                <Tag
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="category-edit-name"
                  type="text"
                  placeholder="Ej. Suplementos, Ropa, Accesorios…"
                  className="pl-9"
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={
                    errors.name ? "category-edit-name-error" : undefined
                  }
                  readOnly={mutation.isPending}
                  autoFocus
                  {...register("name")}
                />
              </div>
              {errors.name ? (
                <p
                  id="category-edit-name-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            {mutation.isError ? (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>No pudimos editar la categoría</AlertTitle>
                <AlertDescription>
                  {getCategoryErrorMessage(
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
            form="category-edit-form"
            type="submit"
            className={cn(
              "bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]",
              (mutation.isPending || isSubmitting) &&
                "pointer-events-none opacity-50",
            )}
            disabled={!category}
            aria-disabled={mutation.isPending || isSubmitting || !category}
          >
            {mutation.isPending ? <Spinner className="text-current" /> : null}
            {mutation.isPending ? "Guardando…" : "Guardar cambios"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

async function getCategoryCurrentStatus(id: string): Promise<boolean | null> {
  try {
    const category = await getCategoryById(id);
    return category.status;
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }
    throw error;
  }
}

function CategoryStatusDialog({
  open,
  onOpenChange,
  category,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const isDeactivating = category?.status === true;

  const mutation = useSafeStatusToggle({
    queryKey: ["categories"],
    getCurrentStatus: getCategoryCurrentStatus,
    toggleStatus: changeStatusCategory,
    onToggled: () => {
      toast.success(
        isDeactivating ? "Categoría desactivada" : "Categoría activada",
        {
          description: isDeactivating
            ? "La categoría dejó de estar disponible para clasificar productos."
            : "La categoría volvió a estar disponible para clasificar productos.",
        },
      );
      onOpenChange(false);
    },
    onAlreadyInTarget: () => {
      toast.info(
        isDeactivating
          ? "Esta categoría ya estaba desactivada"
          : "Esta categoría ya estaba activa",
        {
          description:
            "Alguien la cambió antes. No se hizo ningún cambio y la lista se actualizó.",
        },
      );
      onOpenChange(false);
    },
    onNotFound: () => {
      toast.warning("Esta categoría ya no existe", {
        description: "No se hizo ningún cambio y la lista se actualizó.",
      });
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("No se pudo cambiar el estado de la categoría", {
        description: getCategoryErrorMessage(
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
            {isDeactivating ? "Desactivar categoría" : "Activar categoría"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isDeactivating
              ? "Dejará de aparecer al vender. Los productos asociados se conservan."
              : "Volverá a estar disponible para clasificar los productos del inventario."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <p className="text-sm text-balance">
          ¿Seguro que deseas {isDeactivating ? "desactivar" : "activar"} la
          categoría <span className="font-semibold">{category?.name}</span>?
        </p>

        {mutation.isError ? (
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertTitle>No pudimos cambiar el estado</AlertTitle>
            <AlertDescription>
              {getCategoryErrorMessage(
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
            disabled={!category}
            aria-disabled={mutation.isPending || !category}
            className={cn(mutation.isPending && "pointer-events-none opacity-50")}
            onClick={(event) => {
              event.preventDefault();

              if (mutation.isPending || !category) {
                return;
              }

              mutation.mutate({ id: category.id, seenStatus: category.status });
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

function CategoryCreateDialog({
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const mutation = useMutation({
    mutationFn: ({ name }: CategoryFormValues) => createCategory(name),
    onSuccess: (_category, values) => {
      toast.success("Categoría creada", {
        description: `"${values.name}" ya está disponible para clasificar productos.`,
      });
      void queryClient.invalidateQueries({ queryKey: ["categories"] });
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("No se pudo crear la categoría", {
        description: getCategoryErrorMessage(
          error,
          "Revisa los datos e inténtalo de nuevo.",
        ),
      });
    },
  });

  function onSubmit(values: CategoryFormValues) {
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
          <DialogTitle>Nueva categoría</DialogTitle>
          <DialogDescription>
            Añade una categoría para organizar los productos del inventario.
          </DialogDescription>
        </DialogHeader>

        <form
          id="category-create-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="category-name">Nombre de la categoría</Label>
              <div className="relative">
                <Tag
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="category-name"
                  type="text"
                  placeholder="Ej. Suplementos, Ropa, Accesorios…"
                  className="pl-9"
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={
                    errors.name ? "category-create-name-error" : undefined
                  }
                  readOnly={mutation.isPending}
                  autoFocus
                  {...register("name")}
                />
              </div>
              {errors.name ? (
                <p
                  id="category-create-name-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            {mutation.isError ? (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>No pudimos crear la categoría</AlertTitle>
                <AlertDescription>
                  {getCategoryErrorMessage(
                    mutation.error,
                    "Revisa los datos e inténtalo de nuevo.",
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
            form="category-create-form"
            type="submit"
            className={cn(
              "bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]",
              (mutation.isPending || isSubmitting) &&
                "pointer-events-none opacity-50",
            )}
            aria-disabled={mutation.isPending || isSubmitting}
          >
            {mutation.isPending ? <Spinner className="text-current" /> : null}
            {mutation.isPending ? "Guardando…" : "Guardar categoría"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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

function CategoryTable({
  categories,
  onEditCategory,
  onChangeCategoryStatus,
  isStatusChangeDisabled,
}: {
  categories: Category[];
  onEditCategory: CategoryTableMeta["onEditCategory"];
  onChangeCategoryStatus: CategoryTableMeta["onChangeCategoryStatus"];
  isStatusChangeDisabled: boolean;
}) {
  const [globalFilter, setGlobalFilter] = useState("");

  const table = useTable({
    features: categoryFeatures,
    columns: categoryColumns,
    data: categories,
    getRowId: (row) => row.id,
    globalFilterFn: categoryGlobalFilterFn,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    autoResetPageIndex: false,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
    },
    enableSortingRemoval: false,
    sortDescFirst: false,
    meta: {
      onEditCategory,
      onChangeCategoryStatus,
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
  const emptyTitle = hasSearch ? "Sin resultados" : "Sin categorías";
  const emptyDescription = hasSearch
    ? "No hay categorías que coincidan con la búsqueda."
    : "No hay categorías para mostrar.";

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
            Listado de categorías
          </h2>
          <p className="text-sm text-muted-foreground">
            Gestiona las categorías disponibles para clasificar artículos.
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
            placeholder="Buscar categorías…"
            aria-label="Buscar categorías"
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
            <TableCaption className="sr-only">
              Listado de categorías
            </TableCaption>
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

function CategoryList() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null,
  );
  const actionTriggerRef = useRef<HTMLElement | null>(null);
  const createButtonRef = useRef<HTMLButtonElement>(null);

  const openEditDialog = useCallback(
    (category: Category, trigger?: HTMLElement | null) => {
      actionTriggerRef.current = trigger ?? null;
      setSelectedCategory(category);
      setIsEditOpen(true);
    },
    [],
  );

  const openStatusDialog = useCallback(
    (category: Category, trigger?: HTMLElement | null) => {
      actionTriggerRef.current = trigger ?? null;
      setSelectedCategory(category);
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
      queryKey: ["categories"],
      queryFn: getCategories,
      retry: false,
    });

  const categories = useMemo(() => data ?? [], [data]);
  const activeCount = useMemo(
    () => categories.filter((c) => c.status).length,
    [categories],
  );
  const inactiveCount = categories.length - activeCount;

  let content: ReactNode;

  if (isPending) {
    content = (
      <LoadingState
        title="Cargando categorías"
        description="Estamos consultando el catálogo de categorías registradas."
      />
    );
  } else if (isError) {
    content = (
      <ErrorState
        title="No pudimos cargar las categorías"
        description={getCategoryErrorMessage(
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
  } else if (categories.length === 0) {
    content = (
      <EmptyState
        icon={Layers}
        title="Todavía no hay categorías"
        description="Crea tu primera categoría para empezar a organizar los productos y el inventario."
      />
    );
  } else {
    content = (
      <CategoryTable
        categories={categories}
        onEditCategory={openEditDialog}
        onChangeCategoryStatus={openStatusDialog}
        isStatusChangeDisabled={isFetching}
      />
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Categorías"
        description="Organiza y clasifica los productos de tu inventario de forma eficiente."
        action={
          <Button
            ref={createButtonRef}
            className="bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]"
            onClick={() => setIsCreateOpen(true)}
          >
            <Plus />
            Nueva categoría
          </Button>
        }
      />

      {isSuccess && categories.length > 0 ? (
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Total de categorías"
            value={categories.length}
            hint="Categorías registradas"
            icon={Layers}
          />
          <StatCard
            label="Categorías activas"
            value={activeCount}
            hint="Disponibles en inventario"
            icon={Tag}
          />
          <StatCard
            label="Categorías inactivas"
            value={inactiveCount}
            hint="Ocultas o pausadas"
            icon={Tag}
          />
        </section>
      ) : null}

      {content}

      <CategoryCreateDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onCloseAutoFocus={restoreCreateFocus}
      />

      <CategoryEditDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        category={selectedCategory}
        onCloseAutoFocus={restoreActionFocus}
      />

      <CategoryStatusDialog
        open={isStatusOpen}
        onOpenChange={setIsStatusOpen}
        category={selectedCategory}
        onCloseAutoFocus={restoreActionFocus}
      />
    </div>
  );
}

export { CategoryList };
