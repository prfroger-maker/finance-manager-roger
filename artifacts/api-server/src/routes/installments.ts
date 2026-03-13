import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { installmentsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  CreateInstallmentBody,
  UpdateInstallmentParams,
  UpdateInstallmentBody,
  DeleteInstallmentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  try {
    const rows = await db.select().from(installmentsTable).orderBy(installmentsTable.createdAt);
    res.json(rows.map(mapInstallment));
  } catch {
    res.status(500).json({ error: "Failed to fetch installments" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreateInstallmentBody.parse(req.body);
    const [row] = await db.insert(installmentsTable).values({
      purchaseName: body.purchaseName,
      provider: body.provider,
      totalAmount: String(body.totalAmount),
      totalInstallments: body.totalInstallments,
      paidInstallments: body.paidInstallments,
      installmentAmount: String(body.installmentAmount),
      firstPaymentDate: body.firstPaymentDate,
      frequency: body.frequency,
      status: body.status,
      notes: body.notes ?? null,
    }).returning();
    res.status(201).json(mapInstallment(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = UpdateInstallmentParams.parse({ id: Number(req.params.id) });
    const body = UpdateInstallmentBody.parse(req.body);
    const [row] = await db.update(installmentsTable).set({
      purchaseName: body.purchaseName,
      provider: body.provider,
      totalAmount: String(body.totalAmount),
      totalInstallments: body.totalInstallments,
      paidInstallments: body.paidInstallments,
      installmentAmount: String(body.installmentAmount),
      firstPaymentDate: body.firstPaymentDate,
      frequency: body.frequency,
      status: body.status,
      notes: body.notes ?? null,
    }).where(eq(installmentsTable.id, id)).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(mapInstallment(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = DeleteInstallmentParams.parse({ id: Number(req.params.id) });
    await db.delete(installmentsTable).where(eq(installmentsTable.id, id));
    res.json({ success: true, message: "Deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete" });
  }
});

function mapInstallment(row: any) {
  const total = parseFloat(row.totalAmount);
  const installAmt = parseFloat(row.installmentAmount);
  const remaining = row.totalInstallments - row.paidInstallments;
  const remainingBalance = remaining * installAmt;

  // Calculate next due date from first payment date + paid installments
  const firstDate = new Date(row.firstPaymentDate);
  const nextDue = new Date(firstDate);
  nextDue.setMonth(nextDue.getMonth() + row.paidInstallments);

  return {
    id: row.id,
    purchaseName: row.purchaseName,
    provider: row.provider,
    totalAmount: total,
    totalInstallments: row.totalInstallments,
    paidInstallments: row.paidInstallments,
    remainingInstallments: remaining,
    installmentAmount: installAmt,
    firstPaymentDate: row.firstPaymentDate,
    nextDueDate: nextDue.toISOString().split("T")[0],
    frequency: row.frequency,
    status: row.status,
    remainingBalance,
    notes: row.notes,
    createdAt: row.createdAt,
  };
}

export default router;
