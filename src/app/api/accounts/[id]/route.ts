import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, AppError } from "@/lib/errors";
import { accountInputSchema } from "@/domain/ledger/schemas";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const { id } = await params; const row = await db.query.accounts.findFirst({ where: and(eq(accounts.id, id), eq(accounts.userId, user.id)) }); if (!row) throw new AppError("ACCOUNT_NOT_FOUND", "La cuenta no existe.", 404); return Response.json(row); } catch (e) { return errorResponse(e); } }
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const { id } = await params; const input = accountInputSchema.partial().parse(await request.json()); const existing = await db.query.accounts.findFirst({ where: and(eq(accounts.id, id), eq(accounts.userId, user.id)) }); if (!existing) throw new AppError("ACCOUNT_NOT_FOUND", "La cuenta no existe.", 404); const row = (await db.update(accounts).set({ ...input, updatedAt: new Date() }).where(and(eq(accounts.id, id), eq(accounts.userId, user.id))).returning())[0]; return Response.json(row); } catch (e) { return errorResponse(e); } }
