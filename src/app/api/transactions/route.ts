import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { transactionInputSchema } from "@/domain/ledger/schemas";
import { createTransaction } from "@/domain/ledger/create-transaction";
export async function GET(request: Request) { try { const user = await requireUser(); const url = new URL(request.url); return Response.json(await db.query.transactions.findMany({ where: and(eq(transactions.userId, user.id), isNull(transactions.deletedAt), url.searchParams.get("from") ? undefined : undefined) })); } catch (e) { return errorResponse(e); } }
export async function POST(request: Request) { try { const user = await requireUser(); const input = transactionInputSchema.parse(await request.json()); return Response.json(await createTransaction(user.id, input), { status: 201 }); } catch (e) { return errorResponse(e); } }
