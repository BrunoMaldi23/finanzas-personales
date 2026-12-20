import { and, eq, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { creditCardStatements, recurringRules, transactions } from "@/db/schema";
import { getUpcomingCardPayments } from "@/domain/cards/upcoming-payments";
import { getFinancialCalendar, type CalendarEvent } from "@/domain/planning/calendar";
import { previewRecurringTransactions } from "@/domain/planning/recurring";
import { requireUser } from "@/lib/auth";
import { errorResponse } from "@/lib/errors";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const params = new URL(request.url).searchParams;
    const from = params.get("from") ?? new Date().toISOString().slice(0, 10);
    const to = params.get("to") ?? from;
    const [rows, rules, statements] = await Promise.all([
      db.query.transactions.findMany({ where: and(eq(transactions.userId, user.id), gte(transactions.txDate, from), lte(transactions.txDate, to), isNull(transactions.deletedAt)) }),
      db.query.recurringRules.findMany({ where: and(eq(recurringRules.userId, user.id), eq(recurringRules.isActive, true)) }),
      db.query.creditCardStatements.findMany({ where: and(eq(creditCardStatements.userId, user.id), gte(creditCardStatements.dueDate, from), lte(creditCardStatements.dueDate, to)) }),
    ]);
    const materialized = new Set(rows.map((row) => row.idempotencyKey));
    const events: CalendarEvent[] = rows.map((row) => ({ id: row.id, type: row.installmentGroupId ? "installment" : "transaction", date: row.txDate, amount: row.amount, direction: row.type === "income" ? "in" : "out", title: row.description ?? row.merchant ?? row.type, sourceType: "transaction", sourceId: row.id, status: row.status }));
    for (const item of previewRecurringTransactions(rules, from, to)) if (!materialized.has(`recurring:${item.ruleId}:${item.date}`)) events.push({ id: `recurring:${item.ruleId}:${item.date}`, type: "recurring", date: item.date, amount: item.amount, direction: item.type === "income" ? "in" : "out", title: item.description, sourceType: "recurring", sourceId: item.ruleId, status: "projected" });
    for (const payment of getUpcomingCardPayments(statements, from, to)) events.push({ id: `card:${payment.statementId}`, type: "card_due", date: payment.dueDate, amount: payment.amountDue, direction: "out", title: "Pago de tarjeta", sourceType: "card_statement", sourceId: payment.statementId, status: "scheduled" });
    return Response.json(getFinancialCalendar({ userId: user.id, from, to, events }));
  } catch (e) { return errorResponse(e); }
}
