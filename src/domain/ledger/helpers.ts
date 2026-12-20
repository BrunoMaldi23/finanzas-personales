import { and, eq, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { accounts, auditEvents, categories } from "@/db/schema";
import { AppError } from "@/lib/errors";
import { v4 as uuid } from "uuid";

export async function ownedAccount(database: typeof db, userId: string, id: string) {
  const row = await database.query.accounts.findFirst({ where: and(eq(accounts.id, id), eq(accounts.userId, userId)) });
  if (!row) throw new AppError("ACCOUNT_NOT_FOUND", "La cuenta no existe.", 404);
  return row;
}
export async function ownedCategory(database: typeof db, userId: string, id: string) {
  const row = await database.query.categories.findFirst({ where: and(eq(categories.id, id), or(isNull(categories.userId), eq(categories.userId, userId)), eq(categories.isArchived, false)) });
  if (!row) throw new AppError("CATEGORY_NOT_FOUND", "La categoría no existe.", 404);
  return row;
}
export async function audit(database: typeof db, userId: string, entity: string, entityId: string, action: string, before?: unknown, after?: unknown) {
  await database.insert(auditEvents).values({ id: uuid(), userId, entity, entityId, action, beforeJson: before ? JSON.stringify(before) : null, afterJson: after ? JSON.stringify(after) : null });
}
