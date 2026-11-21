# Auditoría consolidada — frontend-fitium (a11y + UX + reutilización)

Auditor final (code-reviewer), solo lectura. Fuentes: `audit-a11y.md` (A), `audit-ux.md` (U), `audit-reuse.md` (R).
Rutas relativas a `frontend-fitium/`. Base: rama `main`, HEAD `7b0bb28`.

Ejecutado:
- `pnpm test` → 1 archivo / 1 prueba en verde (solo `src/test/setup.test.tsx`).
- `pnpm exec tsc -b` → exactamente los 3 errores de base conocidos (`App.tsx:19`, `membership-plan.tsx:653`, `membership-plan.tsx:683`). **Ojo: con esa base `pnpm build` falla**, así que el criterio de las tareas no puede ser "pnpm build verde" (como dice R §3) sino "tsc -b sin errores nuevos frente a la base" hasta que la Ola 0 deje la base en 0.
- Lectura del backend (`../backend-fitium`) solo para confirmar 2 hallazgos (stock en PATCH de producto y endpoint de cambio de estado tipo "toggle").

Conteo final confirmado: **P0 = 5 · P1 = 15 · P2 = 12 grupos de refactor · P3 = 41**.

---

## 1. Verificación de hallazgos Críticos e Importantes

| Origen | Hallazgo | Veredicto | Notas de verificación |
|---|---|---|---|
| U-C1 / A-I9 / R | "Nuevo plan" no hace nada | **CONFIRMADO** | `membership-plan.tsx:751-758` abre `isCreateOpen`; diálogo comentado `:787-792`; `createMembershipPlan` (`api/membership-plan.api.ts:19-30`) solo envía `name` mientras el backend exige precio y duración (XOR días/meses, `backend .../membership-plan.entity.ts:14`). Implementarlo es una funcionalidad nueva, no un arreglo. |
| U-C2 / R | Editar plan: precio sin `valueAsNumber` | **CONFIRMADO con matiz** | `membership-plan.tsx:238-249` + schema `:94-102`. Matiz: si solo se cambia el nombre, el `reset()` dejó un número y sí guarda; **cualquier edición del precio** produce string → "Ingresa un precio válido." y nunca guarda. (El backend devuelve `price: number`, verificado en el mapper.) |
| U-C3 / A-obs / R | Credenciales precargadas en login | **CONFIRMADO** | `login.tsx:73-76`. |
| U-I1 | Cerrar caja sin confirmación si diferencia 0/null | **CONFIRMADO** | `cash-register-close.tsx:202-208`. Además la rama de texto "sin comparación" del AlertDialog (`:620-622`) es **inalcanzable**: el diálogo solo se abre con diferencia ≠ 0 y no nula. |
| U-I2 | Editar producto envía `stock` viejo | **CONFIRMADO y ESCALADO a P0** | Front: `products.tsx:631-637` envía `values` con `stock` (snapshot al abrir, `:616-625`). Backend: `update-product.use-case.ts:89-97` **aplica `changeStock` sin registrar movimiento de inventario**. Escenario: diálogo abierto, entra una venta/entrada desde otro puesto, se guarda el nombre → el stock vuelve al valor viejo y no queda rastro en Movimientos. Hoy el módulo de ventas es un placeholder, pero las entradas/ajustes desde otro equipo ya lo provocan. |
| U-I3 | Diálogos sin `max-h`/scroll en 800×600 | **CONFIRMADO en código / NO VERIFICABLE SIN EJECUTAR** el desbordamiento real | `ui/dialog.tsx:66` sin `max-h`/`overflow`; `alert-dialog.tsx` tampoco; `src-tauri/tauri.conf.json:16-17` 800×600. |
| U-I4 | Sesión caduca sin aviso | **CONFIRMADO** | `http.ts:184-191`, `:225-228` limpian sesión; `auth-guard.tsx:12-21` redirige sin motivo; el toast de la mutación muestra el mensaje técnico del refresh (o `"No hay un refresh token disponible."` vía `http.ts:61-63`). |
| U-I5 | Cerrar caja no comprueba si ya está cerrada | **CONFIRMADO** | `cash-register-close.tsx:273-302` no mira `status`/`closedAt` aunque el tipo los tiene (`types/cash-register.type.ts:15-20`). El backend rechaza, así que no hay corrupción: P1. |
| U-I6 | Fallo/carga de categorías = "no hay categorías" | **CONFIRMADO** | `products.tsx:1639-1643` solo usa `data`; `:385-396` texto "No hay categorías activas…". |
| U-I7 | NumericInput descarta separadores decimales | **CONFIRMADO** | `ui/numeric-input.tsx:30` (`replace(/[^\d]/g,"")`): "1500.5" → 15005; "150.000,50" → 15000050. Riesgo de dinero en cierre de caja (si coincide justo con lo esperado no hay confirmación → ver P0-4). |
| A-I1 | Controller sin `field.ref` | **CONFIRMADO** | `grep field.ref` = 0 resultados. NumericInput reenvía `ref` (React 19, `{...props}` hasta `<input>`), así que la solución de 1 línea funciona. |
| A-I2 | DatePicker sin valor en nombre accesible | **CONFIRMADO, línea errónea** | Es `ui/date-picker.tsx:49-61` (el archivo tiene 81 líneas, no 446-459). |
| A-I3 | "Sin resultados" no anunciado | **CONFIRMADO** | p. ej. `category.tsx:662` cambia a `Empty` sin rol. |
| A-I4 | Reintentar `disabled` pierde foco | **CONFIRMADO** (7 sitios) | El comportamiento de foco en WebView2 es NO VERIFICABLE SIN EJECUTAR, pero `disabled` sobre el elemento enfocado lo expulsa en Chromium. |
| A-I5 | Foco perdido (Limpiar filtros / cierre de caja) | **CONFIRMADO** | `inventory-movements.tsx:161-172`; `cash-register-close.tsx:303-346` reemplaza el formulario. |
| A-I6 | Foco casi invisible en Select/Dropdown | **CONFIRMADO, línea errónea en select** | `dropdown-menu.tsx:72` y `select.tsx:119` (no 319). Tokens `--accent #f0e5d4` sobre `--popover #fffefb`. |
| A-I7 | Stock bajo solo por color | **CONFIRMADO** | `product-values.tsx:48-50`. |
| A-I8 | `aria-describedby` del precio usa `errors.name` + doble `autoFocus` | **CONFIRMADO** | `membership-plan.tsx:243-245`, `:216`, `:247`. |

