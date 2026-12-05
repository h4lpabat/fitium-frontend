import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeftRight,
  Boxes,
  CircleDollarSign,
  Package,
  Plus,
  Tags,
  TriangleAlert,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import z from "zod";

import type { Category } from "@/api/category.api";
import {
  createInventoryAdjustment,
  createInventoryEntry,
  getInventoryErrorMessage,
} from "@/api/inventory.api";
import {
  changeProductStatus,
  createProduct,
  getProductById,
  getProductErrorMessage,
  updateProduct,
} from "@/api/product.api";
import { queryKeys } from "@/shared/api/query-keys";
import {
  productColumns,
  productFeatures,
  type ProductTableMeta,
} from "@/features/products/components/product.columns";
import { ListDataTable } from "@/components/data-table/list-data-table";
import { DetailDialog } from "@/components/dialogs/detail-dialog";
import { FormDialog } from "@/components/dialogs/form-dialog";
import {
  StatusToggleDialog,
  type StatusToggleEntity,
  type StatusToggleItem,
} from "@/components/dialogs/status-toggle-dialog";
import { FormField } from "@/components/form/form-field";
import { NumericField } from "@/components/form/numeric-field";
import { ValuePreview } from "@/components/form/value-preview";
import { PageHeader } from "@/components/page-header";
import {
  ProductPrice,
  ProductStatusBadge,
  ProductStockBadge,
} from "@/features/products/components/product-values";
import { QueryStateView } from "@/components/query-state-view";
import { RetryButton } from "@/components/retry-button";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/state-view";
import {
  Badge,
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import { useCategoriesQuery } from "@/hooks/queries/use-categories-query";
import { useProductsQuery } from "@/features/products/hooks/use-products-query";
import { useListTable } from "@/hooks/use-list-table";
import { isNotFoundError } from "@/hooks/use-safe-status-toggle";
import { useToastMutation } from "@/hooks/use-toast-mutation";
import { formatCurrency } from "@/shared/utils/format";
import {
  LOW_STOCK_THRESHOLD,
  formatUnits,
  getProductSearchText,
  getProductStockLabel,
} from "@/features/products/utils/product";
import { cn } from "@/lib/utils";
import type { ProductWithCategoryRow } from "@/features/products/types/product.type";

/** Encabezado de la tabla: destino del foco si la fila ya no existe o tras reintentar. */
const PRODUCT_LIST_HEADING_ID = "productos-listado";
const focusListHeading = () => document.getElementById(PRODUCT_LIST_HEADING_ID);

const ALL_CATEGORIES = "all";
/** Decisión pendiente del usuario (5 vs 10): se conserva 5. */
const PRODUCTS_PAGE_SIZE = 10;
const MIN_PRICE = 100;

// ---------------------------------------------------------------------------
// Validación
// ---------------------------------------------------------------------------

// NumericInput entrega undefined si el campo está vacío y NaN si el texto no
// es un entero inequívoco (decimales, agrupación ambigua o demasiado grande).
function wholeNumber(emptyMessage: string, invalidMessage: string) {
  return z.number({
    error: (issue) =>
      issue.input === undefined || issue.input === null
        ? emptyMessage
        : invalidMessage,
  });
}

const priceNumber = () =>
  wholeNumber(
    "Ingresa el precio.",
    "Escribe un precio válido en pesos enteros, sin centavos.",
  );

const stockNumber = () =>
  wholeNumber(
    "Ingresa el stock.",
    "Escribe el stock como una cantidad entera, sin decimales.",
  );

const productFormSchema = z.object({
  categoryId: z.string().min(1, "Selecciona una categoría."),
  name: z
    .string("El nombre es obligatorio.")
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres.")
    .max(120, "El nombre no puede tener más de 120 caracteres."),
  price: priceNumber()
    .int("El precio debe ser en pesos enteros, sin centavos.")
    .min(MIN_PRICE, `El precio mínimo es ${formatCurrency(MIN_PRICE)}.`)
    .max(99_999_999, "El precio es demasiado alto."),
  stock: stockNumber()
    .int("El stock debe ser un número entero.")
    .min(1, "El stock debe ser mayor que cero.")
    .max(1_000_000, "El stock es demasiado alto."),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

// El precio empieza vacío: no hay que borrar un "0" antes de escribir.
const defaultProductFormValues = {
  categoryId: "",
  name: "",
  price: undefined,
  stock: 1,
} satisfies Partial<Record<keyof ProductFormValues, unknown>>;

// La edición no incluye stock: este solo cambia con entradas y ajustes de
// inventario, que dejan registro del movimiento.
const productEditSchema = productFormSchema.omit({ stock: true });

type ProductEditFormValues = z.infer<typeof productEditSchema>;

const inventoryAdjustmentFormSchema = z.object({
  quantity: stockNumber()
    .int("El stock debe ser un número entero.")
    .min(0, "El stock no puede ser negativo.")
    .max(1_000_000, "El stock es demasiado alto."),
});

const inventoryEntryFormSchema = z.object({
  quantity: wholeNumber(
    "Ingresa la cantidad.",
    "Escribe la cantidad como un número entero, sin decimales.",
  )
    .int("La cantidad debe ser un número entero.")
    .min(1, "La cantidad debe ser mayor que cero.")
    .max(1_000_000, "La cantidad es demasiado alta."),
});

type InventoryFormValues = z.infer<typeof inventoryEntryFormSchema>;

// ---------------------------------------------------------------------------
// Categorías dentro de los formularios
// ---------------------------------------------------------------------------

type CategoriesStatus = {
  /** Primera carga en curso. */
  isLoading: boolean;
  /** Falló la carga y no hay categorías en caché. */
  isError: boolean;
  /** Recarga en curso (el botón Reintentar queda en espera). */
  isRetrying: boolean;
  onRetry: () => unknown;
};

function CategoriesStatusNotice({
  status,
  isEmpty,
  selectId,
}: {
  status: CategoriesStatus;
  isEmpty: boolean;
  /** Destino del foco cuando el reintento sustituye el error por el selector. */
  selectId: string;
}) {
  if (status.isLoading) {
    return (
      <p role="status" className="text-xs leading-relaxed text-muted-foreground">
        Cargando categorías…
      </p>
    );
  }

  if (status.isError) {
    return (
      <div className="flex flex-wrap items-center gap-2" role="alert">
        <p className="text-xs leading-relaxed text-destructive">
          No se pudieron cargar las categorías.
        </p>
        <RetryButton
          variant="outline"
          size="sm"
          onRetry={status.onRetry}
          isRetrying={status.isRetrying}
          focusTarget={selectId}
        />
      </div>
    );
  }

  if (isEmpty) {
    return (
      <p className="text-xs leading-relaxed text-muted-foreground">
        No hay categorías activas disponibles.{" "}
        <Link
          to="/categorias"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Crea una categoría
        </Link>{" "}
        para continuar.
      </p>
    );
  }

  return null;
}

/**
 * Selector de categoría. La página lo envuelve en un `Controller` y pasa
 * `field.ref` como `triggerRef`: si falta la categoría, RHF le mueve el foco.
 */
function CategorySelectField({
  id,
  error,
  options,
  status,
  isEmpty,
  value,
  onValueChange,
  triggerRef,
}: {
  id: string;
  error?: string;
  options: Category[];
  status: CategoriesStatus;
  isEmpty: boolean;
  value: string;
  onValueChange: (value: string) => void;
  triggerRef: Ref<HTMLButtonElement>;
}) {
  return (
    <div className="space-y-2">
      <FormField id={id} label="Categoría" error={error}>
        {(a11y) => (
          <Select
            value={value}
            onValueChange={onValueChange}
            disabled={options.length === 0}
          >
            <SelectTrigger ref={triggerRef} {...a11y} className="w-full">
              <SelectValue placeholder="Selecciona una categoría" />
            </SelectTrigger>
            <SelectContent>
              {options.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </FormField>
      <CategoriesStatusNotice status={status} isEmpty={isEmpty} selectId={id} />
    </div>
  );
}

function PricePreview({ value }: { value: number | undefined }) {
  return (
    <ValuePreview
      value={
        value !== undefined && value >= MIN_PRICE ? formatCurrency(value) : null
      }
      emptyText="Escribe el precio para ver cómo se interpretará."
    />
  );
}

// ---------------------------------------------------------------------------
// Crear
// ---------------------------------------------------------------------------

function ProductCreateDialog({
  open,
  onOpenChange,
  categories,
  categoriesStatus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Solo categorías activas. */
  categories: Category[];
  categoriesStatus: CategoriesStatus;
}) {
  const formId = "product-create-form";
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: defaultProductFormValues,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (open) {
      reset(defaultProductFormValues);
    }
  }, [open, reset]);

  const mutation = useToastMutation({
    mutationFn: (values: ProductFormValues) => createProduct(values),
    invalidateKeys: [queryKeys.products.all],
    successToast: (_product, values) => ({
      title: "Producto creado",
      description: `"${values.name}" se agregó al inventario.`,
    }),
    errorDisplay: "inline",
    errorTitle: "No pudimos crear el producto",
    errorFallback: "Revisa los datos e inténtalo de nuevo.",
    getErrorMessage: getProductErrorMessage,
    onSuccess: () => onOpenChange(false),
  });

  const pending = mutation.isPending || isSubmitting;
  const hasCategories = categories.length > 0;

  const onSubmit = handleSubmit((values) => {
    if (mutation.isPending) {
      return;
    }
    mutation.mutate(values);
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Nuevo producto"
      description="Registra un producto en el inventario y asígnalo a una categoría."
      formId={formId}
      onSubmit={onSubmit}
      pending={pending}
      isDirty={isDirty}
      submitLabel="Guardar producto"
      submitDisabled={!hasCategories}
      errorTitle="No pudimos crear el producto"
      errorMessage={mutation.errorMessage}
      onClosed={() => {
        reset(defaultProductFormValues);
        mutation.reset();
      }}
      fallbackFocus={focusListHeading}
    >
      <Controller
        control={control}
        name="categoryId"
        render={({ field }) => (
          <CategorySelectField
            id={`${formId}-category`}
            error={errors.categoryId?.message}
            options={categories}
            status={categoriesStatus}
            isEmpty={!hasCategories}
            value={field.value}
            onValueChange={field.onChange}
            triggerRef={field.ref}
          />
        )}
      />

      <FormField
        id={`${formId}-name`}
        label="Nombre del producto"
        icon={Package}
        error={errors.name?.message}
      >
        {(a11y) => (
          <Input
            {...a11y}
            type="text"
            placeholder="Ej. Proteína whey, guantes, botella…"
            readOnly={mutation.isPending}
            autoFocus
            {...register("name")}
          />
        )}
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <NumericField
          control={control}
          name="price"
          id={`${formId}-price`}
          label="Precio unitario"
          icon={CircleDollarSign}
          placeholder="Ej. 45.000"
          readOnly={mutation.isPending}
          renderPreview={(value) => <PricePreview value={value} />}
        />
        <NumericField
          control={control}
          name="stock"
          id={`${formId}-stock`}
          label="Stock inicial"
          icon={Boxes}
          placeholder="1"
          readOnly={mutation.isPending}
          renderPreview={(value) => (
            <ValuePreview
              value={value !== undefined ? formatUnits(value) : null}
              emptyText="Escribe el stock para ver cómo se interpretará."
            />
          )}
        />
      </div>
    </FormDialog>
  );
}

// ---------------------------------------------------------------------------
// Editar
// ---------------------------------------------------------------------------

function ProductEditDialog({
  open,
  onOpenChange,
  product,
  categories,
  categoriesStatus,
  returnFocusTo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductWithCategoryRow | null;
  /** Todas las categorías: se ofrecen las activas y la actual del producto. */
  categories: Category[];
  categoriesStatus: CategoriesStatus;
  returnFocusTo?: () => HTMLElement | null;
}) {
  const formId = "product-edit-form";
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProductEditFormValues>({
    resolver: zodResolver(productEditSchema),
    defaultValues: { categoryId: "", name: "", price: undefined },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  // Al abrir, el formulario parte de los datos actuales del producto.
  useEffect(() => {
    if (open && product) {
      reset({
        categoryId: product.category.id,
        name: product.name,
        price: product.price,
      });
    }
  }, [open, product, reset]);

  const mutation = useToastMutation({
    mutationFn: (values: ProductEditFormValues) => {
      if (!product) {
        throw new Error("No se identificó el producto que se intenta editar.");
      }
      return updateProduct(product.id, values);
    },
    invalidateKeys: [queryKeys.products.all],
    successToast: (_product, values) => ({
      title: "Producto actualizado",
      description: `Los cambios de "${values.name}" se guardaron correctamente.`,
    }),
    errorDisplay: "inline",
    errorTitle: "No pudimos editar el producto",
    errorFallback: "Revisa los datos e inténtalo de nuevo.",
    getErrorMessage: getProductErrorMessage,
    onSuccess: () => onOpenChange(false),
  });

  const categoryOptions = categories.filter(
    (category) => category.status || category.id === product?.category.id,
  );
  const pending = mutation.isPending || isSubmitting;
  const cannotSubmit = !product || categoryOptions.length === 0;

  const onSubmit = handleSubmit((values) => {
    if (mutation.isPending || cannotSubmit) {
      return;
    }
    mutation.mutate(values);
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Editar producto"
      description="Actualiza el nombre, la categoría y el precio del producto."
      formId={formId}
      onSubmit={onSubmit}
      pending={pending}
      isDirty={isDirty}
      submitLabel="Guardar cambios"
      submitDisabled={cannotSubmit}
      errorTitle="No pudimos editar el producto"
      errorMessage={mutation.errorMessage}
      onClosed={() => {
        reset();
        mutation.reset();
      }}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusListHeading}
    >
      <Controller
        control={control}
        name="categoryId"
        render={({ field }) => (
          <CategorySelectField
            id={`${formId}-category`}
            error={errors.categoryId?.message}
            options={categoryOptions}
            status={categoriesStatus}
            isEmpty={false}
            value={field.value}
            onValueChange={field.onChange}
            triggerRef={field.ref}
          />
        )}
      />

      <FormField
        id={`${formId}-name`}
        label="Nombre del producto"
        icon={Package}
        error={errors.name?.message}
      >
        {(a11y) => (
          <Input
            {...a11y}
            type="text"
            placeholder="Ej. Proteína whey, guantes, botella…"
            readOnly={mutation.isPending}
            autoFocus
            {...register("name")}
          />
        )}
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <NumericField
          control={control}
          name="price"
          id={`${formId}-price`}
          label="Precio unitario"
          icon={CircleDollarSign}
          placeholder="Ej. 45.000"
          readOnly={mutation.isPending}
          renderPreview={(value) => <PricePreview value={value} />}
        />

        <div className="space-y-2">
          <p className="text-sm leading-none font-medium">Stock actual</p>
          <p
            id={`${formId}-stock-info`}
            className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm font-medium"
          >
            <Boxes className="size-4 text-muted-foreground" aria-hidden="true" />
            {product ? formatUnits(product.stock) : "No disponible"}
          </p>
          <p className="text-xs text-muted-foreground">
            El stock no se edita aquí. Para cambiarlo usa una entrada o un
            ajuste de inventario.
          </p>
        </div>
      </div>
    </FormDialog>
  );
}

// ---------------------------------------------------------------------------
// Entrada / ajuste de inventario
// ---------------------------------------------------------------------------

const inventoryMovementConfig = {
  adjustment: {
    title: "Ajustar inventario",
    description:
      "Registra el stock físico real del producto como un movimiento de ajuste.",
    quantityLabel: "Nuevo stock",
    quantityHelp: (stock: number) =>
      `Stock actual: ${formatUnits(stock)}. Escribe el stock final del producto; puede ser 0.`,
    previewLabel: "El stock quedará en:",
    placeholder: "0",
    submitLabel: "Guardar ajuste",
    pendingLabel: "Guardando…",
    errorTitle: "No pudimos ajustar el inventario",
    errorFallback: "Revisa el stock e inténtalo de nuevo.",
    successToast: (productName: string, quantity: number) => ({
      title: "Inventario ajustado",
      description: `El stock de "${productName}" quedó en ${formatUnits(quantity)}.`,
    }),
  },
  entry: {
    title: "Registrar entrada",
    description:
      "Agrega unidades al inventario del producto como un movimiento de entrada.",
    quantityLabel: "Unidades a ingresar",
    quantityHelp: (stock: number) =>
      `Stock actual: ${formatUnits(stock)}. La entrada se sumará al stock disponible.`,
    previewLabel: "Se agregarán:",
    placeholder: "1",
    submitLabel: "Registrar entrada",
    pendingLabel: "Registrando…",
    errorTitle: "No pudimos registrar la entrada",
    errorFallback: "Revisa la cantidad e inténtalo de nuevo.",
    successToast: (productName: string, quantity: number) => ({
      title: "Entrada registrada",
      description: `Se agregaron ${formatUnits(quantity)} a "${productName}".`,
    }),
  },
} as const;

type InventoryMovementMode = keyof typeof inventoryMovementConfig;

function ProductInventoryMovementDialog({
  open,
  onOpenChange,
  product,
  mode,
  returnFocusTo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductWithCategoryRow | null;
  mode: InventoryMovementMode;
  returnFocusTo?: () => HTMLElement | null;
}) {
  const formId = "product-inventory-movement-form";
  const config = inventoryMovementConfig[mode];
  const formSchema =
    mode === "adjustment"
      ? inventoryAdjustmentFormSchema
      : inventoryEntryFormSchema;
  const getDefaultQuantity = () =>
    mode === "adjustment" ? (product?.stock ?? 0) : 1;

  const {
    handleSubmit,
    reset,
    control,
    formState: { isDirty, isSubmitting },
  } = useForm<InventoryFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { quantity: getDefaultQuantity() },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (open && product) {
      reset({ quantity: mode === "adjustment" ? product.stock : 1 });
    }
  }, [open, product, mode, reset]);

  const quantityValue = useWatch({ control, name: "quantity" });
  const isAdjustmentUnchanged =
    mode === "adjustment" &&
    product !== null &&
    quantityValue === product.stock;

  // Una escritura incierta (timeout) muestra el aviso «no sabemos si se
  // guardó» e invalida la lista; no se reintenta sola.
  const mutation = useToastMutation({
    mutationFn: (values: InventoryFormValues) => {
      if (!product) {
        throw new Error("No se identificó el producto seleccionado.");
      }
      if (mode === "adjustment") {
        return createInventoryAdjustment({
          productId: product.id,
          targetStock: values.quantity,
        });
      }
      return createInventoryEntry({
        productId: product.id,
        quantity: values.quantity,
      });
    },
    invalidateKeys: [queryKeys.products.all],
    successToast: (_movement, values) =>
      config.successToast(product?.name ?? "el producto", values.quantity),
    errorDisplay: "inline",
    errorTitle: config.errorTitle,
    errorFallback: config.errorFallback,
    getErrorMessage: getInventoryErrorMessage,
    onSuccess: () => onOpenChange(false),
  });

  const pending = mutation.isPending || isSubmitting;
  const unchangedId = `${formId}-quantity-unchanged`;

  const onSubmit = handleSubmit((values) => {
    if (mutation.isPending || isAdjustmentUnchanged) {
      return;
    }
    mutation.mutate(values);
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={config.title}
      description={config.description}
      formId={formId}
      onSubmit={onSubmit}
      pending={pending}
      isDirty={isDirty}
      submitLabel={config.submitLabel}
      pendingLabel={config.pendingLabel}
      // Sin producto o con el mismo stock no hay nada que guardar.
      submitDisabled={!product || isAdjustmentUnchanged}
      errorTitle={config.errorTitle}
      errorMessage={mutation.errorMessage}
      onClosed={() => {
        reset();
        mutation.reset();
      }}
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusListHeading}
    >
      <FormField id={`${formId}-name`} label="Nombre del producto" icon={Package}>
        {(a11y) => (
          <Input
            {...a11y}
            type="text"
            value={product?.name ?? ""}
            readOnly
            aria-readonly="true"
            className={cn(a11y.className, "bg-muted/40")}
          />
        )}
      </FormField>

      <div className="space-y-2">
        <NumericField
          control={control}
          name="quantity"
          id={`${formId}-quantity`}
          label={config.quantityLabel}
          icon={Boxes}
          placeholder={config.placeholder}
          readOnly={mutation.isPending}
          autoFocus
          help={config.quantityHelp(product?.stock ?? 0)}
          describedBy={isAdjustmentUnchanged ? unchangedId : undefined}
          renderPreview={(value) => (
            <ValuePreview
              label={config.previewLabel}
              value={value !== undefined ? formatUnits(value) : null}
              emptyText="Escribe la cantidad para ver cómo se interpretará."
            />
          )}
        />
        {isAdjustmentUnchanged ? (
          <p id={unchangedId} className="text-xs text-muted-foreground">
            El stock no cambió. Escribe un valor distinto para guardar el
            ajuste.
          </p>
        ) : null}
      </div>
    </FormDialog>
  );
}

// ---------------------------------------------------------------------------
// Detalle
// ---------------------------------------------------------------------------

function ProductDetailDialog({
  open,
  onOpenChange,
  product,
  returnFocusTo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductWithCategoryRow | null;
  returnFocusTo?: () => HTMLElement | null;
}) {
  return (
    <DetailDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Detalle del producto"
      description="Consulta la información registrada para este producto."
      summary={
        product ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/30 p-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Categoría
              </p>
              <Badge
                variant="outline"
                className="border-transparent bg-muted/60 text-muted-foreground"
              >
                {product.category.name}
              </Badge>
            </div>
            <div className="space-y-1 text-right">
              <p className="text-xs font-medium text-muted-foreground">
                Estado del stock
              </p>
              <ProductStockBadge stock={product.stock} />
            </div>
          </div>
        ) : null
      }
      items={
        product
          ? [
              { label: "Producto", value: product.name },
              {
                label: "Precio unitario",
                value: <ProductPrice price={product.price} />,
              },
              { label: "Stock disponible", value: formatUnits(product.stock) },
              {
                label: "Valor en inventario",
                value: <ProductPrice price={product.price * product.stock} />,
              },
              {
                label: "Estado",
                value: <ProductStatusBadge isActive={product.isActive} />,
              },
              {
                label: "Disponibilidad",
                value: getProductStockLabel(product.stock),
              },
            ]
          : []
      }
      returnFocusTo={returnFocusTo}
      fallbackFocus={focusListHeading}
    />
  );
}

// ---------------------------------------------------------------------------
// Activar / desactivar
// ---------------------------------------------------------------------------

const PRODUCT_ENTITY: StatusToggleEntity = {
  noun: "producto",
  gender: "masculine",
};

const STATUS_DESCRIPTIONS = {
  deactivate:
    "Dejará de estar disponible para la venta. Su historial y existencias se conservan.",
  activate: "Volverá a estar disponible para la venta y el inventario.",
};

const STATUS_SUCCESS_DESCRIPTIONS = {
  deactivate: "El producto dejó de estar disponible para la venta.",
  activate: "El producto volvió a estar disponible para la venta.",
};

/** Estado real en el servidor antes de cambiarlo; `null` si ya no existe. */
async function getProductCurrentStatus(id: string): Promise<boolean | null> {
  try {
    const product = await getProductById(id);
    return product.isActive;
  } catch (error) {
    if (isNotFoundError(error)) {
      return null;
    }
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Tabla y métricas
// ---------------------------------------------------------------------------

/** Nombre de la opción del filtro: las categorías inactivas se distinguen. */
function getCategoryFilterLabel(category: Category) {
  return category.status ? category.name : `${category.name} (inactiva)`;
}

function ProductsTable({
  rows,
  categories,
  categoryFilter,
  onCategoryFilterChange,
  meta,
  busy,
}: {
  rows: ProductWithCategoryRow[];
  categories: Category[];
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  meta: ProductTableMeta;
  busy: boolean;
}) {
  const list = useListTable({
    features: productFeatures,
    columns: productColumns,
    data: rows,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getProductSearchText,
    pageSize: PRODUCTS_PAGE_SIZE,
    filterKey: categoryFilter,
  });

  const hasCategoryFilter = categoryFilter !== ALL_CATEGORIES;

  const empty = list.hasSearch
    ? {
        title: "Sin resultados",
        description: hasCategoryFilter
          ? "No hay productos que coincidan con la búsqueda y la categoría seleccionada."
          : "No hay productos que coincidan con la búsqueda.",
      }
    : hasCategoryFilter
      ? {
          title: "No hay productos en esta categoría",
          description: "Prueba con otra categoría o limpia el filtro.",
        }
      : {
          title: "Sin resultados",
          description: "No hay productos que coincidan con los filtros.",
        };

  return (
    <ListDataTable
      list={list}
      title="Catálogo de productos"
      description="Consulta precios, existencias y categorías del inventario."
      headingProps={{ id: PRODUCT_LIST_HEADING_ID, tabIndex: -1 }}
      caption="Catálogo de productos"
      search={{ label: "Buscar productos", placeholder: "Buscar productos…" }}
      actions={
        <Select value={categoryFilter} onValueChange={onCategoryFilterChange}>
          <SelectTrigger
            aria-label="Filtrar por categoría"
            className="w-full sm:w-52"
          >
            <SelectValue placeholder="Todas las categorías" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_CATEGORIES}>Todas las categorías</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {getCategoryFilterLabel(category)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
      empty={empty}
      busy={busy}
    />
  );
}

function ProductStats({ rows }: { rows: ProductWithCategoryRow[] }) {
  // Valor y stock bajo solo cuentan productos activos (los inactivos no se venden).
  const activeRows = rows.filter((row) => row.isActive);
  const inventoryValue = activeRows.reduce(
    (total, row) => total + row.price * row.stock,
    0,
  );
  const lowStockCount = activeRows.filter(
    (row) => row.stock <= LOW_STOCK_THRESHOLD,
  ).length;
  const categoryCount = new Set(rows.map((row) => row.category.id)).size;

  return (
    <section className="grid gap-4 sm:grid-cols-3">
      <StatCard
        label="Productos registrados"
        value={rows.length}
        hint={`${categoryCount} ${
          categoryCount === 1 ? "categoría en uso" : "categorías en uso"
        }`}
        icon={Package}
      />
      <StatCard
        label="Valor del inventario"
        value={formatCurrency(inventoryValue)}
        hint="Precio × existencias de los productos activos"
        icon={CircleDollarSign}
      />
      <StatCard
        label="Stock bajo"
        value={lowStockCount}
        hint={`Productos activos con ${LOW_STOCK_THRESHOLD} unidades o menos`}
        icon={TriangleAlert}
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------

type OpenDialog = "create" | "edit" | "movement" | "status" | "detail" | null;

function Products() {
  const productsQuery = useProductsQuery();
  const {
    data: categoryData,
    isPending: isCategoriesPending,
    isError: isCategoriesError,
    isFetching: isCategoriesFetching,
    refetch: refetchCategories,
  } = useCategoriesQuery();

  const [categoryFilter, setCategoryFilter] = useState(ALL_CATEGORIES);
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  // Copia tomada al abrir: si la lista se recarga, el diálogo no cambia de texto.
  const [selected, setSelected] = useState<ProductWithCategoryRow | null>(null);
  const [movementMode, setMovementMode] =
    useState<InventoryMovementMode>("entry");
  // Botón «Acciones para…» de la fila: los elementos del menú se desmontan.
  const rowTriggerRef = useRef<HTMLElement | null>(null);

  const categories = useMemo(() => categoryData ?? [], [categoryData]);
  const activeCategories = useMemo(
    () => categories.filter((category) => category.status),
    [categories],
  );
  // Si una recarga en segundo plano falla pero hay categorías en caché, se
  // siguen usando esas: el error solo se muestra cuando no hay nada que elegir.
  const categoriesStatus = useMemo<CategoriesStatus>(
    () => ({
      isLoading: isCategoriesPending && !isCategoriesError,
      isError: isCategoriesError && categoryData === undefined,
      isRetrying: isCategoriesFetching,
      onRetry: () => refetchCategories(),
    }),
    [
      isCategoriesPending,
      isCategoriesError,
      categoryData,
      isCategoriesFetching,
      refetchCategories,
    ],
  );

  const openForRow = useCallback(
    (
      dialog: Exclude<OpenDialog, "create" | null>,
      product: ProductWithCategoryRow,
      trigger: HTMLElement,
    ) => {
      rowTriggerRef.current = trigger;
      setSelected(product);
      setOpenDialog(dialog);
    },
    [],
  );

  const isRefreshing = productsQuery.isFetching;
  const tableMeta = useMemo<ProductTableMeta>(
    () => ({
      onSelectProduct: (product, trigger) =>
        openForRow("detail", product, trigger),
      onEditProduct: (product, trigger) => openForRow("edit", product, trigger),
      onEntryProduct: (product, trigger) => {
        setMovementMode("entry");
        openForRow("movement", product, trigger);
      },
      onAdjustmentProduct: (product, trigger) => {
        setMovementMode("adjustment");
        openForRow("movement", product, trigger);
      },
      onChangeProductStatus: (product, trigger) =>
        openForRow("status", product, trigger),
      isStatusChangeDisabled: isRefreshing,
    }),
    [openForRow, isRefreshing],
  );

  const statusItem = useMemo<StatusToggleItem | null>(
    () =>
      selected
        ? { id: selected.id, name: selected.name, active: selected.isActive }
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
        title="Productos e inventario"
        description="Gestiona el catálogo de productos y las existencias disponibles."
        action={
          <>
            <Button asChild variant="outline">
              <Link to="/categorias">
                <Tags />
                Categorías
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/productos/movimientos">
                <ArrowLeftRight />
                Movimientos
              </Link>
            </Button>
            <Button onClick={() => setOpenDialog("create")}>
              <Plus />
              Nuevo producto
            </Button>
          </>
        }
      />

      <QueryStateView
        query={productsQuery}
        loadingTitle="Cargando productos"
        loadingDescription="Estamos consultando el catálogo y las existencias del inventario."
        errorTitle="No pudimos cargar los productos"
        getErrorMessage={(error) =>
          getProductErrorMessage(error, "Revisa tu conexión e inténtalo de nuevo.")
        }
        focusTarget={PRODUCT_LIST_HEADING_ID}
        isEmpty={(rows) => rows.length === 0}
        empty={
          <EmptyState
            icon={Package}
            title="Todavía no hay productos"
            description="Registra tu primer producto para empezar a controlar el inventario y las existencias."
          />
        }
      >
        {(rows, { isRefreshing: busy }) => (
          <>
            <ProductStats rows={rows} />
            <ProductsTable
              rows={
                categoryFilter === ALL_CATEGORIES
                  ? rows
                  : rows.filter((row) => row.category.id === categoryFilter)
              }
              categories={categories}
              categoryFilter={categoryFilter}
              onCategoryFilterChange={setCategoryFilter}
              meta={tableMeta}
              busy={busy}
            />
          </>
        )}
      </QueryStateView>

      <ProductCreateDialog
        open={openDialog === "create"}
        onOpenChange={handleOpenChange("create")}
        categories={activeCategories}
        categoriesStatus={categoriesStatus}
      />

      <ProductEditDialog
        open={openDialog === "edit"}
        onOpenChange={handleOpenChange("edit")}
        product={selected}
        categories={categories}
        categoriesStatus={categoriesStatus}
        returnFocusTo={getRowTrigger}
      />

      <ProductInventoryMovementDialog
        open={openDialog === "movement"}
        onOpenChange={handleOpenChange("movement")}
        product={selected}
        mode={movementMode}
        returnFocusTo={getRowTrigger}
      />

      <StatusToggleDialog
        open={openDialog === "status"}
        onOpenChange={handleOpenChange("status")}
        item={statusItem}
        entity={PRODUCT_ENTITY}
        descriptions={STATUS_DESCRIPTIONS}
        successDescriptions={STATUS_SUCCESS_DESCRIPTIONS}
        queryKey={queryKeys.products.all}
        getCurrentStatus={getProductCurrentStatus}
        toggleStatus={changeProductStatus}
        getErrorMessage={getProductErrorMessage}
        returnFocusTo={getRowTrigger}
        fallbackFocus={focusListHeading}
      />

      <ProductDetailDialog
        open={openDialog === "detail"}
        onOpenChange={handleOpenChange("detail")}
        product={selected}
        returnFocusTo={getRowTrigger}
      />
    </div>
  );
}

export { Products };
