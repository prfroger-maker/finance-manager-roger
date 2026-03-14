import { useState } from "react";
import { useListExpenses, useCreateExpense, useDeleteExpense } from "@workspace/api-client-react";
import type { CreateExpense } from "@workspace/api-client-react/src/generated/api.schemas";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Search, CreditCard, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/hooks/use-language";

const formSchema = z.object({
  amount: z.coerce.number().positive("Amount must be positive"),
  category: z.enum(["groceries", "rent", "utilities", "internet", "phone", "transportation", "car", "insurance", "healthcare", "school", "entertainment", "clothing", "church", "subscriptions", "other"]),
  paymentMethod: z.enum(["cash", "debit_card", "credit_card", "paypal", "bank_transfer", "other"]),
  date: z.string().min(1, "Date is required"),
  description: z.string().min(2, "Description is required"),
  notes: z.string().optional(),
});

export default function Expenses() {
  const { data: expenses, isLoading } = useListExpenses();
  const deleteMutation = useDeleteExpense();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this expense?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
          queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
          toast({ title: t("Save") });
        },
        onError: () => toast({ title: t("Error"), variant: "destructive" })
      });
    }
  };

  const filteredExpenses = expenses?.filter(exp => 
    exp.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
    exp.category.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-foreground">{t("Expense Tracking")}</h2>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="font-semibold shadow-lg hover:shadow-primary/25 transition-all">
              <Plus className="w-4 h-4 mr-2" /> {t("Add Expense")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] sm:max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("Add Expense")}</DialogTitle>
            </DialogHeader>
            <ExpenseForm onSuccess={() => setIsDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border shadow-sm">
        <div className="p-4 border-b border-border/50 flex items-center gap-2 bg-muted/20">
          <Search className="w-5 h-5 text-muted-foreground" />
          <Input 
            placeholder={t("Search")} 
            className="border-0 bg-transparent focus-visible:ring-0 shadow-none h-9 px-0"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div className="p-12 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <CreditCard className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">{t("No data")}</h3>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {filteredExpenses.map((exp) => (
                <div key={exp.id} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/30 transition-colors group">
                  <div className="flex items-start sm:items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-destructive/15 flex items-center justify-center flex-shrink-0 text-destructive">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground text-base">{exp.description}</h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-sm text-muted-foreground">{formatDate(exp.date)}</span>
                        <Badge variant="outline" className="text-xs uppercase tracking-wider font-semibold border-border">
                          {t(exp.category.replace('_', ' '))}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px] uppercase font-medium bg-secondary text-secondary-foreground">
                          {t(exp.paymentMethod.replace('_', ' '))}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-6 ml-14 sm:ml-0">
                    <span className="text-lg font-bold text-destructive">
                      -{formatCurrency(exp.amount)}
                    </span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDelete(exp.id)}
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

function ExpenseForm({ onSuccess }: { onSuccess: () => void }) {
  const createMutation = useCreateExpense();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();

  const form = useForm<CreateExpense>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: 0,
      category: "groceries",
      paymentMethod: "credit_card",
      date: new Date().toISOString().split('T')[0],
      description: "",
      notes: "",
    },
  });

  const onSubmit = (data: CreateExpense) => {
    createMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/expenses'] });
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
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amount</FormLabel>
              <FormControl>
                <Input type="number" step="0.01" placeholder="0.00" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Input placeholder="E.g. Weekly Groceries" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>{t("Housing")}</SelectLabel>
                      <SelectItem value="rent">Rent / Housing</SelectItem>
                      <SelectItem value="utilities">Utilities (Gas, Electric)</SelectItem>
                      <SelectItem value="internet">Internet / Phone</SelectItem>
                    </SelectGroup>
                    <SelectGroup>
                      <SelectLabel>{t("Food")}</SelectLabel>
                      <SelectItem value="groceries">Groceries</SelectItem>
                      <SelectItem value="other">Restaurants</SelectItem> {/* Maps to other in API */}
                    </SelectGroup>
                    <SelectGroup>
                      <SelectLabel>Other</SelectLabel>
                      <SelectItem value="phone">Phone</SelectItem>
                      <SelectItem value="transportation">Transportation</SelectItem>
                      <SelectItem value="car">Car</SelectItem>
                      <SelectItem value="insurance">Insurance</SelectItem>
                      <SelectItem value="healthcare">Healthcare</SelectItem>
                      <SelectItem value="school">School / Children</SelectItem>
                      <SelectItem value="entertainment">Entertainment</SelectItem>
                      <SelectItem value="clothing">Clothing</SelectItem>
                      <SelectItem value="church">Church / Donations</SelectItem>
                      <SelectItem value="subscriptions">Subscriptions</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="paymentMethod"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Payment Method")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="credit_card">Credit Card</SelectItem>
                    <SelectItem value="debit_card">Debit Card</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="paypal">PayPal</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="Any extra details..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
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
