import { and, eq, isNull } from "drizzle-orm";
import { db, type Database } from "@/db";
import { accounts, transactions } from "@/db/schema";
import { AppError } from "@/lib/errors";
import { audit, ownedAccount } from "./helpers";

export async function deleteTransaction(userId: string, id: string, database: Database = db) {
  return database.transaction(async (tx) => {
    const row = await tx.query.transactions.findFirst({ where: and(eq(transactions.id, id), eq(transactions.userId, userId), isNull(transactions.deletedAt)) });
    if (!row) throw new AppError("TRANSACTION_NOT_FOUND", "El movimiento no existe.", 404);
    if (row.status === "posted") {
      const from = await ownedAccount(tx as unknown as typeof db, userId, row.accountId);
      const delta = row.type === "income" || row.type === "adjustment" ? -row.amount : row.amount;
      await tx.update(accounts).set({ balance: from.balance + delta, updatedAt: new Date() }).where(eq(accounts.id, from.id));
      if (row.type === "transfer" && row.toAccountId) { const to = await ownedAccount(tx as unknown as typeof db, userId, row.toAccountId); await tx.update(accounts).set({ balance: to.balance - row.amount, updatedAt: new Date() }).where(eq(accounts.id, to.id)); }
    }
    const deletedAt = new Date(); await tx.update(transactions).set({ deletedAt, updatedAt: deletedAt }).where(eq(transactions.id, id));
    await audit(tx as unknown as typeof db, userId, "transaction", id, "transaction.deleted", row, { deletedAt });
    return { ...row, deletedAt };
  });
}
