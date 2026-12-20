import { v4 as uuid } from "uuid";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { accountInputSchema } from "@/domain/ledger/schemas";
export async function GET() { try { const user = await requireUser(); return Response.json(await db.query.accounts.findMany({ where: eq(accounts.userId, user.id) })); } catch (e) { return errorResponse(e); } }
export async function POST(request: Request) { try { const user = await requireUser(); const input = accountInputSchema.parse(await request.json()); const row = { id: uuid(), userId: user.id, ...input, balance: input.openingBalance }; const created = await db.insert(accounts).values(row).returning(); return Response.json(created[0], { status: 201 }); } catch (e) { return errorResponse(e); } }
