# Reglas de interfaz · Fitium

> **Fuente de verdad visual del proyecto.**
> Todo componente, página o contenido nuevo debe seguir estas reglas. Si algo no está cubierto aquí, se resuelve reutilizando los tokens y patrones existentes de `src/index.css` y `src/components/ui`, no inventando estilos nuevos.

---

## 1. Principios

1. **"Terminal verde" (inspirado en HTTPie).** Verde eléctrico sobre gris carbón, superficies flotantes y limpias, sin ruido visual. El rosa (`highlight`) es un detalle puntual, nunca un bloque.
2. **Separar por tono, no por bordes.** Evita divisores, líneas y cajas innecesarias. Usa fondos sutiles (`bg-muted/30`, `bg-muted/40`) y cambios de opacidad.
3. **Tipografía nativa del sistema.** Sin fuentes web externas. La interfaz debe sentirse parte del escritorio.
4. **Una acción principal por pantalla.** El verde sólido (`Button` variante `default`) se reserva para la acción más importante de la vista. No hay degradados de marca.
5. **Oscuro por defecto, claro igual de cuidado.** La app abre en oscuro salvo que la persona haya elegido claro. Todo componente debe verse bien en ambos.
6. **Contenido visual, no lógica de negocio.** Las vistas de ejemplo pueden abrir diálogos, seleccionar opciones y mostrar estados, pero no persisten datos ni implementan reglas de negocio.
7. **HTML semántico.** No sacrifiques `header`, `nav`, `main`, `table`, `label` o `button` por motivos visuales.

---

## 2. Fuente de verdad

| Archivo | Rol |
| --- | --- |
| `src/index.css` | Tokens de color, tipografía, radios, sombras, fondo y utilidades del sistema. |
| `src/components/ui/*` | Primitivos shadcn/ui ya adaptados a Fitium. |
| `src/components/page-header.tsx` | Cabecera estándar de página. |
| `src/components/stat-card.tsx` | Tarjeta de métrica estándar. |
| `src/lib/utils.ts` | Utilidad `cn()` para combinar clases. |
| `src/data/mock.ts` | Datos de ejemplo centralizados. |

**Regla:** no uses colores, sombras o radios hardcodeados si existe un token. La única excepción son los anillos sutiles `ring-black/[0.03]` / `ring-white/[0.04]`.

---

## 3. Tipografía

- Fuente: `--font-sans` → `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- Títulos: `font-display` (mapea a la misma sans del sistema), `tracking-tight`.
- Cifras, fechas, importes y badges: `tabular-nums` (ya aplicado globalmente a `table`, `.tabular`, badges e inputs numéricos).

| Uso | Clases recomendadas |
| --- | --- |
| Título de página (`h1`) | `text-3xl font-semibold tracking-tight text-balance` vía `PageHeader` |
| Título de sección (`h2`) | `text-base font-medium` o `text-lg font-semibold tracking-tight` |
| Texto de apoyo | `text-sm leading-relaxed text-muted-foreground` |
| Metadatos / helper | `text-xs text-muted-foreground` |
| Etiqueta de formulario | `text-sm font-medium` vía `Label` |
| Número destacado | `text-2xl font-semibold tracking-tight tabular-nums` |

**Reglas**

- No uses mayúsculas sostenidas para títulos o etiquetas.
- No bajes de `text-xs` para contenido relevante.
- Las descripciones de página deben limitarse a `max-w-2xl`.
- No uses `font-bold`; el sistema trabaja con `font-medium` y `font-semibold`.

---

## 4. Color y tokens

Los valores exactos viven en `src/index.css`. Esta tabla define **cuándo** usar cada token.

| Token | Uso |
| --- | --- |
| `background` | Fondo global de la app. |
| `foreground` | Texto principal. |
| `card` / `card-foreground` | Superficies de tarjetas, tablas y paneles. |
| `popover` / `popover-foreground` | Diálogos, menús y popovers. |
| `primary` / `primary-foreground` | Acción principal única de la vista (verde sólido) y foco. |
| `secondary` / `secondary-foreground` | Navegación activa, filtros/páginas activas, badges de plan, acción alternativa (verde suave). |
| `accent` / `accent-foreground` | Iconos, avatares, chips suaves. |
| `muted` / `muted-foreground` | Fondos de separación, textos secundarios, metadatos. |
| `border` | Bordes de controles y botones outline. |
| `input` | Borde de campos de formulario. |
| `ring` | Anillo de foco. |
| `destructive` | Errores, acciones de eliminación. |
| `success` | Estado positivo / activo. |
| `warning` | Estado pausado / advertencia. |
| `info` | Información neutral. |
| `chart-1…5` | Gráficos y acentos decorativos. |

### 4.1 Verde de marca

El color de marca es un verde eléctrico sólido (`primary`): `#4ade80` en claro, `#6ee28f` en oscuro. Ya no existe degradado de marca (`bg-ember` se eliminó).

