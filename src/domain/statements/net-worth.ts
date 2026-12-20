import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/schema";
export async function netWorth(userId: string) { const rows = await db.query.accounts.findMany({ where: and(eq(accounts.userId, userId), eq(accounts.includeInNetWorth, true), eq(accounts.isArchived, false)) }); const assets = rows.filter((r) => r.type === "asset").reduce((s, r) => s + r.balance, 0); const liabilities = rows.filter((r) => r.type === "liability").reduce((s, r) => s + r.balance, 0); return { assets, liabilities, netWorth: assets - liabilities }; }
