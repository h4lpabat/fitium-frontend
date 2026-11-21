# Auditoría de reutilización — frontend-fitium (solo lectura)

Alcance: `src/pages/{login,change-user-password,account,cash-register,cash-register-open,cash-register-close,cash-register-history,category,products,inventory-movements,membership-plan}.tsx`, `src/columns/*`, `src/components/*` (no `ui/` salvo referencia), `src/lib/*`, `src/api/*`, `src/types/*`.
Todo hallazgo se verificó leyendo el código. Rutas relativas a `src/`. Las líneas son las del estado actual.

Nota de entorno importante: `vitest.config.ts` solo incluye `src/**/*.test.{ts,tsx}`. Los archivos `*.spec.ts(x)` **no se ejecutan**. Toda prueba nueva debe llamarse `*.test.tsx`.

---

## 1. Duplicaciones detectadas

### D1 — Contenedor de tabla TanStack completo (organismo) — 5 copias — **la mayor**
Mismo bloque: `<section data-slot="data-table">` + cabecera título/descr. + toolbar + `Empty` cuando no hay filas + `Table` con cabecera ordenable (aria-sort + botón + iconos ArrowUp/ArrowDown/ArrowUpDown) + cuerpo con `meta.className` + `TablePagination` + cálculo de paginación (pageCount/pageIndex/rangeStart/rangeEnd/goToPage) + función `getPageItems`.

| Copia | getPageItems | Componente tabla | Cabecera ordenable | Cálculo paginación |
|---|---|---|---|---|
| `pages/category.tsx` | 543-575 | 577-765 | 680-735 | 608-627 |
| `pages/membership-plan.tsx` | 430-462 | 464-650 | 565-620 | 495-514 |
| `pages/products.tsx` | 1059-1091 | 1093-1329 | 1244-1299 | 1139-1152 |
| `pages/inventory-movements.tsx` | 82-114 | 316-518 | 433-488 | 353-366 |
| `pages/cash-register-history.tsx` | 153-185 | 187-411 | 326-381 | 217-230 |

Además, `components/ui/data-table.tsx` (líneas 186-201 y 203-419) es un DataTable **no TanStack** con otro `getPageItems` (umbral 7, algoritmo distinto) que solo usa `pages/ui-kit.tsx:665`. Las páginas reales no lo usan y reimplementan.
- Sub-duplicado "input de búsqueda con lupa" (4): `category.tsx:644-659`, `membership-plan.tsx:531-546`, `products.tsx:1187-1202`, `cash-register-history.tsx:262-277` (y `ui/data-table.tsx:313-322`).
- Sub-duplicado "Empty sin resultados" (5): `category.tsx:662-673`, `membership-plan.tsx:549-560`, `products.tsx:1229-1240`, `inventory-movements.tsx:402-429`, `cash-register-history.tsx:311-322`.
- **Ahorro estimado:** ~1.200 líneas actuales → organismo (~150) + ~35-45 por página ⇒ **≈ 800-850 líneas**.

### D2 — AlertDialog de cambiar estado (activar/desactivar) — 3 copias
`category.tsx:263-391` (CategoryStatusDialog), `membership-plan.tsx:303-428` (PlanStatusDialog), `products.tsx:928-1057` (ProductStatusDialog). Idénticos salvo textos, campo booleano y función API: mutación con guarda `if (!entity) throw`, toast éxito/error, invalidación, `mutation.reset()` al cerrar, `AlertDialogMedia` Ban/CheckCircle2, frase "¿Seguro que deseas …", Alert de error inline, botón con spinner/aria-disabled/preventDefault.
- **Ahorro:** 385 → ~120 (genérico) + 3×~25 ⇒ **≈ 190 líneas**.

### D3 — Diálogo de formulario (crear/editar) — 6 copias del "armazón"
Armazón común: `Dialog` con reset de formulario + `mutation.reset()` al cerrar, `DialogHeader`, `<form id noValidate>` con `space-y-4 py-2`, Alert destructivo con `mutation.error`, `DialogFooter` con `DialogClose` "Cancelar" + botón submit ember con spinner y aria-disabled, `onSubmit` con guarda `mutation.isPending`.
- `category.tsx:98-261` (edit), `category.tsx:393-541` (create)
- `membership-plan.tsx:107-301` (edit)
- `products.tsx:257-586` (create), `products.tsx:588-926` (edit), `products.tsx:1331-1614` (inventario entrada/ajuste)
- `CategoryEditDialog` y `CategoryCreateDialog` son el mismo formulario con distinto `mutationFn`/textos (≈ 90 % idénticos). `ProductCreateDialog` y `ProductEditDialog` también (≈ 85 %: difieren en schema, `categoryOptions`, stock readOnly y textos).
- **Ahorro:** armazón ~45 líneas × 6 + fusión create/edit en categoría y producto ⇒ **≈ 450 líneas**.

