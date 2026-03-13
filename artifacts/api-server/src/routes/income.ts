import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { incomeTable } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import {
  CreateIncomeBody,
  GetIncomeParams,
  UpdateIncomeParams,
  UpdateIncomeBody,
  DeleteIncomeParams,
  ListIncomeQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  try {
    const query = ListIncomeQueryParams.parse(req.query);
    let conditions: any[] = [];
    if (query.month !== undefined) {
      conditions.push(sql`EXTRACT(MONTH FROM ${incomeTable.date}) = ${query.month}`);
    }
    if (query.year !== undefined) {
      conditions.push(sql`EXTRACT(YEAR FROM ${incomeTable.date}) = ${query.year}`);
    }
    const rows = conditions.length > 0
      ? await db.select().from(incomeTable).where(and(...conditions)).orderBy(incomeTable.date)
      : await db.select().from(incomeTable).orderBy(incomeTable.date);
    res.json(rows.map(mapIncome));
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch income" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateIncomeBody.parse(req.body);
    const [row] = await db.insert(incomeTable).values({
      category: body.category,
      amount: String(body.amount),
      date: body.date,
      description: body.description,
      notes: body.notes ?? null,
    }).returning();
    res.status(201).json(mapIncome(row));
  } catch (err) {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = GetIncomeParams.parse({ id: Number(req.params.id) });
    const [row] = await db.select().from(incomeTable).where(eq(incomeTable.id, id));
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(mapIncome(row));
  } catch {
    res.status(500).json({ error: "Failed to fetch income" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = UpdateIncomeParams.parse({ id: Number(req.params.id) });
    const body = UpdateIncomeBody.parse(req.body);
    const [row] = await db.update(incomeTable).set({
      category: body.category,
      amount: String(body.amount),
      date: body.date,
      description: body.description,
      notes: body.notes ?? null,
    }).where(eq(incomeTable.id, id)).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(mapIncome(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = DeleteIncomeParams.parse({ id: Number(req.params.id) });
    await db.delete(incomeTable).where(eq(incomeTable.id, id));
    res.json({ success: true, message: "Deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete" });
  }
});

function mapIncome(row: any) {
  return {
    id: row.id,
    category: row.category,
    amount: parseFloat(row.amount),
    date: row.date,
    description: row.description,
    notes: row.notes,
    createdAt: row.createdAt,
  };
}

export default router;
