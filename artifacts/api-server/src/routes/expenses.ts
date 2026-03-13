import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { expensesTable } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import {
  CreateExpenseBody,
  UpdateExpenseParams,
  UpdateExpenseBody,
  DeleteExpenseParams,
  ListExpensesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  try {
    const query = ListExpensesQueryParams.parse(req.query);
    let conditions: any[] = [];
    if (query.month !== undefined) {
      conditions.push(sql`EXTRACT(MONTH FROM ${expensesTable.date}) = ${query.month}`);
    }
    if (query.year !== undefined) {
      conditions.push(sql`EXTRACT(YEAR FROM ${expensesTable.date}) = ${query.year}`);
    }
    if (query.category) {
      conditions.push(eq(expensesTable.category, query.category));
    }
    const rows = conditions.length > 0
      ? await db.select().from(expensesTable).where(and(...conditions)).orderBy(expensesTable.date)
      : await db.select().from(expensesTable).orderBy(expensesTable.date);
    res.json(rows.map(mapExpense));
  } catch {
    res.status(500).json({ error: "Failed to fetch expenses" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateExpenseBody.parse(req.body);
    const [row] = await db.insert(expensesTable).values({
      category: body.category,
      amount: String(body.amount),
      date: body.date,
      paymentMethod: body.paymentMethod,
      description: body.description,
      notes: body.notes ?? null,
    }).returning();
    res.status(201).json(mapExpense(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = UpdateExpenseParams.parse({ id: Number(req.params.id) });
    const body = UpdateExpenseBody.parse(req.body);
    const [row] = await db.update(expensesTable).set({
      category: body.category,
      amount: String(body.amount),
      date: body.date,
      paymentMethod: body.paymentMethod,
      description: body.description,
      notes: body.notes ?? null,
    }).where(eq(expensesTable.id, id)).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(mapExpense(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = DeleteExpenseParams.parse({ id: Number(req.params.id) });
    await db.delete(expensesTable).where(eq(expensesTable.id, id));
    res.json({ success: true, message: "Deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete" });
  }
});

function mapExpense(row: any) {
  return {
    id: row.id,
    category: row.category,
    amount: parseFloat(row.amount),
    date: row.date,
    paymentMethod: row.paymentMethod,
    description: row.description,
    notes: row.notes,
    createdAt: row.createdAt,
  };
}

export default router;