### D4 — Campo de formulario Label + icono + Input + error `role="alert"` — ~22 copias
20 `<p role="alert">` de error de campo en el alcance. Ubicaciones de campos:
- `category.tsx:188-220`, `471-501`
- `membership-plan.tsx:199-229`, `231-260`
- `products.tsx:345-397` (Select), `399-429`, `432-486`, `488-542`, `693-735` (Select), `737-767`, `770-824`, `826-879`, `1460-1478` (solo lectura), `1480-1568`
- `login.tsx:145-176`, `178-224`
- `change-user-password.tsx:219-252`, `254-284`, `286-320`
- `cash-register-open.tsx:142-205`, `207-228` (solo lectura)
- `cash-register-close.tsx:418-486`
Cada uno repite: ids `xxx-error`, `aria-invalid={errors.x ? true : undefined}`, `aria-describedby` condicional, icono absoluto `pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground` + `pl-9`.
- **Ahorro:** ~28 → ~10 líneas por campo ⇒ **≈ 350 líneas**.

### D5 — Input numérico/monetario con prefijo + vista previa "Se guardará: …" — 7 copias
- Monetario: `products.tsx:432-486`, `770-824`; `cash-register-open.tsx:142-205`; `cash-register-close.tsx:418-486`
- Unidades: `products.tsx:488-542`, `826-879`, `1480-1568`
- `formatUnits` local (`products.tsx:131-133`) repetido a mano en los toasts `products.tsx:1401-1409`.
- Ya existe `components/ui/numeric-input.tsx` (lo usan todos) pero no hay molécula "campo monetario" con `Controller` + preview + error.
- **Ahorro:** incluido en D4 (≈ 150 adicionales por preview/Controller).

### D6 — Botón submit con spinner + aria-disabled + `bg-ember` — 10 copias
`category.tsx:243-256`, `524-536`; `membership-plan.tsx:283-296`; `products.tsx:566-581`, `903-921`, `1591-1609`; `login.tsx:242-259`; `change-user-password.tsx:338-355`; `cash-register-open.tsx:251-267`; `cash-register-close.tsx:570-586`.
La cadena `"bg-ember text-primary-foreground shadow-sm hover:brightness-[1.03]"` aparece **18 veces** en las páginas del alcance.
- **Ahorro:** ~13 → 3 líneas ⇒ **≈ 100 líneas**.

### D7 — Alert de error de servidor dentro del formulario — 13 copias
`login.tsx:226-237`, `change-user-password.tsx:322-333`, `category.tsx:222-233`, `342-353`, `503-514`, `products.tsx:545-556`, `882-893`, `1006-1017`, `1570-1581`, `membership-plan.tsx:262-273`, `377-388`, `cash-register-open.tsx:230-238`, `cash-register-close.tsx:541-552`.
- **Ahorro:** ~11 → 1-4 líneas ⇒ **≈ 110 líneas**.

### D8 — Patrón de mutación (toast éxito + invalidar + toast error con `getXErrorMessage`) — 11 copias
`category.tsx:133-157`, `277-306`, `418-436`; `membership-plan.tsx:144-168`, `317-341`; `products.tsx:292-310`, `630-654`, `942-970`, `1380-1427`; `cash-register-open.tsx:86-108`; `cash-register-close.tsx:131-156`. (Login/cambio de contraseña tienen lógica propia de sesión.)
- **Ahorro:** ≈ 120 líneas con un hook `useToastMutation`.

### D9 — Envoltorios `getXErrorMessage` idénticos — 6 copias
`api/auth.api.ts:50-55`, `api/cash-register.api.ts:58-63`, `api/category.api.ts:45-50`, `api/inventory.api.ts:62-67`, `api/membership-plan.api.ts:56-61`, `api/product.api.ts:49-54`. Todos reenvían a `getApiErrorMessage` (`api/http.ts:37-66`) con el mismo fallback por defecto. Además `login.tsx:231` y `change-user-password.tsx` ya llaman a `getApiErrorMessage` directo (inconsistente).
- **Ahorro:** ≈ 36 líneas.

### D10 — Estado de error de consulta con botón "Reintentar" — 7 copias (+ switch Loading/Error/Empty)
`category.tsx:828-843`, `membership-plan.tsx:711-726`, `products.tsx:1732-1760`, `inventory-movements.tsx:610-638`, `cash-register-history.tsx:534-562`, `cash-register.tsx:63-88`, `cash-register-close.tsx:244-272`. El botón (`isFetching ? Spinner : RotateCcw` + "Reintentar") es idéntico en las 7. Los componentes `LoadingState/ErrorState/EmptyState` **sí** se reutilizan; lo que se repite es el botón y el `if/else` de estados (`category.tsx:819-860`, `membership-plan.tsx:702-743`, `products.tsx:1723-1783`, `inventory-movements.tsx:601-686`, `cash-register-history.tsx:525-580`).
- **Ahorro:** ≈ 60 líneas.

