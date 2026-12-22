import { AxiosError } from "axios";

/** An HTTP error shaped like the backend error envelope. */
export function buildApiError(status: number, code: string, message: string) {
  return new AxiosError(message, AxiosError.ERR_BAD_REQUEST, undefined, undefined, {
    status,
    data: { success: false, code, message },
  } as never);
}
