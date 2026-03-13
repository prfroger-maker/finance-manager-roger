import { useState } from "react";
import { useGetBudget, useUpsertBudget, useGetDashboard } from "@workspace/api-client-react";
import type { CreateBudget } from "@workspace/api-client-react/src/generated/api.schemas";
import { formatCurrency, formatMonthYear } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PieChartIcon, Save, AlertCircle, AlertTriangle } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const BUDGET_CATEGORIES = [
  "groceries", "rent", "utilities", "transportation", "entertainment", "other"
];

// Fallback schema since Record types need to be generated precisely for zod
const formSchema = z.object({
  month: z.number(),
  year: z.number(),
  totalBudget: z.coerce.number().min(1, "Total budget required"),
  categoryLimits: z.record(z.string(), z.coerce.number().min(0)),
});

export default function Budget() {
  const currentDate = new Date();
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();

  const { data: budget, isLoading: isBudgetLoading } = useGetBudget({ month: currentMonth, year: currentYear });
  const { data: dashboard, isLoading: isDashLoading } = useGetDashboard();
  
  if (isBudgetLoading || isDashLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-20 w-64 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[500px] rounded-2xl" />
          <Skeleton className="h-[500px] rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-display font-bold text-foreground">Budget Planner</h2>
        <p className="text-muted-foreground mt-1">Plan your spending for {formatMonthYear(currentDate.toISOString())}.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Actual vs Budget Overview */}
        <Card className="border-border shadow-sm">
          <CardHeader className="bg-muted/20 border-b border-border/50">
            <CardTitle className="font-display flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-primary" /> 
              Current Spending
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-8">
            {/* Total progress */}
            <div className="space-y-3">
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-sm text-muted-foreground uppercase tracking-wider font-semibold">Total Monthly Budget</p>
                  <p className="text-3xl font-bold font-display text-foreground mt-1">
                    {budget ? formatCurrency(budget.totalBudget) : "Not Set"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Total Spent</p>
                  <p className="text-lg font-bold text-destructive">
                    {dashboard ? formatCurrency(dashboard.totalExpenses) : "$0.00"}
                  </p>
                </div>
              </div>
              {budget && dashboard && (
                <>
                  <Progress 
                    value={(dashboard.totalExpenses / budget.totalBudget) * 100} 
                    className="h-4 bg-muted border border-border/50"
                  >
                    <div 
                      className={`h-full transition-all rounded-full ${
                        dashboard.totalExpenses > budget.totalBudget ? 'bg-destructive' : 'bg-primary'
                      }`} 
                      style={{ width: `${Math.min((dashboard.totalExpenses / budget.totalBudget) * 100, 100)}%` }} 
                    />
                  </Progress>
                  {dashboard.totalExpenses > budget.totalBudget && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4" /> You have exceeded your overall budget.
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Category breakdown (Mock comparison logic since Dashboard doesn't return exact match mapped limits perfectly, doing best effort) */}
            <div className="space-y-4 pt-4 border-t border-border/50">
              <h4 className="font-semibold text-foreground">Category Performance</h4>
              {budget && dashboard ? BUDGET_CATEGORIES.map(cat => {
                const limit = budget.categoryLimits[cat] || 0;
                const spent = dashboard.expensesByCategory.find(c => c.category === cat)?.amount || 0;
                if (limit === 0 && spent === 0) return null;
                
                const percent = limit > 0 ? (spent / limit) * 100 : 100;
                const isOver = spent > limit;

                return (
                  <div key={cat} className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="uppercase font-medium text-muted-foreground text-xs">{cat}</span>
                      <span className="font-medium">
                        <span className={isOver ? "text-destructive" : ""}>{formatCurrency(spent)}</span>
                        <span className="text-muted-foreground"> / {formatCurrency(limit)}</span>
                      </span>
                    </div>
                    <Progress value={percent} className="h-1.5 bg-muted">
                      <div 
                        className={`h-full transition-all rounded-full ${isOver ? 'bg-destructive' : 'bg-accent'}`} 
                        style={{ width: `${Math.min(percent, 100)}%` }} 
                      />
                    </Progress>
                  </div>
                );
              }) : (
                <div className="text-center p-4 text-muted-foreground text-sm">
                  Please set your budget first to see performance.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Configuration Form */}
        <Card className="border-border shadow-sm">
          <CardHeader className="bg-muted/20 border-b border-border/50">
            <CardTitle className="font-display">Edit Budget Configuration</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <BudgetForm existingBudget={budget} month={currentMonth} year={currentYear} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function BudgetForm({ existingBudget, month, year }: { existingBudget: any, month: number, year: number }) {
  const upsertMutation = useUpsertBudget();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const defaultLimits = BUDGET_CATEGORIES.reduce((acc, cat) => {
    acc[cat] = existingBudget?.categoryLimits?.[cat] || 0;
    return acc;
  }, {} as Record<string, number>);

  const form = useForm<CreateBudget>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      month,
      year,
      totalBudget: existingBudget?.totalBudget || 0,
      categoryLimits: defaultLimits,
    },
  });

  const onSubmit = (data: CreateBudget) => {
    upsertMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/budget'] });
        toast({ title: "Budget updated successfully" });
      },
      onError: (err) => {
        toast({ title: "Error saving budget", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="totalBudget"
          render={({ field }) => (
            <FormItem className="p-4 bg-primary/5 border border-primary/20 rounded-xl">
              <FormLabel className="text-base text-primary">Total Monthly Budget ($)</FormLabel>
              <FormControl>
                <Input type="number" className="text-lg font-bold bg-card" step="0.01" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <h4 className="font-semibold text-foreground text-sm border-b border-border/50 pb-2">Limits by Category</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {BUDGET_CATEGORIES.map((cat) => (
              <FormField
                key={cat}
                control={form.control}
                name={`categoryLimits.${cat}`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="uppercase text-xs">{cat}</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
          </div>
        </div>

        {upsertMutation.isError && (
          <div className="flex items-center gap-2 text-sm text-destructive mt-2">
            <AlertCircle className="w-4 h-4" /> Failed to update
          </div>
        )}

        <Button type="submit" disabled={upsertMutation.isPending} className="w-full">
          <Save className="w-4 h-4 mr-2" />
          {upsertMutation.isPending ? "Saving..." : "Save Budget"}
        </Button>
      </form>
    </Form>
  );
}
