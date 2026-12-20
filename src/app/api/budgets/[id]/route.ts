import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { budgets } from "@/db/schema";
import { audit } from "@/domain/ledger/helpers";
import { budgetInputSchema } from "@/domain/ledger/schemas";
import { requireUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/lib/errors";
async function ownedBudget(id: string, userId: string) { const row = await db.query.budgets.findFirst({ where: and(eq(budgets.id, id), eq(budgets.userId, userId), eq(budgets.isArchived, false)) }); if (!row) throw new AppError("BUDGET_NOT_FOUND", "El presupuesto no existe.", 404); return row; }
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const current = await ownedBudget((await params).id, user.id); const input = budgetInputSchema.partial().parse(await request.json()); const updated = (await db.update(budgets).set({ ...input, updatedAt: new Date() }).where(eq(budgets.id, current.id)).returning())[0]; await audit(db, user.id, "budget", current.id, "budget.updated", current, updated); return Response.json(updated); } catch (e) { return errorResponse(e); } }
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const current = await ownedBudget((await params).id, user.id); const updated = (await db.update(budgets).set({ isArchived: true, updatedAt: new Date() }).where(eq(budgets.id, current.id)).returning())[0]; await audit(db, user.id, "budget", current.id, "budget.deleted_or_archived", current, updated); return Response.json(updated); } catch (e) { return errorResponse(e); } }
