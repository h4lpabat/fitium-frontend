import { getApiErrorMessage, http, type ApiResponse } from "@/shared/api/http";
import type {
  CashRegister,
  CashRegisterDetail,
  CashRegisterHistoryItem,
} from "@/features/cash-register/types/cash-register.type";

export async function getCashRegisters(): Promise<CashRegisterHistoryItem[]> {
  const response =
    await http.get<ApiResponse<CashRegisterHistoryItem[]>>("/cash-registers");

  return response.data.data;
}

export async function getOpenCashRegister(): Promise<CashRegister | null> {
  const response = await http.get<ApiResponse<CashRegister | null>>(
    "/cash-registers/open",
  );

  return response.data.data;
}

export async function getByIdCashRegister(
  cashId: string,
): Promise<CashRegisterDetail | null> {
  const response = await http.get<ApiResponse<CashRegisterDetail | null>>(
    `/cash-registers/${cashId}`,
  );

  return response.data.data;
}

export async function openCashRegister(
  initialAmount: number,
): Promise<CashRegister> {
  const response = await http.post<ApiResponse<CashRegister>>(
    "/cash-registers",
    { initialAmount },
  );

  return response.data.data;
}

export async function closeCashRegister(
  cashRegisterId: string,
  countedAmount: number,
): Promise<CashRegister> {
  const response = await http.patch<ApiResponse<CashRegister>>(
    `/cash-registers/close/${cashRegisterId}`,
    {
      countedAmount,
    },
  );

  return response.data.data;
}

export function getCashRegisterErrorMessage(
  error: unknown,
  fallback = "No se pudo completar la operación. Inténtalo de nuevo.",
): string {
  return getApiErrorMessage(error, fallback);
}
