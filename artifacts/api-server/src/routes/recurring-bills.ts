import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { recurringBillsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  CreateRecurringBillBody,
  UpdateRecurringBillParams,
  UpdateRecurringBillBody,
  DeleteRecurringBillParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  try {
    const rows = await db.select().from(recurringBillsTable).orderBy(recurringBillsTable.dueDay);
    res.json(rows.map(mapBill));
  } catch {
    res.status(500).json({ error: "Failed to fetch recurring bills" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateRecurringBillBody.parse(req.body);
    const [row] = await db.insert(recurringBillsTable).values({
      title: body.title,
      amount: String(body.amount),
      dueDay: body.dueDay,
      frequency: body.frequency,
      category: body.category,
      isPaid: body.isPaid,
      reminderEnabled: body.reminderEnabled,
      notes: body.notes ?? null,
    }).returning();
    res.status(201).json(mapBill(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = UpdateRecurringBillParams.parse({ id: Number(req.params.id) });
    const body = UpdateRecurringBillBody.parse(req.body);
    const [row] = await db.update(recurringBillsTable).set({
      title: body.title,
      amount: String(body.amount),
      dueDay: body.dueDay,
      frequency: body.frequency,
      category: body.category,
      isPaid: body.isPaid,
      reminderEnabled: body.reminderEnabled,
      notes: body.notes ?? null,
    }).where(eq(recurringBillsTable.id, id)).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(mapBill(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = DeleteRecurringBillParams.parse({ id: Number(req.params.id) });
    await db.delete(recurringBillsTable).where(eq(recurringBillsTable.id, id));
    res.json({ success: true, message: "Deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete" });
  }
});

function mapBill(row: any) {
  return {
    id: row.id,
    title: row.title,
    amount: parseFloat(row.amount),
    dueDay: row.dueDay,
    frequency: row.frequency,
    category: row.category,
    isPaid: row.isPaid,
    reminderEnabled: row.reminderEnabled,
    notes: row.notes,
    createdAt: row.createdAt,
  };
}

export default router;
