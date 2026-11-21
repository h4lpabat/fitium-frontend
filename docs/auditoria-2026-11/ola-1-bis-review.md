# Auditoría final — Ola 1-bis frontend (878b4d3..main)

Alcance: merges `19d2ad9` (Y: http/auth/login) y `1d39f00` (X: importes). Solo lectura.

## Verificación ejecutada
- `pnpm test`: 16 archivos, **153/153 en verde**.
- `pnpm exec tsc -b`: solo los 2 errores preexistentes conocidos (`membership-plan.tsx:662`, `:692`, variables sin usar).
- `pnpm lint` (oxlint): solo 2 avisos, los mismos dos de arriba.
- Parser de `numeric-input.tsx` reproducido en Node con casos borde (resultados abajo).
- No ejecutado: navegador real (formato `Intl es-CO` comprobado en Node, no en Chrome/Safari), backend real.

## Veredicto
**Aprobable.** Los hallazgos I-1, I-2, I-3, M-1, M-2, M-3, M-5, M-6 y M-7 de la ola 1 están corregidos y probados. No hay hallazgos críticos ni importantes nuevos. Quedan 4 menores; el M-A es una regresión pequeña provocada por el arreglo de M-3.

## Comprobaciones sin hallazgo
- **Valores COP legítimos** (parser reproducido): `"1.000"`→1000, `"100"`→100, `"0"`→0, `"999"`→999, `"12.345.678"`→12345678, `" 1 500 "`→1500, `"$ 1.500"`→1500, `"1.500\n"` (pegado con salto de línea)→1500, `"1 500 000"`→1500000, `"1,500"`→1500 (miles). Ninguno se rechaza.
- **Edición (producto/plan):** `Intl es-CO` muestra 1500→`"1.500"`, 45000→`"45.000"`, 99999999→`"99.999.999"`; al enfocar, ese texto se vuelve a leer como el mismo entero (no NaN). Los diálogos hacen `reset` al cerrar (`products.tsx:420,764,1504`, `membership-plan.tsx:185`), así que no queda un NaN "huérfano" con el campo vacío al reabrir.
- **Mensajes zod:** `undefined/null` → "Ingresa…", NaN → "Escribe… sin centavos" en las 4 páginas y en todos los campos de `products.tsx` (`wholeNumber`). Las vistas previas de stock filtran NaN (`Number.isFinite`).
- **M-1:** `cash-register-open.tsx:159` ahora pasa `undefined` cuando no hay error, el `??` de NumericInput funciona.
- **M-6:** `products.tsx:1719-1720`: error solo si no hay datos en caché; la carga muestra spinner solo en ese caso.
- **M-7:** `formatUnits` en `lib/product.ts`, sin copias.
- **`invalidateQueries()` global tras timeout (`main.tsx:14-16`):** solo se dispara en escrituras (POST/PUT/PATCH/DELETE) sin respuesta y con código de timeout; las lecturas que expiran no disparan nada, así que no hay bucle. Solo recarga las consultas activas (comportamiento por defecto). Coste: una recarga de la pantalla actual por cada escritura que expira; aceptable.
- **`getSafeRedirectPath` (`login.tsx:69-85`):** `"/cajas?x=1"`, `"/cerrar/abc"`, `"/a#b"`, `"/%2F%2Fevil"` pasan como rutas internas; `"/\evil.com"`, `"//x"`, `"https://…"`, `"javascript:"`, tabuladores y controles vuelven a `/`. Correcto. (El `try/new URL` es redundante tras los filtros previos, pero no hace daño.)
- **Pruebas que pasarían con el código viejo:** `numeric-input` (`45.00`, `1.500.00`, enormes), `http.test` (mensaje incierto), `main.test` (invalidación) y las de mensajes por página fallan con el código anterior. Pasarían igual: `main.test` "lectura no invalida", `login.test` `/cajas`, `//evil.com`, `https://`, `javascript:`, `cajas`, y `auth.store` "evento atrasado". Son controles de regresión que acompañan a pruebas que sí fallan; aceptable.

## Hallazgos

