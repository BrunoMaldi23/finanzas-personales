import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { transferInputSchema } from "@/domain/ledger/schemas";
import { transfer } from "@/domain/ledger/transfer";
export async function POST(request: Request) { try { const user = await requireUser(); return Response.json(await transfer(user.id, transferInputSchema.parse(await request.json())), { status: 201 }); } catch (e) { return errorResponse(e); } }
