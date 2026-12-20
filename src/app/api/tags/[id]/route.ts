import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { tags } from "@/db/schema";
import { audit } from "@/domain/ledger/helpers";
import { tagUpdateSchema } from "@/domain/ledger/schemas";
import { requireUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/lib/errors";
async function ownedTag(id: string, userId: string) { const row = await db.query.tags.findFirst({ where: and(eq(tags.id, id), eq(tags.userId, userId), eq(tags.isArchived, false)) }); if (!row) throw new AppError("TAG_NOT_FOUND", "El tag no existe.", 404); return row; }
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const current = await ownedTag((await params).id, user.id); const input = tagUpdateSchema.parse(await request.json()); const updated = (await db.update(tags).set({ ...input, updatedAt: new Date() }).where(eq(tags.id, current.id)).returning())[0]; await audit(db, user.id, "tag", current.id, "tag.updated", current, updated); return Response.json(updated); } catch (e) { return errorResponse(e); } }
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) { try { const user = await requireUser(); const current = await ownedTag((await params).id, user.id); const updated = (await db.update(tags).set({ isArchived: true, updatedAt: new Date() }).where(eq(tags.id, current.id)).returning())[0]; await audit(db, user.id, "tag", current.id, "tag.deleted", current, updated); return Response.json(updated); } catch (e) { return errorResponse(e); } }
