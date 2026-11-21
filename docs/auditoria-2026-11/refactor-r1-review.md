# Auditoría final — Refactor R1 (piezas compartidas)

Alcance: `git diff bdf457c..main -- src` (R1A, R1B, R1C, R1D). Solo lectura. Fecha: 2026-11-21.

## Verificación ejecutada

| Comando | Resultado |
|---|---|
| `pnpm test` | 40 archivos, 347 pruebas, todo en verde |
| `pnpm exec tsc -b` | solo los 2 errores conocidos de `membership-plan.tsx` (682, 712) |
| `pnpm lint` | solo 2 avisos, los mismos de `membership-plan.tsx` |

No se ejecutó: ninguna prueba en navegador real ni con lector de pantalla real. Lo que se dice sobre anuncios de NVDA/JAWS sale del comportamiento documentado de las regiones vivas, no de una prueba. Los casos borde de `matchesSearch` se comprobaron con una copia de la función en Node (salidas abajo). Los de RHF y `toISOString` se razonaron leyendo el código, porque las sondas de vitest fuera del repo chocan con `server.fs.allow`.

## Veredicto

**Aprobado con cambios menores antes de migrar páginas.** No hay hallazgos críticos. Las claves de consulta coinciden con las de hoy. `getPageItems` y `parseApiDate` son copias exactas de lo que reemplazan. Los `*-values.tsx` no cambian nada visible: las mismas clases, y `data-variant` pasa de `outline` a `muted`, pero ningún selector ni prueba depende de ese valor. Pulsar Enter con `SubmitButton` en `pending` no envía el formulario, como dice la especificación HTML, y la prueba lo cubre. `PasswordField` funciona con `register` y con su `ref`. Hay 2 hallazgos Importantes que conviene resolver o anotar antes de las olas R2–R4.

## Hallazgos

### Importante

**I1. Alert `role="status"`: el aviso "Sesión expirada" del login probablemente ya no se anuncia.**
- `src/components/ui/alert.tsx:36`, usado en `src/pages/login.tsx:174` (también `change-user-password.tsx:212` y `cash-register-close.tsx:582`).
- Escenario: la sesión expira, la app redirige a `/login` y el `Alert variant="info"` se monta ya con su contenido. Un `role="alert"` insertado se anuncia. Una región `role="status"` que se inserta con el texto ya dentro, en general **no** se anuncia, porque las regiones vivas solo anuncian cambios que ocurren después de existir. El usuario de lector de pantalla llega al login sin saber por qué. Lo mismo pasa con el éxito de cambiar contraseña, que agrava el pendiente nº 5, y con "Monto esperado no disponible", que es solo informativo.
- Solución: en las páginas, `role="alert"` explícito en "Sesión expirada", que es un aviso que interrumpe el flujo. Para los demás, una región viva que siempre esté montada y cuyo texto cambie, o mover el foco. Hay que añadirlo a `pendientes-migracion.md`. El valor por defecto de `Alert` está bien así, pero su JSDoc debería avisar de este matiz.

**I2. Después de un envío fallido, el error del campo vuelve a aparecer en los pasos intermedios ("45." camino de "45.000") y `FieldError role="alert"` lo anuncia mientras se escribe.**
- `src/components/form/numeric-field.tsx:100`, junto con `form-field.tsx:127`. Las páginas usan `mode:"onBlur", reValidateMode:"onChange"` (p. ej. `cash-register-open.tsx:71-72`).
- Escenario: se envía vacío y aparece "Ingresa el monto". El usuario escribe "4" (válido, el error desaparece), "45" y luego "45.". Al revalidar con cada cambio, el valor es NaN, aparece "Usa pesos enteros, sin centavos.", el `role="alert"` lo anuncia y se ve un parpadeo. Desaparece al llegar a "45.000". Es justo lo que `NumericInput.isCorrecting` evita a su nivel, pero `FormField` lo pisa con `aria-invalid` y el mensaje del formulario. El fallo ya existía en las páginas, pero `NumericField` es el sitio único donde arreglarlo antes de migrar todos los campos de dinero.
- Solución, a elegir:
  - (a) `NumericField` no muestra ni anuncia `fieldState.error` mientras el campo tiene el foco y el texto termina en separador. Hace falta que `NumericInput` exponga si el texto está "en curso".
  - (b) Documentar y exigir `reValidateMode:"onBlur"` en formularios con `NumericField`.
- Se necesita una prueba con TDD: después del envío, teclear "45.000" no debe producir ningún `role="alert"` intermedio.

### Menor

