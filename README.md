# frontend-fitium

Frontend de Fitium construido con **Vite**, **React + TypeScript**, **Tailwind CSS**, **shadcn/ui** y **Tauri**.

## Requisitos

- [Node.js](https://nodejs.org/) 20+
- [pnpm](https://pnpm.io/)
- [Rust](https://www.rust-lang.org/tools/install)
- En Windows: WebView2 y las Visual Studio Build Tools (C++)

## Instalación

```bash
pnpm install
```

## Scripts

| Comando            | Descripción                                        |
| ------------------ | -------------------------------------------------- |
| `pnpm dev`         | Inicia el servidor de desarrollo de Vite           |
| `pnpm build`       | Compila TypeScript y genera el build de producción |
| `pnpm preview`     | Previsualiza el build de producción                |
| `pnpm lint`        | Ejecuta Oxlint                                     |
| `pnpm tauri:dev`   | Inicia la app de escritorio en modo desarrollo     |
| `pnpm tauri:build` | Genera el instalador de la app de escritorio       |

## Estructura

```text
frontend-fitium/
├── src/
│   ├── components/
│   │   ├── layout/          # Layout con navegación y tema
│   │   ├── ui/              # Componentes de shadcn/ui
│   │   ├── page-header.tsx
│   │   ├── stat-card.tsx
│   │   ├── weight-chart.tsx
│   │   └── workout-card.tsx
│   ├── data/
│   │   └── mock.ts          # Datos de ejemplo
│   ├── lib/
│   │   └── utils.ts         # Utilidad cn()
│   ├── pages/
│   │   ├── dashboard.tsx
│   │   ├── workouts.tsx
│   │   ├── progress.tsx
│   │   └── members.tsx      # Tabla de socios + diálogos y formularios
│   ├── App.tsx              # Configuración del router
│   ├── index.css            # Tailwind + tema
│   └── main.tsx
├── src-tauri/               # Proyecto Rust de Tauri
├── UI_RULES.md              # Reglas de interfaz y sistema de diseño
├── components.json          # Configuración de shadcn/ui
└── vite.config.ts
```

## Navegación

La app usa `react-router-dom` con `HashRouter`, compatible con Tauri, y tiene cuatro vistas:

| Ruta         | Vista    | Contenido                                                          |
| ------------ | -------- | ------------------------------------------------------------------ |
| `#/`         | Inicio   | Estadísticas, actividad reciente y meta semanal                    |
| `#/rutinas`  | Rutinas  | Catálogo filtrable de rutinas de ejemplo                           |
| `#/progreso` | Progreso | Evolución del peso, récords personales y logros                    |
| `#/socios`   | Socios   | Tabla mock, búsqueda, diálogos de alta/edición y confirmación      |

Los datos de ejemplo están centralizados en `src/data/mock.ts`.

## shadcn/ui

Añade nuevos componentes con el CLI:

```bash
pnpm dlx shadcn@latest add <componente>
```

Por ejemplo:

```bash
pnpm dlx shadcn@latest add input dialog dropdown-menu
```

Los componentes se generan en `src/components/ui` y se importan con el alias `@/`:

```tsx
import { Button } from '@/components/ui/button'
```

## Reglas de interfaz

Toda pantalla, componente o contenido nuevo debe seguir el sistema visual definido en [`UI_RULES.md`](./UI_RULES.md): tipografía, tokens de color, superficies, radios, sombras, navegación, tarjetas, botones, badges, tabs, tablas, diálogos, formularios, responsive y accesibilidad.

La fuente de verdad técnica de los tokens está en `src/index.css`.

## Tauri

La configuración de la app de escritorio está en `src-tauri/tauri.conf.json`.
El servidor de Vite usa el puerto `5173` de forma estricta para que Tauri pueda conectarse a él.
