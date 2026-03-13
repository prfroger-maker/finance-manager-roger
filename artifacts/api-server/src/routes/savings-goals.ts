import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { savingsGoalsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  CreateSavingsGoalBody,
  UpdateSavingsGoalParams,
  UpdateSavingsGoalBody,
  DeleteSavingsGoalParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  try {
    const rows = await db.select().from(savingsGoalsTable).orderBy(savingsGoalsTable.createdAt);
    res.json(rows.map(mapGoal));
  } catch {
    res.status(500).json({ error: "Failed to fetch savings goals" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateSavingsGoalBody.parse(req.body);
    const [row] = await db.insert(savingsGoalsTable).values({
      name: body.name,
      targetAmount: String(body.targetAmount),
      savedAmount: String(body.savedAmount),
      targetDate: body.targetDate,
      notes: body.notes ?? null,
    }).returning();
    res.status(201).json(mapGoal(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = UpdateSavingsGoalParams.parse({ id: Number(req.params.id) });
    const body = UpdateSavingsGoalBody.parse(req.body);
    const [row] = await db.update(savingsGoalsTable).set({
      name: body.name,
      targetAmount: String(body.targetAmount),
      savedAmount: String(body.savedAmount),
      targetDate: body.targetDate,
      notes: body.notes ?? null,
    }).where(eq(savingsGoalsTable.id, id)).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(mapGoal(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = DeleteSavingsGoalParams.parse({ id: Number(req.params.id) });
    await db.delete(savingsGoalsTable).where(eq(savingsGoalsTable.id, id));
    res.json({ success: true, message: "Deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete" });
  }
});

function mapGoal(row: any) {
  const target = parseFloat(row.targetAmount);
  const saved = parseFloat(row.savedAmount);
  const remaining = Math.max(0, target - saved);
  const progress = target > 0 ? Math.min(100, (saved / target) * 100) : 0;
  return {
    id: row.id,
    name: row.name,
    targetAmount: target,
    savedAmount: saved,
    remainingAmount: remaining,
    targetDate: row.targetDate,
    progressPercent: Math.round(progress * 10) / 10,
    notes: row.notes,
    createdAt: row.createdAt,
  };
}

export default router;
