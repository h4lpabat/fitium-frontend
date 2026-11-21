# Auditoría final — Ola 2 (2A, 2B, 2C)

Rango revisado: `git diff dde873a..main` (merges `fa04026` 2B, `f002b3f` 2A, `a84feb2` 2C). Solo lectura.

## Verificación ejecutada

| Comando | Resultado |
|---|---|
| `pnpm test` | 24 archivos, 202 pruebas, todas en verde |
| `pnpm exec tsc -b` | 2 errores TS6133 en `src/pages/membership-plan.tsx:688,718` (preexistentes y conocidos, decisión del usuario) |
| `pnpm lint` | 2 avisos, los mismos de arriba |

No se ejecutó: la app en un navegador real, el backend ni lectores de pantalla. Las conclusiones de foco y anuncios salen de leer el código (React 19, Radix, query-core 5.105.3 en `node_modules`).

Contrato del backend comprobado en `../backend-fitium`: existen `GET /categories/:id` (devuelve `status`) y `GET /products/:id` (devuelve `isActive`, `ProductMapper.toResponseDTO`). Los dos responden 404 si el elemento no existe. No hay `GET /membership-plans/:id`. `findAll` de planes no tiene paginación. Las formas coinciden con lo que lee el frontend.

## Veredicto

**Aprobado con cambios recomendados.** No hay hallazgos críticos. La lógica principal de 2A es correcta en los 3 sitios: `seenStatus` sale de una copia tomada al abrir el diálogo (`setSelectedCategory`/`setSelectedPlan`/`setProductToToggle`), no de la lista en vivo, y el campo que se compara coincide con el backend. Hay 1 hallazgo importante (pérdida de foco provocada por el nuevo `disabled`) y varios menores.

---

## Hallazgos

### I-1 (Importante, accesibilidad/regresión): el botón de estado se desactiva de verdad con `disabled` mientras la lista se recarga, y así el foco se pierde al cerrar el diálogo
- **Ubicación:** `src/columns/category-actions-cell.tsx:43`, `src/columns/membership-plan-actions-cell.tsx:39` (las páginas pasan `isStatusChangeDisabled={isFetching}`: `src/pages/category.tsx:889`, `src/pages/membership-plan.tsx:776`). La restauración del foco está en `src/pages/category.tsx:826-829` (`actionTriggerRef.current?.focus()`), y lo mismo en planes.
- **Escenario:** un usuario de teclado confirma «Desactivar». En todos los desenlaces (`toggled`, `already-in-target`, `not-found`) `onSuccess` llama a `invalidateQueries`, la lista se recarga, `isFetching=true` y el botón que abrió el diálogo recibe el atributo `disabled`. Luego el diálogo se cierra y, en `onCloseAutoFocus`, `restoreActionFocus` llama a `.focus()` sobre un botón deshabilitado, lo que no hace nada. El foco cae en `<body>` cada vez que la recarga dura más que la animación de cierre (lo normal fuera de localhost). En planes es aún más probable, porque la pre-lectura con `fetchQuery(["plans"])` también pone `isFetching` mientras el diálogo sigue abierto. Pasa lo mismo sin diálogo: si el foco está en ese botón cuando la pestaña vuelve a primer plano (`refetchOnWindowFocus`), el botón se deshabilita y el navegador le quita el foco.
- **Por qué importa:** la ola 1 se dedicó precisamente a devolver el foco al disparador. Esto lo deshace en el flujo más común. Productos no se ve afectado porque solo se deshabilita el `DropdownMenuItem` y el disparador del menú sigue enfocable.
- **Bloqueo:** no es indefinido. Las listas usan `retry: false` y axios tiene un `timeout` de 15 s, así que en el peor caso el botón queda deshabilitado unos 15 s. Solo molesta.
- **Solución:** quitar el deshabilitado por `isFetching`. Es redundante, porque la pre-lectura de `useSafeStatusToggle` ya es la protección real contra datos viejos. Si se quiere conservar alguna señal visual, usar `aria-disabled` y no hacer nada en el clic (el patrón de `RetryButton`), nunca el atributo `disabled`. Añadir una prueba: tras confirmar, `document.activeElement` es el botón de la fila.
- **Pruebas:** `category.test.tsx:81`, `membership-plan-status.test.tsx` («mientras la lista se recarga… deshabilitada») y `products-status.test.tsx:112` fijan justo este comportamiento. Habría que cambiarlas a `aria-disabled` o eliminarlas.

