import { relations, sql } from "drizzle-orm";
import { integer, index, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
};

export const user = sqliteTable("user", {
  id: text("id").primaryKey(), name: text("name").notNull(), email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false), image: text("image"), role: text("role").notNull().default("user"), banned: integer("banned", { mode: "boolean" }).notNull().default(false), banReason: text("ban_reason"), banExpires: integer("ban_expires", { mode: "timestamp_ms" }), ...timestamps,
});
export const session = sqliteTable("session", {
  id: text("id").primaryKey(), expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(), token: text("token").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(), updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(), ipAddress: text("ip_address"), userAgent: text("user_agent"), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), impersonatedBy: text("impersonated_by"),
});
export const account = sqliteTable("account", {
  id: text("id").primaryKey(), accountId: text("account_id").notNull(), providerId: text("provider_id").notNull(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), accessToken: text("access_token"), refreshToken: text("refresh_token"), idToken: text("id_token"), accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }), refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }), scope: text("scope"), password: text("password"), createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(), updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});
export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(), identifier: text("identifier").notNull(), value: text("value").notNull(), expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(), createdAt: integer("created_at", { mode: "timestamp_ms" }), updatedAt: integer("updated_at", { mode: "timestamp_ms" }),
});
export const institutions = sqliteTable("institutions", {
  id: text("id").primaryKey(), name: text("name").notNull(), type: text("type", { enum: ["bank", "wallet", "cash", "other"] }).notNull(), country: text("country").notNull().default("CL"), logoKey: text("logo_key"), ...timestamps,
});
export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), institutionId: text("institution_id").references(() => institutions.id, { onDelete: "set null" }), name: text("name").notNull(), type: text("type", { enum: ["asset", "liability"] }).notNull(), subtype: text("subtype", { enum: ["checking", "savings", "time_deposit", "cash", "wallet", "credit_card", "mortgage", "loan", "personal_debt", "other"] }).notNull(), currency: text("currency").notNull().default("CLP"), openingBalance: integer("opening_balance").notNull().default(0), balance: integer("balance").notNull().default(0), includeInNetWorth: integer("include_in_net_worth", { mode: "boolean" }).notNull().default(true), isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false), ...timestamps,
}, (t) => [index("accounts_user_idx").on(t.userId), index("accounts_user_type_idx").on(t.userId, t.type), index("accounts_user_archived_idx").on(t.userId, t.isArchived)]);
export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(), userId: text("user_id").references(() => user.id, { onDelete: "cascade" }), name: text("name").notNull(), kind: text("kind", { enum: ["income", "expense"] }).notNull(), color: text("color"), icon: text("icon"), isSystem: integer("is_system", { mode: "boolean" }).notNull().default(false), isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false), ...timestamps,
});
export const transactions = sqliteTable("transactions", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), accountId: text("account_id").notNull().references(() => accounts.id), toAccountId: text("to_account_id").references(() => accounts.id), categoryId: text("category_id").references(() => categories.id, { onDelete: "set null" }), creditCardId: text("credit_card_id"), statementId: text("statement_id"), type: text("type", { enum: ["income", "expense", "transfer", "adjustment"] }).notNull(), amount: integer("amount").notNull(), description: text("description"), merchant: text("merchant"), txDate: text("tx_date").notNull(), effectiveDate: text("effective_date"), status: text("status", { enum: ["posted", "projected"] }).notNull().default("posted"), installmentGroupId: text("installment_group_id"), installmentNumber: integer("installment_number"), installmentTotal: integer("installment_total"), idempotencyKey: text("idempotency_key").notNull(), ...timestamps, deletedAt: integer("deleted_at", { mode: "timestamp_ms" }),
}, (t) => [index("transactions_user_date_idx").on(t.userId, t.txDate), index("transactions_user_type_date_idx").on(t.userId, t.type, t.txDate), index("transactions_installment_idx").on(t.userId, t.installmentGroupId), uniqueIndex("transactions_user_idempotency_idx").on(t.userId, t.idempotencyKey)]);
export const auditEvents = sqliteTable("audit_events", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), entity: text("entity").notNull(), entityId: text("entity_id").notNull(), action: text("action").notNull(), beforeJson: text("before_json"), afterJson: text("after_json"), createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`),
});

export const creditCards = sqliteTable("credit_cards", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), accountId: text("account_id").notNull().references(() => accounts.id), institutionId: text("institution_id").references(() => institutions.id, { onDelete: "set null" }), name: text("name").notNull(), lastFourDigits: text("last_four_digits"), creditLimit: integer("credit_limit").notNull(), billingDay: integer("billing_day").notNull(), paymentDay: integer("payment_day").notNull(), currency: text("currency").notNull().default("CLP"), isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false), ...timestamps,
}, (t) => [index("credit_cards_user_idx").on(t.userId), uniqueIndex("credit_cards_user_account_idx").on(t.userId, t.accountId)]);
export const creditCardStatements = sqliteTable("credit_card_statements", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), creditCardId: text("credit_card_id").notNull().references(() => creditCards.id, { onDelete: "cascade" }), periodYear: integer("period_year").notNull(), periodMonth: integer("period_month").notNull(), billingDate: text("billing_date").notNull(), dueDate: text("due_date").notNull(), openingBalance: integer("opening_balance").notNull().default(0), purchases: integer("purchases").notNull().default(0), payments: integer("payments").notNull().default(0), closingBalance: integer("closing_balance").notNull().default(0), status: text("status", { enum: ["open", "closed", "paid"] }).notNull().default("open"), ...timestamps,
}, (t) => [uniqueIndex("statements_user_card_period_idx").on(t.userId, t.creditCardId, t.periodYear, t.periodMonth)]);
export const recurringRules = sqliteTable("recurring_rules", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), accountId: text("account_id").notNull().references(() => accounts.id), categoryId: text("category_id").references(() => categories.id, { onDelete: "set null" }), type: text("type", { enum: ["income", "expense"] }).notNull(), amount: integer("amount").notNull(), description: text("description").notNull(), merchant: text("merchant"), frequency: text("frequency", { enum: ["weekly", "monthly", "yearly"] }).notNull(), interval: integer("interval").notNull().default(1), dayOfWeek: integer("day_of_week"), dayOfMonth: integer("day_of_month"), startDate: text("start_date").notNull(), endDate: text("end_date"), nextRunDate: text("next_run_date").notNull(), autoCreate: integer("auto_create", { mode: "boolean" }).notNull().default(false), isActive: integer("is_active", { mode: "boolean" }).notNull().default(true), ...timestamps,
}, (t) => [index("recurring_user_next_run_idx").on(t.userId, t.nextRunDate)]);
export const budgets = sqliteTable("budgets", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), categoryId: text("category_id").notNull().references(() => categories.id), year: integer("year").notNull(), month: integer("month").notNull(), limitAmount: integer("limit_amount").notNull(), rolloverEnabled: integer("rollover_enabled", { mode: "boolean" }).notNull().default(false), isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false), ...timestamps,
}, (t) => [uniqueIndex("budgets_user_category_period_idx").on(t.userId, t.categoryId, t.year, t.month)]);
export const savingsGoals = sqliteTable("savings_goals", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), name: text("name").notNull(), targetAmount: integer("target_amount").notNull(), targetDate: text("target_date"), linkedAccountId: text("linked_account_id").references(() => accounts.id, { onDelete: "set null" }), status: text("status", { enum: ["active", "completed", "paused", "archived"] }).notNull().default("active"), ...timestamps,
}, (t) => [index("goals_user_idx").on(t.userId)]);
export const goalContributions = sqliteTable("goal_contributions", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), goalId: text("goal_id").notNull().references(() => savingsGoals.id, { onDelete: "cascade" }), transactionId: text("transaction_id").references(() => transactions.id, { onDelete: "set null" }), amount: integer("amount").notNull(), date: text("date").notNull(), ...timestamps,
}, (t) => [index("goal_contributions_user_goal_idx").on(t.userId, t.goalId)]);
export const tags = sqliteTable("tags", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), name: text("name").notNull(), color: text("color"), isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false), ...timestamps,
}, (t) => [uniqueIndex("tags_user_name_idx").on(t.userId, t.name)]);
export const transactionTags = sqliteTable("transaction_tags", {
  transactionId: text("transaction_id").notNull().references(() => transactions.id, { onDelete: "cascade" }), tagId: text("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
}, (t) => [uniqueIndex("transaction_tags_unique_idx").on(t.transactionId, t.tagId)]);
export const attachments = sqliteTable("attachments", {
  id: text("id").primaryKey(), userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), transactionId: text("transaction_id").notNull().references(() => transactions.id, { onDelete: "cascade" }), type: text("type", { enum: ["receipt", "invoice", "transfer_proof", "warranty", "other"] }).notNull(), storageKey: text("storage_key").notNull(), hash: text("hash").notNull(), mimeType: text("mime_type").notNull(), size: integer("size").notNull(), ocrStatus: text("ocr_status", { enum: ["pending", "processing", "completed", "failed", "not_requested"] }).notNull().default("not_requested"), ocrProvider: text("ocr_provider"), ocrModel: text("ocr_model"), ocrRawJson: text("ocr_raw_json"), ...timestamps,
}, (t) => [index("attachments_user_idx").on(t.userId), index("attachments_hash_idx").on(t.userId, t.hash)]);

export const userRelations = relations(user, ({ many }) => ({ accounts: many(accounts), transactions: many(transactions), categories: many(categories), auditEvents: many(auditEvents) }));
export const accountRelations = relations(accounts, ({ one, many }) => ({ user: one(user, { fields: [accounts.userId], references: [user.id] }), institution: one(institutions, { fields: [accounts.institutionId], references: [institutions.id] }), transactions: many(transactions, { relationName: "fromAccount" }) }));
export const transactionRelations = relations(transactions, ({ one }) => ({ user: one(user, { fields: [transactions.userId], references: [user.id] }), account: one(accounts, { fields: [transactions.accountId], references: [accounts.id], relationName: "fromAccount" }), toAccount: one(accounts, { fields: [transactions.toAccountId], references: [accounts.id], relationName: "toAccount" }), category: one(categories, { fields: [transactions.categoryId], references: [categories.id] }) }));
export const authSchema = { user, session, account, verification };
export const appSchema = { user, session, account, verification, institutions, accounts, categories, transactions, auditEvents, creditCards, creditCardStatements, recurringRules, budgets, savingsGoals, goalContributions, tags, transactionTags, attachments };