| Uso | Clases |
| --- | --- |
| Acción principal única de la vista | `Button` (variante `default`): `bg-primary text-primary-foreground` + borde `primary-edge` en claro |
| Navegación activa, acción alternativa, badge de plan | `bg-secondary text-secondary-foreground` (verde suave) |
| Chips de icono, avatar, logo | `bg-accent text-accent-foreground` |
| Detalle puntual (máx. uno por vista: cifra que sube, marca) | `text-highlight` (rosa) |
| Foco | `ring-ring` (verde) |

- El texto sobre verde sólido es siempre `primary-foreground` (tinta verde muy oscura), nunca blanco.
- **Nunca uses `text-primary` para texto:** en modo claro el verde no alcanza contraste sobre blanco. Para texto o enlaces verdes usa `text-accent-foreground`.
- No uses el verde sólido en tarjetas, badges, iconos ni fondos grandes, y no pongas dos elementos verde sólido en la misma vista.

### 4.2 Estados semánticos

| Estado | Clases |
| --- | --- |
| Activo / correcto | `bg-success/10 text-success` |
| Pausado / advertencia | `bg-warning/15 text-warning-subtle-foreground` |
| Inactivo / neutro | `bg-muted text-muted-foreground` |
| Error / eliminar | `bg-destructive/10 text-destructive` |
| Información | `bg-info/10 text-info` |

- Los tokens semánticos ya cambian entre claro y oscuro. **No añadas `dark:` para estos colores** salvo que necesites ajustar opacidad.
- El color nunca es el único indicador: el badge siempre incluye texto.
- Para textos sobre fondos semánticos usa el token `*-foreground` o `*-subtle-foreground`, no `text-white`.

### 4.3 Modo oscuro

- Se activa con la clase `dark` en `<html>` y se persiste en `localStorage` con la clave `fitium-theme`.
- Es el modo por defecto: `index.html` y `ThemeToggle` aplican `dark` salvo que `fitium-theme` sea `"light"`.
- Superficies oscuras de referencia: `background` ≈ `#16181d`, `card` ≈ `#1f2229`, `popover` ≈ `#262a32`.
- No hardcodees `#fff`, `#000` ni grises. Usa `foreground`, `muted-foreground`, `card`, etc.
- Los anillos sutiles sí pueden usar `ring-white/[0.04]` / `ring-white/[0.06]`.

---

## 5. Superficies, radios y sombras

### 5.1 Radios

| Elemento | Radio |
| --- | --- |
| Botones, inputs, selects, textareas | `rounded-xl` |
| Tarjetas, diálogos, alert dialogs, paneles | `rounded-2xl` |
| Navegación, pills, avatares, botones de icono | `rounded-full` |
| Badges | `rounded-4xl` (definido en el componente) |
| Opciones internas de select | `rounded-lg` |

**No uses `rounded-md` o esquinas rectas en superficies nuevas.** La interfaz es deliberadamente suave.

### 5.2 Sombras

| Nivel | Uso |
| --- | --- |
| `shadow-xs` | Chips de icono, detalles pequeños. |
| `shadow-sm` | Tarjetas, header flotante, botones primarios. |
| `shadow-lg` | Diálogos, popovers, menús. |
| `ring-1 ring-black/[0.03] dark:ring-white/[0.04]` | Contorno casi imperceptible de tarjetas. |
| `ring-1 ring-black/[0.05] dark:ring-white/[0.06]` | Contorno de superficies flotantes. |

- No uses sombras duras, de color saturado o con gran desplazamiento.
- Prefiere `ring` + `shadow` antes que `border`.
- Los inputs y botones outline sí pueden llevar borde (`border-input`, `border-border/60`).

### 5.3 Receta de tarjeta

El componente `Card` ya incluye la receta base:

```tsx
<div className="rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]" />
```