### M-1 (Menor): en planes, si la pre-lectura falla, la tabla entera se sustituye por la pantalla de error
- **Ubicación:** `src/pages/membership-plan.tsx:330-336` (`queryClient.fetchQuery({ queryKey: ["plans"], … })`) junto con el orden de render `isPending → isError → tabla` (`:739-777`).
- **Escenario:** el diálogo está abierto, se pulsa «Desactivar» y la red falla o se agota el tiempo en `GET /membership-plans`. `fetchQuery` escribe el error en la misma consulta que observa la lista, `isError=true`, y `MembershipPlanList` pinta `ErrorState` en lugar de la tabla, aunque la caché siga teniendo datos. Detrás del modal desaparece la fila y su botón. Al cerrar, `restoreActionFocus` apunta a un nodo desconectado y el foco va a `body`. Categorías y productos no tienen este problema porque usan un GET por id con otra clave.
- **Coste:** se descarga la lista completa en cada confirmación. Es aceptable hoy porque el backend no pagina (`findAll`). Si algún día pagina, `find()` devolvería `null` para un plan que esté en otra página y se mostraría «Este plan ya no existe» por error.
- **Solución:** hacer la pre-lectura con `getMembershipPlans()` directo (sin pasar por la caché de `["plans"]`), o con `fetchQuery` sobre otra clave (`["plans","status-check"]`). Lo mejor a largo plazo es pedir un `GET /membership-plans/:id` al backend. Añadir la prueba «la pre-lectura falla → la tabla sigue visible y se muestra el error en el diálogo».

### M-2 (Menor): `isAuthEndpoint` excluye por prefijo `/auth/` escrituras que sí guardan datos
- **Ubicación:** `src/api/http.ts:66-68` y su uso en `isUncertainWriteError` (`:89`). La prueba `src/api/http.test.ts:220` fija `/auth/register` como «no incierta».
- **Escenario:** `PATCH /auth/change-password/:id` (en uso en `src/pages/change-user-password.tsx:97`) agota el tiempo después de que el servidor ya guardó la contraseña nueva. El mensaje dice «tardó demasiado… inténtalo de nuevo» en lugar de «no sabemos si se guardó». El usuario reintenta con la contraseña actual antigua, el backend responde que es incorrecta y el usuario cree que algo falló, cuando el cambio sí se aplicó. Lo mismo valdría para `/auth/register` (crea un usuario) y `PATCH /auth/change-status/:id` (backend `user.controller.ts:97`). Este último invierte el estado: si algún día se usa desde el frontend, reintentarlo a ciegas devolvería al usuario a su estado anterior. El comentario «no guardan datos del usuario» es falso para estas rutas. No coincide con URLs ajenas a auth: ningún otro controlador contiene `/auth/`.
- **Solución:** excluir una lista explícita (`/auth/login`, `/auth/refresh`, `/auth/logout`) en lugar del prefijo, y corregir la prueba de `register`.

### M-3 (Menor): reintento tras un error con un filtro cambiado en movimientos: el `ErrorState` desaparece al empezar y el foco puede acabar en `body`
- **Ubicación:** `src/pages/inventory-movements.tsx:644` (`isRetryingAfterError = isPending && isFetching && errorUpdateCount > 0`) junto con `placeholderData: keepPreviousData` (`:596`).
- **Escenario (comprobado en `query-core/build/modern/queryObserver.js:344-352` y `query.js:566-575`):** la primera carga va bien y luego el usuario cambia un filtro. La nueva clave falla y se muestra `ErrorState`. Al pulsar «Reintentar», `fetchState` vuelve a poner `status:"pending"`, pero como hay `placeholderData` y `#lastQueryWithDefinedData` (la clave anterior), el observador devuelve `status:"success"`, `isPending=false` e `isPlaceholderData=true`. Por eso `isRetryingAfterError` es `false`, la tabla reaparece de inmediato con los datos del filtro anterior y `RetryButton` se desmonta al empezar, no al terminar. Su limpieza mueve el foco al encabezado «Movimientos registrados», lo cual está bien. Pero si el reintento vuelve a fallar, la tabla se sustituye de nuevo por `ErrorState`, el encabezado enfocado se desmonta y el foco cae en `body`. Además, durante el reintento se ven filas que no corresponden a los filtros mostrados.
- La condición sí es correcta para el caso que se probó (primer error sin datos previos): en v5, `isPending` vuelve a `true` y `error` pasa a `null` durante el reintento.
- **Detalle menor relacionado:** mientras dura ese reintento, `error` es `null` y la descripción de `ErrorState` (que tiene `role="alert"`) pasa al texto genérico y después vuelve al mensaje real. El lector de pantalla puede anunciar la alerta dos veces. Otro caso: sin conexión, `fetchStatus` es `"paused"`, `isFetching=false` y se muestra `LoadingState` hasta que vuelva la red.
- **Solución:** sumar el caso de placeholder tras error (por ejemplo, `isPlaceholderData && isFetching && errorUpdateCount > 0 && errorUpdatedAt > dataUpdatedAt`) o guardar el último error en una ref mientras dura el reintento. Prueba: primera carga OK, cambio de filtro con error, reintento con error, comprobar que el foco no está en `body`.

