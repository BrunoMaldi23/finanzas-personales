import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { transactionTagsSchema } from "@/domain/ledger/schemas";
import { setTransactionTags } from "@/domain/ledger/transaction-tags";
import { audit } from "@/domain/ledger/helpers";
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const transactionId = (await params).id; const result = await setTransactionTags(user.id, transactionId, transactionTagsSchema.parse(await request.json()).tagIds); await audit((await import("@/db")).db, user.id, "transaction", transactionId, "transaction.tags_replaced", undefined, result); return Response.json(result); } catch (e) { return errorResponse(e); } }
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const transactionId = (await params).id; const { tagId } = await request.json() as { tagId: string }; const { addTransactionTag } = await import("@/domain/ledger/transaction-tags"); const result = await addTransactionTag(user.id, transactionId, tagId); await audit((await import("@/db")).db, user.id, "transaction", transactionId, "transaction.tag_added", undefined, result); return Response.json(result, { status: 201 }); } catch (e) { return errorResponse(e); } }