Para contenedores de tabla o casos donde el padding interno debe ser 0, usa un `div` con esas mismas clases en lugar de forzar `Card` con paddings negativos.

---

## 6. Layout y navegación

### 6.1 Estructura global

- `AppLayout` usa `min-h-svh`, `bg-background`, `font-sans`, `text-foreground`.
- Header: `sticky top-0 z-10`, fondo degradado desde `background`, contenedor flotante `rounded-2xl bg-card/80 shadow-sm ring-1 ring-black/[0.04] backdrop-blur-xl dark:ring-white/[0.06]`.
- Contenido: `mx-auto w-full max-w-6xl flex-1 px-6 py-10`.
- Footer: `text-sm text-muted-foreground`.

### 6.2 Navegación

- Navegación principal: Dashboard, Caja, Ventas, Membresías, Clientes, Productos e inventario y Planes.
- Accesos de segundo nivel en el menú `Más`: Administración (Administración, Categorías, Rutinas) y Mi cuenta (Mi cuenta, Cambiar contraseña, Iniciar/Cerrar sesión).
- Contenedor: `rounded-full bg-muted/50 p-1`.
- Enlace activo: `bg-secondary font-semibold text-secondary-foreground` (verde suave; el verde sólido queda para la acción principal).
- Enlace inactivo: `text-muted-foreground hover:bg-card/70 hover:text-foreground`.
- Transición: `transition-colors duration-200`.
- En pantallas menores a `xl`, la navegación ocupa una fila completa (`order-last w-full xl:order-none xl:w-auto`) y se desplaza horizontalmente sin romper el header.
- El menú `Más` usa `Popover` alineado al final y agrupa los accesos por tono (`bg-muted/30`), no por bordes.

### 6.3 Cabecera de página

Usa siempre `PageHeader`:

```tsx
<PageHeader
  title="Socios"
  description="Consulta la base de socios y gestiona sus datos desde diálogos de ejemplo."
  action={<NewMemberDialog />}
/>
```

- Contenedor: `flex flex-wrap items-start justify-between gap-5`.
- Título: `text-3xl font-semibold tracking-tight text-balance`.
- Descripción: `max-w-2xl text-sm leading-relaxed text-muted-foreground`.
- La acción principal va a la derecha y se envuelve en móvil.

### 6.4 Espaciado de página

- Secciones principales: `space-y-8`.
- Grids de métricas: `grid gap-4 sm:grid-cols-3`.
- Formularios: `space-y-4`; grids internos `grid gap-4 sm:grid-cols-2`.
- Separación interna de tarjetas: `p-5` para cabeceras, `p-4` para footers.

---

## 7. Componentes

### 7.1 `StatCard`

- Usa el componente existente, no recrees la tarjeta.
- Icono: contenedor `size-10 rounded-2xl bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]`.
- Valor: `text-2xl font-semibold tracking-tight tabular-nums`.
- Etiqueta: `text-sm text-muted-foreground`.
- Pista: `text-xs text-muted-foreground`.

### 7.2 Botones

| Variante | Uso |
| --- | --- |
| `default` (`bg-primary`, verde sólido) | Acción principal única de la página. Es también la variante por defecto de `SubmitButton`. |
| `outline` | Acción secundaria: cancelar, exportar, filtros. |
| `secondary` | Acción alternativa (verde suave). |
| `ghost` | Acciones de icono en tablas, navegación, paginación. |
| `destructive` | Confirmar eliminación. |
| `link` | Enlaces dentro de texto. |

- Tamaño estándar: `default` (`h-10`, 40 px). `sm` = `h-9`, `lg` = `h-11`. En pantallas táctiles todos los tamaños suben a 44 px (`pointer-coarse:h-11` / `pointer-coarse:size-11`), ya incluido en el componente.
- Botones de icono: `size="icon"` o `size="icon-sm"`, siempre con `aria-label`.
- Botones de acción en tabla: `variant="ghost" size="icon-sm" className="rounded-full"`.
- El botón de eliminar: `text-muted-foreground hover:bg-destructive/10 hover:text-destructive`.
- Cuando una fila tenga 3 o más acciones, agrupa en `DropdownMenu` con trigger `Ellipsis` y `aria-label` descriptivo. La acción destructiva va al final, separada y con `variant="destructive"`.
- No pongas dos botones `default` (verde sólido) visibles en la misma vista.

### 7.3 Badges

