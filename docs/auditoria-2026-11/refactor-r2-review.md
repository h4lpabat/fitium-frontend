# Auditoría final R1-bis + R2 (piezas compartidas)

Alcance: `git diff f99da7f..main -- src` (commits 1677ee4 … e8bef4e). Solo lectura.
Fecha: 2026-11-22. Revisor: code-reviewer.

## Verificación ejecutada

| Comando | Resultado |
|---|---|
| `pnpm test` | 55 archivos, 489 pruebas en verde |
| `pnpm exec tsc -b` | solo los 2 errores conocidos de `membership-plan.tsx:682,712` (decisión del usuario) |
| `pnpm lint` | solo los 2 avisos equivalentes de `membership-plan.tsx` |

No se ejecutó: navegador real (animaciones de salida de Radix, lector de pantalla), ni pruebas exploratorias propias (el
`include` de vitest y `server.fs` impiden ejecutar specs fuera de `src/`, y no se podían crear archivos en el repo). Los
comportamientos de TanStack se verificaron leyendo `table-core@9.3.1/dist` (createFilteredRowModel, globalFilteringFeature).

## Veredicto

**Aprobado con cambios.** No hay hallazgos Críticos. Las piezas son coherentes y las pruebas son de comportamiento
(fallarían al revertir). Hay **1 hallazgo Importante** de API (FormDialog permite una segunda vía de error que rompe
la política "una sola vía" de `useToastMutation`) que conviene cerrar ANTES de migrar la primera página con formulario,
porque si no cada página puede caer en él. El resto son Menores o notas de migración.

---

## Hallazgos

### Importante

#### I1. FormDialog acepta el error crudo (`error`) además de `errorMessage`: doble anuncio y aviso de sesión expirada dentro del formulario
- **Ubicación:** `src/components/dialogs/form-dialog.tsx:68-72` y `:180-185`; `src/hooks/use-toast-mutation.ts:56` y `:142-147`; `src/components/form/form-error-alert.tsx:104`.
- **Escenario 1 (doble vía):** una página crea la mutación con `useToastMutation({ errorTitle, ... })` (por defecto `errorDisplay: "toast"`) y, como hacen hoy todas las páginas, pasa `error={mutation.error}` a `FormDialog`. Al fallar el guardado se muestra el toast de error **y** el `Alert role="alert"` dentro del diálogo → el lector anuncia el error dos veces (pendiente 4, que esta pieza debía cerrar).
- **Escenario 2 (sesión expirada):** con `error={mutation.error}` (en cualquiera de los dos modos), si el refresh falla la mutación termina con `SessionExpiredError`; `FormErrorAlert` lo traduce con `getApiErrorMessage` → `error.message` y pinta "sesión expirada" en rojo dentro del formulario mientras la app redirige, justo lo que `useToastMutation` evita con `errorMessage = null`.
- **Por qué es fácil caer:** `errorMessage` de `useToastMutation` es `string | null` y la prop de `FormDialog` es `string | undefined`; `errorMessage={mutation.errorMessage}` no compila, y la vía "que compila" es `error={mutation.error}`.
- **Solución:** (a) que `FormDialog.errorMessage` acepte `string | null`; (b) quitar `error`/`errorFallback` de `FormDialogProps` (o marcarlos `@deprecated` y documentar que con `useToastMutation` solo se usa `errorMessage`); (c) prueba de integración `useToastMutation({errorDisplay:"inline"}) + FormDialog` que compruebe 0 toasts y exactamente 1 `role="alert"`, y que con `SessionExpiredError` no haya ninguno. TDD: la prueba (c) falla hoy si se pasa `error`.

### Menores

#### M1. StatusToggleDialog no sigue la misma política de error que useToastMutation
- **Ubicación:** `src/components/dialogs/status-toggle-dialog.tsx:200-252`, `src/hooks/use-safe-status-toggle.ts:384-386`.
- **Escenario A:** la sesión expira durante "Desactivar" → `mutation.error` es `SessionExpiredError` → se pinta "No pudimos cambiar el estado: Tu sesión expiró…" dentro del diálogo mientras la app va al login. `useToastMutation` lo silencia.
- **Escenario B (escritura incierta):** `toggleStatus` hace timeout tras enviarse → se muestra `UNCERTAIN_WRITE_MESSAGE` pero **no se invalida** la lista (`onError` no llama a `invalidateQueries`); la tabla sigue mostrando el estado viejo aunque el servidor pudo cambiarlo. No hay riesgo de invertir de más (la pre-lectura detecta "ya estaba en el estado"), pero el usuario ve datos desfasados.
- **Solución:** en el diálogo, `isSessionExpiredError(error) ? null : …` para el Alert; en `useSafeStatusToggle.onError`, invalidar `queryKey` cuando el error es de escritura incierta (exportar `isUncertainWriteError(error: unknown)` desde `http.ts` y usarlo también en `use-toast-mutation.ts:65-67`, que hoy compara textos).
- Coherencia de canal (sin toast de error, Alert dentro del diálogo): correcta y consistente con `errorDisplay: "inline"`; documentarlo así en el JSDoc de `useToastMutation`.

