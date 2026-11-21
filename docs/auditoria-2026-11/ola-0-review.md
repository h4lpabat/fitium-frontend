# Auditoría final Ola 0 (frontend) — `git diff 29cb764..main`

Fecha: 2026-11-21. Revisor: code-reviewer (solo lectura).

## Verificación ejecutada

| Comando | Resultado |
|---|---|
| `pnpm test` | 6 archivos, 22 pruebas, todas en verde |
| `pnpm exec tsc -b` | Solo los 2 errores ya conocidos (`isCreateOpen`, `restoreCreateFocus` en `membership-plan.tsx:664/694`) |
| `pnpm lint` | Solo 2 avisos, los mismos de arriba |

No se ejecutó: la app en navegador, ni pruebas contra el backend real. Las comprobaciones de foco real (navegador) se razonaron leyendo el código; jsdom no las reproduce fielmente.

## Veredicto: **APROBAR CON CAMBIOS (menores)**

Los cuatro arreglos hacen lo que prometen y las pruebas fallarían si se revierten. No hay hallazgos críticos. Hay un hallazgo Importante (huecos en las pruebas del cierre de caja) y varios Menores.

---

## 0A — Precio al editar plan (`src/pages/membership-plan.tsx`)

Verificado:
- Se puede guardar un precio editado: `Controller` + `NumericInput` entregan `number | undefined`; `editPlan(id, name, price)` recibe un número (`src/api/membership-plan.api.ts:32-46`). Antes `register("price")` sobre `type="number"` sin `valueAsNumber` entregaba texto y zod lo rechazaba siempre.
- `NumericInput` acepta `value: number | null | undefined` y en React 19 `ref` llega como prop normal, se reparte con `...props` hasta `<input>` (`src/components/ui/numeric-input.tsx:42-55`, `src/components/ui/input.tsx`). `shouldFocusError` funciona.
- Mensaje de error: vacío → `undefined` → "Ingresa el precio." (`membership-plan.tsx:95-103`). Correcto.
- `aria-describedby` ahora depende de `errors.price` (antes de `errors.name`). Correcto.
- `autoFocus` queda solo en el nombre (`membership-plan.tsx:220`). Correcto.
- Pruebas: "guarda un precio nuevo" y "muestra 50.000" fallan con el código antiguo (`git show 29cb764:src/pages/membership-plan.tsx`: texto en lugar de número; `type=number` mostraría "50000"). Válidas.

Hallazgos:

1. **Menor — pegar precio con decimales lo multiplica por 100.** `src/components/ui/numeric-input.tsx:30` elimina todo lo que no sea dígito. Pegar "45000,50" → 4.500.050 (lo rechaza el backend por `MAX_PRICE = 1_500_000`), pero "4500,50" → 450.050 pasa ambas validaciones y se guarda un precio 100 veces mayor. "45.000" → 45.000 (correcto). Es comportamiento pre-existente del componente compartido (productos ya lo usa), pero 0A lo expone ahora en el precio del plan. El usuario ve el número formateado al salir del campo, lo que mitiga. Solución: en `parseNumericValue`, si el texto termina en `[.,]\d{1,2}$` tratarlo como decimales (devolver `undefined` o el entero redondeado y mostrar error), con prueba.
2. **Menor — sin límites de precio en el cliente.** `membership-plan.tsx:95-105` no aplica `min(3000)`/`max(1_500_000)` del dominio (`backend-fitium/src/domain/entities/membership-plan.entity.ts:29-32`). Un precio 1.000 llega al servidor y vuelve como error genérico. Solución: añadir `.min(3000).max(1_500_000)` con mensajes, más prueba.
3. **Menor (pre-existente, textos)** — `membership-plan.tsx:158` toast "El nombre se cambió a …" aunque solo cambie el precio; `:283` fallback "Revisa el nombre e inténtalo" no menciona el precio; descripción del diálogo "Cambia el nombre…" (`:190`). Confunde al usuario que edita el precio. Solución: textos neutrales ("Los cambios de … se guardaron").

## 0B — Login sin credenciales (`src/pages/login.tsx:73-76`)

Verificado: `defaultValues` vacíos; la prueba falla con el código antiguo. Sin credenciales restantes en `src/` (fuera de pruebas).

4. **Menor (operativo, no de código)** — la contraseña de prueba que se quitó sigue en el historial git (commits ≤ `29cb764`) y en `docs/auditoria-2026-11/audit-a11y.md` / `audit-ux.md`. Si esa cuenta existe en algún entorno desplegado, hay que cambiarle la contraseña o desactivarla. Quitarla del código no la invalida.

## 0C — Cierre de caja (`src/pages/cash-register-close.tsx`)

Verificado:
- Siempre se confirma (`:206-208`), cuadre o no; tres textos según diferencia/sin esperado.
- Sin doble envío: guarda `mutation.isPending` en `confirmClose` (`:212`) y botón `disabled` (`:699`).
- Cancelar/Esc bloqueados en curso: `handleConfirmOpenChange` (`:220-226`) + `onEscapeKeyDown` (`:649-653`) + `disabled` en Cancelar.
- **No se queda bloqueado si falla:** `onError` cierra el diálogo (`:152`) y el formulario sigue disponible para reintentar. Si el componente se desmonta, el diálogo se desmonta con él; los callbacks de React Query siguen corriendo y `setState` sobre componente desmontado es inocuo en React 19.
- `isAlreadyClosed = status === "CLOSED" || closedAt` (`:228-229`) coherente con el backend (`details-cash-register.output.ts`: `status`, `closedAt: Date | null`; enum `OPEN|CLOSED`).
- Orden de ramas: `mutation.isSuccess` va antes de `isAlreadyClosed`, así que tras cerrar y re-consultar (la caja ya viene CLOSED) se sigue viendo "Caja cerrada" y no "ya está cerrada". `isAlreadyClosed` antes de `initialAmount === null`: correcto.
- Pruebas de "siempre confirma" y "ya cerrada" fallan con el código antiguo (antes cuadre exacto cerraba sin diálogo; no existía la rama de cerrada).