- Base: `h-5 rounded-4xl px-2 text-xs font-medium`.
- Planes: `variant="secondary"` → fondo verde suave.
- Estados: usa el mapeo de la sección 4.2 con `variant="outline"` y `border-transparent`.
- No uses badges para frases largas; máximo una o dos palabras.

### 7.4 Tabs

- Contenedor: `rounded-full bg-muted/60 p-1`.
- Activo: el componente usa `data-[state=active]` (Radix). **No uses `data-active`**, no funciona con la versión instalada.
- El estado activo es `bg-secondary font-semibold text-secondary-foreground` (igual para filtros tipo pastilla y para la página activa de la paginación).
- Para tabs de línea, usa `variant="line"` y deja que el pseudo-elemento `after` marque el activo.

### 7.5 Tablas

- Contenedor: `overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]`.
- Cabecera de tabla: `bg-muted/40`.
- `TableHead`: `h-11 px-4 text-sm font-medium text-muted-foreground`.
- `TableCell`: `px-4 py-3`.
- Filas: sin `border-b`; separación por `hover:bg-muted/50` y el ritmo vertical.
- Footer de tabla: `bg-muted/30`, sin borde superior.
- La tabla siempre va dentro de un contenedor con `overflow-x-auto` (ya lo aporta `Table`).
- Oculta columnas no críticas en móvil con `hidden md:table-cell` o `hidden lg:table-cell`.

**No añadas líneas divisorias entre filas.** Si necesitas más separación, aumenta el padding vertical o usa el hover.

### 7.6 Diálogos (`Dialog`)

- Contenido: `rounded-2xl bg-popover shadow-lg ring-1 ring-black/[0.05] dark:ring-white/[0.06]`.
- Tamaño: `sm:max-w-lg` para formularios; `sm:max-w-sm` para confirmaciones simples.
- Overlay: `bg-black/20` con `backdrop-blur-sm`.
- Animación: `duration-200`, fade + `zoom-in-95`; usa `data-[state=open]` / `data-[state=closed]`.
- Cabecera: `DialogTitle` + `DialogDescription` siempre.
- Footer: `bg-muted/30`, sin borde superior, `rounded-b-2xl`.
- Botones del footer: `outline` para cancelar y `default` (verde sólido) para guardar.
- Los triggers de icono deben tener `aria-label`.

### 7.7 AlertDialog

- Úsalo para confirmaciones destructivas o irreversibles.
- Contenido: misma receta que `Dialog` (`rounded-2xl`, `shadow-lg`, ring sutil).
- Icono: `AlertDialogMedia` con `size-10 rounded-xl bg-destructive/10 text-destructive`.
- Título y descripción claros; menciona el nombre del elemento afectado.
- Footer: `bg-muted/30`, sin borde; `AlertDialogCancel` + `AlertDialogAction variant="destructive"`.
- No uses `AlertDialog` para formularios; para eso usa `Dialog`.

### 7.8 Formularios

- Controles: `Input`, `Textarea`, `Select` con `rounded-xl`, altura `h-10` (40 px, igual que los botones) y 44 px en pantallas táctiles (`pointer-coarse:h-11`), `px-3`.
- `Textarea`: `min-h-20`, `rounded-xl`, `px-3 py-2.5`.
- `Label`: `text-sm font-medium`, siempre con `htmlFor` y el control con `id`.
- Agrupación: `space-y-2` por campo; `space-y-4` entre bloques.
- Grid de dos columnas: `grid gap-4 sm:grid-cols-2`.
- Placeholder: describe un ejemplo real, no “Escribe aquí”.
- No uses formularios con `action` ni submits reales en vistas de ejemplo. Los botones deben ser `type="button"` y cerrar el diálogo con `DialogClose`.
- No añadas validación, estado global ni persistencia en las vistas mock.

### 7.9 Moneda

- Fitium opera únicamente en pesos colombianos (COP), sin centavos.
- Todo importe visible se formatea con `formatCurrency` de `src/lib/format.ts`. Para diferencias usa `formatSignedCurrency`.
- No dupliques `Intl.NumberFormat` ni antepongas `$` manualmente en el JSX; el formateador ya incluye el símbolo.
- Los inputs monetarios usan `type="number"`, `inputMode="numeric"`, `step="1"` y validación de entero. No aceptes decimales.
- Los cálculos internos también se normalizan a pesos enteros con `roundCurrency`.
- Ejemplo correcto: `$ 45.900`. Ejemplo incorrecto: `45.900,00 €` o `$ 45.900,00`.