#### M2. useListTable: el filtrado no se recalcula si cambia `getSearchText` (ni el contexto que captura) sin cambiar búsqueda/datos
- **Ubicación:** `src/hooks/use-list-table.ts:107-115`; dependencias del memo en `table-core/dist/features/column-filtering/createFilteredRowModel.js:26-30` (`preFilteredRowModel`, `columnFilters`, `globalFilter`; no incluye `globalFilterFn`).
- **Escenario:** un extractor en línea que lea algo externo (p. ej. nombre de categoría desde un mapa que llega después) → con la búsqueda "suple" ya escrita, al llegar las categorías el resultado sigue siendo el calculado con el mapa vacío hasta la siguiente tecla. La prueba `use-list-table.test.tsx:238` lo confirma (necesita `setSearch` para refiltrar).
- **Hoy no ocurre:** `getProductSearchValue` y `getCashRegisterSearchValue` solo leen la fila. **Solución:** dejar la regla explícita en la guía ("extractor puro de la fila, a nivel de módulo"); si alguna vez hace falta contexto, meterlo en `data` o en `filterKey`.

#### M3. Búsqueda global: el extractor se ejecuta una vez por columna con accesor en cada fila que NO coincide
- **Ubicación:** `createFilteredRowModel.js:62-104` (bucle por `globallyFilterableColumns` con `break` al primer acierto) + `search-filter.ts:73-80` (el `columnId` se ignora).
- **Efecto:** en Productos (5 columnas con accesor) cada fila sin coincidencia normaliza su texto 5 veces por tecla. Con cientos de filas es imperceptible; con miles empieza a notarse.
- **Trampa asociada:** si una tabla tuviera solo columnas `display` (sin `accessorKey/accessorFn`), la búsqueda no filtraría nada en silencio (`column_getCanGlobalFilter` exige `accessorFn`). Hoy todas tienen al menos una.
- **Solución (barata):** en `useListTable` pasar `getColumnCanGlobalFilter: (column) => column.getIndex() === firstAccessorIndex` o cachear `normalizeSearchText(getSearchText(row))` en un `WeakMap` por `row.original`.

#### M4. Normalización de dígitos: falsos positivos en decimales y partes de números con puntos
- **Ubicación:** `src/lib/table/search-filter.ts:15`.
- **Escenarios:** buscar "1.5" (o "1,5") se convierte en "15" y encuentra "Proteína 15 kg" o "Talla 15". Un teléfono guardado como "300.123.4567" se normaliza a "3001234567" y buscar "123" o "300 123" no lo encuentra (no es inicio de palabra). Con espacios o guiones ("300 123 4567", "300-123-4567") sí funciona. "21/11" no se ve afectado (la barra no se quita). UUIDs no se ven afectados.
- **Impacto:** bajo (en las pantallas actuales no hay decimales ni teléfonos). **Solución:** aceptar y documentar; si Clientes trae teléfonos, guardarlos/mostrarlos con espacios o añadir al texto de búsqueda una variante sin separadores.

#### M5. `parseApiDate` y las columnas `@db.Date` del backend
- **Verificado en `../backend-fitium`:** no hay serialización a mano; Nest manda `Date` por `JSON.stringify` → siempre ISO con `Z` (`2026-11-21T15:04:05.000Z`). Ningún campo llega como `"YYYY-MM-DD"`; las pantallas en alcance (caja, movimientos) usan `DateTime` con hora → **correcto**.
- **Trampa futura:** `Membership.startDate/endDate` son `@db.Date` (`prisma/schema.prisma:161-162`). Prisma las devuelve a medianoche UTC → `"2026-10-13T00:00:00.000Z"`; la rama "solo fecha" de `src/lib/date.ts:2,25-28` no las reconoce y en Colombia se mostrarían como el 12 de octubre a las 19:00.
- **Solución:** cuando se haga Membresías, añadir `parseApiCalendarDate` (o una opción) que tome los 10 primeros caracteres de un ISO a medianoche UTC como día local; o que el backend serialice esos campos como `"YYYY-MM-DD"`.

