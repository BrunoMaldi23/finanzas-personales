import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mi Balance · Finanzas personales",
  description: "Tu dinero, más claro.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
