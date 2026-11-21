# Auditoría UX / diseño UI — frontend-fitium

Alcance: login, change-user-password, account, cash-register (+open/close/history), category, products, inventory-movements, membership-plan, `src/columns/*`, `src/components/*` (incl. layout), `src/api/*` (solo estados/errores). Fuera de alcance: accesibilidad técnica y duplicación de código.
Método: lectura de código, sin ejecutar la app. Cada hallazgo se verificó contra el código citado. Las rutas son relativas a `frontend-fitium/`.

Conteo: **Crítico 3 · Importante 7 · Menor 27**

---

## CRÍTICOS

### C1. El botón "Nuevo plan" no hace nada
- Ubicación: `src/pages/membership-plan.tsx:751-758` (botón que cambia `isCreateOpen`), `src/pages/membership-plan.tsx:787-792` (el diálogo de creación está comentado). `src/api/membership-plan.api.ts:210-221` (`createMembershipPlan` solo envía `name`).
- Escenario: el usuario pulsa el CTA principal (ember) "Nuevo plan" → no se abre nada, no hay mensaje. El estado vacío (`:729-733`) también dice "Crea tu primer plan", algo que no se puede hacer.
- Solución: implementar `PlanCreateDialog` (nombre, precio con `NumericInput`, duración en días XOR meses, igual que la regla del backend). Mientras no exista, ocultar o deshabilitar el CTA con un texto que lo explique y cambiar el copy del estado vacío.

### C2. En "Editar plan" no se puede cambiar el precio
- Ubicación: `src/pages/membership-plan.tsx:238-249` (`<Input type="number" {...register("price")}>` sin `valueAsNumber`) junto con el esquema `:94-102` (`z.number(...)`).
- Escenario: se abre "Editar plan" y se escribe un precio nuevo → react-hook-form guarda el texto `"50000"` → zod lo rechaza con "Ingresa un precio válido." y no hay forma de guardarlo. Si no se toca el precio, el valor numérico de `reset()` sí pasa la validación, así que el fallo solo aparece al editar justo ese campo.
- Otros problemas en el mismo campo:
  - `type="number"` acepta decimales, `e` y cambios con la rueda del ratón, lo que contradice la sección 7.9.
  - No tiene la vista previa "Se guardará: $ …" que sí tiene Productos.
  - Usa el icono `Tag` en lugar de un icono de moneda.
  - Hay dos `autoFocus` (`:216` y `:247`) y el foco cae en el precio, no en el nombre.
- Solución: usar `Controller` + `NumericInput` + la vista previa con `formatCurrency`, igual que en `products.tsx:439-476`. Dejar un solo `autoFocus`.

### C3. Login precargado con credenciales de prueba
- Ubicación: `src/pages/login.tsx:73-76` (`email: "usuario@prueba.com"`, `password: "[contraseña omitida]"`).
- Escenario: cualquier persona que abra la app en el mostrador ve el formulario relleno y entra con "Entrar" sin conocer la contraseña. Además, quien sí tiene cuenta tiene que borrar los dos campos antes de escribir los suyos.
- Solución: dejar `defaultValues` vacíos. Si se quiere comodidad en desarrollo, cargarlos solo con `import.meta.env.DEV`.

---

## IMPORTANTES

### I1. La caja se cierra sin confirmar cuando cuadra o cuando no hay monto esperado
- Ubicación: `src/pages/cash-register-close.tsx:202-208`.
- Escenario: el cajero escribe el monto contado y pulsa Enter, o "Confirmar cierre de caja". Si la diferencia es 0, o si `expectedAmount` es `null` (y por tanto `difference` es `null`), la caja se cierra al momento. Es irreversible: el propio diálogo de `:618` dice "Esta acción no se puede deshacer". Basta un Enter accidental para cerrar el turno.
- Solución: abrir siempre el `AlertDialog` (regla 7.7) con un texto que cambie según el caso: "cuadra", "sobrante/faltante de X" o "sin comparación disponible".

