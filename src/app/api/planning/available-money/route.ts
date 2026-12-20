import { calculateAvailableMoney } from "@/domain/planning/available-money";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
export async function GET(request: Request) { try { const user = await requireUser(); const params = new URL(request.url).searchParams; const horizon = params.get("horizon") as "7_days" | "30_days" | "end_of_month" | null; const from = params.get("from") ?? new Date().toISOString().slice(0, 10); return Response.json(await calculateAvailableMoney(user.id, horizon ?? "30_days", from)); } catch (e) { return errorResponse(e); } }
