import axios from "axios";

/**
 * `409` on create. Future-proofing only: backend master has no unique
 * constraint on plan names, so today it never answers 409 here and the real
 * duplicate guard is the client-side name check. If a unique (name)
 * constraint is added, Prisma P2002 maps to DUPLICATE -> 409 and this applies.
 */
export function isPlanNameConflictError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 409;
}