### D11 — `*.features.ts` casi idénticos — 5 copias
`columns/features.ts:1-33`, `columns/category.features.ts:1-37`, `columns/membership-plan.features.ts:1-37`, `columns/product.features.ts:1-52`, `columns/inventory-movement.features.ts:1-26`. Mismo `tableFeatures({...})` con los mismos 7 features; el `ColumnMeta` (`className`, `headerClassName`) es idéntico en los 5; solo cambia `TableMeta`. Además `features.ts` tiene nombre genérico pero es de caja (`CashRegisterTableMeta`).
- **Ahorro:** ≈ 80 líneas.

### D12 — `globalFilterFn` con normalización `toLocaleLowerCase("es")` — 4 copias
`columns/category.columns.tsx:18-31`, `columns/membership-plan.columns.tsx:18-31`, `columns/product.columns.tsx:16-29`, `columns/cash-register.colums.tsx:21-34` (+ `ui/data-table.tsx:230-237`). Solo cambia la función `getXSearchValue`.
- **Ahorro:** ≈ 40 líneas.

### D13 — Celda "nombre con icono en baldosa" + baldosa de icono — 3 + 4 copias
Celda: `columns/category.columns.tsx:40-49`, `columns/membership-plan.columns.tsx:40-47`, `columns/product.columns.tsx:38-52`.
Baldosa `rounded-xl/2xl bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]` además en `components/stat-card.tsx:536`, `components/state-view.tsx:76`, `pages/account.tsx:95`.
`Intl.Collator("es", {sensitivity:"base"})` repetido: `category.columns.tsx:10`, `membership-plan.columns.tsx:10` (nombrado `categoryCollator` por copia-pega), `inventory-movement.columns.tsx:13`.

### D14 — Celda fecha + hora en dos líneas y parseo de fecha — 3 + 2 copias
Celda: `columns/cash-register.colums.tsx:44-59`, `104-119`; `columns/inventory-movement.columns.tsx:23-41`.
Parseo idéntico: `lib/cash-register.ts:14-22` (`parseCashRegisterDate`) = `lib/inventory.ts:15-25` (`parseInventoryMovementDate`). `pages/cash-register.tsx:132` hace un tercer parseo sin validar NaN.

### D15 — Valores/badges de dominio casi idénticos
- Badge activo/inactivo: `components/category-values.tsx:3-16`, `components/plan-values.tsx:23-36`, `components/product-values.tsx:24-37` (solo cambia "Activa/Activo").
- Clase de badge "apagado" `border-transparent bg-muted text-muted-foreground` repetida 6 veces: `cash-register-values.tsx:19`, `category-values.tsx:11`, `inventory-movement-values.tsx:31`, `plan-values.tsx:31`, `product-values.tsx:32`, `product-values.tsx:55`.
- Importe monetario: `plan-values.tsx:5-21` (PlanPrice) = `product-values.tsx:6-22` (ProductPrice) = `cash-register-values.tsx:29-45` (CashRegisterAmount).
- **Ahorro:** ≈ 60 líneas.

### D16 — Celda de acciones por fila (editar + cambiar estado) — 2 copias
`columns/category-actions-cell.tsx:9-55` y `columns/membership-plan-actions-cell.tsx:9-49` son idénticas salvo nombres. (`product-actions-cell.tsx` usa DropdownMenu: patrón distinto, no unificar.)
- **Ahorro:** ≈ 45 líneas.

### D17 — Gestión de diálogos por fila + restauración de foco — 3 copias
`category.tsx:768-803`, `membership-plan.tsx:653-686`, `products.tsx:1617-1721`: `actionTriggerRef`, `createButtonRef`, `openXDialog` con `actionTriggerRef.current = trigger ?? null`, `restoreActionFocus`, `restoreCreateFocus`. También `cash-register-close.tsx:601-607`.
- **Ahorro:** ≈ 60 líneas con `useRestoreFocus`.

### D18 — Diálogo de detalle + `DetailItem` + panel resumen — 2 copias
`DetailItem`: `products.tsx:199-206` = `cash-register-history.tsx:86-93`.
Panel resumen `rounded-2xl bg-muted/30 p-4` con dos valores: `products.tsx:211-228`, `cash-register-history.tsx:108-125`.
Diálogo "Detalle … / Cerrar": `products.tsx:1885-1909`, `cash-register-history.tsx:623-652`.
- **Ahorro:** ≈ 45 líneas.

### D19 — Filtro segmentado tipo píldoras (`role="group"` + `aria-pressed`) — 2 copias
`inventory-movements.tsx:208-233`, `cash-register-history.tsx:279-307`. Ver riesgos: estilos difieren.

### D20 — Flujo de cierre de sesión y pantalla "Inicia sesión para continuar" — 2 copias
Logout + `clearSession` + `queryClient.clear()` + navigate: `account.tsx:26-48`, `change-user-password.tsx:105-114`.
EmptyState sin sesión: `account.tsx:50-73`, `change-user-password.tsx:151-170`.
"Ceja" de tarjeta (icono + texto xs): `login.tsx:133-136`, `change-user-password.tsx:178-181`, `account.tsx:84-87`, `cash-register-close.tsx:351-354`.
Input contraseña con mostrar/ocultar: `login.tsx:178-224`, `change-user-password.tsx:188-201 + 219-320`.

