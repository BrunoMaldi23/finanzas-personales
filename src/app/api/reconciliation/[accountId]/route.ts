import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { reconcileAccount } from "@/domain/ledger/reconcile";
export async function POST(request: Request, { params }: { params: Promise<{ accountId: string }> }) { try { const user = await requireUser(); const { accountId } = await params; const body = await request.json().catch(() => ({})) as { correct?: boolean }; return Response.json(await reconcileAccount(user.id, accountId, body.correct === true)); } catch (e) { return errorResponse(e); } }
