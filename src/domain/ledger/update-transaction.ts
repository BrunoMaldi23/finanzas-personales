import { and, eq, isNull } from "drizzle-orm";
import { db, type Database } from "@/db";
import { accounts, transactions } from "@/db/schema";
import { AppError } from "@/lib/errors";
import { assertPositiveMoney } from "@/lib/money";
import { audit, ownedAccount, ownedCategory } from "./helpers";
import type { z } from "zod";
import type { updateTransactionSchema } from "./schemas";
type Input = z.infer<typeof updateTransactionSchema>;

export async function updateTransaction(userId: string, id: string, input: Input, database: Database = db) {
  return database.transaction(async (tx) => {
    const current = await tx.query.transactions.findFirst({ where: and(eq(transactions.id, id), eq(transactions.userId, userId), isNull(transactions.deletedAt)) });
    if (!current) throw new AppError("TRANSACTION_NOT_FOUND", "El movimiento no existe.", 404);
    const next = { ...current, ...input };
    if (next.amount !== undefined) assertPositiveMoney(next.amount);
    if (next.type === "transfer" && (!next.toAccountId || next.toAccountId === next.accountId)) throw new AppError("INVALID_TRANSFER", "Una transferencia requiere dos cuentas distintas.");
    const oldPosted = current.status === "posted";
    if (oldPosted) await reverse(tx as unknown as typeof db, userId, current);
    const from = await ownedAccount(tx as unknown as typeof db, userId, next.accountId);
    if (next.toAccountId) await ownedAccount(tx as unknown as typeof db, userId, next.toAccountId);
    if (next.categoryId) await ownedCategory(tx as unknown as typeof db, userId, next.categoryId);
    if (next.status === "posted") await apply(tx as unknown as typeof db, from, next);
    const updatedAt = new Date();
    await tx.update(transactions).set({ accountId: next.accountId, toAccountId: next.toAccountId ?? null, categoryId: next.categoryId ?? null, creditCardId: next.creditCardId ?? null, statementId: next.statementId ?? null, type: next.type, amount: next.amount, description: next.description ?? null, merchant: next.merchant ?? null, txDate: next.txDate, effectiveDate: next.effectiveDate ?? null, status: next.status, updatedAt }).where(eq(transactions.id, id));
    await audit(tx as unknown as typeof db, userId, "transaction", id, "transaction.updated", current, next);
    return (await tx.query.transactions.findFirst({ where: eq(transactions.id, id) }))!;
  });
}
async function reverse(tx: typeof db, userId: string, row: typeof transactions.$inferSelect) {
  const from = await ownedAccount(tx as unknown as typeof db, userId, row.accountId); const delta = row.type === "income" || row.type === "adjustment" ? -row.amount : row.amount;
  await tx.update(accounts).set({ balance: from.balance + delta, updatedAt: new Date() }).where(eq(accounts.id, from.id));
  if (row.type === "transfer" && row.toAccountId) { const to = await ownedAccount(tx as unknown as typeof db, userId, row.toAccountId); await tx.update(accounts).set({ balance: to.balance - row.amount, updatedAt: new Date() }).where(eq(accounts.id, to.id)); }
}
async function apply(tx: typeof db, from: Awaited<ReturnType<typeof ownedAccount>>, row: typeof transactions.$inferSelect) {
  const delta = row.type === "income" || row.type === "adjustment" ? row.amount : -row.amount;
  await tx.update(accounts).set({ balance: from.balance + delta, updatedAt: new Date() }).where(eq(accounts.id, from.id));
  if (row.type === "transfer" && row.toAccountId) { const to = await ownedAccount(tx as unknown as typeof db, row.userId, row.toAccountId); await tx.update(accounts).set({ balance: to.balance + row.amount, updatedAt: new Date() }).where(eq(accounts.id, to.id)); }
}
