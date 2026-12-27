import z from "zod";

import { createUniqueId } from "@/shared/utils/create-unique-id";

import { PAYMENT_METHODS, type PaymentMethod } from "../api/register-payment-response";

const PAYMENT_KEYS_STORAGE_KEY = "fitium:payment-attempt-keys";

const storedPaymentKeySchema = z.object({
  idempotencyKey: z.string().min(1),
  amount: z.number(),
  method: z.enum(PAYMENT_METHODS),
  userId: z.string().nullable(),
  /** Payments the sale had before the FIRST send of this attempt. */
  knownPaymentIds: z.array(z.string()).optional(),
});

type StoredPaymentKey = z.infer<typeof storedPaymentKeySchema>;

const storedPaymentKeysSchema = z.record(z.string(), storedPaymentKeySchema);

function readStoredKeys(): Record<string, StoredPaymentKey> {
  try {
    const parsed = storedPaymentKeysSchema.safeParse(
      JSON.parse(sessionStorage.getItem(PAYMENT_KEYS_STORAGE_KEY) ?? "{}"),
    );
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

function writeStoredKeys(storedKeys: Record<string, StoredPaymentKey>) {
  sessionStorage.setItem(PAYMENT_KEYS_STORAGE_KEY, JSON.stringify(storedKeys));
}

type PaymentKeyRequest = {
  amount: number;
  method: PaymentMethod;
  userId: string | null;
};

/**
 * `Idempotency-Key` of a payment to a sale. The key of a payment whose
 * outcome was not confirmed is kept in `sessionStorage` (it survives a reload
 * or a new login in the tab): sending the same amount and method again, by
 * the same user, reuses it, so a server that already saved it answers with
 * that payment instead of a second one. Anything else gets a new key.
 */
export function getPaymentIdempotencyKey(
  saleId: string,
  paymentRequest: PaymentKeyRequest,
  knownPaymentIds: readonly string[] = [],
): string {
  const storedKeys = readStoredKeys();
  const storedKey = storedKeys[saleId];

  if (
    storedKey &&
    storedKey.amount === paymentRequest.amount &&
    storedKey.method === paymentRequest.method &&
    storedKey.userId === paymentRequest.userId
  ) {
    return storedKey.idempotencyKey;
  }

  const idempotencyKey = createUniqueId();
  writeStoredKeys({
    ...storedKeys,
    [saleId]: { idempotencyKey, ...paymentRequest, knownPaymentIds: [...knownPaymentIds] },
  });
  return idempotencyKey;
}

/**
 * Payments the sale had before the first send of the attempt whose key is
 * stored; `undefined` when none is stored (or it predates this record).
 */
export function readFirstSendKnownPaymentIds(saleId: string): string[] | undefined {
  return readStoredKeys()[saleId]?.knownPaymentIds;
}

/** The payment got a definite answer (saved or refused): its key is spent. */
export function forgetPaymentIdempotencyKey(saleId: string) {
  const { [saleId]: _forgottenKey, ...remainingKeys } = readStoredKeys();
  writeStoredKeys(remainingKeys);
}
