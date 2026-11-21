# Auditoria de accesibilidad (WCAG 2.2 AA) - frontend-fitium, pantallas conectadas al backend

Alcance: login, change-user-password, account, cash-register (+open/close/history), category, products, inventory-movements, membership-plan, columns/*, components/*, layout, not-found, route-error, primitivos ui usados. Solo lectura; sin ejecutar la app ni lector de pantalla (todo verificado leyendo codigo y calculando ratios con script).

Conteo: Critico 0 | Importante 9 | Menor 11

## Lo que esta bien (verificado, no tocar)
- index.html lang="es"; titulo por ruta via PageHeader/useDocumentTitle (login, 404 y error incluidos).
- Enlace "Saltar al contenido" (app-layout.tsx:389) y foco al h1 en cada cambio de ruta (app-layout.tsx:356-385); un solo h1 por pagina (PageHeader).
- Landmarks: header/nav(aria-label)/main/footer. aria-current en la navegacion.
- Botones de icono con aria-label (acciones de categoria/plan/producto); iconos lucide-react 1.x salen aria-hidden por defecto.
- Etiquetas label/htmlFor/id, aria-invalid + aria-describedby + role="alert" en todos los campos registrados con register().
- Dialogos con DialogTitle/Description; foco devuelto al disparador con onCloseAutoFocus (category/products/membership-plan).
- aria-sort en th, sort con boton; paginacion con nav + role=status "Mostrando X-Y de N" + aria-current.
- prefers-reduced-motion global (index.css:198). scroll-padding-top 9rem evita que el header sticky tape el foco (2.4.11).
- Objetivos: minimo 24px (icon-sm 28px, icon-xs 24px) -> cumple 2.5.8.
- Contraste (calculado, tokens index.css). Claro: muted-fg/background 5.07, /card 5.38, /muted 4.68; destructive/card 5.69; success/card 5.21; info/card 6.53; warning-subtle-fg sobre warning/15 5.18; success sobre success/10 4.55; destructive sobre destructive/10 4.84; borde de input 3.46 (>=3); ring/card 4.38. Oscuro: todo >=4.8 (muted-fg/card 5.71, warning/card 7.99, success/card 8.53). Texto del CTA (#241a10) sobre gradiente ember 5.49-7.76. Unico token bajo: `--warning` claro #b26a00 sobre card = 4.13 (no se usa como texto en el alcance; ver M10).

---------------------------------------------------------------------

## IMPORTANTES

### I1. Campos con Controller (Select y NumericInput) no reciben `field.ref`: el error no mueve el foco
- Ubicacion: cash-register-open.tsx:151, cash-register-close.tsx:433, products.tsx:347, 439, 495, 695, 777, 833, 1489 (ningun `ref={field.ref}` en todo el repo).
- Criterio: 3.3.1 Identificacion de errores / 2.4.3 Orden del foco (react-hook-form `shouldFocusError`).
- Escenario: usuario de teclado/lector pulsa "Guardar producto" con precio vacio. En los campos con `register()` RHF enfoca el primer invalido; en Controller no hay ref, asi que el foco se queda en el boton y no salta al campo con error. El `role="alert"` lo anuncia, pero el usuario debe buscar el campo a mano. En cash-register-open/close (un solo campo) pasa siempre; si el error es la categoria (Select) tambien.
- Solucion: pasar `ref={field.ref}` a `NumericInput` (React 19 propaga ref como prop hasta el `<input>`) y a `SelectTrigger`. Un cambio de 1 linea por sitio.
- Repite en: 3 paginas (cash open, cash close, products x7). Candidato a patron compartido (wrapper `FormNumericField`).

### I2. DatePicker: el valor elegido no forma parte del nombre accesible
- Ubicacion: date-picker.tsx:446-459 usado en inventory-movements.tsx:238-258 (`<Label htmlFor>` + `id` sobre el boton).
- Criterio: 4.1.2 Nombre, funcion, valor / 1.3.1.
- Escenario: un `<button>` con `<label for>` toma el nombre del label y no de su contenido. El lector dice "Desde, boton" sin decir "Sin limite" ni "12/03/2026"; el usuario no sabe que rango tiene aplicado el filtro.
- Solucion: en DatePicker anadir `aria-labelledby` con el id del label + el propio id del boton (p. ej. `aria-labelledby={`${props["aria-labelledby"] ?? ""} ${id}`}`), o aria-label dinamico "Desde: 12/03/2026".
- Un solo componente compartido (date-picker.tsx).

### I3. "Sin resultados" al buscar/filtrar no se anuncia (la tabla y su paginacion con role=status desaparecen)
- Ubicacion: category.tsx:662, products.tsx:~1232, cash-register-history.tsx:~314, membership-plan.tsx:549. (inventory-movements.tsx:404 ya lo resuelve con un `<p role="status" class="sr-only">`.)
- Criterio: 4.1.3 Mensajes de estado.
- Escenario: usuario de lector escribe "zzz" en "Buscar categorias". Con resultados, TablePagination anunciaba "Mostrando 1-3 de 3". Con 0 filas esa franja se desmonta y se monta `Empty` (un div sin rol): silencio total; parece que no paso nada.
- Solucion: mover el `role="status"` (siempre montado) a un contenedor fuera del condicional que diga "N resultados" / "Sin resultados", o dar a `Empty` de busqueda `role="status"` renderizado de forma estable. Mejor: un `<TableStatus>` compartido siempre montado.
- Repite en 4 paginas -> componente compartido.

### I4. Boton "Reintentar" se deshabilita a si mismo y luego se desmonta: el foco se pierde
- Ubicacion: cash-register.tsx:71, cash-register-close.tsx:253, cash-register-history.tsx:543, category.tsx:837, inventory-movements.tsx:619, membership-plan.tsx:720, products.tsx:1741.
- Criterio: 2.4.3 Orden del foco / 3.2.2.
- Escenario: el lector pulsa Reintentar (queda `disabled={isFetching}`); un boton disabled pierde el foco; al terminar la carga el ErrorState se reemplaza por la tabla y el foco queda en `body`. El usuario de teclado vuelve a empezar desde el principio de la pagina y no oye que cargo.
- Solucion: usar `aria-disabled` en vez de `disabled` (como ya hacen los submit) y, al resolver, enfocar el h1/contenedor de la lista (o un `ref` con `tabIndex={-1}` en el region que se muestra). Anunciar "Lista cargada" en un status.
- Repite en 7 pantallas -> `ErrorState` compartido puede recibir `onRetry` y gestionar foco/estado.

### I5. Perdida de foco tras acciones que desmontan el control pulsado
- (a) "Limpiar filtros": inventory-movements.tsx:166 y 421. Al pulsar, `hasFilters` pasa a false y el boton se desmonta -> foco a body.
- (b) Cierre de caja: cash-register-close.tsx:327-390 -> `mutation.isSuccess` sustituye todo el formulario por `StateView`; el boton "Confirmar cierre" (y `submitButtonRef`, al que `onCloseAutoFocus` intenta volver, linea ~600) ya no existe. Foco a body y el `StateView` (role=status, montado con contenido) no se anuncia de forma fiable; solo queda el toast de sonner.
- Criterio: 2.4.3 / 4.1.3.
- Escenario (b): el cajero cierra la caja con teclado; confirma en el AlertDialog; no sabe si termino y el foco se reinicia al inicio del documento (no hay cambio de ruta, asi que app-layout no reenfoca el h1).
- Solucion: tras el cambio de estado, mover el foco al titulo del `StateView` (tabIndex -1 + focus en useEffect) o al h1; en (a) enfocar el campo/seccion de filtros.

### I6. Resaltado de foco de teclado casi invisible en items de Select y DropdownMenu
- Ubicacion: dropdown-menu.tsx:72 (`focus:bg-accent focus:text-accent-foreground`, `outline-hidden`), select.tsx:319 (igual). Usados en product-actions-cell.tsx y los filtros/selects de products e inventory.
- Criterio: 2.4.7 Foco visible / 1.4.11 Contraste no textual.
- Escenario: al navegar con flechas por "Acciones para X" o por la lista de categorias, el unico indicador es el fondo `accent` sobre `popover`: contraste 1.23:1 en claro y 1.09:1 en oscuro (calculado), y el color de texto casi no cambia. En modo oscuro el usuario no ve que opcion esta activa (y podria ejecutar "Desactivar producto" sin querer).
- Solucion: anadir un indicador no dependiente del fondo en `focus:`/`data-[highlighted]:` (p. ej. `focus:ring-2 focus:ring-ring ring-inset`, o barra lateral 3px con `--ring`), manteniendo el fondo.
- Primitivo compartido (2 archivos).

### I7. Stock bajo comunicado solo por color
- Ubicacion: product-values.tsx:48-50 (`<Badge variant="warning">{stock} unidades</Badge>` vs el gris `{stock} unidades` de la linea 53-58).
- Criterio: 1.4.1 Uso del color.
- Escenario: con stock 3 el badge dice "3 unidades" igual que con stock 50; solo cambia de gris a ambar. Un usuario daltonico o de lector de pantalla no sabe que esta bajo. (ProductDetail usa getProductStockLabel, pero la tabla no.)
- Solucion: texto distinto ("3 unidades - stock bajo") o icono + sr-only "Stock bajo".

### I8. Edicion de plan: aria-describedby del precio apunta al error equivocado y hay dos autoFocus
- Ubicacion: membership-plan.tsx:243-245 (`errors.name ? "plan-edit-price-error"`, debe ser `errors.price`), y autoFocus duplicado en 216 y 247.
- Criterio: 1.3.1 / 3.3.1 / 2.4.3.
- Escenario: precio invalido -> el campo no queda asociado a su mensaje (el lector no lo lee al enfocar el campo); si el nombre es invalido, describedby apunta a un id inexistente. Al abrir el dialogo el foco cae en "Precio" (el ultimo autoFocus gana) saltandose "Nombre", el primer campo.
- Solucion: `errors.price ? "plan-edit-price-error" : undefined`; dejar autoFocus solo en el nombre. (Verificar tambien `type="number"` con rueda de raton: cambia el valor al hacer scroll; preferir NumericInput como en productos.)

### I9. Boton "Nuevo plan" no hace nada
- Ubicacion: membership-plan.tsx:751-760 abre `isCreateOpen`, pero el dialogo esta comentado (787-792).
- Criterio: 4.1.2 / 3.2.2 (control que no tiene efecto).
- Escenario: el usuario activa "Nuevo plan" y no pasa nada: ni dialogo, ni foco, ni mensaje; el lector no recibe ninguna senal.
- Solucion: implementar/ocultar el boton hasta que exista, o `disabled` con motivo visible.

---------------------------------------------------------------------

## MENORES

- M1. Boton mostrar/ocultar contrasena cambia el aria-label Y usa aria-pressed (login.tsx:204-209; change-user-password.tsx:194-197). 4.1.2: se anuncia "Ocultar contrasena, boton de alternancia, pulsado" (doble estado contradictorio). Solucion: etiqueta fija "Mostrar contrasena" + aria-pressed, o etiqueta dinamica sin aria-pressed.
- M2. Cada error de mutacion se anuncia dos veces: toast (sonner, region aria-live) + `Alert` con `role="alert"` (p. ej. category.tsx:150 y 222; login.tsx:108 y 226; productos/planes/caja igual). Ademas `Alert` pone `role="alert"` (asertivo) a todas las variantes, incluso success/info (alert.tsx:33; change-user-password.tsx:212 muestra un success que ademas se desmonta al navegar a /login de inmediato, linea 109-113). 4.1.3 (ruido). Solucion: role="alert" solo en destructive, `role="status"` para el resto; no duplicar el mensaje dentro del dialogo y en toast.
- M3. Popover usado como menu/selector sin nombre: PopoverContent es `role="dialog"` sin aria-label (main-nav.tsx:227 "Mas", date-picker.tsx:461 calendario). 4.1.2. Solucion: `aria-label="Mas opciones"` / "Elegir fecha".
- M4. Regiones `aria-live="polite"` que cambian con cada pulsacion: "Se guardara: $X" (cash-register-open.tsx:181, cash-register-close.tsx:463, products.tsx:463/519/801/1527) y el panel de diferencia de caja (cash-register-close.tsx:490, role=status que se monta ya con contenido, por lo que su primer anuncio no es fiable). 4.1.3 (ruido; en cierre de caja la diferencia es dato critico). Solucion: anunciar al perder el foco (onBlur) y mantener el status montado siempre.
- M5. Tablas sin nombre accesible: cash-register-history.tsx:325, products.tsx:1243, inventory-movements.tsx:432 (category y membership-plan si tienen `TableCaption sr-only`). 1.3.1 / 2.4.6. Solucion: `<TableCaption className="sr-only">` o `aria-label`; mejor que `Table` lo exija.
- M6. Icono de ordenacion inactivo `text-muted-foreground/70`: 2.93:1 sobre card y 2.84:1 sobre muted en claro (<3:1). 1.4.11. Ubicaciones: category.tsx:722, products.tsx:1286, cash-register-history.tsx:368, inventory-movements.tsx:475, membership-plan.tsx:607. Solucion: quitar la opacidad (muted-foreground a 100% = 5:1). Se repite 5 veces: extraer `SortableHeader`.
- M7. Dias de otros meses en el calendario `text-muted-foreground/70` (calendar.tsx:128) por debajo de 4.5:1 y de 3:1 en claro. 1.4.3. Solucion: quitar opacidad.
- M8. Estados de carga sin anuncio ni foco: al terminar LoadingState -> tabla/lista no hay anuncio (el LoadingState desaparece, state-view.tsx:64-73). 4.1.3. Solucion: status siempre montado "N categorias cargadas" o foco a la region (relacionado con I4).
- M9. Jerarquia de encabezados: las paginas tipo tarjeta (login.tsx:137, account.tsx:88, change-user-password.tsx:182, cash-register-open.tsx:~117, cash-register-close.tsx:~330) usan `CardTitle` = `div` (card.tsx:36); tras el h1 no hay h2 y el titulo visual de la tarjeta no es navegable por encabezados. Tambien `EmptyTitle` (div) y `PopoverTitle` (div). 1.3.1. Solucion: `CardTitle` con prop `as` (por defecto h2).
- M10. `--warning` claro (#b26a00) tiene 4.13:1 sobre card: si algun dia se usa como texto (hoy no, en el alcance solo se usa warning-subtle-foreground 6.23) fallaria 1.4.3. Solucion: oscurecer a ~#9a5b00 o documentarlo como "solo fondo/borde" en UI_RULES.
- M11. Enlace "Volver a caja" durante el cierre usa `aria-disabled` + `pointer-events-none` pero sigue siendo enfocable y activable con Enter (cash-register-close.tsx:560-566): el usuario de teclado puede abandonar la pantalla con el cierre en curso. 2.1.1/3.2.2. Solucion: no renderizar el enlace como `<a>` mientras `isPending` (boton disabled) o bloquear navegacion.

## Observaciones fuera de accesibilidad (para quien corresponda)
- login.tsx:73-76: credenciales precargadas (`usuario@prueba.com` / `[contraseña omitida]`) en defaultValues de produccion; seguridad/UX, no a11y.
- components/plan-values.tsx:3: `import { cn } from "cn"` (no es el alias "@/lib/utils"); comprobar que resuelve.
- page-header.tsx:5-8: el comentario dice que la ventana Tauri recibe el titulo; `document.title` no cambia el titulo de la ventana nativa. Para 2.4.2 en escritorio hay que llamar a `getCurrentWindow().setTitle(...)` (no verificado en ejecucion).
- aria-live/role="status" montados con contenido ya presente no suelen anunciarse en NVDA/JAWS: conviene probar con lector real (no se hizo; solo revision de codigo).

## Hallazgos repetidos en varias paginas (candidatos a componente compartido)
1. Controller sin `field.ref` (I1): cash open/close + products (9 sitios) -> wrapper de campo.
2. Estado "sin resultados" no anunciado (I3): category, products, history, membership-plan -> componente `TableStatus`/`DataTableShell` que ya incluya busqueda, role=status, caption y encabezados ordenables.
3. Boton Reintentar que se deshabilita y pierde foco (I4): 7 pantallas -> `ErrorState` con `onRetry`.
4. Cabecera de columna ordenable (M6 + aria-sort): 5 copias identicas del bloque `<TableHead aria-sort...><button>...` -> `SortableHead` compartido (de paso arregla el icono /70).
5. Tablas sin caption (M5): 3 de 5.
6. Duplicado toast + Alert / Alert siempre role=alert (M2): alert.tsx + todas las mutaciones.
7. Focus indicator de menu/select (I6): dropdown-menu.tsx y select.tsx.
8. Previews aria-live por tecla (M4): 7 sitios -> `NumericField` con preview anunciado en blur.
9. Dialogos de editar/estado ya copian el mismo patron correcto (foco restaurado): mantenerlo al extraer.
