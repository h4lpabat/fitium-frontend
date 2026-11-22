# Pendientes para la migración de páginas (R2–R4)

Lista acumulada de ajustes que las tareas de piezas compartidas dejaron para cuando cada página se migre. Cada ítem se hace con TDD en la tarea de la página correspondiente.

## De R1D (primitivos)
1. Iconos de ordenación inactivos con `text-muted-foreground/70` (contraste < 3:1): category.tsx:722, products.tsx:1286, cash-register-history.tsx:368, inventory-movements.tsx:475, membership-plan.tsx:607 → quitar opacidad en el `SortableHead` compartido.
2. Títulos de tarjeta como encabezado: `CardTitle as="h2"` en login.tsx:137, account.tsx:88, change-user-password.tsx:182, cash-register-open/close (verificar que no se salta nivel bajo el h1).
3. Popovers sin nombre: `aria-label="Más opciones"` en main-nav.tsx:227; verificar date-picker.tsx:461.
4. Doble anuncio de errores (toast + Alert destructive role="alert") en flujos de mutación → decidir una sola vía (useToastMutation).
5. change-user-password.tsx:212: mensaje de éxito se desmonta al navegar a /login (109-113) → puede no leerse.
6. PopoverTitle y EmptyTitle siguen siendo div.

## De ola-2-bis-review
7. http.ts:76-80 `isSessionAuthEndpoint` con `endsWith`: normalizar ruta y comparar con `===`.
8. inventory-movements.tsx:660-696: sin red (fetch en pausa) el botón queda en "Cargando" hasta que vuelva la red → exigir `isFetching` para "reintentando".
9. TablePagination `announce={false}`: incluir la página en `announceKey` de TableStatus para anunciar el cambio de rango.
10. "Actualizando…" de la cabecera de movimientos (role="status") se anuncia en cada recarga en segundo plano.

## Decisiones pendientes del usuario
- Backend: endpoints de "cambiar estado" que reciban el estado deseado (idempotente) + `GET /membership-plans/:id`.
- "Nuevo plan": el usuario decidió no tocarlo por ahora.
- Mínimo de $1.000 para abrir caja; tamaño de página de Productos (5 vs 10); confirmación/motivo en ajustes de inventario; estilo único del filtro de pastillas.

## Decisiones del usuario (2026-11-21)
- Buscador de tablas: por INICIO DE PALABRA (no subcadena).
- Backend de 'cambiar estado' idempotente: MÁS ADELANTE, tras terminar la limpieza del frontend.
- 'Nuevo plan': no tocar.

## De refactor-r1-review
- Ver docs/auditoria-2026-11/refactor-r1-review.md (I1, I2 y menores se corrigen en R1-bis).
- Conectar toSearchDateText(openedAt/closedAt) en getCashRegisterSearchValue (lib/cash-register.ts) al migrar el historial de caja, para que '21/11' encuentre la fecha.
- R2C: exportar el texto 'sin conexión' desde http.ts (hoy duplicado como OFFLINE_MESSAGE en query-state-view.tsx). useLogout podría llevar navigateState para un mensaje en login (ítem 5). Ítem 10: usar isRefreshing con aria-busy, no dentro de role=status.

- FUERA DE ALCANCE (pantallas aún no conectadas): Membership.startDate/endDate (@db.Date) se verían un día antes en Colombia con parseApiDate; tenerlo en cuenta cuando se conecte Membresías.
- Búsqueda por inicio de palabra: '20 de noviembre' no filtra por día porque '20' coincide con el inicio de '2026'. Valorar que los números cortos coincidan solo con números completos o con fechas dd/mm.
