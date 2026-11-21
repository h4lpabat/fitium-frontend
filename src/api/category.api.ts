import { getApiErrorMessage, http, type ApiResponse } from "@/api/http";

export type Category = {
  id: string;
  name: string;
  status: boolean;
};

export async function getCategories(): Promise<Category[]> {
  const response = await http.get<ApiResponse<Category[]>>("/categories");

  return response.data.data;
}

export async function getCategoryById(id: string): Promise<Category> {
  const response = await http.get<ApiResponse<Category>>(`/categories/${id}`);

  return response.data.data;
}

export async function createCategory(name: string): Promise<Category> {
  const response = await http.post<ApiResponse<Category>>("/categories", {
    name,
  });

  return response.data.data;
}

export async function editCategory(
  id: string,
  name: string,
): Promise<Category> {
  const response = await http.patch<ApiResponse<Category>>(
    `/categories/${id}`,
    {
      name,
    },
  );

  return response.data.data;
}

export async function changeStatusCategory(id: string): Promise<Category> {
  const response = await http.patch<ApiResponse<Category>>(
    `/categories/change-status/${id}`,
  );

  return response.data.data;
}

export function getCategoryErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
