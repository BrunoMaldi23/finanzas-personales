export function safeDate(year: number, month: number, day: number): Date { const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate(); return new Date(Date.UTC(year, month - 1, Math.min(Math.max(day, 1), lastDay))); }
function shiftMonth(year: number, month: number, offset: number) { const value = new Date(Date.UTC(year, month - 1 + offset, 1)); return { year: value.getUTCFullYear(), month: value.getUTCMonth() + 1 }; }
export function billingDate(year: number, month: number, billingDay: number) { return safeDate(year, month, billingDay); }
export function paymentDate(billing: Date, paymentDay: number) {
  const sameMonth = paymentDay <= billing.getUTCDate();
  const base = sameMonth ? { year: billing.getUTCFullYear(), month: billing.getUTCMonth() + 1 } : shiftMonth(billing.getUTCFullYear(), billing.getUTCMonth() + 1, 1);
  return safeDate(base.year, base.month, paymentDay);
}
export function statementPeriodFor(date: string | Date, billingDay: number) {
  const value = typeof date === "string" ? new Date(`${date}T00:00:00Z`) : date;
  let year = value.getUTCFullYear(); let month = value.getUTCMonth() + 1;
  if (value.getUTCDate() > billingDay) { const next = shiftMonth(year, month, 1); year = next.year; month = next.month; }
  return { year, month };
}
export function nextBillingDate(from: string | Date, billingDay: number) { const date = typeof from === "string" ? new Date(`${from}T00:00:00Z`) : from; const next = shiftMonth(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate() >= billingDay ? 1 : 0); return safeDate(next.year, next.month, billingDay); }
export function nextPaymentDate(from: string | Date, billingDay: number, paymentDay: number) { return paymentDate(nextBillingDate(from, billingDay), paymentDay); }
export function addFrequency(date: Date, frequency: "weekly" | "monthly" | "yearly", interval: number) { if (frequency === "weekly") return new Date(date.getTime() + interval * 7 * 86400000); const next = frequency === "yearly" ? { year: date.getUTCFullYear() + interval, month: date.getUTCMonth() + 1 } : shiftMonth(date.getUTCFullYear(), date.getUTCMonth() + 1, interval); return safeDate(next.year, next.month, date.getUTCDate()); }