### I2. En "Editar producto" el stock parece editable pero no lo es, y el copy promete lo contrario
- Ubicación: `src/pages/products.tsx:683` ("Actualiza la información del producto y sus existencias"), `:826-869` (input con `readOnly` y el mismo estilo que un campo editable, más el texto "Se guardará: N unidades"), `:631-637` (la petición de edición envía `stock`).
- Escenario: el usuario intenta corregir el stock desde "Editar", escribe y no pasa nada, sin ninguna pista de que debe usar "Ajustar inventario". Además, `values.stock` es el valor que había al abrir el diálogo: si entre medias hubo una venta y el backend aplica `stock`, se sobrescribe con un dato viejo. **Hay que verificarlo en el backend.**
- Solución:
  - Quitar el stock del formulario de edición, o mostrarlo como texto con un enlace "Ajustar inventario".
  - No enviar `stock` en `updateProduct`.
  - Cambiar la descripción a "Actualiza el nombre, la categoría y el precio".

### I3. Los diálogos no tienen altura máxima ni scroll: en la ventana de 800×600 el botón Guardar queda fuera de pantalla
- Ubicación: `src/components/ui/dialog.tsx:66` (no hay `max-h-*` ni `overflow-y-auto`); la ventana está configurada en `src-tauri/tauri.conf.json:16-17` (800×600).
- Escenario: "Nuevo producto" (`products.tsx:331-583`) tiene cabecera, 4 campos, 2 vistas previas y la nota de categorías. Si aparecen además los mensajes de validación y el `Alert` de error, el contenido supera la altura de la ventana. El footer con "Guardar producto" queda fuera de la pantalla y no se puede desplazar.
- Solución: en `DialogContent`, añadir `max-h-[calc(100svh-2rem)]` con el cuerpo `overflow-y-auto` y el footer fijo. Hacer lo mismo en `alert-dialog.tsx:60`.

### I4. La sesión caduca sin aviso: se pierde lo que se estaba escribiendo y el error resulta confuso
- Ubicación: `src/api/http.ts:184-191` y `:225-228` (`clearSession()`), `src/components/auth-guard.tsx:12-21` (redirección silenciosa).
- Escenario: el usuario está rellenando "Nuevo producto" y su refresh token ya no es válido. Al pulsar Guardar ocurren tres cosas: sale un toast "No se pudo crear el producto" con el mensaje técnico del refresh, la app salta a `/login` y el formulario se pierde. En ningún momento se dice "Tu sesión expiró".
- Solución:
  - Al limpiar la sesión por un 401 terminal, marcar el motivo (por ejemplo `reason: "expired"`) y mostrar en Login un `Alert` informativo: "Tu sesión expiró, vuelve a iniciar sesión".
  - No mostrar el toast de error de la mutación cuando la causa es la sesión.

### I5. "Cerrar caja" no comprueba si la caja ya está cerrada
- Ubicación: `src/pages/cash-register-close.tsx:273-347` (solo comprueba que exista y que tenga `initialAmount`; no mira `status`/`closedAt`).
- Escenario: después de cerrar, el usuario vuelve atrás (Alt+←, botón lateral del ratón) o abre un enlace viejo `/cerrar/:id`. Ve el formulario de arqueo otra vez, cuenta el dinero y al confirmar recibe un error del backend. El trabajo se pierde y no entiende por qué.
- Solución: si `cashRegister.status === "CLOSED"` o hay `closedAt`, mostrar un `StateView` "Esta caja ya se cerró el {fecha}" con enlaces a "Historial" y "Caja".

### I6. Si fallan las categorías, "Nuevo producto" dice que no hay ninguna y manda a crearlas
- Ubicación: `src/pages/products.tsx:1639-1643` (la consulta de categorías no tiene estado de error ni de carga en la UI), `:385-396` ("No hay categorías activas disponibles. Crea una categoría…"), `:574` (Guardar deshabilitado). En la edición pasa lo mismo: `:657` y `:911` deshabilitan Guardar sin explicar por qué.
- Escenario: hay un corte de red o las categorías todavía se están cargando. El usuario abre "Nuevo producto", lee que no hay categorías, entra en Categorías y ve que sí existen.
- Solución: diferenciar tres casos con su propio texto: cargando ("Cargando categorías…"), error ("No pudimos cargar las categorías" + Reintentar) y lista vacía (el texto actual).

