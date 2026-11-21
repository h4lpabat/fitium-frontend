export const PRODUCTS_QUERY_KEY = ["products"] as const;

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

export type UpdateProductInput = {
  categoryId?: string;
  name?: string;
  price?: number;
  stock?: number;
};

export type CreateProductOutput = Product & {
  categoryId: string;
};
