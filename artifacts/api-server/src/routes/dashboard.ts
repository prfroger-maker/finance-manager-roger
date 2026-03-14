import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  incomeTable,
  expensesTable,
  installmentsTable,
  recurringBillsTable,
  paypalTransactionsTable,
} from "@workspace/db/schema";
import { and, sql, eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  try {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const monthCondition = (dateCol: any) =>
      and(
        sql`EXTRACT(MONTH FROM ${dateCol}) = ${month}`,
        sql`EXTRACT(YEAR FROM ${dateCol}) = ${year}`
      );

    const [incomeRows, expenseRows, installmentRows, billRows, paypalRows] = await Promise.all([
      db.select().from(incomeTable).where(monthCondition(incomeTable.date)),
      db.select().from(expensesTable).where(monthCondition(expensesTable.date)),
      db.select().from(installmentsTable).where(eq(installmentsTable.status, "active")),
      db.select().from(recurringBillsTable),
      db.select().from(paypalTransactionsTable).where(monthCondition(paypalTransactionsTable.date)),
    ]);

    const totalIncome = incomeRows.reduce((s, r) => s + parseFloat(r.amount), 0);
    const totalExpenses = expenseRows.reduce((s, r) => s + parseFloat(r.amount), 0);
    const totalRecurringBills = billRows.reduce((s, r) => s + parseFloat(r.amount), 0);
    const unpaidRecurringBills = billRows.filter(r => !r.isPaid).reduce((s, r) => s + parseFloat(r.amount), 0);
    const totalInstallmentMonthly = installmentRows.reduce((s, r) => s + parseFloat(r.installmentAmount), 0);
    const totalPaypalSpending = paypalRows
      .filter(r => r.transactionType === "expense")
      .reduce((s, r) => s + parseFloat(r.amount), 0);

    // remainingBudget: what's actually left after expenses, installments, and unpaid recurring bills
    const remainingBudget = totalIncome - totalExpenses - totalInstallmentMonthly - unpaidRecurringBills;

    // Upcoming payments (next 30 days)
    const today = new Date();
    const in30 = new Date(today);
    in30.setDate(in30.getDate() + 30);

    const upcomingPayments: any[] = [];

    for (const inst of installmentRows) {
      if (inst.status === "active") {
        const firstDate = new Date(inst.firstPaymentDate);
        const nextDue = new Date(firstDate);
        nextDue.setMonth(nextDue.getMonth() + inst.paidInstallments);
        if (nextDue >= today && nextDue <= in30) {
          upcomingPayments.push({
            id: inst.id,
            title: inst.purchaseName,
            amount: parseFloat(inst.installmentAmount),
            dueDate: nextDue.toISOString().split("T")[0],
            type: "installment",
            status: inst.status,
          });
        }
      }
    }

    for (const bill of billRows) {
      if (!bill.isPaid) {
        const dueDate = new Date(year, month - 1, bill.dueDay);
        if (dueDate >= today || (dueDate.getMonth() === today.getMonth())) {
          upcomingPayments.push({
            id: bill.id,
            title: bill.title,
            amount: parseFloat(bill.amount),
            dueDate: dueDate.toISOString().split("T")[0],
            type: "recurring_bill",
            status: "pending",
          });
        }
      }
    }

    upcomingPayments.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    // Recent transactions (last 10)
    const recentTransactions: any[] = [];
    for (const r of incomeRows.slice(-5)) {
      recentTransactions.push({
        id: r.id,
        description: r.description,
        amount: parseFloat(r.amount),
        date: r.date,
        type: "income",
        category: r.category,
      });
    }
    for (const r of expenseRows.slice(-5)) {
      recentTransactions.push({
        id: r.id,
        description: r.description,
        amount: parseFloat(r.amount),
        date: r.date,
        type: "expense",
        category: r.category,
      });
    }
    for (const r of paypalRows.slice(-3)) {
      recentTransactions.push({
        id: r.id,
        description: r.description,
        amount: parseFloat(r.amount),
        date: r.date,
        type: "paypal",
        category: r.category,
      });
    }
    recentTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Monthly trend (last 6 months)
    const monthlyTrend: any[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(year, month - 1 - i, 1);
      const m = d.getMonth() + 1;
      const y = d.getFullYear();
      const mc = (col: any) => and(sql`EXTRACT(MONTH FROM ${col}) = ${m}`, sql`EXTRACT(YEAR FROM ${col}) = ${y}`);
      const [inc, exp] = await Promise.all([
        db.select({ sum: sql<string>`COALESCE(SUM(${incomeTable.amount}), 0)` }).from(incomeTable).where(mc(incomeTable.date)),
        db.select({ sum: sql<string>`COALESCE(SUM(${expensesTable.amount}), 0)` }).from(expensesTable).where(mc(expensesTable.date)),
      ]);
      monthlyTrend.push({
        month: d.toLocaleString("en-US", { month: "short", year: "2-digit" }),
        income: parseFloat(inc[0]?.sum ?? "0"),
        expenses: parseFloat(exp[0]?.sum ?? "0"),
      });
    }

    // Expenses by category
    const categoryMap: Record<string, number> = {};
    for (const r of expenseRows) {
      categoryMap[r.category] = (categoryMap[r.category] || 0) + parseFloat(r.amount);
    }
    const totalExp = Object.values(categoryMap).reduce((s, v) => s + v, 0);
    const expensesByCategory = Object.entries(categoryMap).map(([cat, amt]) => ({
      category: cat,
      amount: amt,
      percentage: totalExp > 0 ? Math.round((amt / totalExp) * 1000) / 10 : 0,
    })).sort((a, b) => b.amount - a.amount);

    // Projected end-of-month balance:
    // Income minus all expenses already recorded, minus ALL recurring bills (they all come due this month),
    // minus all active installment payments
    const projectedEndOfMonth = totalIncome - totalExpenses - totalRecurringBills - totalInstallmentMonthly;

    res.json({
      currentMonth: now.toLocaleString("en-US", { month: "long", year: "numeric" }),
      totalIncome,
      totalExpenses,
      remainingBudget,
      totalRecurringBills,
      unpaidRecurringBills,
      totalInstallmentMonthly,
      totalPaypalSpending,
      projectedEndOfMonth,
      upcomingPayments: upcomingPayments.slice(0, 5),
      recentTransactions: recentTransactions.slice(0, 10),
      monthlyTrend,
      expensesByCategory,
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
});

export default router;