### M-4 (Menor): el número de resultados se anuncia por partida doble y también en cada recarga en segundo plano
- **Ubicación:** `src/pages/inventory-movements.tsx:433-437` (`TableStatus busy={isFetching}`) junto con `src/components/table-pagination.tsx:45-48` (otra región `role="status"`, «Mostrando 1–10 de N») y el «Actualizando…» de la cabecera (`:421-428`).
- **Escenario:** al cambiar un filtro cambian a la vez «N resultados» y «Mostrando 1–10 de N», y el lector lee las dos. Además, como `busy` vacía la región y luego la rellena, cada recarga en segundo plano (volver a la pestaña o la invalidación global tras una escritura incierta) anuncia «N resultados» aunque nada haya cambiado.
- **Solución:** dejar un solo anunciador (quitar `role="status"` de `TablePagination` cuando hay `TableStatus`, o al revés) y, cuando el recuento no cambia, no vaciar la región durante una recarga en segundo plano (comparar con el último mensaje anunciado).

### M-5 (Menor): el aviso «Alguien la cambió antes» puede ser incorrecto
- **Ubicación:** `src/pages/category.tsx` (`onAlreadyInTarget`), y lo mismo en planes y productos.
- **Escenario:** el propio usuario confirma, el `PATCH` agota el tiempo pero se aplicó, y el usuario pulsa otra vez en el mismo diálogo (que sigue abierto con el error). La pre-lectura evita el doble cambio, que es el objetivo y funciona bien, pero el aviso dice que «Alguien la cambió antes».
- **Solución:** un texto neutro: «Ya estaba desactivada. No se hizo ningún cambio».

### M-6 (Menor, cobertura de pruebas)
- No hay prueba de página para el fallo de la pre-lectura (M-1), ni de que `toggleStatus` rechazado llegue a `onError` en el hook.
- No hay prueba de que el foco vuelva al disparador tras confirmar (I-1).
- Las pruebas existentes sí fallarían al revertir. Comprobado leyendo: `already-in-target` exige `changeStatusPlan` sin llamar, `toggled` exige exactamente 1 llamada con el id, y numeric-input cubre `45.`, `4500,`, `0.500` y `00.000`. Los mocks de API no ocultan nada relevante: `getPlanErrorMessage` se sustituye por el texto genérico (fallback), pero no interviene en lo que se comprueba.

---

## Comprobado sin hallazgo

- **seenStatus frente al estado actual:** es correcto en los 3 sitios (copia tomada al abrir, comparación `!==` estricta con booleanos, `null` solo cuando hay 404 o el plan no está en la lista).
- **401 o timeout en la pre-lectura:** el GET pasa por el interceptor. Un 401 provoca un refresh y un reintento. Un refresh rechazado lanza `SessionExpiredError` y llega a `onError`, que muestra un toast y la alerta en el diálogo (el mismo patrón que antes de la ola). Un GET no se marca nunca como escritura incierta. No se envía el `PATCH`. El diálogo queda abierto con el error y se puede cerrar: `AlertDialogCancel` solo se deshabilita mientras `isPending`, y `isPending` termina con el timeout de 15 s.
- **Diálogo bloqueado:** no ocurre. Todos los desenlaces llaman a `onOpenChange(false)` o dejan el diálogo en un estado de error que se puede cerrar.
- **isAuthEndpoint y URLs ajenas:** ningún controlador fuera de `auth` tiene `/auth/` en la ruta (ver M-2 para las rutas de auth que sí guardan datos).
- **ERR_NETWORK como escritura incierta:** es conservador. Si el servidor está caído antes de recibir la petición, también se avisa de «no sabemos» y se invalida todo. Es aceptable: es preferible a duplicar datos.
- **auth.store `endReason`:** el cambio solo afecta a la rama `sameAuthSnapshot`. Un inicio o cierre de sesión real en otra pestaña sigue limpiando el motivo (prueba en `auth.store.test.ts`).
- **numeric-input:** al teclear «1.500» se pasa por 1, NaN («1.»), NaN, NaN y 1500. Solo «1.» es nuevo como NaN (antes daba 1). Los valores derivados (`useWatch`) están protegidos con `Number.isFinite` en `products.tsx:618,1626` y `cash-register-open.tsx:186`, y `cash-register-close.tsx:69` valida. Los formularios usan `mode:"onBlur"`, así que no aparecen errores visibles mientras se escribe, solo cambia `aria-invalid`. «0» da 0 y «0.5» da NaN, igual que antes. Diferencia sin impacto: «0500» da 500 y «0.500» da NaN.
- **RetryButton:** no deja efectos ni listeners colgados (solo refs y una limpieza al desmontar). No roba el foco si el usuario lo movió a otro sitio (`isFocusLost`). En StrictMode, la limpieza simulada al montar no hace nada porque `retryRequestedRef` es `false`. Al navegar a otra ruta, solo actúa si el foco quedó en `body`, y entonces enfoca el `h1` de la página nueva. Es inocuo, incluso útil.
- **DatePicker:** `aria-labelledby` compuesto con `useId`. Sin `aria-labelledby` se mantiene el comportamiento anterior.
- **clearFilters:** el encabezado de filtros siempre está montado cuando existen esos botones, así que el foco no se pierde.
