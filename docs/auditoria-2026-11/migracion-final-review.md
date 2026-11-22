# Auditoría final de la migración de páginas a las piezas compartidas

Alcance: `git diff c4dd929..main -- src` (65 archivos, +7375/−5657; commits 8fd8b0b … 0baa78b). Solo lectura.
Fecha: 2026-11-22. Revisor: code-reviewer.

## Verificación ejecutada

| Comando | Resultado |
|---|---|
| `pnpm test` | 65 archivos, **719 pruebas en verde** |
| `pnpm exec tsc -b` | solo los 2 errores conocidos: `membership-plan.tsx(309,10)` `isCreateOpen` y `(350,9)` `restoreCreateFocus` (TS6133) |
| `pnpm lint` (oxlint) | solo los 2 avisos equivalentes |
| `pnpm exec vite build` (salida en scratchpad) | empaqueta bien (aviso de chunk > 500 kB, preexistente) |
| Prueba aislada de TS (scratchpad) | `const [_x, setX] = useState()` NO da TS6133; `const _fn = …` SÍ lo da |

No se ejecutó: navegador real (animaciones Radix, lector de pantalla), red real, backend. El orden de
anuncios y foco con animaciones de salida reales sigue sin verificar fuera de jsdom.

## Veredicto

**Aprobado con cambios menores.** No hay hallazgos Críticos. Un único Importante (el build de producción
`pnpm build` falla por los 2 errores tsc aceptados). Todos los arreglos previos de la lista se conservan en
el código y tienen prueba que fallaría al revertirlos. Las pruebas no se debilitaron: en los tests
modificados se quitaron 7 `expect` y se añadieron ~560; los quitados son `toast.error` sustituidos por la
política "error solo dentro del diálogo" (intencional) o reescrituras más estrictas
(`toHaveBeenCalled()` → `toHaveBeenCalledWith(...)`, `/no hay conexión/` → `OFFLINE_MESSAGE`).

---

## Hallazgos

### Importante

#### I1. `pnpm build` falla: `tsc -b` aborta por 2 variables sin usar en Planes
- **Ubicación:** `src/pages/membership-plan.tsx:309` (`isCreateOpen`), `:350-353` (`restoreCreateFocus`); script `package.json:8` `"build": "tsc -b && vite build"`; `tsconfig.app.json:20` `noUnusedLocals: true`.
- **Escenario:** cualquier despliegue o CI que use `pnpm build` termina con exit≠0 antes de empaquetar; solo `vite build` directo funciona. Un despliegue automático se quedaría sin publicar (o, peor, alguien "lo arregla" quitando `tsc -b` y se pierde la comprobación de tipos en todo el proyecto).
- **Solución mínima que respeta "no tocar Nuevo plan"** (no cambia comportamiento; el botón sigue haciendo exactamente lo mismo):
  1. `const [_isCreateOpen, setIsCreateOpen] = useState(false);` — verificado en scratchpad: TS no marca elementos de desestructuración de array con prefijo `_`, y oxlint tampoco (su propio aviso lo sugiere).
  2. Mover `restoreCreateFocus` (líneas 350-353) dentro del bloque comentado de `CategoryCreateDialog` (líneas 402-407), que es su único consumidor. Un prefijo `_` NO basta para una `const` normal (verificado: sigue dando TS6133). Alternativa equivalente: `// @ts-expect-error TS6133 «Nuevo plan» pendiente (decisión del usuario)` encima de la línea 350 + `// oxlint-disable-next-line no-unused-vars`.
  - Sin TDD: es configuración/compilación sin comportamiento verificable; declararlo así.
- **Nota (preexistente, decisión del usuario):** "Nuevo plan" (`:361-368`) no abre nada al pulsarlo (cambia un estado que nadie lee). Es un botón principal (`bg-ember`) que no responde; conviene ocultarlo o deshabilitarlo con explicación cuando el usuario decida.

### Menores