### I7. El campo de dinero descarta separadores decimales sin avisar
- Ubicación: `src/components/ui/numeric-input.tsx:26-38` y `:65-69` (borra todo lo que no sea dígito).
- Escenario: el cajero escribe "150.000,50" o pega "1500.5" en "Monto contado" → el valor pasa a 15.000.050 o a 15.005. Solo lo delata el texto pequeño "Se guardará: …". En Productos un precio así se guarda sin más confirmación, y en el cierre de caja solo aparece el diálogo si hay diferencia.
- Solución:
  - Si el texto contiene `,` o `.` seguidos de 1 o 2 dígitos al final, interpretarlo como decimal y mostrar el error "Sin centavos: escribe solo pesos enteros", en vez de pegar los dígitos.
  - Mostrar los separadores de miles mientras se escribe: ahora el borrador queda sin formato (`:68`), así que es difícil leer "1500000".

---

## MENORES

### Feedback y estados
- **M1. El mismo error aparece dos veces, en toast y en un `Alert` dentro del formulario.** Casos: `login.tsx:108` + `:226-237`, `change-user-password.tsx:117` + `:322-333`, `cash-register-open.tsx:319` + `:443-451`, `cash-register-close.tsx:149` + `:541-552`, y todos los diálogos de `category.tsx`, `products.tsx` y `membership-plan.tsx`. Es ruido y crea dudas sobre si son dos errores distintos. Política propuesta: el error de validación o de negocio va inline cuando el formulario sigue abierto, y el toast se reserva para el éxito y para errores con el diálogo ya cerrado.
- **M2. "Cancelar", la X y la tecla Esc siguen funcionando mientras se guarda.** Casos: `category.tsx:238-242` y `:519-523`, `products.tsx:561-565`, `:898-902` y `:1586-1590`, `membership-plan.tsx:278-282`. El usuario cancela con "Guardando…" en pantalla y después recibe el toast "Producto creado": creía haberlo cancelado. Solución: deshabilitar Cancelar y bloquear el cierre (`onInteractOutside`/`onEscapeKeyDown` con `preventDefault`) mientras `isPending`.
- **M3. Cerrar un diálogo descarta los cambios sin avisar.** Ocurre con Esc, clic fuera o la X (`products.tsx:323-328`, igual en el resto). En "Nuevo producto" se pierden 4 campos. Solución: si `formState.isDirty`, pedir confirmación antes de descartar.
- **M4. El mensaje de éxito de "Cambiar contraseña" nunca se ve.** Se activa y justo después se navega a `/login` (`change-user-password.tsx:109-113` y `:211-217`). El toast ya cubre el aviso; conviene quitar ese estado o mostrar el aviso en Login.
- **M5. "Cerrar sesión" no tiene estado de espera.** En `account.tsx:297-319` y `main-nav.tsx:243-269`, un doble clic lanza dos peticiones de logout y dos toasts. Hay que deshabilitar el botón mientras termina.
- **M6. Si falla un filtro en Movimientos, desaparece todo el panel de filtros.** `inventory-movements.tsx:610-638`: el `ErrorState` sustituye a los filtros, así que "Reintentar" repite el filtro que falla y no hay forma de "Limpiar filtros". Hay que mantener los filtros visibles y mostrar el error dentro de la tabla.
- **M7. Si no cargan los productos, todas las filas de Movimientos dicen "Producto no disponible".** `inventory-movements.tsx:564-592` no avisa del fallo de la consulta de productos. Hay que mostrar un aviso con Reintentar.
- **M8. Los estados vacíos de Categorías, Productos y Planes no tienen botón de acción.** `category.tsx:846-850`, `products.tsx:1763-1767` y `membership-plan.tsx:729-733` dicen "Crea tu primer…" pero no incluyen el botón, mientras que Caja (`cash-register.tsx:96-107`) y Movimientos (`inventory-movements.tsx:645-652`) sí lo tienen. Conviene unificar.
- **M9. El error al cargar productos ofrece "Gestionar categorías", que no ayuda.** `products.tsx:1746-1758`. Sería mejor "Volver al inicio" o nada.

