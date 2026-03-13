import { pgTable, serial, text, numeric, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const recurringBillsTable = pgTable("recurring_bills", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  dueDay: integer("due_day").notNull(),
  frequency: text("frequency").notNull().default("monthly"),
  category: text("category").notNull(),
  isPaid: boolean("is_paid").notNull().default(false),
  reminderEnabled: boolean("reminder_enabled").notNull().default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRecurringBillSchema = createInsertSchema(recurringBillsTable).omit({ id: true, createdAt: true });
export type InsertRecurringBill = z.infer<typeof insertRecurringBillSchema>;
export type RecurringBill = typeof recurringBillsTable.$inferSelect;