**Falsos positivos / correcciones:**
1. R y A: "`import { cn } from "cn"` es inconsistente / comprobar que resuelve" → **NO ES BUG**. `cn` es dependencia real (`package.json:26`, paquete shadcn "clsx + tailwind-merge") y `lib/utils.ts` solo lo re-exporta. Como mucho, estilo; descartado del backlog.
2. R: "`membership-plan.columns.tsx:69` usa `|`" → **no falla hoy**: el backend garantiza XOR días/meses y devuelve `null` en el otro (`null | 30 = 30`). Latente; baja a P3 (y se arregla de paso el "1 dias").
3. Orquestador: "editar plan nunca guarda" → matiz: guarda si solo cambia el nombre; nunca guarda si se toca el precio.
4. Referencias de línea erróneas (el hallazgo sí existe): A-I2 (date-picker), A-I6 (select.tsx:119), U-M5 (`account.tsx:116-123`, el archivo tiene 130 líneas), U-M15 (el mínimo está en `cash-register-open.tsx:35,47`, no en `:248`).
5. U-M15 (mínimo $1.000 para abrir caja) no es bug: decisión de negocio a confirmar con el usuario.

**Menores muestreados (16) — todos CONFIRMADOS salvo los indicados arriba:** U-M1 (`login.tsx:108`+`:226`), U-M2 (Cancelar sin `disabled` en `membership-plan.tsx:278-282`), U-M5, U-M10 (`products.tsx:122,148`), U-M12 (toast "El nombre se cambió" en `membership-plan.tsx:153-155`), U-M15, U-M16 ("esta plan" `:193`, "Anaul" `:209`, "Disponibles en inventario" `:773`, copy de categorías `:749`), U-M17 (`products.tsx:177,189`), U-M18 (`category.tsx:291` vs `:332`), U-M19 (`cash-register-history.tsx:647-649`), U-M21 (`category.columns.tsx:12-16`, "inactiva".includes("activa")), U-M23 (`products.tsx:1126`), U-M25 (`cash-register-history.tsx:200-215` sin `sorting` inicial), U-M26 (`products.tsx:1660-1667`), U-M27a (`cash-register-close.tsx:416`), A-M1 (`login.tsx:204-209`), A-M6 (5 × `text-muted-foreground/70`), A-M11 (`cash-register-close.tsx:557-569`).

---

## 2. Hallazgos nuevos (no estaban en ningún informe)

