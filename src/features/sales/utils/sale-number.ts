const SALE_NUMBER_DIGITS = 6;

/** Largest number the backend stores (PostgreSQL `integer`). */
const MAX_SALE_NUMBER = 2_147_483_647;

const SALE_NUMBER_PATTERN = /^(?:v[\s-]*)?(\d+)$/i;

/** Sale number as people read it: `45` is «V-000045». */
export function formatSaleNumber(saleNumber: number): string {
  return `V-${String(saleNumber).padStart(SALE_NUMBER_DIGITS, "0")}`;
}

/** Reads «V-000045», «v45» or «45»; `null` if it is not a sale number. */
export function parseSaleNumber(text: string): number | null {
  const match = SALE_NUMBER_PATTERN.exec(text.trim());

  if (!match) {
    return null;
  }

  const saleNumber = Number(match[1]);

  return saleNumber >= 1 && saleNumber <= MAX_SALE_NUMBER ? saleNumber : null;
}
