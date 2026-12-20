import { and, eq, isNull, or } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
import { categoryInputSchema } from "@/domain/ledger/schemas";
export async function GET() { try { const user = await requireUser(); return Response.json(await db.query.categories.findMany({ where: and(or(isNull(categories.userId), eq(categories.userId, user.id)), eq(categories.isArchived, false)) })); } catch (e) { return errorResponse(e); } }
export async function POST(request: Request) { try { const user = await requireUser(); const input = categoryInputSchema.parse(await request.json()); const created = await db.insert(categories).values({ id: uuid(), userId: user.id, ...input, isSystem: false }).returning(); return Response.json(created[0], { status: 201 }); } catch (e) { return errorResponse(e); } }