Hallazgos:

5. **Importante — las pruebas no cubren dos comportamientos clave del arreglo.** `src/pages/cash-register-close.test.tsx`:
   - No hay prueba del camino de error: que tras un fallo el diálogo se cierre, aparezca el error y se pueda reintentar (un segundo `closeCashRegister`). Si alguien quita `setIsConfirmOpen(false)` de `onError` (`:152`), el diálogo quedaría abierto pero desbloqueado (no catastrófico), y si además cambiara el guard, nada lo detectaría.
   - El orden `isSuccess` antes de `isAlreadyClosed` no está protegido: en "muestra la confirmación de éxito" `getByIdMock` devuelve siempre OPEN, así que si se invierte el orden la prueba sigue en verde, pero en producción la re-consulta devuelve CLOSED y el cajero vería "Esta caja ya está cerrada" en vez del resumen del cierre.
   Solución: añadir (a) prueba con `closeMock.mockRejectedValueOnce(...)` que verifique diálogo cerrado + segundo intento posible; (b) prueba de éxito donde `getByIdMock` devuelva `status: "CLOSED"` en la segunda llamada y se espere el encabezado "Caja cerrada".
6. **Menor — si la petición de cierre nunca responde, el diálogo queda bloqueado sin salida.** `src/api/http.ts:68-71` crea axios sin `timeout`. Con el nuevo bloqueo de Cancelar/Esc, una petición colgada deja la pantalla inmovilizada (solo sale con atrás/recargar). Antes el diálogo se cerraba al instante. Solución: `timeout` razonable (p. ej. 30 s) en el cliente HTTP; el `onError` existente ya cierra el diálogo.
7. **Menor — tras un error de cierre no se re-consulta la caja.** `onError` (`:151-159`) no invalida `["cash-registers","detail",id]`. Escenario: otro usuario cerró la caja → el backend responde conflicto → se muestra toast pero el formulario sigue ahí y el cajero puede reintentar indefinidamente. Solución: `invalidateQueries` del detalle en `onError`, así aparece "Esta caja ya está cerrada".
8. **Menor (pre-existente) — `isError` va antes que `mutation.isSuccess`** (`:263` vs `:300`). Si la re-consulta tras cerrar falla (red), React Query v5 marca `isError` aunque haya datos y el cajero ve "No pudimos consultar la caja" en lugar de la confirmación de cierre, pudiendo creer que no se cerró. Solución: evaluar `mutation.isSuccess` antes de `isError`.
9. **Menor (accesibilidad) — foco.** (a) Al pulsar Confirmar, el botón enfocado pasa a `disabled` (`:699`) y Cancelar también: en navegador el foco cae al `body` mientras el diálogo sigue abierto; un lector de pantalla pierde el contexto. Alternativa: `aria-disabled` + guard en el handler, manteniendo el foco. (b) En éxito, `onCloseAutoFocus` (`:654-657`) enfoca `submitButtonRef`, que ya no existe (la vista de éxito reemplaza el formulario) → foco al `body`. Solución: enfocar el encabezado de éxito o su acción principal.

## 0D — Editar producto sin stock (`src/pages/products.tsx`, `src/types/product.type.ts`)

Verificado:
- `productEditSchema = productFormSchema.omit({ stock: true })` (`products.tsx:154`); zod 4 por defecto elimina claves desconocidas y `zodResolver` entrega los valores parseados, así que aunque el formulario tuviera `stock` no se enviaría. `reset` ya no incluye stock (`:629-635`). `updateProduct` envía `input` tal cual (`src/api/product.api.ts:27-38`); `UpdateProductInput` ya no tiene `stock`, por lo que TypeScript impide reintroducirlo.
- Crear sigue enviando stock: `createProduct(values)` con `productCreateSchema` (`products.tsx:305`) y prueba "sigue enviando el stock inicial".
- El resto del diálogo (nombre, categoría, precio, `Controller`, `useWatch` de precio) sigue igual; `tsc` y pruebas en verde.
- La prueba "no envía stock" falla con el código antiguo (enviaba `stock: product.stock`).

Hallazgos:

10. **Menor — el stock mostrado en el diálogo puede estar desactualizado.** `products.tsx:848` muestra `product.stock` del listado en el momento de abrir. Sin impacto en datos (ya no se envía), solo informativo. No requiere cambio salvo que se quiera refrescar.

No se encontraron problemas de seguridad ni de rendimiento en los cambios.

## Calidad de las pruebas (resumen)

- Los mocks sustituyen solo la capa API (`vi.mock` de `@/api/...`); el formulario, zod, RHF, Radix y React Query son reales. No ocultan el comportamiento probado.
- Todas las pruebas nuevas fallarían con el código anterior a `29cb764` (verificado leyendo `git show 29cb764:<ruta>`), excepto los huecos del punto 5.
