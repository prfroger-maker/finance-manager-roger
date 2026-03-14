import { useState } from "react";
import { useListRecurringBills, useCreateRecurringBill, useDeleteRecurringBill } from "@workspace/api-client-react";
import type { CreateRecurringBill } from "@workspace/api-client-react/src/generated/api.schemas";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, CalendarClock, AlertCircle, CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/hooks/use-language";

const formSchema = z.object({
  title: z.string().min(2, "Title is required"),
  amount: z.coerce.number().positive(),
  dueDay: z.coerce.number().min(1).max(31),
  frequency: z.enum(["weekly", "monthly", "quarterly", "yearly"]),
  category: z.enum(["rent", "electricity", "water", "gas", "internet", "mobile", "insurance", "subscription", "school", "loan", "other"]),
  isPaid: z.boolean().default(false),
  reminderEnabled: z.boolean().default(true),
  notes: z.string().optional(),
});

export default function RecurringBills() {
  const { data: bills, isLoading } = useListRecurringBills();
  const deleteMutation = useDeleteRecurringBill();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to stop tracking this bill?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['/api/recurring-bills'] });
          queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
          toast({ title: t("Save") });
        },
        onError: () => toast({ title: t("Error"), variant: "destructive" })
      });
    }
  };

  const totalMonthly = bills?.reduce((acc, b) => acc + b.amount, 0) || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-foreground">{t("Recurring Bills")}</h2>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-muted-foreground">Total Obligation: </span>
            <span className="font-bold text-destructive">{formatCurrency(totalMonthly)}</span>
          </div>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="font-semibold shadow-lg hover:shadow-primary/25 transition-all">
              <Plus className="w-4 h-4 mr-2" /> {t("Add Bill")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{t("Add Bill")}</DialogTitle>
            </DialogHeader>
            <BillForm onSuccess={() => setIsDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
            </div>
          ) : !bills || bills.length === 0 ? (
            <div className="p-12 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <CalendarClock className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">{t("No data")}</h3>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {bills.sort((a,b) => a.dueDay - b.dueDay).map((bill) => (
                <div key={bill.id} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/30 transition-colors group">
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-muted border border-border flex flex-col items-center justify-center flex-shrink-0">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase leading-none">Day</span>
                      <span className="text-lg font-display font-bold text-foreground leading-tight">{bill.dueDay}</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground text-base flex items-center gap-2">
                        {bill.title}
                        {bill.isPaid && <CheckCircle2 className="w-4 h-4 text-success" />}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-[10px] uppercase tracking-wider font-semibold border-border">
                          {t(bill.category.replace('_', ' '))}
                        </Badge>
                        <span className="text-xs text-muted-foreground capitalize">{t(bill.frequency)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-6 ml-16 sm:ml-0">
                    <div className="flex flex-col items-start sm:items-end">
                      <span className="text-lg font-bold text-foreground">
                        {formatCurrency(bill.amount)}
                      </span>
                      <span className={`text-xs font-semibold ${bill.isPaid ? 'text-success' : 'text-destructive'}`}>
                        {bill.isPaid ? t("Paid") : 'Unpaid'}
                      </span>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDelete(bill.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function BillForm({ onSuccess }: { onSuccess: () => void }) {
  const createMutation = useCreateRecurringBill();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();

  const form = useForm<CreateRecurringBill>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      amount: 0,
      dueDay: 1,
      frequency: "monthly",
      category: "subscription",
      isPaid: false,
      reminderEnabled: true,
      notes: "",
    },
  });

  const onSubmit = (data: CreateRecurringBill) => {
    createMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/recurring-bills'] });
        queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
        toast({ title: t("Save") });
        onSuccess();
      },
      onError: (err) => {
        toast({ title: t("Error"), description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Title")}</FormLabel>
              <FormControl>
                <Input placeholder="E.g. Netflix, Rent" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Amount")}</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="dueDay"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Due Day")}</FormLabel>
                <FormControl>
                  <Input type="number" min={1} max={31} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="rent">Rent</SelectItem>
                    <SelectItem value="utilities">Utilities</SelectItem>
                    <SelectItem value="internet">Internet</SelectItem>
                    <SelectItem value="mobile">Mobile</SelectItem>
                    <SelectItem value="insurance">Insurance</SelectItem>
                    <SelectItem value="subscription">Subscription</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="frequency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Frequency")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {createMutation.isError && (
          <div className="flex items-center gap-2 text-sm text-destructive mt-2">
            <AlertCircle className="w-4 h-4" /> {t("Error")}
          </div>
        )}

        <div className="pt-4 flex justify-end">
          <Button type="button" variant="outline" onClick={onSuccess} className="mr-2">{t("Cancel")}</Button>
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? t("Loading") : t("Save")}
          </Button>
        </div>
      </form>
    </Form>
  );
}