### D21 — Claves de React Query como literales y consultas duplicadas
- `["categories"]`: `category.tsx:145, 295, 424, 807`, `products.tsx:1640` (no hay constante; productos y categorías sí la tienen en `types/*.type.ts`).
- `["plans"]`: `membership-plan.tsx:156, 330, 690`.
- `["cash-registers"]` / `["cash-registers","detail",id]`: `cash-register-open.tsx:93`, `cash-register-close.tsx:106, 146`.
- Misma consulta repetida: categorías (`category.tsx:805-810`, `products.tsx:1639-1643`), productos (`products.tsx:1632-1637`, `inventory-movements.tsx:564-568`), caja abierta (`cash-register.tsx:45-49`, `cash-register-history.tsx:424-428`).
- **Ahorro:** ≈ 40 líneas, y sobre todo evita desincronizar la invalidación.

### Resumen de ahorro
| # | Duplicación | Copias | Ahorro aprox. |
|---|---|---|---|
| D1 | Tabla TanStack + paginación + orden | 5 | 800-850 |
| D3 | Armazón de diálogo de formulario | 6 | 450 |
| D4/D5 | Campos de formulario / monetarios | ~22 | 350-500 |
| D2 | AlertDialog cambiar estado | 3 | 190 |
| D8 | Mutación + toasts + invalidación | 11 | 120 |
| D7 | Alert de error de servidor | 13 | 110 |
| D6 | Botón submit con spinner/ember | 10 | 100 |
| resto | D9-D21 | — | ~550 |
| **Total** | | | **≈ 2.600-2.800 líneas** (de ~6.700 en alcance) |

---

## 2. Componentes / hooks propuestos

Convención: archivos nuevos en `src/components/<grupo>/`, `src/hooks/`, `src/lib/`. Pruebas al lado como `*.test.tsx`.

### Utilidades (lib) — sin UI
| Nombre | Ruta | API | Reemplaza |
|---|---|---|---|
| `getPageItems` | `lib/table/pagination.ts` | `getPageItems(current: number, total: number): PageItem[]` + `getPaginationRange({pageIndex,pageSize,total}) => {pageCount,currentPage,rangeStart,rangeEnd}` | 5 copias D1 (y opcionalmente `ui/data-table.tsx:186`) |
| `createSearchFilterFn` | `lib/table/search-filter.ts` | `createSearchFilterFn<TFeatures, TData>(getSearchValue: (row: TData) => string): FilterFn<TFeatures, TData>` + `normalizeSearch(s: string): string` | D12 (4 copias) |
| `parseApiDate` | `lib/date.ts` | `parseApiDate(value?: string \| null): Date \| null` | `lib/cash-register.ts:14`, `lib/inventory.ts:15` (dejar los nombres viejos como alias reexportados hasta migrar) |
| `formatUnits` | `lib/format.ts` (dueño único) | `formatUnits(value: number): string` | `products.tsx:131`, toasts `products.tsx:1401-1409` |
| `esCollator` | `lib/format.ts` o `lib/table/collator.ts` | `const esCollator = new Intl.Collator("es",{sensitivity:"base"})` | D13 collators |
| Query keys | `api/query-keys.ts` | `export const queryKeys = { categories: ["categories"], plans: ["plans"], products: PRODUCTS_QUERY_KEY, cashRegisters: { all: ["cash-registers"], open, history, detail: (id) => [...] }, inventoryMovements }` | D21 |

### Átomos
| Nombre | Ruta | Props | Reemplaza |
|---|---|---|---|
| `IconTile` | `components/icon-tile.tsx` | `{ icon: LucideIcon; size?: "sm"\|"md"\|"lg"; tone?: StateTone; className? }` | D13 baldosas (columns ×3, account, stat-card, state-view) |
| `MoneyAmount` | `components/values/money-amount.tsx` | `{ amount?: number \| null; className?: string; emptyLabel?: string }` | `PlanPrice`, `ProductPrice`, `CashRegisterAmount` (dejar los 3 como alias) |
| `ActiveStatusBadge` | `components/values/active-status-badge.tsx` | `{ active: boolean; labels?: { active: string; inactive: string } }` (default "Activo/Inactivo") | D15 (3 badges) |
| `MutedBadge` (o `variant="muted"` en `ui/badge.tsx`) | `components/values/muted-badge.tsx` | `BadgeProps` sin `variant` | 6 clases repetidas D15 |
| `DateTimeStack` | `components/values/date-time-stack.tsx` | `{ value?: string \| null; emptyLabel?: string; as?: "time" \| "div" }` | D14 (3 celdas) |
| `FieldError` | `components/form/field-error.tsx` | `{ id: string; message?: string }` → `null` si no hay mensaje | 20 `<p role="alert">` |
| `FormErrorAlert` | `components/form/form-error-alert.tsx` | `{ title: string; error?: unknown; message?: string; fallback?: string }` | D7 (13 copias) |
| `SubmitButton` | `components/form/submit-button.tsx` | `{ form?: string; pending: boolean; pendingLabel: string; label: string; icon?: LucideIcon; disabled?: boolean; size?: ButtonProps["size"]; emphasis?: "ember" \| "default" }` | D6 (10 copias). Alternativa: añadir `variant: "ember"` a `ui/button.tsx` (archivo compartido, un solo dueño) |
| `RetryButton` | `components/retry-button.tsx` | `{ onRetry: () => void; isRetrying: boolean; label?: string }` | D10 (7 copias) |
| `DetailItem` | `components/detail-item.tsx` | `{ label: string; value: ReactNode }` | D18 |
| `CardEyebrow` | `components/card-eyebrow.tsx` | `{ icon: LucideIcon; children: ReactNode }` | D20 (4 copias) |

