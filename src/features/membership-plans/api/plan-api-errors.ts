import axios from "axios";

/** `409` on create: the server already has a plan like this one (duplicate). */
export function isPlanNameConflictError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 409;
}
