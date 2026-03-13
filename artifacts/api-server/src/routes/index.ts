import { Router, type IRouter } from "express";
import healthRouter from "./health";
import incomeRouter from "./income";
import expensesRouter from "./expenses";
import installmentsRouter from "./installments";
import recurringBillsRouter from "./recurring-bills";
import paypalRouter from "./paypal";
import savingsGoalsRouter from "./savings-goals";
import budgetRouter from "./budget";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/dashboard", dashboardRouter);
router.use("/income", incomeRouter);
router.use("/expenses", expensesRouter);
router.use("/installments", installmentsRouter);
router.use("/recurring-bills", recurringBillsRouter);
router.use("/paypal-transactions", paypalRouter);
router.use("/savings-goals", savingsGoalsRouter);
router.use("/budget", budgetRouter);

export default router;
