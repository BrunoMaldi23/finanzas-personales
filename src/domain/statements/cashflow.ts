import { and, eq, gte, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
export async function cashflow(userId: string, from: string, to: string, includeProjected = false) {
  const rows = await db.query.transactions.findMany({ where: and(eq(transactions.userId, userId), gte(transactions.txDate, from), lte(transactions.txDate, to), ne(transactions.type, "transfer"), sql`${transactions.deletedAt} IS NULL`, includeProjected ? undefined : eq(transactions.status, "posted")) });
  const income = rows.filter((r) => r.type === "income").reduce((sum, r) => sum + r.amount, 0); const expenses = rows.filter((r) => r.type === "expense").reduce((sum, r) => sum + r.amount, 0);
  return { income, expenses, netCashflow: income - expenses };
}
