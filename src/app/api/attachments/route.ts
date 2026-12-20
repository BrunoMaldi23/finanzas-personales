import { and, eq, isNull, lt } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import { db } from "@/db";
import { attachments, transactions } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { errorResponse, AppError } from "@/lib/errors";
import { storage } from "@/services/storage";

type AttachmentType = "receipt" | "invoice" | "transfer_proof" | "warranty" | "other";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const url = new URL(request.url);
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 50)));
    const cursor = url.searchParams.get("cursor");
    const rows = await db.query.attachments.findMany({ where: and(eq(attachments.userId, user.id), cursor ? lt(attachments.createdAt, new Date(cursor)) : undefined), limit });
    const data = await Promise.all(rows.map(async (row) => ({ ...row, readUrl: await storage.createReadUrl(row.storageKey) })));
    return Response.json({ data, nextCursor: rows.length === limit ? rows.at(-1)?.createdAt.toISOString() : null });
  } catch (e) { return errorResponse(e); }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json() as { transactionId: string; type: AttachmentType; hash: string; mimeType: string; size: number };
    if (!body.transactionId || !body.mimeType || !body.hash || !Number.isFinite(body.size) || body.size <= 0) throw new AppError("INVALID_ATTACHMENT", "Los datos del adjunto no son válidos.", 400);
    const tx = await db.query.transactions.findFirst({ where: and(eq(transactions.id, body.transactionId), eq(transactions.userId, user.id), isNull(transactions.deletedAt)) });
    if (!tx) throw new AppError("TRANSACTION_NOT_FOUND", "El movimiento no existe.", 404);
    const id = uuid();
    const storageKey = `attachments/${user.id}/${id}`;
    const uploadUrl = await storage.createUploadUrl(storageKey, body.mimeType);
    const attachment = (await db.insert(attachments).values({ id, userId: user.id, transactionId: body.transactionId, type: body.type, storageKey, hash: body.hash, mimeType: body.mimeType, size: body.size, ocrStatus: "not_requested" }).returning())[0];
    return Response.json({ attachment, uploadUrl }, { status: 201 });
  } catch (e) { return errorResponse(e); }
}
