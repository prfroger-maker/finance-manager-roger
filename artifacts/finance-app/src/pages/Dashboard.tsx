import { useGetDashboard, useCreateIncome } from "@workspace/api-client-react";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { ArrowUpRight, ArrowDownRight, CreditCard, RefreshCw, Wallet, CalendarClock, Plus, DollarSign, TrendingUp, TrendingDown, AlertTriangle, Minus } from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/hooks/use-language";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

const CHART_COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function Dashboard() {
  const { data, isLoading, error } = useGetDashboard();
  const { t } = useLanguage();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 w-full rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-96 lg:col-span-2 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center bg-destructive/10 text-destructive rounded-2xl border border-destructive/20">
        Failed to load dashboard data. Please make sure the API is running and seeded.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-foreground">{t("Welcome back!")}</h2>
          <p className="text-muted-foreground mt-1">{t("Financial Summary for")} {data.currentMonth}.</p>
        </div>
        <QuickSalaryAdd />
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <OverviewCard 
          title={t("Total Income")} 
          amount={data.totalIncome} 
          icon={ArrowUpRight} 
          iconClass="text-success bg-success/15" 
        />
        <OverviewCard 
          title={t("Total Expenses")} 
          amount={data.totalExpenses} 
          icon={ArrowDownRight} 
          iconClass="text-destructive bg-destructive/15" 
        />
        <OverviewCard 
          title={t("Remaining Budget")} 
          amount={data.remainingBudget} 
          icon={Wallet} 
          iconClass="text-primary bg-primary/15" 
        />
        <OverviewCard 
          title={t("Upcoming Bills")} 
          amount={data.totalRecurringBills + data.totalInstallmentMonthly} 
          icon={CalendarClock} 
          iconClass="text-accent bg-accent/15" 
        />
      </div>

      {/* Projected End-of-Month Balance */}
      <ProjectedBalanceCard
        totalIncome={data.totalIncome}
        totalExpenses={data.totalExpenses}
        totalRecurringBills={data.totalRecurringBills}
        totalInstallmentMonthly={data.totalInstallmentMonthly}
        projectedEndOfMonth={(data as any).projectedEndOfMonth ?? (data.totalIncome - data.totalExpenses - data.totalRecurringBills - data.totalInstallmentMonthly)}
      />

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-border shadow-sm">
          <CardHeader>
            <CardTitle className="font-display">{t("Income vs Expenses")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} tickFormatter={(val) => formatCurrency(val)} />
                  <RechartsTooltip 
                    cursor={{fill: 'hsl(var(--muted)/0.5)'}}
                    contentStyle={{backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))'}}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Legend wrapperStyle={{paddingTop: '20px'}} />
                  <Bar dataKey="income" name={t("Income")} fill="hsl(var(--success))" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="expenses" name={t("Expenses")} fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="font-display">{t("Expenses by Category")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {data.expensesByCategory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.expensesByCategory}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="amount"
                      nameKey="category"
                    >
                      {data.expensesByCategory.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))'}}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                  {t("No data")}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <Card className="border-border shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="border-b border-border/50 bg-muted/20">
            <CardTitle className="font-display flex items-center gap-2 text-lg">
              <CreditCard className="w-5 h-5 text-primary" /> {t("Recent Transactions")}
            </CardTitle>
          </CardHeader>
          <div className="p-0 flex-1 overflow-y-auto max-h-96">
            {data.recentTransactions.length > 0 ? (
              <div className="divide-y divide-border/50">
                {data.recentTransactions.map((tx) => (
                  <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground">{tx.description}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(tx.date)} • {t(tx.category) || tx.category}</span>
                    </div>
                    <span className={`font-semibold ${tx.type === 'income' ? 'text-success' : 'text-foreground'}`}>
                      {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-muted-foreground text-sm">{t("No data")}</div>
            )}
          </div>
        </Card>

        {/* Upcoming Payments */}
        <Card className="border-border shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="border-b border-border/50 bg-muted/20">
            <CardTitle className="font-display flex items-center gap-2 text-lg">
              <RefreshCw className="w-5 h-5 text-accent" /> {t("Upcoming Payments")}
            </CardTitle>
          </CardHeader>
          <div className="p-0 flex-1 overflow-y-auto max-h-96">
            {data.upcomingPayments.length > 0 ? (
              <div className="divide-y divide-border/50">
                {data.upcomingPayments.map((payment) => (
                  <div key={payment.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground">{payment.title}</span>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">Due: {formatDate(payment.dueDate)}</span>
                        <Badge variant="outline" className="text-[10px] py-0 h-4 px-1.5 uppercase font-semibold">
                          {t(payment.type.replace('_', ' ')) || payment.type.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                    <span className="font-semibold text-foreground">
                      {formatCurrency(payment.amount)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-muted-foreground text-sm">{t("No data")}</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ProjectedBalanceCard({
  totalIncome,
  totalExpenses,
  totalRecurringBills,
  totalInstallmentMonthly,
  projectedEndOfMonth,
}: {
  totalIncome: number;
  totalExpenses: number;
  totalRecurringBills: number;
  totalInstallmentMonthly: number;
  projectedEndOfMonth: number;
}) {
  const { t } = useLanguage();
  const isPositive = projectedEndOfMonth >= 0;
  const isNearZero = projectedEndOfMonth >= 0 && projectedEndOfMonth < 200;

  const rows = [
    {
      label: t("Total Income"),
      value: totalIncome,
      sign: "+",
      color: "text-green-600 dark:text-green-400",
      icon: ArrowUpRight,
      iconColor: "text-green-600",
    },
    {
      label: t("Total Expenses"),
      value: totalExpenses,
      sign: "−",
      color: "text-destructive",
      icon: ArrowDownRight,
      iconColor: "text-destructive",
    },
    {
      label: t("Upcoming Bills"),
      value: totalRecurringBills,
      sign: "−",
      color: "text-orange-600 dark:text-orange-400",
      icon: CalendarClock,
      iconColor: "text-orange-500",
    },
    {
      label: t("Remaining Installments"),
      value: totalInstallmentMonthly,
      sign: "−",
      color: "text-purple-600 dark:text-purple-400",
      icon: CreditCard,
      iconColor: "text-purple-500",
    },
  ];

  return (
    <Card
      className={cn(
        "border-2 shadow-md transition-colors",
        isPositive
          ? "border-green-200 dark:border-green-900/60 bg-green-50/40 dark:bg-green-900/10"
          : "border-destructive/40 bg-red-50/40 dark:bg-destructive/10"
      )}
    >
      <CardContent className="p-5 sm:p-6">
        {/* Main projected balance */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-5 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0",
                isPositive
                  ? "bg-green-100 dark:bg-green-900/30"
                  : "bg-destructive/15"
              )}
            >
              {isPositive ? (
                <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
              ) : (
                <TrendingDown className="w-6 h-6 text-destructive" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                {t("Projected End-of-Month Balance")}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t("Income minus all expenses, bills & installments")}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1">
            <span
              className={cn(
                "text-3xl sm:text-4xl font-display font-bold",
                isPositive
                  ? "text-green-600 dark:text-green-400"
                  : "text-destructive"
              )}
            >
              {formatCurrency(projectedEndOfMonth)}
            </span>
            {!isPositive && (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-destructive bg-destructive/10 px-2.5 py-1 rounded-full">
                <AlertTriangle className="w-3.5 h-3.5" />
                {t("Warning: negative projected balance")}
              </span>
            )}
            {isNearZero && (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-orange-600 bg-orange-100 dark:bg-orange-900/20 px-2.5 py-1 rounded-full">
                <AlertTriangle className="w-3.5 h-3.5" />
                {t("Low projected balance")}
              </span>
            )}
          </div>
        </div>

        {/* Breakdown rows */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {rows.map(({ label, value, sign, color, icon: Icon, iconColor }) => (
            <div
              key={label}
              className="flex items-center gap-3 bg-background/60 rounded-xl p-3 border border-border/40"
            >
              <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                <Icon className={cn("w-4 h-4", iconColor)} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-muted-foreground leading-tight">{label}</p>
                <p className={cn("text-sm font-bold mt-0.5", color)}>
                  {sign} {formatCurrency(value)}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Final balance row */}
        <div
          className={cn(
            "mt-3 flex items-center justify-between rounded-xl px-4 py-3",
            isPositive
              ? "bg-green-100/60 dark:bg-green-900/20 border border-green-200 dark:border-green-900/40"
              : "bg-destructive/10 border border-destructive/20"
          )}
        >
          <div className="flex items-center gap-2">
            <Minus className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">{t("Final Projected Balance")}</span>
          </div>
          <span
            className={cn(
              "text-lg font-display font-bold",
              isPositive ? "text-green-600 dark:text-green-400" : "text-destructive"
            )}
          >
            {formatCurrency(projectedEndOfMonth)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function OverviewCard({ title, amount, icon: Icon, iconClass }: { title: string, amount: number, icon: any, iconClass: string }) {
  return (
    <Card className="border-border shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-display font-bold text-foreground">{formatCurrency(amount)}</p>
          </div>
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${iconClass}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function QuickSalaryAdd() {
  const { t } = useLanguage();
  const [amount, setAmount] = useState("");
  const createMutation = useCreateIncome();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleAdd = () => {
    const val = parseFloat(amount);
    if (!val || val <= 0) return;
    
    createMutation.mutate({
      data: {
        amount: val,
        category: "salary",
        date: new Date().toISOString().split('T')[0],
        description: t("Salary"),
        notes: ""
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
        queryClient.invalidateQueries({ queryKey: ['/api/income'] });
        toast({ title: t("Save") + " " + t("Salary") });
        setAmount("");
      },
      onError: (err) => {
        toast({ title: t("Error"), description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Card className="border-border shadow-sm bg-card p-1">
      <div className="flex items-center gap-2 p-1">
        <div className="bg-success/20 text-success p-2 rounded-lg">
          <DollarSign className="w-4 h-4" />
        </div>
        <div className="text-sm font-semibold">{t("Salary")}</div>
        <Input 
          type="number" 
          placeholder="0.00" 
          className="w-24 h-8"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Button size="sm" className="h-8 w-8 p-0" onClick={handleAdd} disabled={createMutation.isPending || !amount}>
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
}
