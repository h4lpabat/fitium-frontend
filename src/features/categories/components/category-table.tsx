import { ListDataTable } from "@/shared/ui/organisms/list-data-table";
import type {
  Category,
  CategoryTableMeta,
} from "@/features/categories/types/category";
import { useListTable } from "@/shared/hooks/use-list-table";

import {
  categoryColumns,
  categoryFeatures,
  getCategorySearchText,
} from "./category.columns";
import { CATEGORY_LIST_HEADING_ID } from "./category-list-heading";

type CategoryTableProps = {
  categories: Category[];
  meta: CategoryTableMeta;
  isBusy: boolean;
};

function CategoryTable({ categories, meta, isBusy }: CategoryTableProps) {
  const list = useListTable({
    features: categoryFeatures,
    columns: categoryColumns,
    data: categories,
    getRowId: (row) => row.id,
    meta,
    getSearchText: getCategorySearchText,
  });

  return (
    <ListDataTable
      list={list}
      title="Listado de categorías"
      description="Gestiona las categorías disponibles para clasificar artículos."
      headingProps={{ id: CATEGORY_LIST_HEADING_ID, tabIndex: -1 }}
      caption="Listado de categorías"
      search={{ label: "Buscar categorías", placeholder: "Buscar categorías…" }}
      empty={
        list.hasSearch
          ? {
              title: "Sin resultados",
              description: "No hay categorías que coincidan con la búsqueda.",
            }
          : {
              title: "Sin categorías",
              description: "No hay categorías para mostrar.",
            }
      }
      busy={isBusy}
    />
  );
}

export { CategoryTable };
