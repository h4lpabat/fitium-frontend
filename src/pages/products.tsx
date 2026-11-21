import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTable } from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpDown,
  Ban,
  Boxes,
  CheckCircle2,
  CircleDollarSign,
  Package,
  Plus,
  RotateCcw,
  Search,
  Tags,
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
import { Controller, useForm, useWatch } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import z from "zod";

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
  getProducts,
  updateProduct,
} from "@/api/product.api";
import {
  isNotFoundError,
  useSafeStatusToggle,
} from "@/hooks/use-safe-status-toggle";
import { getCategories, type Category } from "@/api/category.api";
import {
  productColumns,
  productGlobalFilterFn,
} from "@/columns/product.columns";
import { productFeatures } from "@/columns/product.features";
import { PageHeader } from "@/components/page-header";
import {
  ProductPrice,
  ProductStatusBadge,
  ProductStockBadge,
} from "@/components/product-values";
import { StatCard } from "@/components/stat-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-view";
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
  Badge,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { NumericInput } from "@/components/ui/numeric-input";
import { TablePagination } from "@/components/table-pagination";
import { formatCurrency } from "@/lib/format";
import {
  LOW_STOCK_THRESHOLD,
  formatUnits,
  getProductStockLabel,
} from "@/lib/product";
import { cn } from "@/lib/utils";
import {
  PRODUCTS_QUERY_KEY,
  type ProductWithCategoryRow,
} from "@/types/product.type";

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
    .positive("El precio debe ser mayor que cero.")
    .min(100, "El precio debe ser mayor que cien.")
    .max(99_999_999, "El precio es demasiado alto."),
  stock: stockNumber()
    .int("El stock debe ser un número entero.")
    .min(0, "El stock no puede ser negativo.")
    .max(1_000_000, "El stock es demasiado alto."),
});

