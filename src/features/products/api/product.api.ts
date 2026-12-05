import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";
import type {
  CreateProductInput,
  CreateProductOutput,
  ProductWithCategoryRow,
  UpdateProductInput,
} from "@/features/products/types/product.type";

export async function getProducts(): Promise<ProductWithCategoryRow[]> {
  const response =
    await http.get<ApiResponse<ProductWithCategoryRow[]>>("/products");

  return response.data.data;
}

export async function getProductById(
  id: string,
): Promise<CreateProductOutput> {
  const response = await http.get<ApiResponse<CreateProductOutput>>(
    `/products/${id}`,
  );

  return response.data.data;
}

export async function createProduct(
  input: CreateProductInput,
): Promise<CreateProductOutput> {
  const response = await http.post<ApiResponse<CreateProductOutput>>(
    "/products",
    input,
  );

  return response.data.data;
}

export async function updateProduct(
  id: string,
  input: UpdateProductInput,
): Promise<CreateProductOutput> {
  const response = await http.patch<ApiResponse<CreateProductOutput>>(
    `/products/${id}`,
    input,
  );

  return response.data.data;
}

export async function changeProductStatus(
  id: string,
): Promise<CreateProductOutput> {
  const response = await http.patch<ApiResponse<CreateProductOutput>>(
    `/products/change-status/${id}`,
  );

  return response.data.data;
}

export function getProductErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