**M1. Búsqueda de importes: "12000" y "$12.000" no encuentran "$ 12.000", y "000" encuentra todas las filas con miles.**
- `src/lib/table/search-filter.ts:4-11,16-27`. Comprobado en Node con un texto que tiene NBSP, como el de `formatCurrency`: `"12000"`→false, `"$12.000"`→false, `"2.000"`→false, `"000"`→true, `"12.000"`→true, `"$ 12.000"`→true, `"5"` encuentra `"5.000"`.
- No es una regresión: con el `includes` anterior también fallaban `"12000"` y `"$12.000"`. Pero es la pieza nueva y común a todas las tablas.
- Solución: en `normalizeSearchText`, quitar `.` y `,` entre dígitos (`/(\d)[.,](?=\d)/g → "$1"`) y separar `$` de los dígitos en ambos lados. Con eso `"12000"`, `"12.000"` y `"$12.000"` encuentran el importe, y `"000"` deja de encontrar todo. Añadir a la prueba un texto con NBSP real (`formatCurrency(12000)`), porque hoy la prueba usa espacio normal.

**M2. Las fechas cortas ("21/11") no encuentran nada.** `src/lib/cash-register.ts:34-56`: el texto de búsqueda usa el formato largo ("21 de noviembre de 2026 a las 10:30"). La prueba `search-filter.test.ts` ("encuentra fechas…") usa "21/11/2026", un formato que la app nunca genera. Ya pasaba antes. Solución: añadir `dd/mm/aaaa` al extractor de caja al migrar, y que la prueba use la salida real de `formatDate`.

**M3. Cambio de comportamiento que conviene comunicar: la búsqueda pasa de "contiene" a "empieza por palabra".** "tequ" ya no encuentra "Mantequera", ni "5" encuentra "15 unidades". Es intencional (para que "activo" no encuentre "inactivo"), pero las páginas cambiarán al migrar. Además, `ñ` equivale a `n` ("ano" encuentra "año"), lo que es aceptable.

**M4. `DateTimeStack` revienta con una fecha inválida.** `src/components/values/date-time-stack.tsx:14`: `new Date("x").toISOString()` lanza `RangeError`, que desmonta la tabla entera. Hoy es seguro porque las fechas pasan por `parseApiDate`, pero el tipo `Date` no lo garantiza. Solución: si `Number.isNaN(date.getTime())`, mostrar "—" y prueba con TDD.

**M5. Un error de RHF sin mensaje no marca el campo.** `src/components/form/numeric-field.tsx:100` y `form-field.tsx` (`hasError = Boolean(error)`): `rules={{ required: true }}` produce un error con `message: ""`, sin `aria-invalid` ni mensaje, y el envío se bloquea en silencio. Solución: pasar `fieldState.invalid` (o un `invalid` aparte) a `FormField`, o documentar que `rules` siempre debe llevar mensaje.

**M6. `help={cond && "texto"}` deja una referencia vacía.** `src/components/form/form-field.tsx:72,121`: `help != null` es verdadero para `false` o `""`, así que se renderiza un `<p id="x-help">` vacío referenciado en `aria-describedby`. Solución: tratar `false` y `""` como ausentes, igual que ya hace `hasPreview`.

**M7. `SubmitButton` en `pending` no se ve deshabilitado.** `src/components/form/submit-button.tsx:40`: las páginas actuales ponen `pointer-events-none opacity-50` (`category.tsx:557`, `cash-register-open.tsx:257`), pero `SubmitButton` no, y `Button` no tiene estilo para `aria-disabled`. Al migrar, el botón dejará de atenuarse. Además, el JSDoc no dice que `pending` debe ser `mutation.isPending || isSubmitting`. Si solo se pasa `isPending`, un doble clic durante la validación asíncrona del resolver envía dos veces. Solución: añadir `aria-disabled:opacity-50 aria-disabled:cursor-not-allowed` y documentar el `pending` compuesto.

**M8. `IconTile` no sirve tal cual para las celdas de tabla.** `src/components/icon-tile.tsx:16,20`: es fijo de `size-10 rounded-2xl` con icono `size-5`, mientras las 3 columnas (`category/membership-plan/product.columns.tsx`) usan `size-9 rounded-xl` con icono `size-4`, y `className` no llega al icono. Migrar obligaría a usar `[&_svg]:size-4` u otro adaptador. Solución: añadir `size?: "sm" | "md"`. Además, `stat-card.tsx`, `quick-link-card.tsx`, `ui/empty.tsx` y `account.tsx:95` siguen duplicando la clase.

**M9. Código muerto o duplicado nuevo.**
- `src/lib/table/pagination.ts:53`: el alias `getPaginationRange` no se usa en ningún sitio, así que hay dos nombres para lo mismo. Conviene borrarlo.
- `src/api/query-keys.ts`: las claves están escritas otra vez en lugar de importar `PRODUCTS_QUERY_KEY`, `INVENTORY_MOVEMENTS_QUERY_KEY` y `*_CASH_REGISTER*_QUERY_KEY`. Hasta borrar las constantes hay dos fuentes de verdad, y la prueba solo detecta que difieren mientras ambas existan. Solución: que `queryKeys` reexporte las constantes, o borrarlas en la ola que migre esas páginas.
- `parseCashRegisterDate` y `parseInventoryMovementDate` quedan como envoltorios de una línea, aceptables hasta migrar.
- `src/pages/ui-kit.tsx:188,727` aún usan el override `border-transparent bg-muted…` en lugar de `variant="muted"`.

