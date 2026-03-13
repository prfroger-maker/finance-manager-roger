import { pgTable, serial, text, numeric, date, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const paypalTransactionsTable = pgTable("paypal_transactions", {
  id: serial("id").primaryKey(),
  transactionId: text("transaction_id"),
  date: date("date").notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("USD"),
  type: text("type").notNull(),
  transactionType: text("transaction_type").notNull(),
  category: text("category").notNull().default("other"),
  status: text("status").notNull().default("completed"),
  isInstallment: boolean("is_installment").notNull().default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPaypalTransactionSchema = createInsertSchema(paypalTransactionsTable).omit({ id: true, createdAt: true });
export type InsertPaypalTransaction = z.infer<typeof insertPaypalTransactionSchema>;
export type PaypalTransaction = typeof paypalTransactionsTable.$inferSelect;
