# Auditoría final — Ola 1 frontend (f16248c..main)

Fecha: 2026-11-21. Revisor: code-reviewer (solo lectura).
Alcance: 4 merges (1A NumericInput, 1B timeout/sesión expirada, 1C diálogos/foco, 1D productos/caja).

## Verificación ejecutada

| Comando | Resultado |
|---|---|
| `pnpm test` | 14 archivos, 80 pruebas, todas en verde |
| `pnpm exec tsc -b` | solo los 2 errores ya conocidos en `membership-plan.tsx:664` y `:694` (variables sin usar, decisión del usuario) |
| `pnpm lint` | solo 2 avisos, los mismos 2 de `membership-plan.tsx` |

No se ejecutó: pruebas en un navegador real (el recorte de los diálogos y la posición del cursor no se pueden comprobar en jsdom) ni pruebas contra el backend.

## Veredicto

**Aprobable con cambios.** No hay hallazgos Críticos. Hay 3 Importantes que conviene corregir antes de producción: I-1 (dinero/caja), I-2 (inventario duplicado tras un timeout) e I-3 (mensaje engañoso en apertura de caja y en planes). Los demás son Menores.

---

## Hallazgos

### I-1 — Importante — Un importe con ".00" o ".0" se acepta en silencio como un valor 1.000 veces menor
- **Ubicación:** `src/components/ui/numeric-input.tsx:48` (`CENTS_TAIL_PATTERN`) y `:76-83`.
- **Escenario:** en el cierre de caja (`cash-register-close.tsx:65`, `MIN_COUNTED_AMOUNT = 0`) el cajero escribe `45.00` queriendo poner 45.000 (falta un cero) → la parte final se lee como centavos → `45.00` → **45**, que es un entero. Pasa `.int()` y `.min(0)`, no sale ningún error ni se marca el campo. Pasa lo mismo con `1.500.00` (le falta un dígito a `1.500.000`) → **1500**: el mismo "." hace de separador de miles y de decimales, y aun así se acepta. En la apertura (mínimo 1.000) `1.500.00` → 1.500 también se acepta.
- **Mitigación actual:** la vista previa del importe y el diálogo de confirmación del cierre muestran la cifra y la diferencia. Aun así, el cajero que confirma rápido registra un faltante falso.
- **Solución:** (a) si el separador de centavos es el mismo que ya se usó como separador de miles (`1.500.00`) → `NaN` (texto ambiguo); (b) en COP, con "." y exactamente 2 dígitos al final cuando la parte entera tiene 1 a 3 dígitos (`45.00`), tratarlo también como ambiguo (`NaN`). Mantener `4500,50` y `150.000,00` con coma. Escribir antes las pruebas (TDD): `"45.00"` y `"1.500.00"` no deben dar un entero válido.

### I-2 — Importante — Con el timeout de 15 s, el mensaje invita a reintentar operaciones que quizá ya se guardaron (inventario duplicado)
- **Ubicación:** `src/api/http.ts:77-78` (mensaje) y `:96-98` (timeout); `src/api/inventory.api.ts:30-49` (POST sin clave de idempotencia).
- **Escenario:** una entrada de inventario de +50 llega al servidor y se guarda, pero la respuesta tarda más de 15 s. El cliente cancela la espera y muestra "El servidor tardó demasiado en responder. Revisa tu conexión e **inténtalo de nuevo**". El usuario reintenta → +50 otra vez → el stock queda inflado. Abrir o cerrar caja otra vez devuelve 409 (sin daño), pero las entradas y los ajustes de inventario no tienen esa protección. Antes de esta ola la petición se quedaba esperando indefinidamente, así que el timeout hace este caso más probable y el texto lo empuja.
- **Solución:** para mutaciones (POST/PATCH) con `ECONNABORTED`, usar un mensaje del tipo "No sabemos si se guardó. Revisa la lista antes de volver a intentarlo" e invalidar la consulta afectada para que se vea el estado real. A medio plazo, una clave de idempotencia en `/inventory-movements/*` (cambio de backend).

### I-3 — Importante — Mensajes de error invertidos o engañosos cuando el importe es ambiguo (NaN) o el campo está vacío
- **Ubicación:** `src/pages/cash-register-open.tsx:40-43`; `src/pages/membership-plan.tsx:97-101`.
- **Escenario (apertura):** el mensaje está escrito para cuando "NaN" significaba "vacío", pero ahora `NumericInput` devuelve `undefined` para un campo vacío y `NaN` para un texto ambiguo. Resultado:
  - campo vacío → `undefined` → "Ingresa un monto inicial **válido**." (debería decir "Ingresa el monto inicial");
  - `1.500,000` (ambiguo) → `NaN` → "Ingresa el monto inicial." mientras el campo muestra `1.500,000` → el usuario no entiende qué está mal.