#### M1. Productos: filas filtradas por categoría sin memoizar → recálculo completo de la tabla en cada render de la página
- **Ubicación:** `src/pages/products.tsx:1185-1189` (`rows.filter(...)` en línea dentro del render prop) → `useListTable` `data` (`src/hooks/use-list-table.ts:117-131`).
- **Escenario:** con una categoría elegida, cada render de `Products` (abrir/cerrar cualquier diálogo, cambio de `isFetching` que rehace `tableMeta`, llegada de categorías) entrega un array nuevo a TanStack → se rehacen modelo base, filtrado (el extractor de búsqueda corre por fila y por columna con accesor, ver M3 de R2), orden y paginación. Con decenas de productos es imperceptible; con miles, cada apertura de diálogo hace trabajo O(n·columnas). La versión anterior lo tenía en `useMemo` (`filteredRows`, old `products.tsx:1775-1781`): es una regresión de rendimiento, no de comportamiento.
- **Solución:** `const filteredRows = useMemo(() => …, [productsQuery.data, categoryFilter])` en `Products` y pasarlo al render prop (o filtrar dentro de `ProductsTable` con `useMemo`). Prueba: espiar `getProductSearchText` y comprobar que abrir/cerrar un diálogo con búsqueda activa no lo vuelve a llamar.

#### M2. Cambio de cálculo intencional en métricas de Productos (confirmar con el usuario)
- **Ubicación:** `src/pages/products.tsx:1003-1037`.
- "Valor del inventario" y "Stock bajo" ahora cuentan **solo activos** (P3-26 de la auditoría UX, commit 8055863), mientras "Productos registrados" y "categorías en uso" siguen contando todos. Los textos de ayuda lo dicen ("…de los productos activos", "Productos activos con 5 unidades o menos"). No es un bug y tiene prueba (`products-page.test.tsx:953`), pero **cambia una cifra de dinero visible** sin que conste decisión explícita del usuario en `pendientes-migracion.md`: el número del panel bajará respecto a lo que veía antes. Además "Stock bajo" sigue incluyendo los agotados (stock 0), igual que antes.
- **Solución:** confirmarlo con el usuario y anotarlo en "Decisiones del usuario".

#### M3. Historial de cajas: sin indicador de recarga ni destino de foco propio
- **Ubicación:** `src/pages/cash-register-history.tsx:200-213` (no pasa `busy`), `:368-404` (sin `focusTarget`), `ListDataTable` sin `headingProps`.
- **Escenario:** tras cerrar una caja (invalida `["cash-registers"]`) el historial se recarga sin "Actualizando…" ni `aria-busy`, a diferencia de las otras 4 tablas; tras "Reintentar" el foco va al `h1` de la página en vez de al título de la tabla. Funciona, pero es inconsistente.
- **Solución:** pasar `busy={historyQuery.isFetching}` (desde el meta `isRefreshing` del render prop) y `headingProps={{ id, tabIndex: -1 }}` + `focusTarget`.

#### M4. Movimientos: con un error de carga los filtros desaparecen (preexistente)
- **Ubicación:** `src/pages/inventory-movements.tsx:426-500` (filtros dentro de `QueryStateView`).
- **Escenario:** filtro aplicado → la consulta de esa combinación falla → `ErrorState` sustituye también los filtros; "Reintentar" repite la misma combinación y no hay "Limpiar filtros". Si el error es determinista para esos filtros, el usuario solo puede salir a Productos. Igual que antes de migrar (old `inventory-movements.tsx:688-723`).
- **Solución:** sacar `InventoryMovementFilters` fuera de `QueryStateView` (o pasar "Limpiar filtros" como `errorSecondaryAction` cuando `hasFilters`).

#### M5. Movimientos: fallo al cargar productos es silencioso (preexistente)
- **Ubicación:** `src/pages/inventory-movements.tsx:368-397, 473`.
- **Escenario:** `getProducts` falla → el selector queda deshabilitado sin explicación y todas las filas dicen "Producto no disponible" (parece que los productos se borraron). Además duplica la consulta en vez de usar `useProductsQuery` (misma clave y opciones, sin efecto práctico hoy).
- **Solución:** usar `useProductsQuery()` y mostrar un aviso breve con "Reintentar" junto al selector cuando `isError && !data`.

