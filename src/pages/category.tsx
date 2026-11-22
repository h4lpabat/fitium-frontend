import { zodResolver } from "@hookform/resolvers/zod";
import { Layers, Plus, Tag } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";

import {
  changeStatusCategory,
  createCategory,
  editCategory,
  getCategoryById,
  getCategoryErrorMessage,
  type Category,
} from "@/api/category.api";
import { queryKeys } from "@/api/query-keys";
import {
  categoryColumns,
  categoryFeatures,
  getCategorySearchText,
  type CategoryTableMeta,
} from "@/columns/category.columns";
import { ListDataTable } from "@/components/data-table/list-data-table";
import { FormDialog } from "@/components/dialogs/form-dialog";
import {
  StatusToggleDialog,
  type StatusToggleEntity,
  type StatusToggleItem,
} from "@/components/dialogs/status-toggle-dialog";
import { FormField } from "@/components/form/form-field";
import { PageHeader } from "@/components/page-header";
import { QueryStateView } from "@/components/query-state-view";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/state-view";
import { Button, Input } from "@/components/ui";
import { useCategoriesQuery } from "@/hooks/queries/use-categories-query";
import { useListTable } from "@/hooks/use-list-table";
import { isNotFoundError } from "@/hooks/use-safe-status-toggle";
import { useToastMutation } from "@/hooks/use-toast-mutation";

/** Encabezado de la tabla: destino del foco si la fila ya no existe o tras reintentar. */
const LIST_HEADING_ID = "categorias-listado";
const focusListHeading = () => document.getElementById(LIST_HEADING_ID);

// ---------------------------------------------------------------------------
// Crear / editar
// ---------------------------------------------------------------------------

