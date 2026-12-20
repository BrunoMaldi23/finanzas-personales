import { processDueRecurringTransactions } from "@/domain/planning/recurring";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
export async function POST(request: Request) { try { const user = await requireUser(); const body = await request.json().catch(() => ({})) as { today?: string }; const today = body.today ?? new Date().toISOString().slice(0, 10); return Response.json({ transactions: await processDueRecurringTransactions(user.id, today) }); } catch (e) { return errorResponse(e); } }