#### M6. QueryStateView muestra "Cargando" para siempre con una consulta deshabilitada
- **Ubicación:** `src/components/query-state-view.tsx:158-171` (`isPending` con `fetchStatus === "idle"`).
- **Escenario:** `cash-register-close.tsx:107-111` usa `enabled: hasCashRegisterId`. Si al migrar se pone `QueryStateView` antes del `if (!hasCashRegisterId)` de la línea 239, sin id se queda en "Cargando…" sin fin.
- **Solución:** documentarlo en el JSDoc ("las consultas con `enabled:false` se resuelven antes") o tratar `isPending && fetchStatus === "idle"` como vacío/`empty`.

#### M7. Foco al abrir un diálogo desde un elemento de menú (Productos)
- **Ubicación:** `src/components/dialogs/use-dialog-restore-focus.ts:298-306`; `src/columns/product-actions-cell.tsx:38-51` (DropdownMenu).
- **Escenario:** "Editar"/"Entrada"/"Ajuste" desde el menú de fila → al abrir, el elemento enfocado es el `DropdownMenuItem`, que se desmonta → al cerrar, `restore` cae a la reserva o a `<main>`, no al botón "Más acciones" de la fila. Lo mismo ocurre con la acción "Editar" dentro de `DetailDialog` (el foco recordado es el botón del detalle, que desaparece).
- **Solución (en la migración, sin tocar la pieza):** `product-actions-cell` debe pasar el botón disparador del menú (`onEdit(triggerRef.current)`), y la página lo usa como `returnFocusTo`. Al abrir edición desde el detalle, pasar como `returnFocusTo` el disparador original del detalle.

#### M8. Foco tras "Descartar cambios" / "Seguir editando" sin prueba
- **Ubicación:** `src/components/dialogs/form-dialog.tsx:223-251`; pruebas `form-dialog.test.tsx:157-206`.
- El código previene el foco del AlertDialog al descartar para que el padre lo devuelva al disparador, y con "Seguir editando" Radix devuelve el foco al último elemento del formulario. Ninguna de las dos cosas está comprobada en pruebas, y con animaciones de salida reales (dos FocusScope desmontándose en momentos distintos) el orden puede variar.
- **Solución:** añadir dos `expect(...).toHaveFocus()` a esas pruebas y verificarlo una vez en navegador al migrar Categorías.

#### M9. Duplicación de mecanismos de foco
- `useRestoreFocus` (`hooks/use-restore-focus.ts`: elemento/ref/función, reserva → `#contenido-principal`/`<main>`) y `RetryButton` (`components/retry-button.tsx:321-344`: id/función, reserva → `main h1`, añade `tabindex=-1`) resuelven el mismo problema con reglas distintas; ambos módulos tienen una función `resolveFocusTarget` con firma distinta. `useDialogRestoreFocus` sí es una capa fina correcta sobre `useRestoreFocus` (no es duplicación).
- **Solución:** unificar en una sola utilidad `focusFirstAvailable(targets[])` y un único tipo `FocusTarget` cuando se toque `RetryButton`. Sin urgencia.

#### M10. Duplicaciones pequeñas
- `EntityNameCell` (`components/data-table/entity-name-cell.tsx:24`) fija `size-9 rounded-xl [&>svg]:size-4` en vez de usar el nuevo `IconTile size="sm"` (`icon-tile.tsx:13-16`): dos fuentes del mismo tamaño.
- `formatCount` duplicado en `list-data-table.tsx:65-67` y `table-status.tsx:30-32`.
- `OFFLINE_MESSAGE` ya está anotado en pendientes.
- `useToastMutation` exige `errorTitle` también en modo `inline`, donde no se usa (`use-toast-mutation.ts:37`): hacerlo opcional en ese modo.

