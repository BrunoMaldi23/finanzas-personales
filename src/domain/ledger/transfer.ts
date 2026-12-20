import { createTransaction } from "./create-transaction";
import type { z } from "zod";
import type { transferInputSchema } from "./schemas";
type Input = z.infer<typeof transferInputSchema>;
export function transfer(userId: string, input: Input) { return createTransaction(userId, { ...input, type: "transfer", status: "posted", categoryId: null }); }
