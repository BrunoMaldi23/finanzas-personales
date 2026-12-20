import { and, eq } from "drizzle-orm";
import { db, type Database } from "@/db";
import { tags, transactionTags, transactions } from "@/db/schema";
import { AppError } from "@/lib/errors";

async function ownedTransaction(database: Database, userId: string, transactionId: string) {
  const row = await database.query.transactions.findFirst({ where: and(eq(transactions.id, transactionId), eq(transactions.userId, userId)) });
  if (!row) throw new AppError("TRANSACTION_NOT_FOUND", "El movimiento no existe.", 404);
  return row;
}
async function ownedTag(database: Database, userId: string, tagId: string) {
  const row = await database.query.tags.findFirst({ where: and(eq(tags.id, tagId), eq(tags.userId, userId), eq(tags.isArchived, false)) });
  if (!row) throw new AppError("TAG_NOT_FOUND", "El tag no existe.", 404);
  return row;
}
export async function addTransactionTag(userId: string, transactionId: string, tagId: string, database: Database = db) {
  await ownedTransaction(database, userId, transactionId); await ownedTag(database, userId, tagId);
  const existing = await database.query.transactionTags.findFirst({ where: and(eq(transactionTags.transactionId, transactionId), eq(transactionTags.tagId, tagId)) });
  if (!existing) await database.insert(transactionTags).values({ transactionId, tagId });
  return { transactionId, tagId };
}
export async function removeTransactionTag(userId: string, transactionId: string, tagId: string, database: Database = db) {
  await ownedTransaction(database, userId, transactionId); await ownedTag(database, userId, tagId);
  await database.delete(transactionTags).where(and(eq(transactionTags.transactionId, transactionId), eq(transactionTags.tagId, tagId)));
  return { transactionId, tagId };
}
export async function setTransactionTags(userId: string, transactionId: string, tagIds: string[], database: Database = db) {
  return database.transaction(async (tx) => { await ownedTransaction(tx as unknown as Database, userId, transactionId); const uniqueIds = [...new Set(tagIds)]; for (const tagId of uniqueIds) await ownedTag(tx as unknown as Database, userId, tagId); await tx.delete(transactionTags).where(eq(transactionTags.transactionId, transactionId)); if (uniqueIds.length) await tx.insert(transactionTags).values(uniqueIds.map((tagId) => ({ transactionId, tagId }))); return uniqueIds.map((tagId) => ({ transactionId, tagId })); });
}