### Moléculas
| Nombre | Ruta | Props | Reemplaza |
|---|---|---|---|
| `FormField` | `components/form/form-field.tsx` | `{ id: string; label: ReactNode; error?: string; help?: ReactNode; preview?: ReactNode; icon?: LucideIcon; prefix?: string; children: (a11y: { id; "aria-invalid": true \| undefined; "aria-describedby": string \| undefined; className: string }) => ReactNode }` — render-prop para no acoplar a `Input/Select/NumericInput`; genera ids `-help`, `-preview`, `-error` | D4 (~22 campos) |
| `NumericField` | `components/form/numeric-field.tsx` | `<TValues>{ control: Control<TValues>; name: Path<TValues>; id; label; prefix?: "$"; icon?; placeholder?; readOnly?; help?; renderPreview?: (value: number \| undefined) => ReactNode; autoFocus? }` (usa `Controller` + `NumericInput` + `FormField`) | D5 (7 copias) |
| `ValuePreview` | `components/form/value-preview.tsx` | `{ id: string; value: ReactNode \| null; emptyText: string; prefix?: string /* "Se guardará:" */ ; live?: boolean }` | previews D5 |
| `PasswordField` | `components/form/password-field.tsx` | `FormField` + `{ visible: boolean; onToggleVisible?: () => void }` | D20 (4 campos) |
| `TableSearchInput` | `components/data-table/table-search-input.tsx` | `{ value: string; onChange: (v: string) => void; placeholder: string; label: string }` | D1 búsqueda (4) |
| `SortableTableHeader` | `components/data-table/sortable-table-header.tsx` | `{ table: Table<TFeatures, TData> }` — renderiza `TableHeader` completo | D1 cabecera ordenable (5) |
| `SegmentedFilter` | `components/segmented-filter.tsx` | `<T extends string>{ options: {value:T;label:string}[]; value: T; onChange:(v:T)=>void; label: string; labelledBy?: string; size?: "sm"\|"md" }` | D19 (2) — ver riesgos de estilo |
| `EditStatusRowActions` | `components/data-table/edit-status-row-actions.tsx` | `{ name: string; active: boolean; onEdit: (trigger: HTMLElement) => void; onToggleStatus: (trigger: HTMLElement) => void }` | D16 (2) |
| `EntityNameCell` | `components/data-table/entity-name-cell.tsx` | `{ icon: LucideIcon; name: string; subtitle?: ReactNode }` | D13 celdas (3) |

### Organismos
| Nombre | Ruta | Props | Reemplaza |
|---|---|---|---|
| `ListDataTable` (TanStack) | `components/data-table/list-data-table.tsx` | `<TFeatures, TData>{ table: ReturnType<typeof useTable<...>>; title: string; description?: string; caption?: string; toolbar?: ReactNode; empty: { title: string; description: string; action?: ReactNode }; busy?: boolean; busyIndicator?: ReactNode; className? }` — la página sigue creando su `useTable` (cada una tiene opciones distintas) y el organismo hace todo lo visual + paginación vía `getPaginationRange` | D1 (5 copias) |
| `useListTable` (opcional) | `hooks/use-list-table.ts` | envuelve `useTable` con defaults comunes `{ autoResetPageIndex:false, enableSortingRemoval:false, sortDescFirst:false, initialState.pagination }` + `globalFilter` state + `setGlobalFilterAndResetPage` | D1 configuración |
| `createListFeatures` | `columns/list-features.ts` | `createListFeatures<TTableMeta = undefined>()` → `tableFeatures({...7 features, tableMeta: {} as TTableMeta, columnMeta: {} as ListColumnMeta})` + `type ListColumnMeta` | D11 (5 archivos) |
| `StatusToggleDialog` | `components/dialogs/status-toggle-dialog.tsx` | `{ open; onOpenChange; onCloseAutoFocus?; entityName?: string; isActive: boolean; noun: { singular: string; article: "el"\|"la" }; descriptions: { deactivate: string; activate: string }; onConfirm: () => void; isPending: boolean; error: unknown; errorFallback: string; disabled?: boolean }` — **presentacional**; la mutación la pone la página con `useToastMutation` | D2 (3) |
| `FormDialog` | `components/dialogs/form-dialog.tsx` | `{ open; onOpenChange; onCloseAutoFocus?; onClosed?: () => void /* reset form+mutation */; title; description; formId; onSubmit: FormEventHandler; error?: unknown; errorTitle: string; errorFallback: string; submit: { label; pendingLabel; pending: boolean; disabled?: boolean }; children }` | D3 (6) |
| `DetailDialog` | `components/dialogs/detail-dialog.tsx` | `{ open; onOpenChange; onCloseAutoFocus?; title; description; children }` | D18 (2) |
| `QueryStateView` | `components/query-state-view.tsx` | `{ isPending; isError; error; isFetching; onRetry; isEmpty: boolean; loading: {title;description}; errorView: {title; fallback; secondaryAction?}; emptyView: {icon; title; description; actions?}; getErrorMessage?: (e: unknown, fb: string) => string; children: ReactNode }` | D10 (5 switches + 7 retry) |