const categorySchema = z.object({
  name: z
    .string("El nombre es obligatorio.")
    .trim()
    .min(1, "El nombre es obligatorio.")
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(50, "El nombre no puede tener más de 50 caracteres."),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

type CategoryFormMode = "create" | "edit";

const FORM_COPY = {
  create: {
    title: "Nueva categoría",
    description:
      "Añade una categoría para organizar los productos del inventario.",
    submitLabel: "Guardar categoría",
    errorTitle: "No pudimos crear la categoría",
    errorFallback: "Revisa los datos e inténtalo de nuevo.",
    successToast: (name: string) => ({
      title: "Categoría creada",
      description: `"${name}" ya está disponible para clasificar productos.`,
    }),
  },
  edit: {
    title: "Editar categoría",
    description: "Cambia el nombre con el que se muestra esta categoría.",
    submitLabel: "Guardar cambios",
    errorTitle: "No pudimos editar la categoría",
    errorFallback: "Revisa el nombre e inténtalo de nuevo.",
    successToast: (name: string) => ({
      title: "Categoría actualizada",
      description: `El nombre se cambió a "${name}".`,
    }),
  },
} satisfies Record<CategoryFormMode, unknown>;

type CategoryFormDialogProps = {
  mode: CategoryFormMode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Categoría a editar (solo en modo `edit`). */
  category?: Category | null;
  returnFocusTo?: () => HTMLElement | null;
};

function CategoryFormDialog({
  mode,
  open,
  onOpenChange,
  category = null,
  returnFocusTo,
}: CategoryFormDialogProps) {
  const copy = FORM_COPY[mode];
  const formId = `category-${mode}-form`;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "" },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  // Al abrir, el formulario parte del nombre actual (o vacío al crear).
  useEffect(() => {
    if (open) {
      reset({ name: category?.name ?? "" });
    }
  }, [open, category, reset]);

  const mutation = useToastMutation({
    mutationFn: ({ name }: CategoryFormValues) => {
      if (mode === "create") {
        return createCategory(name);
      }
      if (!category) {
        throw new Error("No se identificó la categoría que se intenta editar.");
      }
      return editCategory(category.id, name);
    },
    invalidateKeys: [queryKeys.categories.all],
    successToast: (_data, { name }) => copy.successToast(name),
    errorDisplay: "inline",
    errorTitle: copy.errorTitle,
    errorFallback: copy.errorFallback,
    getErrorMessage: getCategoryErrorMessage,
    onSuccess: () => onOpenChange(false),
  });

  const pending = mutation.isPending || isSubmitting;

  const onSubmit = handleSubmit((values) => {
    if (mutation.isPending) {
      return;
    }
    // El servidor no se entera de un nombre sin cambios (solo espacios).
    if (mode === "edit" && values.name === category?.name) {
      toast.info("Sin cambios", {
        description: "La categoría conserva el mismo nombre.",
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
      title={copy.title}
      description={copy.description}
      formId={formId}
      onSubmit={onSubmit}
      pending={pending}
      isDirty={isDirty}
      submitLabel={copy.submitLabel}
      submitDisabled={mode === "edit" && !category}
      errorTitle={copy.errorTitle}
      errorMessage={mutation.errorMessage}
      onClosed={() => {
        reset();
        mutation.reset();
      }}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusListHeading}
    >
      <FormField
        id={`${formId}-name`}
        label="Nombre de la categoría"
        icon={Tag}
        error={errors.name?.message}
      >
        {(control) => (
          <Input
            {...control}
            type="text"
            placeholder="Ej. Suplementos, Ropa, Accesorios…"
            readOnly={mutation.isPending}
            autoFocus
            {...register("name")}
          />
        )}
      </FormField>
    </FormDialog>
  );
}

// ---------------------------------------------------------------------------
// Activar / desactivar
// ---------------------------------------------------------------------------

const CATEGORY_ENTITY: StatusToggleEntity = {
  noun: "categoría",
  gender: "feminine",
};

const STATUS_DESCRIPTIONS = {
  deactivate:
    "Dejará de estar disponible para clasificar productos. Los productos asociados se conservan.",
  activate:
    "Volverá a estar disponible para clasificar los productos del inventario.",
};

const STATUS_SUCCESS_DESCRIPTIONS = {
  deactivate: "La categoría dejó de estar disponible para clasificar productos.",
  activate: "La categoría volvió a estar disponible para clasificar productos.",
};

/** Estado real en el servidor antes de cambiarlo; `null` si ya no existe. */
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

// ---------------------------------------------------------------------------
// Tabla
// ---------------------------------------------------------------------------

function CategoryTable({
  categories,
  meta,
  busy,
}: {
  categories: Category[];
  meta: CategoryTableMeta;
  busy: boolean;
}) {
  const list = useListTable({
    features: categoryFeatures,
    columns: categoryColumns,
    data: categories,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getCategorySearchText,
  });

  return (
    <ListDataTable
      list={list}
      title="Listado de categorías"
      description="Gestiona las categorías disponibles para clasificar artículos."
      headingProps={{ id: LIST_HEADING_ID, tabIndex: -1 }}
      caption="Listado de categorías"
      search={{ label: "Buscar categorías", placeholder: "Buscar categorías…" }}
      empty={
        list.hasSearch
          ? {
              title: "Sin resultados",
              description: "No hay categorías que coincidan con la búsqueda.",
            }
          : {
              title: "Sin categorías",
              description: "No hay categorías para mostrar.",
            }
      }
      busy={busy}
    />
  );
}

function CategoryStats({ categories }: { categories: Category[] }) {
  const activeCount = categories.filter((category) => category.status).length;

  return (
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
        value={categories.length - activeCount}
        hint="Ocultas o pausadas"
        icon={Tag}
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------

type OpenDialog = "create" | "edit" | "status" | null;

function CategoryList() {
  const query = useCategoriesQuery();

  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  // Copia tomada al abrir: si la lista se recarga, el diálogo no cambia de texto.
  const [selected, setSelected] = useState<Category | null>(null);
  const rowTriggerRef = useRef<HTMLElement | null>(null);

  const openForRow = useCallback(
    (dialog: "edit" | "status", category: Category, trigger: HTMLElement) => {
      rowTriggerRef.current = trigger;
      setSelected(category);
      setOpenDialog(dialog);
    },
    [],
  );

  const tableMeta = useMemo<CategoryTableMeta>(
    () => ({
      onEdit: (category, trigger) => openForRow("edit", category, trigger),
      onToggleStatus: (category, trigger) =>
        openForRow("status", category, trigger),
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

  const handleOpenChange = (dialog: OpenDialog) => (open: boolean) => {
    setOpenDialog(open ? dialog : null);
  };
  const getRowTrigger = () => rowTriggerRef.current;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Categorías"
        description="Organiza y clasifica los productos de tu inventario de forma eficiente."
        action={
          <Button variant="ember" onClick={() => setOpenDialog("create")}>
            <Plus />
            Nueva categoría
          </Button>
        }
      />

      <QueryStateView
        query={query}
        loadingTitle="Cargando categorías"
        loadingDescription="Estamos consultando el catálogo de categorías registradas."
        errorTitle="No pudimos cargar las categorías"
        getErrorMessage={(error) =>
          getCategoryErrorMessage(error, "Revisa tu conexión e inténtalo de nuevo.")
        }
        focusTarget={LIST_HEADING_ID}
        isEmpty={(categories) => categories.length === 0}
        empty={
          <EmptyState
            icon={Layers}
            title="Todavía no hay categorías"
            description="Crea tu primera categoría para empezar a organizar los productos y el inventario."
          />
        }
      >
        {(categories, { isRefreshing }) => (
          <>
            <CategoryStats categories={categories} />
            <CategoryTable
              categories={categories}
              meta={tableMeta}
              busy={isRefreshing}
            />
          </>
        )}
      </QueryStateView>

      <CategoryFormDialog
        mode="create"
        open={openDialog === "create"}
        onOpenChange={handleOpenChange("create")}
      />

      <CategoryFormDialog
        mode="edit"
        open={openDialog === "edit"}
        onOpenChange={handleOpenChange("edit")}
        category={selected}
        returnFocusTo={getRowTrigger}
      />

      <StatusToggleDialog
        open={openDialog === "status"}
        onOpenChange={handleOpenChange("status")}
        item={statusItem}
        entity={CATEGORY_ENTITY}
        descriptions={STATUS_DESCRIPTIONS}
        successDescriptions={STATUS_SUCCESS_DESCRIPTIONS}
        queryKey={queryKeys.categories.all}
        getCurrentStatus={getCategoryCurrentStatus}
        toggleStatus={changeStatusCategory}
        getErrorMessage={getCategoryErrorMessage}
        returnFocusTo={getRowTrigger}
        fallbackFocus={focusListHeading}
      />
    </div>
  );
}

export { CategoryList };
