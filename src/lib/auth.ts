import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins";
import nodemailer from "nodemailer";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { db } from "@/db";
import { authSchema } from "@/db/schema";
import { AppError } from "./errors";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "sqlite", schema: authSchema, transaction: true }),
  secret: process.env.BETTER_AUTH_SECRET ?? "development-only-secret-change-me",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    sendResetPassword: async ({ user, url }) => {
      const smtpUser = process.env.SMTP_USER;
      const smtpPass = process.env.SMTP_PASS;
      const smtpFrom = process.env.SMTP_FROM ?? smtpUser;
      if (!smtpUser || !smtpPass || !smtpFrom) throw new Error("SMTP_NOT_CONFIGURED");
      const transporter = nodemailer.createTransport({ service: "gmail", auth: { user: smtpUser, pass: smtpPass } });
      const safeUrl = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      await transporter.sendMail({ from: smtpFrom, to: user.email, subject: "Restablece tu contraseña de Mi Balance", text: `Restablece tu contraseña desde este enlace: ${url}\n\nSi no solicitaste este cambio, ignora este correo.`, html: `<p>Solicitaste restablecer tu contraseña de Mi Balance.</p><p><a href="${safeUrl}">Crear una nueva contraseña</a></p><p>Si no solicitaste este cambio, ignora este correo.</p>` });
    },
  },
  emailVerification: { sendVerificationEmail: async () => undefined },
  account: { accountLinking: { enabled: false } },
  plugins: [admin(), nextCookies()],
});
export async function requireUser(): Promise<{ id: string; email: string; name: string; role?: string | null }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) throw new AppError("UNAUTHORIZED", "Debes iniciar sesión.", 401);
  return session.user;
}