### Hooks
| Nombre | Ruta | API | Reemplaza |
|---|---|---|---|
| `useToastMutation` | `hooks/use-toast-mutation.ts` | `<TData, TVars>({ mutationFn; invalidate?: QueryKey[]; success: (data, vars) => { title: string; description?: string }; error: { title: string \| ((vars)=>string); fallback: string }; onSuccess?: (data, vars) => void })` → `UseMutationResult` | D8 (11) |
| `useRestoreFocus` | `hooks/use-restore-focus.ts` | `() => { remember(el?: HTMLElement \| null): void; restore: (event: Event) => void; ref: RefObject<HTMLButtonElement> }` | D17 (3+1) |
| `useCategoriesQuery`, `useProductsQuery`, `useOpenCashRegisterQuery` | `hooks/queries/*.ts` | wrappers de `useQuery` con la clave centralizada y `retry:false` | D21 |
| `useLogout` | `hooks/use-logout.ts` | `({ notify?: boolean }) => () => Promise<void>` | D20 |

---

## 3. Plan de olas (máx. 4 tareas por ola, archivos disjuntos)

Reglas para todas las tareas: TDD (prueba `*.test.tsx` en rojo → código → verde → `pnpm test` completo + `pnpm build` para tipos). Trabajo en worktree propio. Nada de `prettier --write`/`lint --fix` global.

**Prerrequisito (orquestador, antes de Ola 1):** confirmar que `pnpm test` pasa en la base; crear `src/test/render.tsx` (helper `renderWithProviders` con `QueryClientProvider` sin reintentos + `MemoryRouter`) — archivo compartido, lo prepara el orquestador para que ninguna tarea lo toque.

### Ola 1 — utilidades y átomos (solo archivos nuevos + delegación interna)
| Tarea | Crea | Modifica |
|---|---|---|
| **1A** lib | `lib/table/pagination.ts(+test)`, `lib/table/search-filter.ts(+test)`, `lib/date.ts(+test)`, `api/query-keys.ts(+test)` | `lib/format.ts` (+`formatUnits`, `esCollator`, test), `lib/cash-register.ts` y `lib/inventory.ts` (delegar `parse*Date` a `parseApiDate`, mismo nombre exportado) |
| **1B** form átomos | `components/form/field-error.tsx`, `form-error-alert.tsx`, `submit-button.tsx`, `value-preview.tsx` (+tests) | `components/ui/button.tsx` **solo si** se elige `variant="ember"` (dueño único de ese archivo en toda la refactorización) |
| **1C** valores | `components/icon-tile.tsx`, `components/values/{money-amount,active-status-badge,muted-badge,date-time-stack}.tsx`, `components/detail-item.tsx`, `components/card-eyebrow.tsx`, `components/retry-button.tsx` (+tests) | `components/{category,plan,product,cash-register,inventory-movement}-values.tsx` (que deleguen, manteniendo nombres exportados → páginas intactas) |
| **1D** hooks | `hooks/use-toast-mutation.ts`, `hooks/use-restore-focus.ts`, `hooks/use-logout.ts` (+tests con `sonner` mockeado) | ninguno |

Nota: `useCategoriesQuery`/etc. dependen de `api/query-keys.ts` (1A) → van en Ola 2.

