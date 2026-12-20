import { and, eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { db } from "@/db";
import { tags } from "@/db/schema";
import { audit } from "@/domain/ledger/helpers";
import { tagInputSchema } from "@/domain/ledger/schemas";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";
export async function GET() { try { const user = await requireUser(); return Response.json(await db.query.tags.findMany({ where: and(eq(tags.userId, user.id), eq(tags.isArchived, false)) })); } catch (e) { return errorResponse(e); } }
export async function POST(request: Request) { try { const user = await requireUser(); const input = tagInputSchema.parse(await request.json()); const created = (await db.insert(tags).values({ id: uuid(), userId: user.id, ...input, color: input.color ?? null }).returning())[0]; await audit(db, user.id, "tag", created.id, "tag.created", undefined, created); return Response.json(created, { status: 201 }); } catch (e) { return errorResponse(e); } }