#### M11. Detalles verificados sin problema (descartados como falsos positivos)
- **Página fuera de rango al reducir datos:** `use-list-table.ts:133-139` se corrige en el propio render; `ListDataTable` acota además en `:310`. Con datos vacíos transitorios la página vuelve a 0 (aceptable: React Query conserva datos al recargar).
- **`filterKey`:** vuelve a la página 1 y entra en `announceKey`; correcto.
- **Un solo `role=status`:** `TableStatus`; la paginación va con `announce={false}`; "Actualizando…" no es región viva. Anuncio por página incluido (pendiente 9 resuelto).
- **FormDialog + teclado:** `SubmitButton` cancela el clic, y el envío implícito con Enter es un clic sobre él → no hay doble envío (prueba `submit-button.test.tsx:77`). La X y Cancelar con `aria-disabled` cancelan el clic también con Enter/Espacio; Esc y clic fuera se bloquean con `preventDefault`.
- **`onClosed` dos veces:** el efecto solo dispara en la transición abierto→cerrado; StrictMode no lo duplica.
- **StatusToggleDialog doble clic:** `requestRef` + `pending` lo impiden (prueba `:141`). `item` en línea no provoca bucles (el `setShown` en render se estabiliza).
- **QueryStateView sin red:** en primera carga avisa "sin conexión"; tras un error, el botón no queda en "Cargando" porque usa `isFetching` (pendiente 8 resuelto).
- **useLogout:** doble clic ignorado por `inFlightRef`. `queryClient.clear()` antes de navegar no provoca parpadeo: en React Query v5 quitar una consulta de la caché no notifica a sus observadores, y además `logout()` ya limpia la sesión en su `finally`, con lo que el guardia redirige antes. Mismo orden que el código actual de `main-nav`/`account`.
- **NumericField `submitCount`:** el error de un envío fallido aparece aunque el foco siga en el campo; el error intermedio al teclear se oculta. `reset()` pone `submitCount` a 0 pero el blur previo deja `editingAt = null`; sin efecto práctico.
- **query-keys:** productos, movimientos, caja abierta e historial son la MISMA referencia que las constantes (`toBe` en `query-keys.test.ts`). Categorías y planes no tienen constante (las páginas usan el literal); valores idénticos.

---

## Calidad de las pruebas

Las pruebas son de comportamiento visible (RTL + roles accesibles) y fallarían al revertir cada cambio. Huecos a cubrir al migrar:
1. Integración `useToastMutation` + `FormDialog` (I1).
2. Foco tras "Descartar cambios" y "Seguir editando" (M8).
3. `StatusToggleDialog` con `SessionExpiredError` y con escritura incierta (M1).
4. `useListTable` con tabla sin columnas de accesor (M3), o una aserción que lo impida.

---

## Guía de migración por pantalla

Reglas comunes:
- Tablas: `createListFeatures<Meta>()` a nivel de módulo (sustituye `*.features.ts`), `useListTable` con `getSearchText` **de módulo** y `filterKey` = firma de filtros externos; `ListDataTable` con `busy={isRefreshing}` (no meterlo en una región viva).
- Formularios: `FormDialog` + `useToastMutation({ errorDisplay: "inline" })` → `errorMessage={mutation.errorMessage ?? undefined}`; **nunca** `error={mutation.error}` (I1). `pending = mutation.isPending || formState.isSubmitting`. `isDirty = formState.isDirty`. `onClosed = () => { form.reset(); mutation.reset(); }`.
- Cambiar estado: `StatusToggleDialog` (sin toast de error; el error se ve dentro). Pasar una copia del elemento guardada al abrir, no la fila viva (si se refresca durante el cierre, el texto cambiaría de "Desactivar" a "Activar").
- Carga: `QueryStateView` + hooks de `hooks/queries/*`; `retryScope` = firma de filtros; consultas con `enabled:false` se resuelven antes (M6).
- Al borrar las copias locales de `getPageItems`/`SortableHead`, los iconos de orden pierden la opacidad 70 % (pendiente R1D-1 resuelto por la pieza).