### Ola 2 — moléculas y organismos (solo archivos nuevos). Depende de Ola 1.
| Tarea | Crea | Modifica |
|---|---|---|
| **2A** tabla | `components/data-table/{list-data-table,sortable-table-header,table-search-input,entity-name-cell,edit-status-row-actions}.tsx`, `columns/list-features.ts`, `hooks/use-list-table.ts` (+tests con datos de 12-25 filas para paginación/orden/búsqueda) | ninguno |
| **2B** diálogos | `components/dialogs/{status-toggle-dialog,form-dialog,detail-dialog}.tsx` (+tests) | ninguno |
| **2C** campos | `components/form/{form-field,numeric-field,password-field}.tsx`, `components/segmented-filter.tsx` (+tests) | ninguno |
| **2D** consultas/estado | `hooks/queries/{use-categories-query,use-products-query,use-open-cash-register-query}.ts`, `components/query-state-view.tsx` (+tests) | ninguno |

### Ola 3 — migración de páginas de catálogo (una página = una tarea). Depende de Ola 2.
Cada tarea: **primero** pruebas de caracterización de la página actual (deben pasar en verde contra el código viejo: render, búsqueda, orden, paginación, abrir diálogos, submit con API mockeada, toasts), luego migrar sin cambiar comportamiento, y mantener verde. Declarar en el informe que en una refactorización pura la fase "rojo" aplica a los componentes nuevos (Ola 1-2), no a la página.
| Tarea | Modifica (exclusivo) | Elimina |
|---|---|---|
| **3A** Categorías | `pages/category.tsx`, `columns/category.columns.tsx`, `columns/category.features.ts` | `columns/category-actions-cell.tsx` |
| **3B** Planes | `pages/membership-plan.tsx`, `columns/membership-plan.columns.tsx`, `columns/membership-plan.features.ts` | `columns/membership-plan-actions-cell.tsx` |
| **3C** Productos | `pages/products.tsx`, `columns/product.columns.tsx`, `columns/product.features.ts`, `columns/product-actions-cell.tsx` | — |
| **3D** Movimientos | `pages/inventory-movements.tsx`, `columns/inventory-movement.columns.tsx`, `columns/inventory-movement.features.ts` | — |

### Ola 4 — caja y cuenta. Depende de Ola 2 (puede solaparse con Ola 3 si hay cupo: archivos disjuntos).
| Tarea | Modifica (exclusivo) |
|---|---|
| **4A** Historial de caja | `pages/cash-register-history.tsx`, `columns/cash-register.colums.tsx`, `columns/features.ts` (renombrar a `cash-register.features.ts` en esta tarea) |
| **4B** Caja abrir/cerrar/estado | `pages/cash-register.tsx`, `pages/cash-register-open.tsx`, `pages/cash-register-close.tsx` |
| **4C** Sesión | `pages/login.tsx`, `pages/change-user-password.tsx`, `pages/account.tsx` |

### Ola 5 — limpieza. Depende de Olas 3 y 4.
| Tarea | Modifica |
|---|---|
| **5A** API | `api/{auth,cash-register,category,inventory,membership-plan,product}.api.ts` (eliminar `getXErrorMessage` o dejarlos como alias deprecados) + búsqueda global de usos |
| **5B** Valores | eliminar alias (`PlanPrice`, `ProductPrice`, `CashRegisterAmount`, badges) si ya no se usan; decidir si `ui/data-table.tsx` usa `lib/table/pagination.ts` (afecta a `ui-kit`, fuera de alcance → consultar) |
| **Auditoría final** | `code-reviewer` |

Dependencias: 1 → 2 → {3, 4} → 5. Ola 3 y 4 juntas suman 7 tareas: ejecutar 4 + 3 respetando el máximo de 4 en paralelo.

---

## 4. Riesgos — diferencias sutiles que NO deben perderse al unificar

**Tablas (D1)**
1. `pageSize`: productos usa **5** (`products.tsx:1126`), el resto **10**.
2. `TableCaption sr-only` solo en categorías (`category.tsx:677`) y planes (`membership-plan.tsx:564`); productos, movimientos e historial no lo tienen.
3. Movimientos: sin búsqueda; orden inicial `createdAt desc` (`inventory-movements.tsx:336`); `aria-busy` + indicador "Actualizando…" (`378-399`); vuelve a página 0 por efecto con `filterSignature` y `tableRef` (`343-351`) en vez de en el handler; Empty con botón "Limpiar filtros" y `<p role="status" sr-only>` (`404-427`); no tiene `globalFilterFn`.
4. Productos e historial filtran **fuera** de TanStack (`filteredRows` en `products.tsx:1652-1658`, `cash-register-history.tsx:476-485`) y resetean página en el handler del filtro. Los textos del Empty dependen de búsqueda + filtro externo (`products.tsx:1154-1169`, `cash-register-history.tsx:232-244`). El organismo debe recibir `empty` ya calculado por la página.
5. `ui/data-table.tsx` usa otro algoritmo de páginas (umbral 7). Unificar cambia qué números ve el usuario en `ui-kit` (fuera de alcance).
6. Tipos de TanStack v9: `tableFeatures` infiere tipos por literal; un `createListFeatures<TMeta>()` genérico puede degradar la inferencia de `table.options.meta` en las columnas. Validar con `pnpm build` (`tsc -b`), no solo con vitest (vitest no comprueba tipos).

