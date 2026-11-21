# Auditoria Ola 2-bis (git diff 7a88121..main)

Verificado: pnpm test 219/219 OK; tsc solo los 2 errores preexistentes de membership-plan.tsx (682, 712); lint solo esos 2 avisos.

Veredicto: APROBADO. I-1 y M-1..M-6 corregidos. Sin Criticos ni Importantes nuevos.

## Hallazgos (todos Menores)
1. src/api/http.ts:76-80 isSessionAuthEndpoint: `endsWith` coincide con "/x/auth/login" (cualquier prefijo). Hoy no existe ninguna ruta asi en src/api (solo /auth/login, /auth/logout; refresh en http.ts:294), asi que sin impacto real. Ademas `path === endpoint ||` es redundante, y "/auth/login/" (barra final) no coincide. Solucion: normalizar quitando baseURL/barra final y comparar con `===`.
2. src/pages/inventory-movements.tsx:660-664 / 696: si el reintento queda en pausa (networkMode online, navigator.onLine=false) isFetching=false pero la instantanea sigue igual, asi que isRetryingAfterError permanece true y el boton queda en "Cargando" hasta recuperar red. No es infinito (al volver la red resuelve); un fetch cancelado sin cambio de estado tambien lo dejaria asi hasta cambiar filtro. Solucion opcional: exigir `isFetching` (o fetchStatus !== 'idle') para considerarlo reintento.
3. inventory-movements.tsx:670 setState durante render: seguro en React 19/StrictMode (solo estado propio, condicion que se autoanula: retry pasa a null y deja de cumplirse; sin bucle). setRetry+refetch en el mismo handler: snapshot coincide en el render siguiente, correcto. Sin hallazgo.
4. inventory-movements.tsx:548 TablePagination announce={false}: el cambio de pagina (mismo total) ya no se anuncia, porque TableStatus solo anuncia el recuento/clave de filtros. Regresion leve de accesibilidad; solucion: incluir la pagina en announceKey o mantener announce en la pagina.
5. table-status.tsx: setState durante render con condicion de convergencia (message===current tras set); seguro. Con busy y key igual muestra el ultimo mensaje (a proposito).

Sin hallazgos en: columns/*-actions-cell (sin disabled, meta limpio), membership-plan getCurrentStatus directo (no escribe en la cache, fallo ya no reemplaza la tabla), avisos neutros.
