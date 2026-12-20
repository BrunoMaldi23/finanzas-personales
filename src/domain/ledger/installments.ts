import { addMonths, setDate } from "date-fns";
import { v4 as uuid } from "uuid";
import { splitAmountExact } from "@/lib/money";
import { createTransaction } from "./create-transaction";
import type { z } from "zod";
import type { installmentsInputSchema } from "./schemas";
type Input = z.infer<typeof installmentsInputSchema>;
function addCalendarMonth(date: Date, offset: number) {
  const day = date.getDate(); const target = addMonths(new Date(date.getFullYear(), date.getMonth(), 1), offset); const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return setDate(target, Math.min(day, lastDay));
}
export async function createInstallments(userId: string, input: Input) {
  const amounts = splitAmountExact(input.amount, input.installments); const group = uuid(); const start = new Date(`${input.txDate}T00:00:00Z`); const rows = [];
  for (let i = 0; i < amounts.length; i++) { const date = addCalendarMonth(start, i).toISOString().slice(0, 10); rows.push(await createTransaction(userId, { ...input, amount: amounts[i], txDate: date, effectiveDate: date, installmentGroupId: group, installmentNumber: i + 1, installmentTotal: amounts.length, idempotencyKey: `${input.idempotencyKey}:${i + 1}` })); }
  return { installmentGroupId: group, transactions: rows };
}
