import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { installmentsInputSchema } from "@/domain/ledger/schemas";
import { createInstallments } from "@/domain/ledger/installments";
export async function POST(request: Request) { try { const user = await requireUser(); return Response.json(await createInstallments(user.id, installmentsInputSchema.parse(await request.json())), { status: 201 }); } catch (e) { return errorResponse(e); } }
