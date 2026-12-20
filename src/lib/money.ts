export function assertIntegerMoney(amount: number): number {
  if (!Number.isSafeInteger(amount)) throw new Error("MONEY_MUST_BE_INTEGER");
  return amount;
}
export function assertPositiveMoney(amount: number): number {
  assertIntegerMoney(amount);
  if (amount <= 0) throw new Error("MONEY_MUST_BE_POSITIVE");
  return amount;
}
export function formatCLP(amount: number): string {
  return new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(assertIntegerMoney(amount));
}
export function splitAmountExact(total: number, parts: number): number[] {
  assertPositiveMoney(total);
  if (!Number.isInteger(parts) || parts < 1) throw new Error("PARTS_MUST_BE_POSITIVE_INTEGER");
  const base = Math.floor(total / parts); const remainder = total % parts;
  return Array.from({ length: parts }, (_, i) => base + (i < remainder ? 1 : 0));
}