| Pantalla | Piezas | Diferencias de comportamiento a vigilar |
|---|---|---|
| **category** | `useCategoriesQuery`, `QueryStateView`, `useListTable`, `ListDataTable` (caption), `EditStatusRowActions`, `EntityNameCell`, `FormDialog` (crear/editar), `StatusToggleDialog` (feminine), `useToastMutation` | Cerrar con cambios ahora pide confirmación (nuevo). Desaparece el toast de error (solo Alert). Error de cambio de estado ya no sale en toast. Piloto: verificar foco M8 en navegador. |
| **membership-plan** | igual que category (masculine), `usePlansQuery` | "Nuevo plan" no se toca (decisión del usuario). Corregir de paso los 2 errores tsc solo si el usuario lo autoriza. |
| **products** | `useProductsQuery`, `useCategoriesQuery`, `useListTable` (`pageSize: 5`, `filterKey` = categoría), `ListDataTable`, `EntityNameCell` (subtítulo), `FormDialog` (crear, editar, entrada, ajuste), `StatusToggleDialog` (`isActive`→`active`), `DetailDialog` | Menú de fila: `returnFocusTo` = botón del menú (M7); "Editar" desde el detalle: `returnFocusTo` = disparador original. Entrada/ajuste: la escritura incierta ahora invalida la lista (bien) — confirmar que el aviso es "no sabemos si se guardó" y no se reintenta solo. Es la página más grande (2040 líneas): sola o con tareas pequeñas. |
| **inventory-movements** | `useListTable` sin `getSearchText`, `initialSorting: [{id:"createdAt",desc:true}]`, `filterKey = filterSignature` (sustituye el `useEffect` + `tableRef`), `ListDataTable` sin `search`, `QueryStateView` con `retryScope = filterSignature` y `keepPreviousData` | Pendiente 10: "Actualizando…" deja de anunciarse (bien). Pendiente 8 resuelto por QueryStateView. Vigilar que el vacío no salga con datos de relleno (`isPlaceholderData`). |
| **cash-register-history** | `useListTable` (`filterKey` = estado), `ListDataTable`, `DetailDialog`, `QueryStateView`, `createListFeatures` (borra `columns/features.ts`, solo lo usa esta página) | Conectar `toSearchDateText(openedAt/closedAt)` en `lib/cash-register.ts:34` (dueño: esta tarea). |
| **cash-register** | `useOpenCashRegisterQuery`, `QueryStateView` | `data === null` (sin caja abierta) es el "vacío": usar `isEmpty={(d) => d === null}`. |
| **cash-register-open** | `NumericField`, `useToastMutation({errorDisplay:"inline", invalidateKeys:[queryKeys.cashRegisters.all]})`, `SubmitButton` | Escritura incierta: ahora invalida y muestra el aviso en línea (antes toast). Mínimo de $1.000: decisión pendiente, no tocar. |
| **cash-register-close** | `QueryStateView` (después del guardia de id, M6), `NumericField`, `useToastMutation` inline | Mantiene su `AlertDialog` de confirmación propio (no es FormDialog ni StatusToggle). El `role="alert"` añadido en `:582` ya está. |
| **login** | `useToastMutation` inline con `getErrorMessage: getLoginErrorMessage` (o dejar la mutación propia) | El error 401 de login NO es "sesión expirada" (endpoint público): verificar que `errorMessage` no se silencia. El aviso de sesión expirada (`role="alert"`) ya está. |
| **change-user-password** | `useToastMutation` inline, `useLogout({ notify: false })` | Pendiente 5: el mensaje de éxito se pierde al ir a /login; hoy `useLogout` no lleva estado de navegación → añadir `navigateState` a `useLogout` (con TDD) en esta tarea o aceptar solo el toast. Ojo: con `notify:false` y sin estado, el usuario no vería ninguna confirmación en login. |
| **account** | `useLogout()` | El aviso de fallo pasa de `toast.error` técnico a `toast.warning` en lenguaje sencillo. Ya no hace falta `clearSession()` (lo hace `logout()`). |
| **main-nav** | `useLogout({ onBeforeNavigate: () => setMoreOpen(false) })` | Igual que account. Añadir `aria-label="Más opciones"` al popover (pendiente R1D-3) en la misma tarea. |

## Orden de olas propuesto (máx. 4 tareas, archivos disjuntos)

- **Ola 0 (piezas, 1 agente dueño de `components/dialogs/*`, `hooks/use-toast-mutation.ts`, `hooks/use-safe-status-toggle.ts`, `api/http.ts`):** I1, M1 y M8 con TDD (+ M3 opcional en `hooks/use-list-table.ts`). Debe terminar antes de migrar cualquier formulario.
- **Ola 1 (piloto + bajo riesgo):** (1) category [+ `columns/category*`], (2) cash-register, (3) login, (4) account + main-nav.
- **Ola 2:** (1) membership-plan [+ `columns/membership-plan*`], (2) cash-register-history [+ `columns/cash-register.colums.tsx`, `columns/features.ts`, `lib/cash-register.ts`], (3) cash-register-open, (4) change-user-password (+ `hooks/use-logout.ts` si se añade `navigateState`; nadie más lo toca en esa ola).
- **Ola 3:** (1) products [+ `columns/product*`, `lib/product.ts`], (2) inventory-movements [+ `columns/inventory-movement*`], (3) cash-register-close.
- **Cierre:** borrar `columns/*.features.ts` huérfanos y `components/ui/data-table.tsx` si queda sin uso; auditoría final.
