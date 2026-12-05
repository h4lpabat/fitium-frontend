import type { ColumnDef } from "@tanstack/react-table";

import { createListFeatures } from "@/shared/utils/table/list-features";

/** Datos y columnas compartidos por las pruebas de `components/data-table`. */
export type Person = { id: string; name: string; active: boolean };
export type PersonMeta = { onEdit: (person: Person) => void };

export const personFeatures = createListFeatures<PersonMeta>();

const collator = new Intl.Collator("es", { sensitivity: "base" });

export const personColumns: Array<
  ColumnDef<typeof personFeatures, Person>
> = [
  {
    id: "name",
    accessorKey: "name",
    header: "Nombre",
    sortFn: (a, b) => collator.compare(a.original.name, b.original.name),
    cell: ({ row }) => row.original.name,
  },
  {
    id: "status",
    accessorFn: (row) => (row.active ? "Activo" : "Inactivo"),
    header: "Estado",
    enableSorting: false,
    cell: ({ row }) => (row.original.active ? "Activo" : "Inactivo"),
    meta: {
      className: "hidden md:table-cell",
      headerClassName: "hidden md:table-cell",
    },
  },
];

const NAMES = [
  "Ana Torres",
  "Mariana López",
  "Bruno Díaz",
  "Carla Ruiz",
  "Daniel Pérez",
  "Elena Gómez",
  "Fabián Rojas",
  "Gabriela Soto",
  "Héctor Vargas",
  "Inés Castro",
  "Julián Mora",
  "Karen Ortiz",
  "Luis Herrera",
  "Mónica Silva",
  "Nicolás Peña",
  "Olga Ramos",
  "Pablo Medina",
  "Quique Navarro",
  "Rosa Fuentes",
  "Sergio Campos",
  "Tatiana Rivas",
  "Úrsula León",
  "Víctor Molina",
];

/** 23 filas: 3 páginas de 10 o 5 páginas de 5. */
export const people: Person[] = NAMES.map((name, index) => ({
  id: `p-${index + 1}`,
  name,
  active: index % 3 !== 0,
}));

export const getPersonSearchText = (person: Person) =>
  [person.name, person.active ? "activo" : "inactivo"].join(" ");
