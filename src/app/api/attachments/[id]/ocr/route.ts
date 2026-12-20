import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { attachments } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/lib/errors";
import { storage } from "@/services/storage";

type GeminiResponse = { candidates?: { content?: { parts?: { text?: string }[] } }[] };
type ReceiptResult = { merchant: string | null; date: string | null; total: number | null; currency: string | null; category: string | null; confidence: number | null; notes: string | null };

const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";

function parseReceipt(text: string): ReceiptResult {
  const cleaned = text.replace(/^```json\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    const value = JSON.parse(cleaned) as Partial<ReceiptResult>;
    return { merchant: typeof value.merchant === "string" ? value.merchant : null, date: typeof value.date === "string" ? value.date : null, total: typeof value.total === "number" ? value.total : null, currency: typeof value.currency === "string" ? value.currency : null, category: typeof value.category === "string" ? value.category : null, confidence: typeof value.confidence === "number" ? value.confidence : null, notes: typeof value.notes === "string" ? value.notes : null };
  } catch {
    throw new AppError("GEMINI_INVALID_RESPONSE", "Gemini no devolvió un resultado estructurado.", 502);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new AppError("GEMINI_NOT_CONFIGURED", "Configura GEMINI_API_KEY para analizar comprobantes.", 503);
    const { id } = await context.params;
    const attachment = await db.query.attachments.findFirst({ where: and(eq(attachments.id, id), eq(attachments.userId, user.id)) });
    if (!attachment) throw new AppError("ATTACHMENT_NOT_FOUND", "El adjunto no existe.", 404);
    if (!attachment.mimeType.startsWith("image/") && attachment.mimeType !== "application/pdf") throw new AppError("UNSUPPORTED_ATTACHMENT", "Gemini solo analiza imágenes y PDF.", 415);
    if (attachment.size > 20 * 1024 * 1024) throw new AppError("ATTACHMENT_TOO_LARGE", "El adjunto supera el límite de 20 MB.", 413);

    await db.update(attachments).set({ ocrStatus: "processing", ocrProvider: "gemini" }).where(eq(attachments.id, id));
    try {
      const bytes = await storage.getObject(attachment.storageKey);
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Analiza este comprobante financiero. Devuelve únicamente JSON válido con estas claves: merchant (string|null), date (YYYY-MM-DD|null), total (number|null), currency (string|null), category (string|null), confidence (number entre 0 y 1|null), notes (string|null). No inventes datos; usa null si no se distinguen." }, { inlineData: { mimeType: attachment.mimeType, data: Buffer.from(bytes).toString("base64") } }] }] }) });
      if (!response.ok) throw new AppError("GEMINI_REQUEST_FAILED", "Gemini no pudo analizar el comprobante.", 502);
      const body = await response.json() as GeminiResponse;
      const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
      if (!text) throw new AppError("GEMINI_EMPTY_RESPONSE", "Gemini no devolvió datos para el comprobante.", 502);
      const result = parseReceipt(text);
      const updated = (await db.update(attachments).set({ ocrStatus: "completed", ocrProvider: "gemini", ocrModel: model, ocrRawJson: JSON.stringify(result) }).where(eq(attachments.id, id)).returning())[0];
      return Response.json({ attachment: updated, result });
    } catch (error) {
      await db.update(attachments).set({ ocrStatus: "failed", ocrProvider: "gemini", ocrModel: model }).where(eq(attachments.id, id));
      throw error;
    }
  } catch (error) { return errorResponse(error); }
}
