import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, AppError } from "@/lib/errors";
import { updateTransactionSchema } from "@/domain/ledger/schemas";
import { updateTransaction } from "@/domain/ledger/update-transaction";
import { deleteTransaction } from "@/domain/ledger/delete-transaction";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const { id } = await params; const row = await db.query.transactions.findFirst({ where: and(eq(transactions.id, id), eq(transactions.userId, user.id), isNull(transactions.deletedAt)) }); if (!row) throw new AppError("TRANSACTION_NOT_FOUND", "El movimiento no existe.", 404); return Response.json(row); } catch (e) { return errorResponse(e); } }
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const { id } = await params; return Response.json(await updateTransaction(user.id, id, updateTransactionSchema.parse(await request.json()))); } catch (e) { return errorResponse(e); } }
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const { id } = await params; return Response.json(await deleteTransaction(user.id, id)); } catch (e) { return errorResponse(e); } }