### 7.10 Avatar

- `Avatar` + `AvatarFallback` con iniciales.
- Fallback: `bg-accent text-accent-foreground text-xs`.
- Tamaño por defecto (`size-8`); usa `size="lg"` solo en perfiles, no en tablas densas.

### 7.11 Búsqueda y paginación

- Búsqueda: wrapper `relative`, icono `Search` con `absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground`, input `pl-9`.
- En móvil, la búsqueda ocupa el ancho disponible (`w-full sm:w-56`).
- Paginación: botones `variant="ghost" size="sm" className="rounded-full"`.
- El texto de paginación usa `text-sm text-muted-foreground`.

---

## 8. Patrón de página de datos

Para una vista con tabla + diálogos, sigue este orden:

1. `PageHeader` con título, descripción y CTA principal.
2. Grid de 3 `StatCard` con métricas de ejemplo.
3. Contenedor de tabla:
   - Cabecera interna con título, subtítulo y búsqueda.
   - `Table` con columnas prioritarias.
   - Footer con rango visible y paginación.
4. Un `Dialog` para crear.
5. Un `Dialog` por fila para editar (o uno reutilizable con datos).
6. Un `AlertDialog` por fila para eliminar.

La página de referencia es `src/pages/members.tsx`.

---

## 9. Movimiento

- Transiciones de color: `transition-colors duration-200`.
- Botones: transición de color, borde, sombra y posición (`duration-200`); `active:translate-y-px`.
- Diálogos/popovers: `duration-200`, fade + zoom suave.
- No uses rebotes, giros, parallax ni animaciones largas.
- Respeta `prefers-reduced-motion` (ya está configurado globalmente en `index.css`).

---

## 10. Responsive

- Diseña primero para móvil.
- Header y acciones deben envolver (`flex-wrap`) sin romper.
- Tablas: scroll horizontal y columnas secundarias ocultas.
- Formularios: una columna en móvil, dos desde `sm`.
- Diálogos: `max-w-[calc(100%-2rem)]` por defecto; amplía solo en `sm`.
- Objetivos táctiles: usa `touch-target` (44px) en mostradores o acciones críticas; los iconos de tabla pueden ser `size-7`/`size-8` con padding.
- Nunca ocultes información crítica solo por falta de espacio; muévela a otra fila o a un diálogo.

---

## 11. Accesibilidad

- Todo control de formulario debe tener `Label` con `htmlFor` e `id`.
- Todo botón de solo icono debe tener `aria-label` descriptivo (“Editar Lucía Fernández”, “Eliminar Lucía Fernández”).
- Los inputs de búsqueda sin label visible deben llevar `aria-label`.
- Mantén el anillo de foco visible (`focus-visible:ring-3 focus-visible:ring-ring/50`).
- Usa `DialogTitle` y `DialogDescription`; no dejes diálogos sin título.
- Usa `AlertDialog` para acciones destructivas.
- No comuniques estados solo con color; añade texto.
- Respeta el contraste: `text-muted-foreground` sobre `card`/`background` es el mínimo para texto secundario. No uses opacidades por debajo de `/80` en texto relevante.
- No elimines el outline global sin reemplazarlo por un anillo equivalente.
- Mantén el HTML semántico: `header`, `nav`, `main`, `footer`, `table`, `thead`, `tbody`, `tr`, `th`, `td`, `label`, `button`.

---

## 12. Contenido y copy

- Idioma: español.
- Tono: directo, cálido y profesional.
- Títulos de página: sustantivo corto (“Socios”, “Rutinas”, “Progreso”).
- Descripciones: una frase, máximo dos líneas.
- Botones: verbo + objeto (“Nuevo socio”, “Guardar cambios”, “Eliminar”).
- Estados: “Activo”, “Pausado”, “Inactivo”.
- Datos mock: nombres y apellidos realistas, correos `@fitium.app`, fechas en español e importes en pesos colombianos (COP), sin centavos.
- No uses lorem ipsum.
- No prometas funcionalidad real en textos de demo; aclara “vista de ejemplo” o “sin persistencia” cuando corresponda.

---

## 13. shadcn/ui

### 13.1 Instalación

```bash
pnpm dlx shadcn@latest add <componente>
```