### Prevención de errores y valores por defecto
- **M10. El precio de "Nuevo producto" empieza en "0" y el mensaje no coincide con la regla.** El valor por defecto (`products.tsx:148`) hay que borrarlo antes de escribir. El mensaje "El precio debe ser mayor que cien" (`:122`) no encaja con `min(100)`, que sí acepta 100. Solución: `price: undefined` con placeholder "Ej. 45.000" y el mensaje "El precio mínimo es $ 100".
- **M11. El ajuste de inventario no pide confirmación ni motivo.** `products.tsx:1429-1435`: llevar un stock de 120 a 0 es un solo clic. Sería útil confirmar los ajustes grandes o negativos y añadir un campo de motivo.
- **M12. La edición de categorías y planes no detecta cambios.** `category.tsx:159-165` y `membership-plan.tsx:170-176` mandan la petición aunque no haya cambios, y el toast dice "El nombre se cambió a …" aunque no cambió nada o, en Planes, aunque solo cambió el precio (`membership-plan.tsx:153-155`). Hay que deshabilitar Guardar si `!isDirty` y ajustar el texto del toast.
- **M13. Se puede abrir `/abrir` con una caja ya abierta.** `cash-register-open.tsx` no lo comprueba, así que el usuario rellena el formulario y luego recibe el error del backend. Hay que consultar `getOpenCashRegister` y redirigir o avisar.
- **M14. La fecha de apertura parece un campo editable.** En `cash-register-open.tsx:421-440` es un `Input` de solo lectura con aspecto de campo, cuando es un dato informativo. Basta mostrarla como texto.
- **M15. Abrir caja exige al menos $ 1.000.** `cash-register-open.tsx:248` impide abrir un turno con la gaveta vacía. Es una decisión de negocio que conviene confirmar.

### Copy
- **M16. Erratas y textos copiados de otras pantallas en Planes.**
  - "esta plan" (`membership-plan.tsx:193`) y "Anaul" (`:209`).
  - "membresias" sin tilde (`:327-328`, `:367-368`, `:527`, `:732`) y "dias" sin tilde (`membership-plan.columns.tsx:74`, que además da "1 dias").
  - "Dejará de aparecer al vender" (`membership-plan.tsx:367`): un plan no se vende en el TPV.
  - "Disponibles en inventario" en Planes activos (`:773`).
  - "Organiza y clasifica los planes…" (`:749`), copiado de Categorías.
- **M17. "1 unidades".** Aparece en `product-values.tsx:279` y `:287` y en `products.tsx:177`, `:189` y `:238`. Ya existe `formatUnits` (`products.tsx:131`); hay que usarlo en todos los sitios.
- **M18. El texto de desactivar categoría no coincide con el toast.** El diálogo dice "Dejará de aparecer al vender" (`category.tsx:332`) y el toast "dejó de estar disponible para clasificar productos" (`:291`). Hay que decidir qué pasa de verdad y usar un solo mensaje.
- **M19. Un botón "Cerrar" dentro del detalle de una caja resulta ambiguo.** En `cash-register-history.tsx:647-649`, dentro del contexto de caja puede leerse como "cerrar caja". Mejor "Listo" o "Volver".
- **M20. Un error 500 muestra "Error interno del servidor" tal cual.** Viene del backend a través de `http.ts:42-45`. Para alguien no técnico sería mejor "Algo falló en el sistema. Inténtalo de nuevo; si persiste, avisa al administrador."

### Búsqueda, filtros y tablas
- **M21. Buscar "activo" o "activa" también devuelve los inactivos.** "inactivo" contiene "activo": `lib/product.ts:205`, `category.columns.tsx:13`, `membership-plan.columns.tsx:13`. Solución: un filtro de estado aparte (pastillas Todos / Activos / Inactivos, como en el Historial) y quitar el estado del texto de búsqueda.
- **M22. Los filtros funcionan distinto en cada pantalla.**
  - Historial: búsqueda + pastillas.
  - Productos: búsqueda + Select de categoría, sin filtro de estado.
  - Movimientos: Select de producto (sin escribir para buscar entre muchos) + pastillas + fechas, sin búsqueda.
  - Categorías y Planes: solo búsqueda.

  Conviene unificar en una barra de filtros común.
- **M23. Productos pagina de 5 en 5 y el resto de 10 en 10.** `products.tsx:1126` frente a 10 en las demás tablas. En escritorio obliga a paginar mucho. Además, ninguna tabla deja elegir el tamaño de página.
- **M24. El filtro de categoría de Productos mezcla categorías inactivas sin distinguirlas.** `products.tsx:1218-1223`.
- **M25. El Historial de caja no fija un orden inicial.** `cash-register-history.tsx:209-211` depende del orden que devuelva el backend, a diferencia de Movimientos (`inventory-movements.tsx:336`). Hay que fijar "Apertura" de más reciente a más antigua.
- **M26. Las métricas de Productos cuentan los productos inactivos.** "Stock bajo" y "Valor del inventario" (`products.tsx:1660-1667`) incluyen inactivos. Tampoco permiten filtrar al pulsarlas (por ejemplo, ver solo los de stock bajo).

