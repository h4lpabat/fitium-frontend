const CASH_REGISTER_NUMBER_DIGITS = 4;

/** Register number as people read it: `12` is «C-0012». */
export function formatCashRegisterNumber(registerNumber: number): string {
  return `C-${String(registerNumber).padStart(CASH_REGISTER_NUMBER_DIGITS, "0")}`;
}