#### M6. Código muerto y duplicado que queda
- `src/components/ui/data-table.tsx`: solo lo usa `pages/ui-kit.tsx` (vía el barril `components/ui/index.ts:8`). Borrar junto con su demo o mover a ui-kit.
- `StatCard` (`components/stat-card.tsx:36-38`) repite a mano la receta de `IconTile size="md"` (`icon-tile.tsx:13-14`); el icono del `StatCard` tampoco lleva `aria-hidden` explícito en el contenedor (`IconTile` sí). Usar `<IconTile icon={Icon} />`.
- `focusListHeading` + `get<X>CurrentStatus` (try/`isNotFoundError`/null) repetidos en `category.tsx:42-43,226-236`, `products.tsx:89-90,905-915`; candidato a helper `nullIfNotFound(fn)`.
- `useResetOnOpen` solo se usa en Planes; Categorías y Productos (`category.tsx:120-124`, `products.tsx:334-338,485-493,693-697`) siguen con el `useEffect` manual. Dos patrones para lo mismo; unificar cuando se toquen.
- `getCategoryErrorMessage`/`getPlanErrorMessage` son alias de `getApiErrorMessage` con otro fallback; aceptable (dan el texto por defecto del módulo), no requieren acción.
- `product-actions-cell.tsx` **sí** se usa (`product.columns.tsx:14,126`) y es necesario (menú de 5 acciones, foco al disparador M7). No es código muerto.
- No quedan imports de archivos borrados (`tsc -b` y `vite build` lo confirman; los 7 `*.features.ts`/`*-actions-cell.tsx` borrados no tienen referencias).

#### M7. Detalles de UI_RULES
- Ninguna línea añadida en el diff introduce `rounded-md`, `text-white`, colores hex ni `bg-ember` extra (búsqueda sobre las líneas `+` del diff).
- Preexistentes que siguen: `rounded-md` en el anillo de foco de los encabezados enfocables (`list-data-table.tsx:131`, `inventory-movements.tsx:53-54`); contenedor de pastillas de Movimientos `rounded-2xl bg-muted/50` vs Historial `rounded-full bg-muted/60` (decisión pendiente "estilo único del filtro de pastillas").
- Un solo `bg-ember` por vista: correcto en las 11 pantallas revisadas (Planes e Historial lo aplican como clase sobre `Button`, permitido por UI_RULES §217).
- Botones de icono: X del FormDialog `aria-label="Cerrar"`, menú de fila `aria-label="Acciones para …"`, popover `aria-label="Más opciones"`. Correcto.

---

## Arreglos previos: confirmados / perdidos