- Los componentes se generan en `src/components/ui`.
- Si el CLI pregunta por sobrescribir un archivo ya personalizado (por ejemplo `button.tsx`), responde **no**. Luego adapta el nuevo componente manualmente.
- Importa siempre con el alias `@/`:

```tsx
import { Button } from '@/components/ui/button'
```

### 13.2 Reglas de restyling

Al añadir un componente shadcn nuevo, ajústalo al sistema:

- Controles: `rounded-xl`, altura `h-10` (44 px en táctil), foco con `ring-3 ring-ring`.
- Superficies flotantes: `rounded-2xl`, `bg-popover`, `shadow-lg`, ring sutil.
- Footers de diálogo: `bg-muted/30`, sin `border-t`, `rounded-b-2xl`.
- Tablas: sin bordes de fila; header `bg-muted/40`.
- Tabs: usa `data-[state=active]` (Radix), no `data-active`.
- No cambies la estructura semántica del primitivo; solo clases y estilos.
- No dupliques variantes: si necesitas un color semántico, usa clases sobre el componente existente.

---

## 14. Cómo añadir una vista nueva

1. Añade los datos de ejemplo a `src/data/mock.ts` con tipos claros.
2. Crea `src/pages/<nombre>.tsx`.
3. Usa `PageHeader` y secciones con `space-y-8`.
4. Si hay métricas, usa `StatCard`.
5. Si hay tabla, sigue el patrón de la sección 8.
6. Añade la ruta en `src/App.tsx` (router con `createHashRouter` para Tauri).
7. Añade el ítem de navegación en `src/components/layout/app-layout.tsx`.
8. Verifica modo claro, modo oscuro, móvil y escritorio.
9. Ejecuta `pnpm build` y `pnpm lint`.

---

## 15. Checklist para contenido o componentes nuevos

- [ ] Usa tokens de `src/index.css`; no hay colores hardcodeados.
- [ ] La página usa `PageHeader`.
- [ ] Las tarjetas son `rounded-2xl` con `shadow-sm` y ring sutil.
- [ ] Solo hay un botón verde sólido (`default`) por vista.
- [ ] No hay divisores ni bordes innecesarios; la separación es por tono.
- [ ] Los inputs tienen `Label`, `id` y `rounded-xl`.
- [ ] Los diálogos tienen título, descripción y footer.
- [ ] Los botones de icono tienen `aria-label`.
- [ ] Los estados usan badges con texto y tokens semánticos.
- [ ] Los importes usan `formatCurrency` y están en COP sin centavos.
- [ ] La tabla no tiene bordes de fila y usa `hover:bg-muted/50`.
- [ ] Las columnas secundarias se ocultan en móvil.
- [ ] Se verificó modo claro y oscuro.
- [ ] Se verificó teclado/foco y reducción de movimiento.
- [ ] `pnpm build` y `pnpm lint` pasan.

---

## 16. Anti-patrones

- ❌ Usar `#fff`, `#000`, `gray-500` o cualquier color fuera de tokens.
- ❌ Llenar la interfaz de `border`, `divide-y` o separadores.
- ❌ Usar `rounded-md` o esquinas rectas en superficies nuevas.
- ❌ Poner varios botones verde sólido en la misma pantalla.
- ❌ Usar `text-primary` para texto (no tiene contraste en modo claro).
- ❌ Usar `text-white` sobre `primary`; usa `primary-foreground`.
- ❌ Usar `data-active` en tabs de Radix; usa `data-[state=active]`.
- ❌ Reemplazar `button`, `table` o `label` por `div` por comodidad visual.
- ❌ Añadir lógica de negocio, persistencia o validación a las vistas mock.
- ❌ Cargar fuentes externas o iconos que no sean `lucide-react`.
- ❌ Sombras fuertes, degradados múltiples o animaciones llamativas.
- ❌ Ocultar el foco del teclado.

---

## 17. Verificación mínima

Antes de dar por terminada una pantalla:

```bash
pnpm build
pnpm lint
```

Y revisa visualmente:

1. `#/` en claro y oscuro.
2. La nueva ruta en claro y oscuro.
3. Un diálogo de creación.
4. Un diálogo de edición.
5. Un `AlertDialog` de eliminación.
6. La tabla en ancho móvil (columnas ocultas + scroll).
7. El foco con `Tab` en navegación, búsqueda y botones de acción.

---

_Última actualización: noviembre 2026._