**M10. Detalles de la API de formularios.**
- `FormField` no pasa `announce` a `FieldError`, así que un resumen de errores con `role="alert"` duplicaría los anuncios sin forma de evitarlo (`form-field.tsx:127`).
- `NumericField` no acepta `trailing` ni `labelClassName`, que `FormField` sí tiene.
- `PasswordField:87` deshabilita de verdad el botón de mostrar contraseña mientras el campo es `readOnly`: si ese botón tenía el foco, el foco cae al `<body>`, el mismo problema que `SubmitButton` evita.
- `PasswordField:98`: si se envía con la contraseña visible, el campo es `type="text"` y algunos navegadores guardan el valor en el historial de autocompletado. Solución: volver a ocultarla al enviar, que es responsabilidad de la página, o documentarlo.

**M11. `parseApiDate` con fechas sin hora o sin zona.** `src/lib/date.ts:8-16`: `"2026-11-21"` se interpreta como medianoche UTC y en Colombia se muestra como el 20 de noviembre a las 19:00. Además, `"1"` es válido en V8 (2001-01-01). Es igual que antes y la API hoy envía ISO con zona, pero hay que anotarlo en el JSDoc antes de usarla con campos de solo fecha.

**M12. Rendimiento (bajo).** `createGlobalFilterFn` normaliza (NFD) la consulta y el texto de la fila en cada llamada. TanStack llama al filtro global una vez por columna filtrable y por fila, así que con 1000 filas × 6 columnas son unas 6000 normalizaciones por tecla. Hoy no se nota. Si crece: normalizar la consulta una sola vez (`resolveFilterValue`) y guardar en memoria el texto normalizado de cada fila.

## Puntos revisados sin hallazgo

- `getPageItems`: con 0 páginas devuelve `[]`, con 1 devuelve `[1]`. Una página fuera de rango (0 o 15 de 10) da listas válidas y no lanza nada. Es idéntica a las 5 copias de las páginas.
- `queryKeys`: idénticas a todas las claves que usan hoy `category`, `membership-plan`, `products`, `inventory-movements`, `cash-register-*` (comprobado con grep).
- `NumericInput.isCorrecting`: un valor inválido sí queda marcado al enviar, porque `aria-invalid` del formulario manda (`numeric-input.tsx:110`). Al salir del campo también se marca. Con `rules` o zod, NaN no llega a `onValid`. Sin `rules` llegaría: `NumericField` debería usarse siempre con validación (ya lo cubre M5).
- `SubmitButton`: con `pending`, ni el clic ni Enter envían. Un `form.submit()` hecho por código no se bloquea, lo cual es esperable.
- Ids y `aria-describedby`: el orden es error, ayuda, vista previa y extras. Los ids siguen la convención `-error/-help/-preview`.
- Triple anuncio: `FieldError` (errores del cliente) y `FormErrorAlert` (error del servidor) no coinciden salvo que la página haga `setError` de un campo con el error del servidor. Lo de toast + Alert ya está en el pendiente nº 4.
- `*-values.tsx`: mismas clases. `CashRegisterDifference` ahora muestra "—" con NaN en lugar de "NaN", lo que es una mejora.
- `CardTitle as`, la opacidad del calendario y el role explícito de `Alert`: correctos y con prueba.

## Calidad de las pruebas

- Fallarían al revertir: `search-filter` ("activo" frente a "inactivo"), `numeric-input` (pasos intermedios e `isCorrecting`), `submit-button` (Enter con `pending`), `primitives-a11y` (role por variante, `CardTitle`, calendario), `button` (ember), `form/*`.
- No fallan al revertir, por diseño: `values-characterization.test.tsx` y `date.test.ts` ("se comportan igual"), porque son de caracterización.
- Huecos: NBSP real en los importes (M1), formato real de fecha (M2), revalidación después del envío en `NumericField` (I2), fecha inválida en `DateTimeStack` (M4).
- `cash-register-open.test.tsx` se ajustó (añade `user.tab()`) para reflejar el cambio intencional de que la marca aparece al salir del campo. Es correcto.

## Para añadir a `pendientes-migracion.md`

1. I1: `role="alert"` explícito en "Sesión expirada" (`login.tsx:174`) y revisar `change-user-password.tsx:212` y `cash-register-close.tsx:582`.
2. I2: decidir entre (a) y (b) para los campos numéricos tras el envío.
3. M7: `pending={mutation.isPending || isSubmitting}` en todos los `SubmitButton`.
4. M2: añadir `dd/mm/aaaa` al extractor de caja.