### Reglas de UI_RULES.md
- **M27. Varias desviaciones de UI_RULES.md:**
  - (a) `Separator` en `cash-register-close.tsx:416`, contra la regla "separar por tono" de las secciones 1.2 y 16.
  - (b) El adorno de los campos de dinero cambia entre pantallas: `$` escrito a mano en Abrir y Cerrar caja (`cash-register-open.tsx:358-363`, `cash-register-close.tsx:427-432`), icono `CircleDollarSign` en Productos e icono `Tag` en Planes. La sección 7.9 pide no escribir `$` a mano.
  - (c) UI_RULES 7.9 dice `type="number"`, pero el proyecto usa `NumericInput` (`type="text"`). Hay que actualizar la regla para que Planes no siga el patrón antiguo.
  - (d) La sección 8 pone las métricas antes que la tabla; Movimientos pone los filtros antes que las métricas (`inventory-movements.tsx:658-675`).
  - (e) Las flechas de las métricas de Movimientos (`ArrowDown` para "ingresadas" y `ArrowUp` para "descontadas", `:304` y `:310`) son las mismas que indican el orden de las columnas, y se interpretan al revés.
  - (f) En Caja abierta, "Próximamente" aparece tres veces (StatCard, Badge y EmptyState, `cash-register.tsx:181-207`), y la métrica "Estado del turno: Abierta" repite el banner. Falta un enlace a Ventas aunque el texto dice "Ya puedes registrar ventas".
  - (g) Login, Cambiar contraseña y Mi cuenta muestran un título de página más un título de tarjeta casi iguales ("Iniciar sesión" / "Bienvenido de nuevo"), lo que crea una jerarquía doble.

  Un solo `bg-ember` por vista: se cumple. Los ember de los footers de diálogo están permitidos por la sección 7.6.

---

## Patrones repetidos (candidatos a componente compartido)

| Patrón | Dónde se repite | Componente propuesto |
| --- | --- | --- |
| Diálogo de formulario: bloquear mientras guarda, aviso de cambios sin guardar, una sola política de error, cuerpo con scroll | category ×2, products ×3, membership-plan ×1 (M1, M2, M3, I3) | `FormDialog` (título, descripción, id del formulario, `isPending`, `isDirty`, `error`) |
| Confirmación Activar/Desactivar con el mismo texto y la misma lógica | `CategoryStatusDialog`, `ProductStatusDialog`, `PlanStatusDialog` | `StatusToggleDialog` (`entityLabel`, `name`, `isActive`, `effectCopy`) |
| Campo de dinero con vista previa "Se guardará" y adorno | open/close caja, producto ×2, plan (C2, I7, M27b) | `MoneyField` = `NumericInput` + prefijo + vista previa `formatCurrency` + aviso de decimales |
| Tabla con cabecera, búsqueda, orden, vacío y paginación | history, category, products, movements, plans (M21-M23) | `DataTableCard` con `filters` (búsqueda, pastillas de estado, select) y `pageSize` común |
| Estados de carga, error y vacío con CTA | todas las páginas (M8, M9) | `QueryBoundary` / `QueryStateView` (carga, error con Reintentar, vacío con `action`) |
| Badge de estado Activo/Inactivo y unidades | category-values, product-values, plan-values, cash-register-values (M17) | `StatusBadge` + `formatUnits` en `lib/format` |
| Toast de mutación con éxito y error | todas las mutaciones (M1, I4) | `useMutationFeedback` que no muestre error cuando la causa es la sesión |
| Cerrar sesión duplicado sin estado de espera | account, main-nav (M5) | `useLogout` con `isPending` |
| Sesión expirada | http y auth-guard (I4) | Motivo de cierre en el store + `Alert` en Login |

## No verificado
- No se ejecutó la app ni se midió el desbordamiento del diálogo a 800×600; I3 se deduce de la altura del contenido y de que falta `max-h`.
- I2 (que el stock viejo sobrescriba el actual) depende de si el backend aplica `stock` en `PATCH /products/:id`; no se revisó el backend en ese punto.
- M25 depende del orden en que el backend devuelve `/cash-registers`.