**Diálogo de estado (D2)**
7. Campo booleano: `status` (categoría, plan) vs `isActive` (producto).
8. Estado de apertura: categoría/plan usan booleano + `selected` que **persiste** durante la animación de cierre; productos usa `productToToggle !== null` (`products.tsx:1874-1883`), así que el nombre desaparece del texto mientras se cierra. Elegir uno conscientemente.
9. Textos de género/artículo ("la categoría" / "el plan" / "el producto") y la frase partida en líneas distintas (`category.tsx:338-339` vs `membership-plan.tsx:373-374`).

**Diálogos de formulario (D3/D4/D5)**
10. Reset al cerrar: categoría/plan `reset()` (vuelve a defaultValues), productos `reset(defaultProductFormValues)`, inventario `reset()` con defaultValues que dependen de `mode/product` calculados en el primer render.
11. Botón submit: en editar hay `disabled={!entity}`; en crear no. Productos-editar añade `categoryOptions.length === 0` (`products.tsx:911-917`) y la guarda en `onSubmit` usa `categoryOptions` declarado **después** (`657` vs `664`) — funciona por closure, no moverlo a un hook que lo evalúe antes.
12. Inventario: `isAdjustmentUnchanged` bloquea el submit y añade un id extra a `aria-describedby` (`products.tsx:1375-1378, 1498-1509, 1596`). `FormField` debe aceptar ids extra.
13. Stock en editar producto es `readOnly` siempre (`products.tsx:847`) y su preview no tiene `aria-live` (`855-858`), a diferencia de crear (`517-521`).
14. Previews monetarios con condiciones distintas: productos solo si `>= 100` (`products.tsx:466, 804`); abrir caja si `Number.isFinite` (`cash-register-open.tsx:184-185`); cerrar caja usa `schema.safeParse` (`cash-register-close.tsx:170-172`). `NumericField` debe recibir `renderPreview` y no imponer una regla.
15. Prefijo: caja usa `$` con `pl-7 font-semibold`; productos usa icono `CircleDollarSign` con `pl-9`.
16. Abrir caja: `aria-invalid={Boolean(...)}` (pone `false`, no `undefined`) y error sin `font-medium` (`cash-register-open.tsx:158, 200`). Abrir caja y login usan `setError("root.server")` en lugar de `mutation.error` para el Alert: `FormErrorAlert` debe aceptar `message` directo.
17. Fallbacks de error distintos entre toast y Alert en el mismo diálogo (`membership-plan.tsx:164` vs `269`). Al centralizar se tiende a igualarlos: decidir.

**Otros**
18. `cash-register.tsx:81` el botón secundario del ErrorState no lleva `className="text-muted-foreground"` como los demás.
19. Logout: `account.tsx` notifica éxito/fallo de revocación; `change-user-password.tsx` no notifica y además fija `successMessage` y hace `reset()`. `useLogout` necesita opciones.
20. `SegmentedFilter`: historial usa `h-9 rounded-full bg-muted/60` sin wrap y botones `h-[calc(100%-1px)] border`; movimientos usa `rounded-2xl bg-muted/50 flex-wrap` y botones `h-8` con `aria-labelledby`. Unificar cambia el aspecto (consultar a UX).
21. Acciones por fila: categoría/plan pasan `event.currentTarget` como trigger; productos usa `triggerRef` del menú. El foco de retorno depende de ello.
22. `["categories"]` es compartida por categorías y productos (misma caché). Al centralizar la clave, mantener exactamente el mismo array.

**Defectos existentes detectados (NO replicar ni arreglar a escondidas dentro de la refactorización; tratarlos como bugs aparte con TDD):**
- `membership-plan.tsx:238-249`: precio con `type="number"` + `register("price")` sin `valueAsNumber` → el valor llega como string y `z.number()` (`94-102`) lo rechaza: probablemente **no se puede guardar la edición de un plan**. Verificar con prueba.
- `membership-plan.tsx:243-245`: `aria-describedby` del precio depende de `errors.name`.
- `membership-plan.tsx:216, 247`: dos `autoFocus` en el mismo diálogo.
- `membership-plan.tsx:754, 787-792`: botón "Nuevo plan" abre un estado sin diálogo (create comentado); `api/membership-plan.api.ts:19-30` crea plan solo con `name`.
- `columns/membership-plan.columns.tsx:69`: usa `|` (OR binario) en vez de `||` para la duración; con meses y días distintos de cero suma bits.
- `plan-values.tsx:3` y `membership-plan.tsx:60` importan `cn` de `"cn"` en vez de `@/lib/utils` (funciona, inconsistente).
- `pages/cash-register.tsx:132`: `new Date(openedAt)` sin validar fecha inválida (mostraría "Invalid Date"); `parseApiDate` lo resolvería.
- `login.tsx:74-75`: credenciales de prueba como valores por defecto del formulario (fuera de esta categoría; avisar al agente de seguridad).
