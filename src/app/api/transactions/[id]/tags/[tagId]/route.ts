import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { removeTransactionTag } from "@/domain/ledger/transaction-tags";
import { audit } from "@/domain/ledger/helpers";
import { db } from "@/db";
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; tagId: string }> }) { try { const user = await requireUser(); const { id, tagId } = await params; const result = await removeTransactionTag(user.id, id, tagId); await audit(db, user.id, "transaction", id, "transaction.tag_removed", undefined, result); return Response.json(result); } catch (e) { return errorResponse(e); } }
