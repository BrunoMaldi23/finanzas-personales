import { and, eq, isNull } from "drizzle-orm";
import { db, type Database } from "@/db";
import { accounts, auditEvents, transactions } from "@/db/schema";
import { ownedAccount } from "./helpers";
import { v4 as uuid } from "uuid";
export async function reconcileAccount(userId: string, accountId: string, correct = false, database: Database = db) {
  return database.transaction(async (tx) => {
    const account = await ownedAccount(tx as unknown as typeof db, userId, accountId);
    const rows = await tx.query.transactions.findMany({ where: and(eq(transactions.userId, userId), eq(transactions.accountId, accountId), eq(transactions.status, "posted"), isNull(transactions.deletedAt)) });
    const impact = rows.reduce((sum, row) => sum + (row.type === "income" || row.type === "adjustment" ? row.amount : -row.amount), 0);
    const expectedBalance = account.openingBalance + impact; const difference = account.balance - expectedBalance;
    if (correct && difference !== 0) { await tx.update(accounts).set({ balance: expectedBalance, updatedAt: new Date() }).where(eq(accounts.id, accountId)); await tx.insert(auditEvents).values({ id: uuid(), userId, entity: "account", entityId: accountId, action: "account.reconciled", beforeJson: JSON.stringify({ balance: account.balance }), afterJson: JSON.stringify({ balance: expectedBalance, difference }) }); }
    return { accountId, openingBalance: account.openingBalance, calculatedBalance: expectedBalance, storedBalance: account.balance, difference, isReconciled: difference === 0, corrected: correct && difference !== 0 };
  });
}
