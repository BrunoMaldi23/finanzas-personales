import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { db } from "@/db";
import { authSchema } from "@/db/schema";
import { AppError } from "./errors";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "sqlite", schema: authSchema, transaction: true }),
  secret: process.env.BETTER_AUTH_SECRET ?? "development-only-secret-change-me",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  emailAndPassword: { enabled: true, requireEmailVerification: false },
  emailVerification: { sendVerificationEmail: async () => undefined },
  account: { accountLinking: { enabled: false } },
  plugins: [admin(), nextCookies()],
});
export async function requireUser(): Promise<{ id: string; email: string; name: string; role?: string | null }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) throw new AppError("UNAUTHORIZED", "Debes iniciar sesión.", 401);
  return session.user;
}
