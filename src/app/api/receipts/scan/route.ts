import { requireUser } from "@/lib/auth";
import { AppError, errorResponse } from "@/lib/errors";

type GeminiResponse = { candidates?: { content?: { parts?: { text?: string }[] } }[] };
type ReceiptResult = { merchant: string | null; date: string | null; total: number | null; currency: string | null; category: string | null; confidence: number | null; notes: string | null };

function parseReceipt(text: string): ReceiptResult {
  const cleaned = text.replace(/^```json\s*/i, "").replace(/\s*```$/i, "").trim();
  const value = JSON.parse(cleaned) as Partial<ReceiptResult>;
  return { merchant: typeof value.merchant === "string" ? value.merchant : null, date: typeof value.date === "string" ? value.date : null, total: typeof value.total === "number" ? value.total : null, currency: typeof value.currency === "string" ? value.currency : null, category: typeof value.category === "string" ? value.category : null, confidence: typeof value.confidence === "number" ? value.confidence : null, notes: typeof value.notes === "string" ? value.notes : null };
}

export async function POST(request: Request) {
  try {
    await requireUser();
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new AppError("GEMINI_NOT_CONFIGURED", "Gemini no está configurado.", 503);
    const body = await request.json() as { mimeType?: string; data?: string };
    if (!body.mimeType || !body.data || (!body.mimeType.startsWith("image/") && body.mimeType !== "application/pdf")) throw new AppError("UNSUPPORTED_ATTACHMENT", "Selecciona una imagen o PDF válido.", 415);
    const bytes = Buffer.from(body.data, "base64");
    if (bytes.length > 20 * 1024 * 1024) throw new AppError("ATTACHMENT_TOO_LARGE", "La boleta supera el límite de 20 MB.", 413);
    const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey }, body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: "Analiza este comprobante financiero. Devuelve únicamente JSON válido con merchant (string|null), date (YYYY-MM-DD|null), total (number|null), currency (string|null), category (string|null), confidence (number entre 0 y 1|null), notes (string|null). No inventes datos." }, { inlineData: { mimeType: body.mimeType, data: body.data } }] }] }) });
    if (!response.ok) throw new AppError("GEMINI_REQUEST_FAILED", "Gemini no pudo analizar la boleta.", 502);
    const result = parseReceipt(((await response.json()) as GeminiResponse).candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "");
    return Response.json({ result });
  } catch (error) { return errorResponse(error); }
}