| Id | Ubicación | Escenario | Severidad |
|---|---|---|---|
| N1 | `products.tsx:631-637` + backend `update-product.use-case.ts:89-97` | Escalado de U-I2: el PATCH sobrescribe stock sin movimiento (ver arriba). | **Crítico → P0-5** |
| N2 | `category.tsx:275-296` (+ `PlanStatusDialog`, `ProductStatusDialog`); backend `category.controller.ts:49` `PATCH /change-status/:id` sin cuerpo (toggle) | El texto/acción ("Desactivar") se decide con el `status` de la fila en memoria, pero el servidor **invierte** lo que tenga. Si el estado cambió en otro equipo, o se reabre el diálogo justo tras un cambio antes de que termine el refetch, el usuario pulsa "Desactivar" y el sistema **activa** (o al revés), con toast que dice lo contrario. | Importante → P1-14 |
| N3 | `api/http.ts:68-71` | `axios.create` sin `timeout`: si el backend se cuelga (no cae), "Guardando…", "Cerrando caja…" y "Cerrar sesión" (`account.tsx:26-47`, espera a `logout()` antes de limpiar) quedan colgados indefinidamente; la rama `ECONNABORTED` de `getApiErrorMessage` es inalcanzable. | Importante → P1-15 |
| N4 | `cash-register-open.tsx:39-44` | Campo vacío: NumericInput entrega `undefined`, no `NaN` → muestra "Ingresa un monto inicial válido." en vez de "Ingresa el monto inicial." (el cierre de caja sí lo hace bien en `:73-76`). | Menor → P3 |
| N5 | `category.tsx:608-616` (y las 4 copias) | La paginación se "recorta" solo para mostrar (`pageIndex` local) pero `getRowModel()` usa el índice real con `autoResetPageIndex:false`. Si la lista encoge estando en una página alta, la tabla muestra "Sin resultados" con filas existentes. Hoy latente (filtros resetean página y no hay borrados). Requisito para el organismo compartido. | Menor → P3 (se resuelve en P2-1) |
| N6 | `login.tsx:90-96` | `next=/\evil` pasa el filtro (`startsWith("/")` y no `"//"`); el navegador normaliza `\`→`/` y `pushState` a otro origen lanza excepción. No es redirección abierta (pushState no cambia de origen). NO VERIFICABLE SIN EJECUTAR. | Menor → P3 |

---

## 3. BACKLOG priorizado único (deduplicado)

Formato: id · `ruta:línea` · escenario · severidad · solución · componente compartido que lo resuelve.
Fuente entre corchetes. Todo arreglo de P0/P1 se hace con **su propia prueba TDD en rojo antes**, aunque se ejecute dentro de una ola de refactor.

### P0 — bugs funcionales / seguridad (Ola 0)

- **P0-1** · `pages/membership-plan.tsx:238-249` (+ schema `:94-102`) · Se cambia el precio de un plan → string → zod rechaza → no se puede guardar · Crítico · `Controller` + `NumericInput` (como `products.tsx:439-476`), quitar `type="number"`; prueba: escribir precio nuevo → `editPlan` llamado con número · luego `NumericField` (P2-4). [U-C2, R, orquestador]
- **P0-2** · `pages/membership-plan.tsx:751-758, 787-792, 729-733` · CTA principal sin efecto y estado vacío promete "Crea tu primer plan" · Crítico · **Decisión del usuario**: (a) ocultar el botón y cambiar el copy ya (recomendado para Ola 0), (b) implementar `PlanCreateDialog` (nombre, precio, duración XOR días/meses) + ampliar `createMembershipPlan` → funcionalidad nueva en Ola 3B · `FormDialog` + `NumericField`. [U-C1, A-I9, R]
- **P0-3** · `pages/login.tsx:73-76` · Cualquiera en el mostrador entra con "Entrar" · Crítico (seguridad) · `defaultValues` vacíos (como mucho, solo con `import.meta.env.DEV`) · — [U-C3, A-obs, R]
- **P0-4** · `pages/cash-register-close.tsx:202-208` (y rama muerta `:620-622`) · Enter accidental cierra el turno de forma irreversible cuando cuadra o no hay esperado · Crítico (dinero) · Abrir siempre el AlertDialog con 3 textos: cuadra / sobrante-faltante X / sin comparación · — [U-I1, orquestador]
- **P0-5** · `pages/products.tsx:616-637, 826-869, 683` + `types/product.type.ts` (`UpdateProductInput`) · Editar producto reenvía el stock del momento de abrir; el backend lo aplica sin movimiento → stock pisado y sin auditoría · Crítico (datos) · No enviar `stock` en `updateProduct` (el DTO backend lo tiene opcional, `update-product.input.ts:5`); mostrar stock como texto con enlace "Ajustar inventario"; corregir descripción · — [U-I2 escalado, N1]

### P1 — accesibilidad / usabilidad importante

- **P1-1** · `pages/cash-register-close.tsx:273-302` · `/cerrar/:id` de una caja ya cerrada muestra el formulario; el cajero cuenta y falla al final · Importante · Si `status==="CLOSED"` o `closedAt` → `StateView` "Esta caja ya se cerró el {fecha}" · — (Ola 0, mismo archivo que P0-4). [U-I5]
- **P1-2** · `components/ui/dialog.tsx:66`, `ui/alert-dialog.tsx` · En 800×600 el footer "Guardar" puede quedar fuera de pantalla · Importante · `max-h-[calc(100svh-2rem)]`, cuerpo `overflow-y-auto`, footer fijo · `FormDialog` se apoya en esto. [U-I3]
- **P1-3** · `api/http.ts:184-191, 225-228`, `components/auth-guard.tsx:12-21`, `pages/login.tsx` · Sesión expirada: se pierde el formulario, toast técnico, sin explicación · Importante · Motivo de cierre en `store/auth.store.ts`; `Alert` informativo en Login; `useToastMutation` no muestra error si la causa es la sesión · `useToastMutation`. [U-I4]
- **P1-4** · `pages/products.tsx:1639-1643, 385-396, 574, 657, 911` · Error/carga de categorías se presenta como "no hay categorías, créalas" · Importante · Tres estados: cargando / error + Reintentar / vacío · `useCategoriesQuery` + `QueryStateView`. [U-I6]
- **P1-5** · `components/ui/numeric-input.tsx:26-38, 65-69` · "1500.5" → 15.005; "150.000,50" → 15.000.050 en campos de dinero · Importante · Detectar separador seguido de 1-2 dígitos al final → error "Sin centavos" (no concatenar); separadores de miles visibles al escribir · `NumericInput`/`NumericField`. [U-I7]
- **P1-6** · `cash-register-open.tsx:151`, `cash-register-close.tsx:433`, `products.tsx:347, 439, 495, 695, 777, 833, 1489` · Al fallar la validación el foco no va al campo con error · Importante · `ref={field.ref}` en `NumericInput` y `SelectTrigger` · `NumericField`/`FormField`. [A-I1]
- **P1-7** · `components/ui/date-picker.tsx:49-61` (uso `inventory-movements.tsx:236-258`) · El lector dice "Desde, botón" sin la fecha elegida · Importante · `aria-labelledby` = label + botón, o `aria-label` dinámico · `DatePicker`. [A-I2]
- **P1-8** · `category.tsx:662`, `products.tsx:~1229`, `cash-register-history.tsx:~311`, `membership-plan.tsx:549` · "Sin resultados" no se anuncia · Importante · `role="status"` siempre montado con "N resultados / Sin resultados" · `ListDataTable` (`TableStatus`). [A-I3]
- **P1-9** · 7 botones Reintentar (`cash-register.tsx:71`, `cash-register-close.tsx:253`, `cash-register-history.tsx:543`, `category.tsx:837`, `inventory-movements.tsx:619`, `membership-plan.tsx:720`, `products.tsx:1741`) · Foco perdido al reintentar · Importante · `aria-disabled` + foco a la región cargada + anuncio · `QueryStateView`/`RetryButton`. [A-I4, A-M8]
- **P1-10** · `inventory-movements.tsx:161-172` y `cash-register-close.tsx:303-346` · "Limpiar filtros" y "Confirmar cierre" desmontan el control → foco a `body` · Importante · Foco al encabezado de filtros / al título del `StateView` de éxito · — (Ola 3D / Ola 4B). [A-I5]
- **P1-11** · `components/ui/dropdown-menu.tsx:72`, `components/ui/select.tsx:119` · Opción activa casi invisible (riesgo de pulsar "Desactivar producto" sin querer) · Importante · Indicador adicional (ring inset o barra con `--ring`) en `focus:`/`data-[highlighted]:` · primitivos. [A-I6]
- **P1-12** · `components/product-values.tsx:48-50` · Stock bajo solo por color · Importante · Texto "3 unidades · stock bajo" o icono + sr-only (reutilizar `getProductStockLabel`) · valores. [A-I7]
- **P1-13** · `membership-plan.tsx:243-245, 216, 247` · Error de precio no asociado; foco inicial en Precio · Importante · `errors.price`; un solo `autoFocus` (nombre) · — (Ola 0 con P0-1). [A-I8, U-C2]
- **P1-14** · `category.tsx:275-296`, `membership-plan.tsx:303-428`, `products.tsx:928-1057` + endpoints toggle · "Desactivar" puede activar si el estado en pantalla está desfasado · Importante · Front: deshabilitar la acción mientras la lista refresca y tomar el estado desde la caché actual; ideal: el backend acepta el estado deseado (`{ status:false }`) e idempotencia — consultar al usuario/backend · `StatusToggleDialog`. [N2]
- **P1-15** · `api/http.ts:68-71` · Sin `timeout`: guardados y cierre de sesión colgados para siempre si el servidor no responde · Importante · `timeout` (p. ej. 15 s) y que "Cerrar sesión" limpie la sesión local sin esperar indefinidamente · `useLogout`. [N3]

### P2 — refactor a componentes reutilizables (agrupado; detalle en R §1-2)

- **P2-1** Organismo de tabla `ListDataTable` + `SortableTableHeader` + `TableSearchInput` + `TableStatus` + `lib/table/pagination.ts` + `createSearchFilterFn` + `createListFeatures` + `useListTable` — 5 copias [R-D1, D11, D12]. Debe incorporar: caption obligatorio (A-M5), icono de orden sin `/70` (A-M6), status siempre montado (P1-8), recorte real del `pageIndex` (N5), filtro de estado aparte de la búsqueda (U-M21), `pageSize` configurable (U-M23).
- **P2-2** `FormDialog` (bloqueo mientras guarda U-M2, aviso de cambios sin guardar U-M3, una sola política de error U-M1/A-M2, cuerpo con scroll P1-2) — 6 copias [R-D3].
- **P2-3** `StatusToggleDialog` presentacional (incluye P1-14) — 3 copias [R-D2].
- **P2-4** `FormField` / `NumericField` / `ValuePreview` / `PasswordField` (incluye P1-6, A-M4 preview anunciado al salir del campo, A-M1 toggle de contraseña) — ~22 campos [R-D4, D5, D20].
- **P2-5** Átomos de formulario `FieldError`, `FormErrorAlert`, `SubmitButton` (o `variant="ember"` en `ui/button.tsx`) [R-D6, D7].
- **P2-6** `useToastMutation` (incluye P1-3) + `getXErrorMessage` unificados [R-D8, D9].
- **P2-7** `QueryStateView` + `RetryButton` (incluye P1-9, U-M8 CTA en vacío) [R-D10].
- **P2-8** Valores: `MoneyAmount`, `ActiveStatusBadge`, `MutedBadge`/variante, `DateTimeStack`, `parseApiDate`, `formatUnits`, `esCollator`, `IconTile`, `EntityNameCell` [R-D13, D14, D15]. Incluye U-M17 y `cash-register.tsx:132` (Invalid Date).
- **P2-9** `EditStatusRowActions` [R-D16].
- **P2-10** `useRestoreFocus` [R-D17] + `DetailDialog`/`DetailItem` [R-D18].
- **P2-11** `SegmentedFilter` (requiere decisión de estilo, R riesgo 20) [R-D19] y barra de filtros común [U-M22].
- **P2-12** Query keys centralizadas + `useCategoriesQuery`/`useProductsQuery`/`useOpenCashRegisterQuery` + `useLogout` (U-M5) [R-D20, D21].

### P3 — menores / copy

1. Toast + Alert duplicados; `Alert` siempre `role="alert"` (`ui/alert.tsx:33`) [U-M1, A-M2] → P2-2/P2-5 + primitivo.
2. Cancelar/X/Esc activos mientras guarda [U-M2] → P2-2.
3. Cerrar diálogo descarta cambios sin aviso [U-M3] → P2-2.
4. Mensaje de éxito de cambiar contraseña nunca visible (`change-user-password.tsx:109-113, 211-217`) [U-M4].
5. "Cerrar sesión" sin estado de espera (`account.tsx:116-123`, `main-nav.tsx:~157`) [U-M5] → `useLogout`.
6. Movimientos: el error de un filtro oculta los filtros (`inventory-movements.tsx:610-638`) [U-M6].
7. Fallo de productos → "Producto no disponible" en todas las filas (`inventory-movements.tsx:564-592`) [U-M7].
8. Estados vacíos sin botón de acción [U-M8] → P2-7.
9. Error de productos ofrece "Gestionar categorías" (`products.tsx:1746-1758`) [U-M9].
10. Precio por defecto "0" y mensaje "mayor que cien" con `min(100)` (`products.tsx:122, 148`) [U-M10].
11. Ajuste de inventario sin confirmación ni motivo (`products.tsx:1429-1435`) [U-M11] — decisión de producto.
12. Editar sin detección de cambios + toast "El nombre se cambió" falso (`category.tsx:159-165`, `membership-plan.tsx:153-155, 170-176`) [U-M12].
13. `/abrir` con caja ya abierta [U-M13].
14. Fecha de apertura con aspecto de campo editable (`cash-register-open.tsx:207-228`) [U-M14].
15. Mínimo $1.000 para abrir (`cash-register-open.tsx:35, 47`) [U-M15] — decisión de negocio.
16. Copy de Planes: "esta plan", "Anaul", sin tildes, "al vender", "Disponibles en inventario", copy de categorías (`membership-plan.tsx:193, 209, 327-328, 367-368, 527, 732, 749, 773`) [U-M16].
17. "1 unidades" (`product-values.tsx:279, 287`, `products.tsx:177, 189, 238`) [U-M17] → `formatUnits`.
18. Desactivar categoría: diálogo y toast dicen cosas distintas (`category.tsx:291` vs `:332`) [U-M18].
19. Botón "Cerrar" ambiguo en detalle de caja (`cash-register-history.tsx:647-649`) [U-M19].
20. "Error interno del servidor" tal cual (`http.ts:42-45`) [U-M20].
21. Buscar "activo" devuelve inactivos (`lib/product.ts:205`, `category.columns.tsx:12-16`, `membership-plan.columns.tsx:13`) [U-M21] → P2-1.
22. Filtros distintos en cada pantalla [U-M22] → P2-11.
23. Productos pagina de 5 (`products.tsx:1126`) [U-M23] — decisión.
24. Filtro de categoría mezcla inactivas (`products.tsx:1218-1223`) [U-M24].
25. Historial sin orden inicial (`cash-register-history.tsx:200-215`) [U-M25].
26. Métricas de Productos cuentan inactivos (`products.tsx:1660-1667`) [U-M26].
27. Desviaciones UI_RULES a-g (Separator `cash-register-close.tsx:416`; adorno `$` vs iconos; regla 7.9 desactualizada; orden filtros/métricas; flechas invertidas `inventory-movements.tsx:304,310`; "Próximamente" ×3 `cash-register.tsx:181-207`; títulos dobles) [U-M27].
28. Toggle de contraseña con label dinámico + `aria-pressed` (`login.tsx:204-209`, `change-user-password.tsx:194-197`) [A-M1] → `PasswordField`.
29. Popover sin nombre (`main-nav.tsx:227`, `date-picker.tsx:64`) [A-M3].
30. `aria-live` por pulsación en previews (7 sitios) [A-M4] → `NumericField`.
31. Tablas sin caption (history, products, movements) [A-M5] → P2-1.
32. Icono de orden inactivo 2.9:1 (5 sitios) [A-M6] → P2-1.
33. Días de otros meses del calendario bajo contraste (`ui/calendar.tsx:128`) [A-M7].
34. Fin de carga no anunciado [A-M8] → P2-7.
35. `CardTitle`/`EmptyTitle` son `div` (`ui/card.tsx:36`) [A-M9].
36. `--warning` claro 4.13:1 (`index.css`) [A-M10].
37. "Volver a caja" activable con Enter durante el cierre (`cash-register-close.tsx:557-569`) [A-M11].
38. Mensaje de campo vacío incorrecto al abrir caja (`cash-register-open.tsx:39-44`) [N4].
39. Duración de plan con `|` y "1 dias" (`membership-plan.columns.tsx:69-74`) [R, latente].
40. `pageIndex` no recortado en el estado de la tabla (`category.tsx:608-616` y copias) [N5, latente] → P2-1.
41. `next` con `/\` en login (`login.tsx:90-96`) [N6, no verificado]; título de ventana Tauri no se actualiza con `document.title` (`page-header.tsx:5-8`) [A-obs, no verificado].

---

## 4. Revisión crítica del plan de olas de R §3

Problemas del plan original:
1. **No existía Ola 0** para los bugs; quedaban "como bugs aparte" sin ubicación. Se añade Ola 0.
2. **Primitivos compartidos sin dueño**: los arreglos P1 tocan `ui/dialog.tsx`, `ui/alert-dialog.tsx`, `ui/select.tsx`, `ui/dropdown-menu.tsx`, `ui/alert.tsx`, `ui/card.tsx`, `ui/date-picker.tsx`, `ui/calendar.tsx`, `ui/badge.tsx`, `ui/numeric-input.tsx`, `index.css`; R solo asignaba `ui/button.tsx`. Se crea la tarea 1D como dueña única y se asignan `button`+`numeric-input` a 1B y `badge` a 1C.
3. **`pnpm build` como criterio falla en la base** (3 errores tsc). Criterio corregido: `pnpm test` verde + `pnpm exec tsc -b` sin errores nuevos; la Ola 0 deja la base en 0.
4. `api/http.ts` y `store/auth.store.ts` (P1-3, P1-15) no tenían dueño; se asignan a 2D junto con `useToastMutation`/`useLogout`, que dependen de ellos.
5. `components/layout/main-nav.tsx` (logout duplicado) no tenía dueño → 4C.
6. Ola 1D original (hooks) se movía sola; se integra en 2B/2D para respetar 4 tareas por ola.
7. Reglas de TDD por ola: en Olas 1-2 rojo→verde por componente; en Olas 3-4 pruebas de caracterización de la página en verde **antes** de migrar + cada bug P1/P3 con su prueba en rojo propia. Prohibido "arreglar a escondidas" dentro del refactor.
8. Archivo de pruebas por tarea: cada tarea crea solo sus `*.test.tsx` junto a sus archivos. `src/test/*` es del orquestador.

### Plan definitivo

**Pre-Ola (orquestador, sin agentes):** crear `src/test/render.tsx` (`renderWithProviders`: `QueryClient` sin reintentos + `MemoryRouter` + `Toaster` opcional) y, si hace falta, `src/test/mocks.ts`; quitar el import sin uso `App.tsx:19` (sin comportamiento: exento de TDD, declararlo). Confirmar `pnpm test` verde.

**Ola 0 — P0 (pequeña, 4 tareas en paralelo, archivos disjuntos)**
| Tarea | Archivos (crea / modifica) | Ítems (cada uno con prueba en rojo propia) | Agente / modelo |
|---|---|---|---|
| 0A Planes | M: `pages/membership-plan.tsx`, `columns/membership-plan.columns.tsx`. C: `pages/membership-plan.test.tsx`, `columns/membership-plan.columns.test.tsx` | P0-1, P0-2 (opción "ocultar" salvo decisión contraria), P1-13, P3-39; copy P3-16 (exento). Deja tsc en 0 errores (`:653`, `:683`). | react-specialist / sonnet — cambios acotados con patrón ya existente en productos. |
| 0B Login | M: `pages/login.tsx`. C: `pages/login.test.tsx` | P0-3 | security-scanner / sonnet — trivial, pero que valide que no quedan credenciales en otros archivos/env. |
| 0C Cierre de caja | M: `pages/cash-register-close.tsx`. C: `pages/cash-register-close.test.tsx` | P0-4, P1-1 | react-specialist / opus — dinero e irreversible; tres casos de confirmación y estado cerrado. |
| 0D Editar producto | M: `pages/products.tsx` (solo `ProductEditDialog`), `types/product.type.ts`. C: `pages/products.edit.test.tsx` | P0-5 | react-specialist / sonnet — cambio local; prueba: el payload de `updateProduct` no contiene `stock`. |

**Ola 1 — fundaciones (utilidades, átomos, primitivos)**
| Tarea | Crea | Modifica (dueño único) | Ítems integrados | Agente / modelo |
|---|---|---|---|---|
| 1A lib | `lib/table/pagination.ts`, `lib/table/search-filter.ts`, `lib/date.ts`, `api/query-keys.ts` (+tests) | `lib/format.ts`, `lib/cash-register.ts`, `lib/inventory.ts` | P2-1 base (recorte de página N5 en `getPaginationRange`), P2-8 (`parseApiDate`, `formatUnits`, `esCollator`) | typescript-pro / sonnet — funciones puras con API ya definida. |
| 1B átomos de formulario | `components/form/{field-error,form-error-alert,submit-button,value-preview}.tsx` (+tests) | `components/ui/button.tsx`, `components/ui/numeric-input.tsx` | P1-5 (decimales), ref reenviado (base de P1-6), A-M4 (preview) | react-specialist / opus — el parser de dinero es de riesgo y las APIs se reutilizan en ~22 campos. |
| 1C valores | `components/icon-tile.tsx`, `components/values/{money-amount,active-status-badge,date-time-stack}.tsx`, `components/detail-item.tsx`, `components/card-eyebrow.tsx` (+tests) | `components/{category,plan,product,cash-register,inventory-movement}-values.tsx`, `components/ui/badge.tsx` (variante `muted`) | P1-12, P3-17 | design-system-builder / sonnet — mecánico, conserva exports. |
| 1D primitivos a11y | (tests de cada primitivo) | `components/ui/{dialog,alert-dialog,select,dropdown-menu,alert,card,date-picker,calendar}.tsx`, `index.css` | P1-2, P1-7, P1-11, P3-1 (rol del Alert), P3-29 (date-picker), P3-33, P3-35, P3-36 | accessibility-pro / opus — el cambio de altura/scroll del diálogo afecta a todos los diálogos de la app. |

**Ola 2 — moléculas y organismos (archivos nuevos + capa de sesión)**
| Tarea | Crea | Modifica | Ítems integrados | Agente / modelo |
|---|---|---|---|---|
| 2A tabla | `components/data-table/{list-data-table,sortable-table-header,table-search-input,table-status,entity-name-cell,edit-status-row-actions}.tsx`, `columns/list-features.ts`, `hooks/use-list-table.ts` (+tests con 12-25 filas) | — | P2-1, P2-9, P1-8, P3-31/32/40 | typescript-pro / opus — genéricos de TanStack v9 (riesgo de inferencia, R riesgo 6). |
| 2B diálogos | `components/dialogs/{form-dialog,status-toggle-dialog,detail-dialog}.tsx`, `hooks/use-restore-focus.ts` (+tests) | — | P2-2, P2-3, P2-10, P3-2/3, parte de P1-14 (UI) | react-specialist / opus — diseño de API que adoptarán 6+3 diálogos. |
| 2C campos | `components/form/{form-field,numeric-field,password-field}.tsx`, `components/segmented-filter.tsx` (+tests) | — | P2-4, P1-6 (`field.ref`), P3-28/30 | react-specialist / sonnet — API ya especificada en R; render-prop sencillo. |
| 2D datos y sesión | `hooks/queries/{use-categories-query,use-products-query,use-open-cash-register-query}.ts`, `components/query-state-view.tsx`, `components/retry-button.tsx`, `hooks/use-toast-mutation.ts`, `hooks/use-logout.ts` (+tests) | `api/http.ts`, `store/auth.store.ts` | P1-3 (motivo de expiración), P1-9, P1-15, P2-6/7/12, P3-34 | react-specialist / opus — toca el interceptor de autenticación y el refresh entre pestañas. |

**Ola 3 — páginas de catálogo (una página = una tarea; caracterización primero)**
| Tarea | Modifica (exclusivo) | Elimina | Ítems integrados (cada uno con prueba en rojo) | Agente / modelo |
|---|---|---|---|---|
| 3A Categorías | `pages/category.tsx`, `columns/category.columns.tsx`, `columns/category.features.ts` | `columns/category-actions-cell.tsx` | P1-14, P3-12, P3-18, P3-21 | react-specialist / sonnet — migración guiada por pruebas de caracterización. |
| 3B Planes | `pages/membership-plan.tsx`, `columns/membership-plan.columns.tsx`, `columns/membership-plan.features.ts`, (+`api/membership-plan.api.ts` si se implementa crear) | `columns/membership-plan-actions-cell.tsx` | P1-14, P3-12; P0-2 opción (b) "crear plan" si el usuario lo aprueba | react-specialist / sonnet (opus si incluye crear plan: nueva funcionalidad con regla XOR). |
| 3C Productos | `pages/products.tsx`, `columns/product.columns.tsx`, `columns/product.features.ts`, `columns/product-actions-cell.tsx` | — | P1-4, P1-14, P3-9/10/23/24/26 | code-refactorer / opus — 1.914 líneas, 4 diálogos, mayor riesgo de regresión. |
| 3D Movimientos | `pages/inventory-movements.tsx`, `columns/inventory-movement.columns.tsx`, `columns/inventory-movement.features.ts` | — | P1-10 (a), P3-6, P3-7, P3-27 (d,e) | react-specialist / sonnet — reset de página por efecto y filtros externos bien acotados. |

**Ola 4 — caja y sesión (tras Ola 3, máx. 4)**
| Tarea | Modifica (exclusivo) | Ítems integrados | Agente / modelo |
|---|---|---|---|
| 4A Historial de caja | `pages/cash-register-history.tsx`, `columns/cash-register.colums.tsx`, `columns/features.ts` → renombrar a `cash-register.features.ts` | P3-19, P3-25 | react-specialist / sonnet — mecánico. |
| 4B Caja | `pages/cash-register.tsx`, `pages/cash-register-open.tsx`, `pages/cash-register-close.tsx` | P1-10 (b), P3-13/14/15 (según decisión)/27(a,b,f)/37/38, Invalid Date `cash-register.tsx:132` | react-specialist / opus — flujo de dinero; no romper lo arreglado en 0C. |
| 4C Sesión | `pages/login.tsx`, `pages/change-user-password.tsx`, `pages/account.tsx`, `components/layout/main-nav.tsx` | P1-3 (Alert en Login), P3-4, P3-5, P3-27(g), P3-28, P3-29 (popover "Más"), P3-41 (`next`) | react-specialist / sonnet — usa `useLogout`/`PasswordField` ya probados. |

**Ola 5 — limpieza + auditoría**
| Tarea | Modifica | Agente / modelo |
|---|---|---|
| 5A API | `api/{auth,cash-register,category,inventory,membership-plan,product}.api.ts` (unificar `getXErrorMessage`), P3-20 (mensaje 500 amigable) | typescript-pro / sonnet — mecánico con búsqueda de usos. |
| 5B Alias | eliminar alias de valores no usados en `components/*-values.tsx` | code-refactorer / sonnet — borrado guiado por tsc. |
| Final | Auditoría | code-reviewer / opus — verificar TDD, checklist y regresiones. |

Dependencias: Pre → 0 → 1 → 2 → 3 → 4 → 5. Ola 0 es independiente del refactor y puede mergearse sola.

**Decisiones que el orquestador debe pedir al usuario antes de la Ola 3/4:** (1) "Nuevo plan": ocultar o implementar; (2) mínimo de $1.000 para abrir caja; (3) tamaño de página de Productos (5 vs 10); (4) confirmación/motivo para ajustes de inventario; (5) estilo único del filtro de pastillas; (6) cambiar los endpoints de "cambiar estado" para que reciban el estado deseado (backend).

---

## 5. Qué NO se puede verificar sin ejecutar la app
- Desbordamiento real de diálogos a 800×600 (P1-2) y comportamiento del WebView2 de Tauri.
- Anuncios de lector de pantalla (NVDA/JAWS) de `aria-live`/`role="status"` montados con contenido, toasts de sonner, y pérdida de foco real (P1-8/9/10, P3-30/34).
- Contrastes: calculados por A sobre tokens, no medidos en pantalla renderizada.
- P0-5 en la práctica: requiere concurrencia (otro puesto haciendo entradas/ajustes; ventas aún no existen). La lógica sí está verificada en front y back.
- P1-14 (toggle desfasado): requiere dos sesiones o carrera con el refetch.
- Orden que devuelve `/cash-registers` (P3-25); título de ventana Tauri (P3-41); normalización de `next=/\…` (P3-41).
- Flujo de cambio de contraseña si el backend revoca todas las sesiones: `logout()` puede disparar refresh → `clearSession()` → redirección del AuthGuard antes del `navigate` final (posible pérdida del toast/redirección doble). No verificado.
