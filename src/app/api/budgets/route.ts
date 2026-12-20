import { and, eq, gte, isNull, lte } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { db } from "@/db";
import { budgets, transactions } from "@/db/schema";
import { audit } from "@/domain/ledger/helpers";
import { budgetInputSchema } from "@/domain/ledger/schemas";
import { getBudgetStatus } from "@/domain/planning/budget";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
export async function GET() { try { const user = await requireUser(); const rows = await db.query.budgets.findMany({ where: and(eq(budgets.userId, user.id), eq(budgets.isArchived, false)) }); const result = await Promise.all(rows.map(async (budget) => { const from = `${budget.year}-${String(budget.month).padStart(2, "0")}-01`; const to = `${budget.year}-${String(budget.month).padStart(2, "0")}-31`; const txs = await db.query.transactions.findMany({ where: and(eq(transactions.userId, user.id), eq(transactions.categoryId, budget.categoryId), eq(transactions.type, "expense"), eq(transactions.status, "posted"), gte(transactions.txDate, from), lte(transactions.txDate, to), isNull(transactions.deletedAt)) }); return { ...budget, ...getBudgetStatus(txs.reduce((s, t) => s + t.amount, 0), budget.limitAmount) }; })); return Response.json(result); } catch (e) { return errorResponse(e); } }
export async function POST(request: Request) { try { const user = await requireUser(); const input = budgetInputSchema.parse(await request.json()); const created = (await db.insert(budgets).values({ id: uuid(), userId: user.id, ...input }).returning())[0]; await audit(db, user.id, "budget", created.id, "budget.created", undefined, created); return Response.json(created, { status: 201 }); } catch (e) { return errorResponse(e); } }