const productCreateSchema = productFormSchema.extend({
  stock: stockNumber()
    .int("El stock debe ser un número entero.")
    .min(1, "El stock debe ser mayor que cero.")
    .max(1_000_000, "El stock es demasiado alto."),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

const defaultProductFormValues: ProductFormValues = {
  categoryId: "",
  name: "",
  price: 0,
  stock: 1,
};

// La edición no incluye stock: este solo cambia con entradas y ajustes de
// inventario, que dejan registro del movimiento.
const productEditSchema = productFormSchema.omit({ stock: true });

type ProductEditFormValues = z.infer<typeof productEditSchema>;

const defaultProductEditFormValues: ProductEditFormValues = {
  categoryId: "",
  name: "",
  price: 0,
};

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

const inventoryMovementConfig = {
  adjustment: {
    title: "Ajustar inventario",
    description:
      "Registra el stock físico real del producto como un movimiento de ajuste.",
    quantityLabel: "Nuevo stock",
    quantityHelp: (stock: number) =>
      `Stock actual: ${stock} unidades. Escribe el stock final del producto; puede ser 0.`,
    submitLabel: "Guardar ajuste",
    pendingLabel: "Guardando…",
    errorTitle: "No pudimos ajustar el inventario",
    errorFallback: "Revisa el stock e inténtalo de nuevo.",
  },
  entry: {
    title: "Registrar entrada",
    description:
      "Agrega unidades al inventario del producto como un movimiento de entrada.",
    quantityLabel: "Unidades a ingresar",
    quantityHelp: (stock: number) =>
      `Stock actual: ${stock} unidades. La entrada se sumará al stock disponible.`,
    submitLabel: "Registrar entrada",
    pendingLabel: "Registrando…",
    errorTitle: "No pudimos registrar la entrada",
    errorFallback: "Revisa la cantidad e inténtalo de nuevo.",
  },
} as const;

type InventoryMovementMode = keyof typeof inventoryMovementConfig;

function DetailItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

function ProductDetail({ product }: { product: ProductWithCategoryRow }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/30 p-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Categoría</p>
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

      <dl className="grid gap-4 sm:grid-cols-2">
        <DetailItem label="Producto" value={product.name} />
        <DetailItem
          label="Precio unitario"
          value={<ProductPrice price={product.price} />}
        />
        <DetailItem
          label="Stock disponible"
          value={`${product.stock} unidades`}
        />
        <DetailItem
          label="Valor en inventario"
          value={<ProductPrice price={product.price * product.stock} />}
        />
        <DetailItem
          label="Estado"
          value={<ProductStatusBadge isActive={product.isActive} />}
        />
        <DetailItem
          label="Disponibilidad"
          value={getProductStockLabel(product.stock)}
        />
      </dl>
    </div>
  );
}

type CategoriesStatus = {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

function CategoriesStatusNotice({
  status,
  isEmpty,
}: {
  status: CategoriesStatus;
  isEmpty: boolean;
}) {
  if (status.isLoading) {
    return (
      <p
        role="status"
        className="text-xs leading-relaxed text-muted-foreground"
      >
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
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={status.onRetry}
        >
          Reintentar
        </Button>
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

function ProductCreateDialog({
  open,
  onOpenChange,
  categories,
  categoriesStatus,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  categoriesStatus: CategoriesStatus;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const queryClient = useQueryClient();

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productCreateSchema),
    defaultValues: defaultProductFormValues,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (open) {
      reset(defaultProductFormValues);
    }
  }, [open, reset]);

  const priceValue = useWatch({ control, name: "price" });
  const stockValue = useWatch({ control, name: "stock" });

  const mutation = useMutation({
    mutationFn: (values: ProductFormValues) => createProduct(values),
    onSuccess: (_product, values) => {
      toast.success("Producto creado", {
        description: `"${values.name}" se agregó al inventario.`,
      });
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
      reset(defaultProductFormValues);
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("No se pudo crear el producto", {
        description: getProductErrorMessage(
          error,
          "Revisa los datos e inténtalo de nuevo.",
        ),
      });
    },
  });

  function onSubmit(values: ProductFormValues) {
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
          reset(defaultProductFormValues);
          mutation.reset();
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Nuevo producto</DialogTitle>
          <DialogDescription>
            Registra un producto en el inventario y asígnalo a una categoría.
          </DialogDescription>
        </DialogHeader>

        <form
          id="product-create-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="product-category">Categoría</Label>
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={categories.length === 0}
                  >
                    <SelectTrigger
                      ref={field.ref}
                      id="product-category"
                      className="w-full"
                      aria-invalid={errors.categoryId ? true : undefined}
                      aria-describedby={
                        errors.categoryId ? "product-category-error" : undefined
                      }
                    >
                      <SelectValue placeholder="Selecciona una categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.categoryId ? (
                <p
                  id="product-category-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.categoryId.message}
                </p>
              ) : null}
              <CategoriesStatusNotice
                status={categoriesStatus}
                isEmpty={categories.length === 0}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-name">Nombre del producto</Label>
              <div className="relative">
                <Package
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="product-name"
                  type="text"
                  placeholder="Ej. Proteína whey, guantes, botella…"
                  className="pl-9"
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={
                    errors.name ? "product-name-error" : undefined
                  }
                  readOnly={mutation.isPending}
                  autoFocus
                  {...register("name")}
                />
              </div>
              {errors.name ? (
                <p
                  id="product-name-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="product-price">Precio unitario</Label>
                <div className="relative">
                  <CircleDollarSign
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Controller
                    control={control}
                    name="price"
                    render={({ field }) => (
                      <NumericInput
                        ref={field.ref}
                        id="product-price"
                        placeholder="0"
                        className="pl-9"
                        aria-invalid={errors.price ? true : undefined}
                        aria-describedby={
                          errors.price
                            ? "product-price-preview product-price-error"
                            : "product-price-preview"
                        }
                        readOnly={mutation.isPending}
                        value={field.value}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                      />
                    )}
                  />
                </div>
                <p
                  id="product-price-preview"
                  aria-live="polite"
                  className="text-xs text-muted-foreground"
                >
                  {typeof priceValue === "number" && priceValue >= 100 ? (
                    <>
                      Se guardará:{" "}
                      <span className="font-medium text-foreground">
                        {formatCurrency(priceValue)}
                      </span>
                    </>
                  ) : (
                    "Escribe el precio para ver cómo se interpretará."
                  )}
                </p>
                {errors.price ? (
                  <p
                    id="product-price-error"
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.price.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-stock">Stock inicial</Label>
                <div className="relative">
                  <Boxes
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Controller
                    control={control}
                    name="stock"
                    render={({ field }) => (
                      <NumericInput
                        ref={field.ref}
                        id="product-stock"
                        placeholder="1"
                        className="pl-9"
                        aria-invalid={errors.stock ? true : undefined}
                        aria-describedby={
                          errors.stock
                            ? "product-stock-preview product-stock-error"
                            : "product-stock-preview"
                        }
                        readOnly={mutation.isPending}
                        value={field.value}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                      />
                    )}
                  />
                </div>
                <p
                  id="product-stock-preview"
                  aria-live="polite"
                  className="text-xs text-muted-foreground"
                >
                  {typeof stockValue === "number" &&
                  Number.isFinite(stockValue) ? (
                    <>
                      Se guardará:{" "}
                      <span className="font-medium text-foreground">
                        {formatUnits(stockValue)}
                      </span>
                    </>
                  ) : (
                    "Escribe el stock para ver cómo se interpretará."
                  )}
                </p>
                {errors.stock ? (
                  <p
                    id="product-stock-error"
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.stock.message}
                  </p>
                ) : null}
              </div>
            </div>

            {mutation.isError ? (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>No pudimos crear el producto</AlertTitle>
                <AlertDescription>
                  {getProductErrorMessage(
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
            form="product-create-form"
            type="submit"
            className={cn(
              "bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]",
              (mutation.isPending || isSubmitting) &&
                "pointer-events-none opacity-50",
            )}
            disabled={categories.length === 0}
            aria-disabled={
              mutation.isPending || isSubmitting || categories.length === 0
            }
          >
            {mutation.isPending ? <Spinner className="text-current" /> : null}
            {mutation.isPending ? "Guardando…" : "Guardar producto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProductEditDialog({
  open,
  onOpenChange,
  product,
  categories,
  categoriesStatus,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductWithCategoryRow | null;
  categories: Category[];
  categoriesStatus: CategoriesStatus;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const queryClient = useQueryClient();

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductEditFormValues>({
    resolver: zodResolver(productEditSchema),
    defaultValues: defaultProductEditFormValues,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (open && product) {
      reset({
        categoryId: product.category.id,
        name: product.name,
        price: product.price,
      });
    }
  }, [open, product, reset]);

  const priceValue = useWatch({ control, name: "price" });

  const mutation = useMutation({
    mutationFn: (values: ProductEditFormValues) => {
      if (!product) {
        throw new Error("No se identificó el producto que se intenta editar.");
      }

      return updateProduct(product.id, values);
    },
    onSuccess: (_product, values) => {
      toast.success("Producto actualizado", {
        description: `Los cambios de "${values.name}" se guardaron correctamente.`,
      });
      void queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
      reset(defaultProductEditFormValues);
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("No se pudo actualizar el producto", {
        description: getProductErrorMessage(
          error,
          "Revisa los datos e inténtalo de nuevo.",
        ),
      });
    },
  });

  function onSubmit(values: ProductEditFormValues) {
    if (mutation.isPending || !product || categoryOptions.length === 0) {
      return;
    }

    mutation.mutate(values);
  }

  const categoryOptions = categories.filter(
    (category) => category.status || category.id === product?.category.id,
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          reset(defaultProductEditFormValues);
          mutation.reset();
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Editar producto</DialogTitle>
          <DialogDescription>
            Actualiza el nombre, la categoría y el precio del producto.
          </DialogDescription>
        </DialogHeader>

        <form
          id="product-edit-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="product-edit-category">Categoría</Label>
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={categoryOptions.length === 0}
                  >
                    <SelectTrigger
                      ref={field.ref}
                      id="product-edit-category"
                      className="w-full"
                      aria-invalid={errors.categoryId ? true : undefined}
                      aria-describedby={
                        errors.categoryId
                          ? "product-edit-category-error"
                          : undefined
                      }
                    >
                      <SelectValue placeholder="Selecciona una categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.categoryId ? (
                <p
                  id="product-edit-category-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.categoryId.message}
                </p>
              ) : null}
              <CategoriesStatusNotice
                status={categoriesStatus}
                isEmpty={false}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-edit-name">Nombre del producto</Label>
              <div className="relative">
                <Package
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="product-edit-name"
                  type="text"
                  placeholder="Ej. Proteína whey, guantes, botella…"
                  className="pl-9"
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={
                    errors.name ? "product-edit-name-error" : undefined
                  }
                  readOnly={mutation.isPending}
                  autoFocus
                  {...register("name")}
                />
              </div>
              {errors.name ? (
                <p
                  id="product-edit-name-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="product-edit-price">Precio unitario</Label>
                <div className="relative">
                  <CircleDollarSign
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Controller
                    control={control}
                    name="price"
                    render={({ field }) => (
                      <NumericInput
                        ref={field.ref}
                        id="product-edit-price"
                        placeholder="0"
                        className="pl-9"
                        aria-invalid={errors.price ? true : undefined}
                        aria-describedby={
                          errors.price
                            ? "product-edit-price-preview product-edit-price-error"
                            : "product-edit-price-preview"
                        }
                        readOnly={mutation.isPending}
                        value={field.value}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                      />
                    )}
                  />
                </div>
                <p
                  id="product-edit-price-preview"
                  aria-live="polite"
                  className="text-xs text-muted-foreground"
                >
                  {typeof priceValue === "number" && priceValue >= 100 ? (
                    <>
                      Se guardará:{" "}
                      <span className="font-medium text-foreground">
                        {formatCurrency(priceValue)}
                      </span>
                    </>
                  ) : (
                    "Escribe el precio para ver cómo se interpretará."
                  )}
                </p>
                {errors.price ? (
                  <p
                    id="product-edit-price-error"
                    role="alert"
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.price.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <p className="text-sm leading-none font-medium">
                  Stock actual
                </p>
                <p
                  id="product-edit-stock-info"
                  className="flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm font-medium"
                >
                  <Boxes
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {product ? formatUnits(product.stock) : "No disponible"}
                </p>
                <p className="text-xs text-muted-foreground">
                  El stock no se edita aquí. Para cambiarlo usa una entrada o
                  un ajuste de inventario.
                </p>
              </div>
            </div>

            {mutation.isError ? (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>No pudimos editar el producto</AlertTitle>
                <AlertDescription>
                  {getProductErrorMessage(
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
            form="product-edit-form"
            type="submit"
            className={cn(
              "bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]",
              (mutation.isPending || isSubmitting) &&
                "pointer-events-none opacity-50",
            )}
            disabled={categoryOptions.length === 0 || !product}
            aria-disabled={
              mutation.isPending ||
              isSubmitting ||
              categoryOptions.length === 0 ||
              !product
            }
          >
            {mutation.isPending ? <Spinner className="text-current" /> : null}
            {mutation.isPending ? "Guardando…" : "Guardar cambios"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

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

function ProductStatusDialog({
  open,
  onOpenChange,
  product,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductWithCategoryRow | null;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const isDeactivating = product?.isActive === true;

  const mutation = useSafeStatusToggle({
    queryKey: PRODUCTS_QUERY_KEY,
    getCurrentStatus: getProductCurrentStatus,
    toggleStatus: changeProductStatus,
    onToggled: () => {
      toast.success(
        isDeactivating ? "Producto desactivado" : "Producto activado",
        {
          description: isDeactivating
            ? "El producto dejó de estar disponible para la venta."
            : "El producto volvió a estar disponible para la venta.",
        },
      );
      onOpenChange(false);
    },
    onAlreadyInTarget: () => {
      toast.info(
        isDeactivating
          ? "Este producto ya estaba desactivado"
          : "Este producto ya estaba activo",
        {
          description:
            "Alguien lo cambió antes. No se hizo ningún cambio y la lista se actualizó.",
        },
      );
      onOpenChange(false);
    },
    onNotFound: () => {
      toast.warning("Este producto ya no existe", {
        description: "No se hizo ningún cambio y la lista se actualizó.",
      });
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("No se pudo cambiar el estado del producto", {
        description: getProductErrorMessage(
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
            {isDeactivating ? "Desactivar producto" : "Activar producto"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isDeactivating
              ? "Dejará de estar disponible para la venta. Su historial y existencias se conservan."
              : "Volverá a estar disponible para la venta y el inventario."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <p className="text-sm text-balance">
          ¿Seguro que deseas {isDeactivating ? "desactivar" : "activar"} el
          producto <span className="font-semibold">{product?.name}</span>?
        </p>

        {mutation.isError ? (
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertTitle>No pudimos cambiar el estado</AlertTitle>
            <AlertDescription>
              {getProductErrorMessage(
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
            disabled={!product}
            aria-disabled={mutation.isPending || !product}
            className={cn(
              mutation.isPending && "pointer-events-none opacity-50",
            )}
            onClick={(event) => {
              event.preventDefault();

              if (mutation.isPending || !product) {
                return;
              }

              mutation.mutate({ id: product.id, seenStatus: product.isActive });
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

function ProductsTable({
  rows,
  categories,
  categoryFilter,
  onCategoryFilterChange,
  onSelectProduct,
  onEditProduct,
  onEntryProduct,
  onAdjustmentProduct,
  onChangeProductStatus,
  isStatusChangeDisabled,
}: {
  rows: ProductWithCategoryRow[];
  categories: Category[];
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  onSelectProduct: (product: ProductWithCategoryRow) => void;
  onEditProduct: (product: ProductWithCategoryRow) => void;
  onEntryProduct: (product: ProductWithCategoryRow) => void;
  onAdjustmentProduct: (product: ProductWithCategoryRow) => void;
  onChangeProductStatus: (product: ProductWithCategoryRow) => void;
  isStatusChangeDisabled: boolean;
}) {
  const [globalFilter, setGlobalFilter] = useState("");

  const table = useTable({
    features: productFeatures,
    columns: productColumns,
    data: rows,
    getRowId: (row) => row.id,
    globalFilterFn: productGlobalFilterFn,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    autoResetPageIndex: false,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 5 },
    },
    enableSortingRemoval: false,
    sortDescFirst: false,
    meta: {
      onSelectProduct,
      onEditProduct,
      onEntryProduct,
      onAdjustmentProduct,
      onChangeProductStatus,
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

  function goToPage(nextPage: number) {
    table.setPageIndex(Math.min(Math.max(nextPage, 0), pageCount - 1));
  }

  const hasSearch = globalFilter.trim().length > 0;
  const hasCategoryFilter = categoryFilter !== "all";

  const emptyTitle = hasSearch
    ? "Sin resultados"
    : hasCategoryFilter
      ? "No hay productos en esta categoría"
      : "Sin resultados";

  const emptyDescription = hasSearch
    ? hasCategoryFilter
      ? "No hay productos que coincidan con la búsqueda y la categoría seleccionada."
      : "No hay productos que coincidan con la búsqueda."
    : hasCategoryFilter
      ? "Prueba con otra categoría o limpia el filtro."
      : "No hay productos que coincidan con los filtros.";

  return (
    <section
      data-slot="data-table"
      className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="space-y-1">
          <h2 className="text-base font-medium tracking-tight">
            Catálogo de productos
          </h2>
          <p className="text-sm text-muted-foreground">
            Consulta precios, existencias y categorías del inventario.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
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
              placeholder="Buscar productos…"
              aria-label="Buscar productos"
              className="pl-9"
            />
          </div>

          <Select
            value={categoryFilter}
            onValueChange={(value) => {
              onCategoryFilterChange(value);
              table.setPageIndex(0);
            }}
          >
            <SelectTrigger
              aria-label="Filtrar por categoría"
              className="w-full sm:w-52"
            >
              <SelectValue placeholder="Todas las categorías" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las categorías</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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

function ProductInventoryMovementDialog({
  open,
  onOpenChange,
  product,
  mode,
  onCloseAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductWithCategoryRow | null;
  mode: InventoryMovementMode;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  const queryClient = useQueryClient();
  const config = inventoryMovementConfig[mode];
  const formSchema =
    mode === "adjustment"
      ? inventoryAdjustmentFormSchema
      : inventoryEntryFormSchema;
  const defaultQuantity = mode === "adjustment" ? (product?.stock ?? 0) : 1;

  const {
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<InventoryFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      quantity: defaultQuantity,
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  useEffect(() => {
    if (open && product) {
      reset({
        quantity: mode === "adjustment" ? product.stock : 1,
      });
    }
  }, [open, product, mode, reset]);

  const quantityValue = useWatch({ control, name: "quantity" });
  const isAdjustmentUnchanged =
    mode === "adjustment" &&
    product !== null &&
    quantityValue === product.stock;

  const mutation = useMutation({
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
    onSuccess: (_movement, values) => {
      if (mode === "adjustment") {
        toast.success("Inventario ajustado", {
          description: `El stock de "${product?.name ?? "el producto"}" quedó en ${values.quantity} ${
            values.quantity === 1 ? "unidad" : "unidades"
          }.`,
        });
      } else {
        toast.success("Entrada registrada", {
          description: `Se agregaron ${values.quantity} ${
            values.quantity === 1 ? "unidad" : "unidades"
          } a "${product?.name ?? "el producto"}".`,
        });
      }

      void queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY });
      reset();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error(
        mode === "adjustment"
          ? "No se pudo ajustar el inventario"
          : "No se pudo registrar la entrada",
        {
          description: getInventoryErrorMessage(error, config.errorFallback),
        },
      );
    },
  });

  function onSubmit(values: InventoryFormValues) {
    if (mutation.isPending || isAdjustmentUnchanged) {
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
          <DialogTitle>{config.title}</DialogTitle>
          <DialogDescription>{config.description}</DialogDescription>
        </DialogHeader>

        <form
          id="product-inventory-movement-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="product-inventory-movement-name">
                Nombre del producto
              </Label>
              <div className="relative">
                <Package
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="product-inventory-movement-name"
                  type="text"
                  value={product?.name ?? ""}
                  readOnly
                  aria-readonly="true"
                  className="bg-muted/40 pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-inventory-movement-quantity">
                {config.quantityLabel}
              </Label>
              <div className="relative">
                <Boxes
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Controller
                  control={control}
                  name="quantity"
                  render={({ field }) => (
                    <NumericInput
                      ref={field.ref}
                      id="product-inventory-movement-quantity"
                      placeholder={mode === "adjustment" ? "0" : "1"}
                      className="pl-9"
                      aria-invalid={errors.quantity ? true : undefined}
                      aria-describedby={[
                        "product-inventory-movement-quantity-help",
                        "product-inventory-movement-quantity-preview",
                        errors.quantity
                          ? "product-inventory-movement-quantity-error"
                          : null,
                        isAdjustmentUnchanged
                          ? "product-inventory-movement-quantity-unchanged"
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      readOnly={mutation.isPending}
                      autoFocus
                      value={field.value}
                      onValueChange={field.onChange}
                      onBlur={field.onBlur}
                    />
                  )}
                />
              </div>
              <p
                id="product-inventory-movement-quantity-help"
                className="text-xs text-muted-foreground"
              >
                {config.quantityHelp(product?.stock ?? 0)}
              </p>
              <p
                id="product-inventory-movement-quantity-preview"
                aria-live="polite"
                className="text-xs text-muted-foreground"
              >
                {typeof quantityValue === "number" &&
                Number.isFinite(quantityValue) ? (
                  mode === "adjustment" ? (
                    <>
                      El stock quedará en:{" "}
                      <span className="font-medium text-foreground">
                        {formatUnits(quantityValue)}
                      </span>
                    </>
                  ) : (
                    <>
                      Se agregarán:{" "}
                      <span className="font-medium text-foreground">
                        {formatUnits(quantityValue)}
                      </span>
                    </>
                  )
                ) : (
                  "Escribe la cantidad para ver cómo se interpretará."
                )}
              </p>
              {isAdjustmentUnchanged ? (
                <p
                  id="product-inventory-movement-quantity-unchanged"
                  className="text-xs text-muted-foreground"
                >
                  El stock no cambió. Escribe un valor distinto para guardar el
                  ajuste.
                </p>
              ) : null}
              {errors.quantity ? (
                <p
                  id="product-inventory-movement-quantity-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.quantity.message}
                </p>
              ) : null}
            </div>

            {mutation.isError ? (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>{config.errorTitle}</AlertTitle>
                <AlertDescription>
                  {getInventoryErrorMessage(
                    mutation.error,
                    config.errorFallback,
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
            form="product-inventory-movement-form"
            type="submit"
            className={cn(
              "bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]",
              (mutation.isPending || isSubmitting || isAdjustmentUnchanged) &&
                "pointer-events-none opacity-50",
            )}
            disabled={!product}
            aria-disabled={
              mutation.isPending ||
              isSubmitting ||
              !product ||
              isAdjustmentUnchanged
            }
          >
            {mutation.isPending ? <Spinner className="text-current" /> : null}
            {mutation.isPending ? config.pendingLabel : config.submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Products() {
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] =
    useState<ProductWithCategoryRow | null>(null);
  const [productToEdit, setProductToEdit] =
    useState<ProductWithCategoryRow | null>(null);
  const [inventoryMovement, setInventoryMovement] = useState<{
    product: ProductWithCategoryRow;
    mode: InventoryMovementMode;
  } | null>(null);
  const [productToToggle, setProductToToggle] =
    useState<ProductWithCategoryRow | null>(null);
  const actionTriggerRef = useRef<HTMLElement | null>(null);
  const createButtonRef = useRef<HTMLButtonElement>(null);

  const { data, error, isError, isFetching, isPending, isSuccess, refetch } =
    useQuery({
      queryKey: PRODUCTS_QUERY_KEY,
      queryFn: getProducts,
      retry: false,
    });

  const {
    data: categoryData,
    isPending: isCategoriesPending,
    isError: isCategoriesError,
    isFetching: isCategoriesFetching,
    refetch: refetchCategories,
  } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    retry: false,
  });

  const rows = useMemo(() => data ?? [], [data]);
  const categories = useMemo(() => categoryData ?? [], [categoryData]);
  // Si una recarga en segundo plano falla pero hay categorías en caché, se
  // siguen usando esas: el error solo se muestra cuando no hay nada que elegir.
  const hasCategoriesData = categoryData !== undefined;
  const isCategoriesUnavailable = isCategoriesError && !hasCategoriesData;
  const categoriesStatus = useMemo<CategoriesStatus>(
    () => ({
      isLoading:
        isCategoriesPending ||
        (isCategoriesUnavailable && isCategoriesFetching),
      isError: isCategoriesUnavailable,
      onRetry: () => {
        void refetchCategories();
      },
    }),
    [
      isCategoriesPending,
      isCategoriesUnavailable,
      isCategoriesFetching,
      refetchCategories,
    ],
  );
  const activeCategories = useMemo(
    () => categories.filter((category) => category.status),
    [categories],
  );

  const filteredRows = useMemo(() => {
    if (categoryFilter === "all") {
      return rows;
    }

    return rows.filter((row) => row.category.id === categoryFilter);
  }, [rows, categoryFilter]);

  const inventoryValue = useMemo(
    () => rows.reduce((total, row) => total + row.price * row.stock, 0),
    [rows],
  );
  const lowStockCount = useMemo(
    () => rows.filter((row) => row.stock <= LOW_STOCK_THRESHOLD).length,
    [rows],
  );
  const categoryCount = useMemo(
    () => new Set(rows.map((row) => row.category.id)).size,
    [rows],
  );

  const handleSelectProduct = useCallback(
    (product: ProductWithCategoryRow, trigger?: HTMLElement | null) => {
      actionTriggerRef.current = trigger ?? null;
      setSelectedProduct(product);
    },
    [],
  );

  const handleEditProduct = useCallback(
    (product: ProductWithCategoryRow, trigger?: HTMLElement | null) => {
      actionTriggerRef.current = trigger ?? null;
      setProductToEdit(product);
    },
    [],
  );

  const handleEntryProduct = useCallback(
    (product: ProductWithCategoryRow, trigger?: HTMLElement | null) => {
      actionTriggerRef.current = trigger ?? null;
      setInventoryMovement({ product, mode: "entry" });
    },
    [],
  );

  const handleAdjustmentProduct = useCallback(
    (product: ProductWithCategoryRow, trigger?: HTMLElement | null) => {
      actionTriggerRef.current = trigger ?? null;
      setInventoryMovement({ product, mode: "adjustment" });
    },
    [],
  );

  const handleChangeProductStatus = useCallback(
    (product: ProductWithCategoryRow, trigger?: HTMLElement | null) => {
      actionTriggerRef.current = trigger ?? null;
      setProductToToggle(product);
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

  let content: ReactNode;

  if (isPending) {
    content = (
      <LoadingState
        title="Cargando productos"
        description="Estamos consultando el catálogo y las existencias del inventario."
      />
    );
  } else if (isError) {
    content = (
      <ErrorState
        title="No pudimos cargar los productos"
        description={getProductErrorMessage(
          error,
          "Revisa tu conexión e inténtalo de nuevo.",
        )}
        actions={
          <Button onClick={() => void refetch()} disabled={isFetching}>
            {isFetching ? <Spinner className="text-current" /> : <RotateCcw />}
            Reintentar
          </Button>
        }
        secondaryAction={
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
          >
            <Link to="/categorias">
              <Tags />
              Gestionar categorías
            </Link>
          </Button>
        }
      />
    );
  } else if (rows.length === 0) {
    content = (
      <EmptyState
        icon={Package}
        title="Todavía no hay productos"
        description="Registra tu primer producto para empezar a controlar el inventario y las existencias."
      />
    );
  } else {
    content = (
      <ProductsTable
        rows={filteredRows}
        categories={categories}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        onSelectProduct={handleSelectProduct}
        onEditProduct={handleEditProduct}
        onEntryProduct={handleEntryProduct}
        onAdjustmentProduct={handleAdjustmentProduct}
        onChangeProductStatus={handleChangeProductStatus}
        isStatusChangeDisabled={isFetching}
      />
    );
  }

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
            <Button
              ref={createButtonRef}
              className="bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]"
              onClick={() => setIsCreateOpen(true)}
            >
              <Plus />
              Nuevo producto
            </Button>
          </>
        }
      />

      {isSuccess && rows.length > 0 ? (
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
            hint="Precio unitario × existencias"
            icon={CircleDollarSign}
          />
          <StatCard
            label="Stock bajo"
            value={lowStockCount}
            hint={`${LOW_STOCK_THRESHOLD} unidades o menos`}
            icon={TriangleAlert}
          />
        </section>
      ) : null}

      {content}

      <ProductCreateDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        categories={activeCategories}
        categoriesStatus={categoriesStatus}
        onCloseAutoFocus={restoreCreateFocus}
      />

      <ProductEditDialog
        open={productToEdit !== null}
        onOpenChange={(open) => {
          if (!open) {
            setProductToEdit(null);
          }
        }}
        product={productToEdit}
        categories={categories}
        categoriesStatus={categoriesStatus}
        onCloseAutoFocus={restoreActionFocus}
      />

      <ProductInventoryMovementDialog
        open={inventoryMovement !== null}
        onOpenChange={(open) => {
          if (!open) {
            setInventoryMovement(null);
          }
        }}
        product={inventoryMovement?.product ?? null}
        mode={inventoryMovement?.mode ?? "adjustment"}
        onCloseAutoFocus={restoreActionFocus}
      />

      <ProductStatusDialog
        open={productToToggle !== null}
        onOpenChange={(open) => {
          if (!open) {
            setProductToToggle(null);
          }
        }}
        product={productToToggle}
        onCloseAutoFocus={restoreActionFocus}
      />

      <Dialog
        open={selectedProduct !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedProduct(null);
          }
        }}
      >
        <DialogContent onCloseAutoFocus={restoreActionFocus}>
          <DialogHeader>
            <DialogTitle>Detalle del producto</DialogTitle>
            <DialogDescription>
              Consulta la información registrada para este producto.
            </DialogDescription>
          </DialogHeader>

          {selectedProduct ? <ProductDetail product={selectedProduct} /> : null}

          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cerrar</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { Products };
