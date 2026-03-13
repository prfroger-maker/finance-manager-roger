import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { budgetTable } from "@workspace/db/schema";
import { and, eq } from "drizzle-orm";
import {
  GetBudgetQueryParams,
  UpsertBudgetBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  try {
    const now = new Date();
    const query = GetBudgetQueryParams.parse({
      month: req.query.month ? Number(req.query.month) : now.getMonth() + 1,
      year: req.query.year ? Number(req.query.year) : now.getFullYear(),
    });
    const [row] = await db.select().from(budgetTable)
      .where(and(eq(budgetTable.month, query.month!), eq(budgetTable.year, query.year!)));
    if (!row) {
      return res.json({
        id: 0,
        month: query.month,
        year: query.year,
        totalBudget: 0,
        categoryLimits: {},
        createdAt: new Date().toISOString(),
      });
    }
    res.json(mapBudget(row));
  } catch {
    res.status(500).json({ error: "Failed to fetch budget" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = UpsertBudgetBody.parse(req.body);
    const [existing] = await db.select().from(budgetTable)
      .where(and(eq(budgetTable.month, body.month), eq(budgetTable.year, body.year)));

    let row;
    if (existing) {
      [row] = await db.update(budgetTable).set({
        totalBudget: String(body.totalBudget),
        categoryLimits: body.categoryLimits,
      }).where(eq(budgetTable.id, existing.id)).returning();
    } else {
      [row] = await db.insert(budgetTable).values({
        month: body.month,
        year: body.year,
        totalBudget: String(body.totalBudget),
        categoryLimits: body.categoryLimits,
      }).returning();
    }
    res.json(mapBudget(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

function mapBudget(row: any) {
  return {
    id: row.id,
    month: row.month,
    year: row.year,
    totalBudget: parseFloat(row.totalBudget),
    categoryLimits: row.categoryLimits ?? {},
    createdAt: row.createdAt,
  };
}

export default router;