### M-A — Menor — El aviso "Tu sesión expiró" desaparece por el "eco" de otra pestaña (regresión del arreglo de M-3)
- **Ubicación:** `src/store/auth.store.ts:198-203` (rama `sameAuthSnapshot` que ahora pone `endReason: null`). Fijado por la prueba `auth.store.test.ts` "un cierre manual en otra pestaña cuando aquí ya no había sesión limpia el motivo".
- **Escenario:** dos pestañas abiertas cuando caduca la sesión. La pestaña A intenta refrescar, el servidor lo rechaza → `clearSession("expired")` → A muestra "Tu sesión expiró". La pestaña B tenía una petición en vuelo (o en cola tras el lock de refresco) → recibe 401 → `getLatestAuthSnapshot()` ya no tiene refresh token → `clearSessionKeepingReason()` (`http.ts:229-231, 262-264, 323-325`) → como B tiene `endReason=null`, llama `clearSession(null)` y escribe en localStorage con un `sessionUpdatedAt` más nuevo → A recibe el evento: mismo estado (todo vacío), más nuevo → `endReason: null` → el aviso de A desaparece a los pocos milisegundos. Antes del cambio esa rama solo actualizaba la marca de tiempo y el aviso se conservaba. Con almacenamiento compartido, "otra pestaña cierra sesión cuando aquí ya no había sesión" casi solo ocurre por este eco, no por un cierre voluntario.
- **Solución:** en la rama de estado idéntico, conservar `endReason` (volver a solo `sessionUpdatedAt`). El escenario de M-3 (login en B y luego logout en B) ya queda cubierto por la otra rama (`:207`), porque el login en B cambia los tokens. Ajustar la prueba citada (TDD: primero una prueba "eco de cierre vacío desde otra pestaña conserva 'expired'").

### M-B — Menor — Un timeout en el inicio de sesión muestra "no sabemos si se guardó. Revisa los datos"
- **Ubicación:** `src/api/http.ts:77-83, 123-125`; lo usa `src/api/auth.api.ts:65` (`getLoginErrorMessage`) y `login.tsx:127, 267`.
- **Escenario:** el POST `/auth/login` expira a los 15 s → es "escritura" (POST) → el login muestra "El servidor tardó demasiado en responder y no sabemos si se guardó…". Para un inicio de sesión ese texto confunde (no hay nada que guardar). Además invalida todas las consultas (inocuo en /login). Igual con POST `/auth/logout`.
- **Solución:** excluir los endpoints de autenticación (`isPublicAuthEndpoint(error.config?.url)` y `/auth/logout`) de `isUncertainWriteError`, o que `getLoginErrorMessage` trate el timeout con el mensaje genérico. Prueba: login con ECONNABORTED → mensaje de "tardó demasiado… inténtalo de nuevo".

### M-C — Menor — Un corte de red después de enviar una escritura sigue invitando a reintentar (I-2 cubierto solo para timeouts)
- **Ubicación:** `src/api/http.ts:77-83` (solo `ECONNABORTED/ETIMEDOUT`) y `:133-135`.
- **Escenario:** entrada de inventario +50; el servidor la guarda pero la conexión se cae antes de recibir la respuesta (Wi-Fi, proxy) → axios da `ERR_NETWORK` → "No hay conexión con el servidor. Revisa la red e inténtalo de nuevo." → el usuario reintenta → +50 duplicado, y la lista no se refresca. Menos frecuente que el timeout, y el cliente no puede distinguirlo de "no llegó a enviarse".
- **Solución:** tratar también `ERR_NETWORK` en escrituras como incierto (mensaje + invalidación), aceptando que a veces sobreavise. La solución de fondo sigue siendo la clave de idempotencia en `/inventory-movements/*` (backend).

### M-D — Menor — Textos con separador final o con cero inicial se aceptan como enteros
- **Ubicación:** `src/components/ui/numeric-input.tsx:62` (quita separadores finales) y `:46` (`THOUSANDS_PATTERN` admite grupo inicial `0`).
- **Escenario (verificado):** `"45."`→45, `"45.."`→45, `"4500,"`→4500, `"1.500."`→1500 al enviar (el comentario dice que es un estado intermedio al teclear, pero también se envía así); `"0.500"`→500, `"000.000"`→0. Ejemplo: en el cierre de caja (mínimo 0) alguien escribe `45.` y pulsa Enter queriendo 45.000 → se registra 45 sin error (la vista previa y la confirmación sí muestran la cifra, lo que mitiga). `"-500"`→500 (signo descartado) es preexistente.
- **Solución:** mientras el campo está enfocado se puede seguir mostrando el borrador, pero entregar `NaN` si el texto termina en separador (o si la parte entera de un número con miles empieza por `0`); el esquema lo marca hasta que el usuario complete `45.000`. Pruebas: `"45."`, `"0.500"` → NaN.

## Calidad de pruebas
- Faltan casos de `?next=` con query y hash (`"/cajas?x=1#a"`) que confirmen que no se bloquean (hoy funcionan; sin prueba).
- No hay prueba del eco de cierre entre pestañas (M-A); la prueba existente fija el comportamiento contrario.
