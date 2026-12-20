import { v4 as uuid } from "uuid";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
const seed: Array<{ name: string; kind: "income" | "expense" }> = [...["Sueldo", "Trabajos extra", "Ventas", "Intereses", "Reembolsos", "Otros ingresos"].map((name) => ({ name, kind: "income" as const })), ...["Supermercado", "Restaurantes", "Transporte", "Combustible", "Vivienda", "Servicios básicos", "Internet", "Telefonía", "Salud", "Farmacia", "Educación", "Ropa", "Entretenimiento", "Suscripciones", "Deudas", "Mascotas", "Regalos", "Viajes", "Otros gastos"].map((name) => ({ name, kind: "expense" as const }))];
for (const item of seed) { const found = await db.query.categories.findFirst({ where: and(eq(categories.name, item.name), eq(categories.kind, item.kind), eq(categories.isSystem, true)) }); if (!found) await db.insert(categories).values({ id: uuid(), userId: null, isSystem: true, isArchived: false, ...item }); }
console.log(`Seed completado: ${seed.length} categorías base verificadas.`);