- **Escenario (planes):** `1.500,000` → `NaN` → "Ingresa el precio." con el texto visible en el campo.
- **Cierre (`cash-register-close.tsx:75-78`) y productos (`products.tsx:118-120`) sí dan un mensaje correcto** ("Ingresa un monto/precio válido.").
- **El envío sí se bloquea en las 4 páginas:** `z.number()` rechaza `NaN`, y `.int()` rechaza los centavos (en zod 4, `.int()` además exige un entero "seguro", es decir, no gigantesco). El problema es solo el texto del mensaje.
- **Solución:** `undefined` → "Ingresa el monto…"; `NaN` → "El formato del monto no es claro. Escríbelo sin centavos, p. ej. 1.500.000". Añadir una prueba por página: escribir `1.500,000` o `4500,50` y enviar → mensaje esperado y la operación no se llama. Hoy **ninguna prueba de página** cubre los decimales ni el NaN (ver T-1).

### M-1 — Menor — El indicador "campo inválido" que pone NumericInput queda anulado en la apertura de caja
- **Ubicación:** `src/pages/cash-register-open.tsx:159` (`aria-invalid={Boolean(errors.initialAmount)}`) frente a `numeric-input.tsx:105-107`.
- **Escenario:** `Boolean(...)` devuelve `false` (no `undefined`), y el `??` de NumericInput solo usa su propio cálculo cuando recibe `undefined` → mientras el formulario aún no se ha validado, `4500,50` no se marca como inválido en esta página. El comentario de `numeric-input.tsx:56-58` promete que sí.
- **Solución:** `aria-invalid={errors.initialAmount ? true : undefined}`, como en el cierre.

### M-2 — Menor — Un número demasiado grande se convierte en "vacío" y desaparece al salir del campo
- **Ubicación:** `src/components/ui/numeric-input.tsx:73`.
- **Escenario:** pegar `100000000000000000000` → `undefined` → al salir del campo se ve vacío y el mensaje dice "Ingresa el monto". Esto ya pasaba antes de la ola, pero ahora es incoherente con el texto ambiguo, que sí se conserva.
- **Solución:** devolver `NaN` en lugar de `undefined` cuando hay dígitos pero el número no es un entero seguro.

### M-3 — Menor — El aviso "Tu sesión expiró" puede quedarse pegado entre pestañas
- **Ubicación:** `src/store/auth.store.ts:204` (`useAuthStore.setState(stored)`) y `src/api/http.ts:138-142` (`applyAuthSnapshot`): ninguno de los dos reinicia `endReason`.
- **Escenario:** la sesión expira en la pestaña A (`endReason="expired"`). El usuario inicia sesión en la pestaña B → A recibe la sesión nueva, pero conserva `"expired"`. Más tarde cierra sesión a mano en B → A vuelve a /login y muestra "Sesión expirada" aunque el cierre fue voluntario. Dentro de una sola pestaña no se queda pegado: `setSession` y `logout` lo limpian, y está probado.
- **Solución:** al aplicar una sesión con tokens desde otra pestaña, poner `endReason: null`.

### M-4 — Menor — `isSessionExpiredError` no se usa en ninguna parte del código de la app
- **Ubicación:** `src/api/http.ts:46-50`; los usos en `src/` aparecen solo en las pruebas.
- **Escenario:** el comentario dice que sirve "para no mostrar un toast de error", pero cada mutación que falla por expiración sigue mostrando un toast rojo "Tu sesión expiró…" (uno por petición en cola) y además el aviso del login. Al cerrar sesión con el token caducado, `main-nav.tsx:157` y `account.tsx:30` muestran "No se pudo revocar la sesión en el servidor", lo cual confunde (en realidad la sesión ya estaba revocada).
- **Ninguna parte de `src/` depende de `error.response` ni de `isAxiosError` fuera de `http.ts`**, así que el nuevo tipo de error no rompe nada: `getApiErrorMessage` lo trata como un `Error` y muestra su mensaje. La cola de refresh concurrente sigue funcionando: una sola llamada, y todas las peticiones en espera reciben el mismo `SessionExpiredError` (probado en `http.test.ts`).
- **Solución:** filtrar `isSessionExpiredError` en los `onError` o en un `MutationCache.onError` global; en el logout, no mostrar el aviso de "no se pudo revocar" cuando el error es de sesión expirada.

