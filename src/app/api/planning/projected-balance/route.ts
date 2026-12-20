import { calculateProjectedBalance } from "@/domain/projections";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
export async function GET(request: Request) { try { const user = await requireUser(); const params = new URL(request.url).searchParams; const horizon = (params.get("horizon") ?? (params.get("to") ? "custom" : "30_days")) as "7_days" | "30_days" | "end_of_month" | "custom"; const from = params.get("from") ?? new Date().toISOString().slice(0, 10); return Response.json(await calculateProjectedBalance(user.id, params.get("accountId") ?? undefined, horizon, from, params.get("to") ?? undefined)); } catch (e) { return errorResponse(e); } }