| Arreglo | Estado | Evidencia en código | Prueba que lo protege |
|---|---|---|---|
| Editar producto no envía stock | **Confirmado** | `products.tsx:153` `omit({stock})`, form sin campo stock `:595-608` | `products.test.tsx:73-89` (`not.toHaveProperty("stock")`) |
| Precio de plan editable como entero | **Confirmado** | `membership-plan.tsx:58-66, 186-193` (NumericField, `int().positive()`) | `membership-plan.test.tsx` (centavos) |
| Login sin credenciales precargadas | **Confirmado** | `login.tsx:94-97` | `login.test.tsx:37-42` |
| `getSafeRedirectPath` | **Confirmado** | `login.tsx:59-75, 111` | `login.test.tsx:129-145` (`/\evil.com`, `//`, `https://`, `\t`) |
| Cierre de caja siempre confirma | **Confirmado** | `cash-register-close.tsx:207-215` | `cash-register-close.test.tsx:79-118` |
| Sin doble envío al confirmar | **Confirmado** (mismo mecanismo que antes: `isPending` + `disabled`) | `:217-224, 603-610` | `:121-136` |
| "Ya está cerrada" (también tras error) | **Confirmado** | `:184-189` invalida el detalle; `:259-288` | `cash-register-close.test.tsx:189+` |
| Prioridad del éxito | **Confirmado** | `:478-513` | prueba de éxito con reconsulta |
| Importes con decimales/ambiguos rechazados en todas las páginas | **Confirmado** | todo importe pasa por `NumericField`→`NumericInput` (NaN) + `z.number().int()`: productos (precio, stock, entrada, ajuste), plan, abrir y cerrar caja | `products.test.tsx:244-447`, `membership-plan.test.tsx`, `cash-register-open.test.tsx`, `cash-register-close.test.tsx` |
| Foco al campo inválido | **Confirmado** | `numeric-field.tsx:120` `ref={field.ref}`; Select con `triggerRef={field.ref}` `products.tsx:396,560` | `products.test.tsx:211`, `cash-register-open.test.tsx:70`, `membership-plan.test.tsx:387` |
| Pre-lectura antes de activar/desactivar | **Confirmado** | `use-safe-status-toggle.ts:362-378` en las 3 entidades | `category.test.tsx:507-524`, `products-page.test.tsx:677`, `membership-plan-status.test.tsx` |
| Escritura incierta con su mensaje (+ recarga) | **Confirmado** | `use-toast-mutation.ts:110-145`, `use-safe-status-toggle.ts:390-396`, `status-toggle-dialog.tsx:207-211` | `products-page.test.tsx:882`, `cash-register-open/close.test.tsx`, `use-safe-status-toggle.test.tsx` |
| Sesión expirada sin errores falsos | **Confirmado** | `use-toast-mutation.ts:132,152-157`, `status-toggle-dialog.tsx:207` | `form-dialog-mutation.test.tsx`, `status-toggle-dialog.test.tsx`, `cash-register-close/open.test.tsx`, `change-user-password.test.tsx` |
| Timeout | **Confirmado** | `http.ts:26,180-184` (15 s) | `http.test.ts` |
| Foco tras Reintentar | **Confirmado** | `QueryStateView focusTarget` en productos, categorías, planes, movimientos, cerrar caja; historial y caja usan el `h1` (M3) | `query-state-view.test.tsx`, `retry-button.test.tsx` |
| Foco tras Limpiar filtros | **Confirmado** | `inventory-movements.tsx:401-409` | `inventory-movements.test.tsx` |
| Foco tras cerrar diálogos (menú de fila M7, descartar, seguir editando) | **Confirmado** | `product-actions-cell.tsx:164-173`, `form-dialog.tsx:426-445` | `products-page.test.tsx:333-355, 504-515, 634-645, 775-819` |
| Un solo `role=status` por tabla | **Confirmado** | `list-data-table.tsx:71-74,141-148,163-172` | `products-page.test.tsx:755`, `table-status/pagination.test.tsx` |
| Búsqueda por inicio de palabra | **Confirmado** | `search-filter.ts:136-170`; extractores de módulo en las 4 tablas con búsqueda | `products-page.test.tsx:721-753`, `search-filter.test.ts`, `category.test.tsx` |
| pageSize 5 en Productos / 10 resto | **Confirmado** | `products.tsx:94`; `use-list-table.ts:14` | `products-page.test.tsx:274` |
| Orden por defecto (movimientos `createdAt desc`; resto sin orden) | **Confirmado**, igual que antes | `inventory-movements.tsx:298` | `inventory-movements.test.tsx` |

**Perdidos: ninguno.**

## Comportamientos cambiados (intencionales, revisados)
- Errores de guardado y de cambio de estado: ya no salen en aviso flotante, solo dentro del diálogo (política "una sola vía").
- Cerrar un formulario con cambios pide confirmación (nuevo en todas las pantallas con FormDialog).
- Textos corregidos: éxito de editar plan ("Los cambios de «X» se guardaron."), descripción del diálogo de plan, mínimo de precio "$ 100", filtro marca categorías "(inactiva)".
- Cerrar sesión: aviso de fallo pasa de `toast.error` técnico a `toast.warning` en lenguaje sencillo.
- Métricas de Productos: ver M2 (pendiente de confirmar con el usuario).

## Calidad de las pruebas
- Son de comportamiento (RTL + roles); al revertir cada arreglo de la tabla fallaría al menos una.
- Mocks: se mockean solo las funciones de `api/*` y `sonner`; las piezas compartidas, React Query y RHF corren reales → no ocultan integración.
- Hueco: no hay prueba de que abrir/cerrar diálogos no recalcule la tabla filtrada (M1), ni de "Ajustar inventario a 0" (el schema lo permite, `products.tsx:157-162`; el resolver cambia correctamente al cambiar de modo porque RHF 7.91 reasigna `control._options` en cada render, verificado en `react-hook-form/dist/index.esm.mjs:3891-3900`).