### M-5 — Menor — `?next=` acepta rutas con "\" o tabulador (no es una redirección abierta, pero sí un fallo)
- **Ubicación:** `src/pages/login.tsx:96-100` (código anterior a la ola).
- **Escenario:** `/login?next=%2F%5Cevil.com` → `"/\evil.com"` pasa el filtro (empieza por "/" y no por "//"). El navegador lo interpreta como `http://evil.com/` (comprobado con `new URL`). React Router hace `replaceState`, que **lanza un error de seguridad en lugar de navegar** (comprobado en `react-router@7.18.5`, función `replace2`, que no tiene try/catch). Resultado: no sale del sitio, pero tras un login correcto el usuario se queda en /login con un error. Si alguien cambia a `push` o a `window.location`, pasaría a ser una redirección abierta real.
- **Solución:** validar con `new URL(next, location.origin).origin === location.origin` y rechazar "\" y caracteres de control.

### M-6 — Menor — Aviso de "No se pudieron cargar las categorías" cuando sí hay categorías en caché
- **Ubicación:** `src/pages/products.tsx:1694-1700`.
- **Escenario:** las categorías se cargaron bien y después una recarga en segundo plano falla → `isError=true` con datos → el diálogo de crear producto muestra error y "Reintentar" aunque el selector tiene opciones.
- **Solución:** `isError: isCategoriesError && !categoryData`.

### M-7 — Menor (mantenibilidad) — `formatUnits` duplicado
- **Ubicación:** `src/pages/products.tsx:130` y `src/components/product-values.tsx:6`. Son dos copias idénticas: si se cambia una (p. ej. el formato de miles), la otra se queda atrás.
- **Solución:** exportarla desde `src/lib/product.ts`.

### T-1 — Calidad de pruebas
- `numeric-input.test.tsx`: buena cobertura. Si se revierte el arreglo (volver a quitar todo lo que no sea dígito), fallan las pruebas de `4500,50`, `1.500,000` y la de conservar el texto visible. Falta probar `45.00`, `1.500.00` y números enormes (I-1, M-2).
- **No hay ninguna prueba de página** que escriba un importe con decimales o ambiguo y compruebe que el envío se bloquea con un mensaje concreto. Por eso no se detectó I-3.
- `dialog.test.tsx` solo compara textos de clases CSS: falla si se revierte, pero no prueba el comportamiento (el desplazamiento real). Es aceptable en jsdom; conviene una revisión visual o una prueba E2E.
- `http.test.ts` y `auth.api.test.ts` prueban de verdad la cola concurrente, el motivo `expired`, el 401 tardío y el fallo de red. Los dobles de prueba no ocultan el comportamiento.

---

## Comprobaciones sin hallazgo (1C / 1D)
- **Diálogos:** en todos los `DialogContent` de `products.tsx` (405, 748, 1488, 1958), `category.tsx` (178, 457), `membership-plan.tsx` (193) y `cash-register-history.tsx` (631), el `<form>` es hermano del `DialogFooter` (botón con `form="..."`). El footer queda fijo y solo se desplaza el formulario. Ningún footer está dentro de un `<form>` (ese caso habría causado una barra horizontal por el `-mx-6`).
- **Anillo de foco:** `Input` usa `ring-3` (3 px). El cuerpo desplazable tiene `px-1` (4 px) y los formularios tienen un `div.py-2` interior (8 px), así que el anillo no se recorta. Los elementos de `Select` y `DropdownMenu` usan `ring-inset`.
- **Selector y menús:** `Select`, `DropdownMenu` y `Popover` se muestran en una capa aparte por encima de la página (`Portal`, en `select.tsx:66`, `dropdown-menu.tsx:42` y `popover.tsx:25`), así que no se recortan dentro del cuerpo desplazable.
- **`ref={field.ref}`:** está en todos los `NumericInput` y `SelectTrigger` de productos, apertura y cierre. En `membership-plan.tsx` ya existía.
- **Valor inicial al editar:** `price: plan.price` / `product.price` (número) → se muestra con formato de miles. Ningún uso pasa `value` como texto.
- **Pegar `$ 1.500`** → 1500; **`0`** → 0 (bloqueado por `.min(100)`/`.positive()` donde corresponde; en el cierre se permite 0). **Borrar todo** → `undefined`. **Cursor:** mientras se escribe no se reformatea, solo se quitan los caracteres no válidos, así que el cursor no salta salvo al teclear un carácter no válido.

## Stash `stash@{0}` (sin tocar)
Contiene 4 archivos. Los `ref={field.ref}` ya están en main (en otra posición) y el resto de `products.tsx` es solo formato. **Lo único que no está en main** es `src/pages/cash-register.tsx:71`: cambiar `disabled={isFetching}` por `aria-disabled={isFetching}` en "Reintentar". **No recomiendo aplicarlo tal cual:** sin una protección en `onClick`, el botón se puede volver a pulsar mientras carga, y `refetch()` cancela y relanza la consulta en cada clic. Si se quiere esa mejora (que el foco no se pierda al pulsar), hacerla con TDD: `aria-disabled` + `if (isFetching) return` en `onClick` + una prueba. El stash se puede descartar después.
