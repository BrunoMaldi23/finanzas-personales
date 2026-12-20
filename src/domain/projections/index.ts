import { and, eq, gte, isNull, lte } from "drizzle-orm";
import { db, type Database } from "@/db";
import { accounts, transactions } from "@/db/schema";

export type ProjectionHorizon = "7_days" | "30_days" | "end_of_month" | "custom";
function endDate(horizon: ProjectionHorizon | undefined, from: string, to?: string) { if (horizon === "7_days") return new Date(new Date(`${from}T00:00:00Z`).getTime() + 7 * 86400000).toISOString().slice(0, 10); if (horizon === "30_days") return new Date(new Date(`${from}T00:00:00Z`).getTime() + 30 * 86400000).toISOString().slice(0, 10); if (horizon === "end_of_month") { const date = new Date(`${from}T00:00:00Z`); return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).toISOString().slice(0, 10); } return to ?? from; }
export async function calculateProjectedBalance(userId: string, accountId?: string, horizon: ProjectionHorizon = "30_days", from = new Date().toISOString().slice(0, 10), to?: string, database: Database = db) {
  const end = endDate(horizon, from, to); const rows = await database.query.accounts.findMany({ where: and(eq(accounts.userId, userId), eq(accounts.isArchived, false), accountId ? eq(accounts.id, accountId) : undefined) });
  const selected = new Set(rows.map((row) => row.id)); const currentBalance = rows.reduce((sum, row) => sum + row.balance, 0); const movements = await database.query.transactions.findMany({ where: and(eq(transactions.userId, userId), gte(transactions.txDate, from), lte(transactions.txDate, end), eq(transactions.status, "projected"), isNull(transactions.deletedAt)) });
  let projectedIncome = 0; let projectedExpenses = 0; let projectedTransfersIn = 0; let projectedTransfersOut = 0;
  for (const movement of movements) { const sourceSelected = selected.has(movement.accountId); if (movement.type === "income" && sourceSelected) projectedIncome += movement.amount; else if (movement.type === "expense" && sourceSelected) projectedExpenses += movement.amount; else if (movement.type === "transfer") { if (sourceSelected) projectedTransfersOut += movement.amount; if (movement.toAccountId && selected.has(movement.toAccountId)) projectedTransfersIn += movement.amount; } }
  return { currentBalance, projectedIncome, projectedExpenses, projectedTransfersIn, projectedTransfersOut, projectedBalance: currentBalance + projectedIncome - projectedExpenses + projectedTransfersIn - projectedTransfersOut };
}
