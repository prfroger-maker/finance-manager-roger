import { pgTable, serial, text, numeric, integer, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const installmentsTable = pgTable("installments", {
  id: serial("id").primaryKey(),
  purchaseName: text("purchase_name").notNull(),
  provider: text("provider").notNull(),
  totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
  totalInstallments: integer("total_installments").notNull(),
  paidInstallments: integer("paid_installments").notNull().default(0),
  installmentAmount: numeric("installment_amount", { precision: 12, scale: 2 }).notNull(),
  firstPaymentDate: date("first_payment_date").notNull(),
  frequency: text("frequency").notNull().default("monthly"),
  status: text("status").notNull().default("active"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertInstallmentSchema = createInsertSchema(installmentsTable).omit({ id: true, createdAt: true });
export type InsertInstallment = z.infer<typeof insertInstallmentSchema>;
export type Installment = typeof installmentsTable.$inferSelect;
