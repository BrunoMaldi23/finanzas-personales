import { and, eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { db, type Database } from "@/db";
import { accounts, transactions } from "@/db/schema";
import { AppError } from "@/lib/errors";
import { assertPositiveMoney } from "@/lib/money";
import { audit, ownedAccount, ownedCategory } from "./helpers";
import type { z } from "zod";
import type { transactionInputSchema } from "./schemas";
type Input = z.infer<typeof transactionInputSchema>;

export async function createTransaction(userId: string, input: Input, database: Database = db) {
  assertPositiveMoney(input.amount);
  return database.transaction(async (tx) => {
    const existing = await tx.query.transactions.findFirst({ where: and(eq(transactions.userId, userId), eq(transactions.idempotencyKey, input.idempotencyKey)) });
    if (existing) return existing;
    const from = await ownedAccount(tx as unknown as typeof db, userId, input.accountId);
    if (input.type === "transfer") {
      if (!input.toAccountId || input.toAccountId === input.accountId) throw new AppError("INVALID_TRANSFER", "Una transferencia requiere dos cuentas distintas.");
      await ownedAccount(tx as unknown as typeof db, userId, input.toAccountId);
    }
    if (input.categoryId) await ownedCategory(tx as unknown as typeof db, userId, input.categoryId);
    if (input.type === "transfer" && input.categoryId) throw new AppError("TRANSFER_CATEGORY_NOT_ALLOWED", "Una transferencia no usa categoría.");
    const id = uuid();
    if (input.creditCardId && input.type !== "expense") throw new AppError("CARD_TRANSACTION_TYPE", "Una compra con tarjeta debe ser un gasto.");
    const row = { id, userId, accountId: input.accountId, toAccountId: input.toAccountId ?? null, categoryId: input.categoryId ?? null, creditCardId: input.creditCardId ?? null, statementId: input.statementId ?? null, type: input.type, amount: input.amount, description: input.description, merchant: input.merchant ?? null, txDate: input.txDate, effectiveDate: input.effectiveDate ?? null, status: input.status, idempotencyKey: input.idempotencyKey, installmentGroupId: input.installmentGroupId ?? null, installmentNumber: input.installmentNumber ?? null, installmentTotal: input.installmentTotal ?? null } as const;
    await tx.insert(transactions).values(row);
    if (input.status === "posted") {
      const delta = input.type === "income" || input.type === "adjustment" ? input.amount : -input.amount;
      await tx.update(accounts).set({ balance: from.balance + delta, updatedAt: new Date() }).where(eq(accounts.id, from.id));
      if (input.type === "transfer" && input.toAccountId) {
        const to = await ownedAccount(tx as unknown as typeof db, userId, input.toAccountId);
        await tx.update(accounts).set({ balance: to.balance + input.amount, updatedAt: new Date() }).where(eq(accounts.id, to.id));
      }
    }
    await audit(tx as unknown as typeof db, userId, "transaction", id, "transaction.created", undefined, row);
    return (await tx.query.transactions.findFirst({ where: eq(transactions.id, id) }))!;
  });
}
