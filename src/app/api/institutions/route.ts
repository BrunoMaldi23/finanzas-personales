import { v4 as uuid } from "uuid";
import { db } from "@/db";
import { institutions } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { institutionInputSchema } from "@/domain/ledger/schemas";
export async function GET() { try { await requireUser(); return Response.json(await db.select().from(institutions)); } catch (e) { return errorResponse(e); } }
export async function POST(request: Request) { try { const user = await requireUser(); const input = institutionInputSchema.parse(await request.json()); const row = { id: uuid(), ...input }; const created = await db.insert(institutions).values(row).returning(); void user; return Response.json(created[0], { status: 201 }); } catch (e) { return errorResponse(e); } }
