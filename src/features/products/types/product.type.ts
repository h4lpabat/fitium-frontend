import { queryKeys } from "@/shared/api/query-keys";

export const PRODUCTS_QUERY_KEY = queryKeys.products.all;

export type Product = {
  id: string;
  name: string;
  price: number;
  stock: number;
  isActive: boolean;
};

export type ProductWithCategoryRow = Product & {
  category: {
    id: string;
    name: string;
  };
};

export type CreateProductInput = {
  categoryId: string;
  name: string;
  price: number;
  stock: number;
};

// El stock no se actualiza por aquí: solo cambia con entradas y ajustes de inventario.
export type UpdateProductInput = {
  categoryId?: string;
  name?: string;
  price?: number;
};

export type CreateProductOutput = Product & {
  categoryId: string;
};
