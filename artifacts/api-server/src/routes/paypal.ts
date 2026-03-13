import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { paypalTransactionsTable } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import {
  CreatePaypalTransactionBody,
  UpdatePaypalTransactionParams,
  UpdatePaypalTransactionBody,
  DeletePaypalTransactionParams,
  ListPaypalTransactionsQueryParams,
  ImportPaypalCsvBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  try {
    const query = ListPaypalTransactionsQueryParams.parse(req.query);
    let conditions: any[] = [];
    if (query.month !== undefined) {
      conditions.push(sql`EXTRACT(MONTH FROM ${paypalTransactionsTable.date}) = ${query.month}`);
    }
    if (query.year !== undefined) {
      conditions.push(sql`EXTRACT(YEAR FROM ${paypalTransactionsTable.date}) = ${query.year}`);
    }
    const rows = conditions.length > 0
      ? await db.select().from(paypalTransactionsTable).where(and(...conditions)).orderBy(paypalTransactionsTable.date)
      : await db.select().from(paypalTransactionsTable).orderBy(paypalTransactionsTable.date);
    res.json(rows.map(mapTransaction));
  } catch {
    res.status(500).json({ error: "Failed to fetch PayPal transactions" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreatePaypalTransactionBody.parse(req.body);
    const [row] = await db.insert(paypalTransactionsTable).values({
      transactionId: body.transactionId ?? null,
      date: body.date,
      description: body.description,
      amount: String(body.amount),
      currency: body.currency,
      type: body.type,
      transactionType: body.transactionType,
      category: body.category,
      status: body.status,
      isInstallment: body.isInstallment,
      notes: body.notes ?? null,
    }).returning();
    res.status(201).json(mapTransaction(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.post("/import-csv", async (req, res) => {
  try {
    const { csvData } = ImportPaypalCsvBody.parse(req.body);
    const lines = csvData.trim().split("\n");
    const headers = lines[0].split(",").map(h => h.replace(/"/g, "").trim());

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];
    const transactions: any[] = [];

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = parseCSVLine(lines[i]);
        if (values.length < 5) { skipped++; continue; }

        const row: Record<string, string> = {};
        headers.forEach((h, idx) => { row[h] = (values[idx] || "").replace(/"/g, "").trim(); });

        const dateStr = row["Date"] || row["date"] || "";
        const name = row["Name"] || row["Description"] || row["name"] || "";
        const amountStr = (row["Amount"] || row["amount"] || "0").replace(/[,$]/g, "");
        const currency = row["Currency"] || row["currency"] || "USD";
        const statusRaw = (row["Status"] || row["status"] || "completed").toLowerCase();
        const typeRaw = (row["Type"] || row["type"] || "purchase").toLowerCase();

        if (!dateStr || !name) { skipped++; continue; }

        const amount = parseFloat(amountStr);
        const isIncome = amount > 0;
        const absAmount = Math.abs(amount);

        const mappedType = typeRaw.includes("refund") ? "refund"
          : typeRaw.includes("subscription") ? "subscription"
          : typeRaw.includes("transfer") ? "transfer"
          : isIncome ? "payment" : "purchase";

        const mappedStatus = statusRaw.includes("complete") ? "completed"
          : statusRaw.includes("pending") ? "pending"
          : statusRaw.includes("fail") ? "failed"
          : "completed";

        const [inserted] = await db.insert(paypalTransactionsTable).values({
          transactionId: row["Transaction ID"] || row["transaction_id"] || null,
          date: formatDate(dateStr),
          description: name,
          amount: String(absAmount),
          currency,
          type: mappedType,
          transactionType: isIncome ? "income" : "expense",
          category: "other",
          status: mappedStatus,
          isInstallment: false,
          notes: null,
        }).returning();

        transactions.push(mapTransaction(inserted));
        imported++;
      } catch (e) {
        errors.push(`Row ${i}: ${e}`);
        skipped++;
      }
    }

    res.json({ imported, skipped, errors, transactions });
  } catch {
    res.status(400).json({ error: "Invalid CSV data" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = UpdatePaypalTransactionParams.parse({ id: Number(req.params.id) });
    const body = UpdatePaypalTransactionBody.parse(req.body);
    const [row] = await db.update(paypalTransactionsTable).set({
      transactionId: body.transactionId ?? null,
      date: body.date,
      description: body.description,
      amount: String(body.amount),
      currency: body.currency,
      type: body.type,
      transactionType: body.transactionType,
      category: body.category,
      status: body.status,
      isInstallment: body.isInstallment,
      notes: body.notes ?? null,
    }).where(eq(paypalTransactionsTable.id, id)).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(mapTransaction(row));
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = DeletePaypalTransactionParams.parse({ id: Number(req.params.id) });
    await db.delete(paypalTransactionsTable).where(eq(paypalTransactionsTable.id, id));
    res.json({ success: true, message: "Deleted" });
  } catch {
    res.status(500).json({ error: "Failed to delete" });
  }
});

function mapTransaction(row: any) {
  return {
    id: row.id,
    transactionId: row.transactionId,
    date: row.date,
    description: row.description,
    amount: parseFloat(row.amount),
    currency: row.currency,
    type: row.type,
    transactionType: row.transactionType,
    category: row.category,
    status: row.status,
    isInstallment: row.isInstallment,
    notes: row.notes,
    createdAt: row.createdAt,
  };
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') {
      inQuotes = !inQuotes;
    } else if (line[i] === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += line[i];
    }
  }
  result.push(current);
  return result;
}

function formatDate(dateStr: string): string {
  // Try MM/DD/YYYY format (PayPal default)
  const parts = dateStr.split("/");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[0].padStart(2, "0")}-${parts[1].padStart(2, "0")}`;
  }
  // Try YYYY-MM-DD
  if (/\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr.substring(0, 10);
  return dateStr.substring(0, 10);
}

export default router;
