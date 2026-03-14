import { useState, useEffect } from "react";
import { useListInstallments, useCreateInstallment, useDeleteInstallment } from "@workspace/api-client-react";
import type { CreateInstallment } from "@workspace/api-client-react/src/generated/api.schemas";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, CalendarClock, ShoppingBag, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useLanguage } from "@/hooks/use-language";

const formSchema = z.object({
  purchaseName: z.string().min(2, "Name required"),
  provider: z.enum(["paypal", "klarna", "credit_card", "store_financing", "other"]),
  totalAmount: z.coerce.number().positive(),
  totalInstallments: z.coerce.number().positive().int(),
  paidInstallments: z.coerce.number().min(0).int(),
  installmentAmount: z.coerce.number().positive(),
  firstPaymentDate: z.string().min(1, "Required"),
  frequency: z.enum(["weekly", "biweekly", "monthly"]),
  status: z.enum(["active", "completed", "overdue"]),
  notes: z.string().optional(),
});

export default function Installments() {
  const { data: installments, isLoading } = useListInstallments();
  const deleteMutation = useDeleteInstallment();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this installment plan?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['/api/installments'] });
          queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
          toast({ title: t("Save") });
        },
        onError: () => toast({ title: t("Error"), variant: "destructive" })
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-foreground">{t("Installments")}</h2>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="font-semibold shadow-lg hover:shadow-primary/25 transition-all">
              <Plus className="w-4 h-4 mr-2" /> {t("Add Installment")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] sm:max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("Add Installment")}</DialogTitle>
            </DialogHeader>
            <InstallmentForm onSuccess={() => setIsDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3].map(i => <Skeleton key={i} className="h-64 w-full rounded-xl" />)}
        </div>
      ) : !installments || installments.length === 0 ? (
        <Card className="border-border border-dashed bg-card/50">
          <CardContent className="p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">{t("No data")}</h3>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {installments.map((inst) => {
            const progress = (inst.paidInstallments / inst.totalInstallments) * 100;
            const isCompleted = inst.status === 'completed';
            
            return (
              <Card key={inst.id} className={`border-border shadow-sm transition-all hover:shadow-md ${isCompleted ? 'opacity-75' : ''}`}>
                <CardHeader className="pb-4 border-b border-border/50">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="font-display text-lg">{inst.purchaseName}</CardTitle>
                      <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1 uppercase font-semibold">
                        {t(inst.provider.replace('_', ' '))}
                      </p>
                    </div>
                    <Badge variant={isCompleted ? "secondary" : "default"} className={
                      inst.status === 'overdue' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''
                    }>
                      {inst.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="py-4 space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{t("Monthly Payment")}</span>
                    <span className="font-bold text-foreground">{formatCurrency(inst.installmentAmount)}</span>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium text-foreground">{inst.paidInstallments} / {inst.totalInstallments}</span>
                    </div>
                    <Progress value={progress} className="h-2 bg-muted">
                      <div className="h-full bg-primary transition-all rounded-full" style={{ width: `${progress}%` }} />
                    </Progress>
                  </div>

                  <div className="pt-2 grid grid-cols-2 gap-4 text-sm">
                    <div className="bg-muted/30 p-3 rounded-xl border border-border">
                      <p className="text-muted-foreground text-xs uppercase mb-1">{t("Total Price")}</p>
                      <p className="font-semibold text-foreground">{formatCurrency(inst.totalAmount)}</p>
                    </div>
                    <div className="bg-destructive/5 p-3 rounded-xl border border-destructive/10">
                      <p className="text-destructive/80 text-xs uppercase mb-1">{t("Remaining Balance")}</p>
                      <p className="font-semibold text-destructive">{formatCurrency(inst.remainingBalance)}</p>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="pt-0 flex justify-between items-center bg-muted/10 rounded-b-xl">
                  <span className="text-xs text-muted-foreground">
                    {t("Next Due")}: {formatDate(inst.nextDueDate)}
                  </span>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleDelete(inst.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InstallmentForm({ onSuccess }: { onSuccess: () => void }) {
  const createMutation = useCreateInstallment();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();

  const form = useForm<CreateInstallment>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      purchaseName: "",
      provider: "klarna",
      totalAmount: 0,
      totalInstallments: 4,
      paidInstallments: 0,
      installmentAmount: 0,
      firstPaymentDate: new Date().toISOString().split('T')[0],
      frequency: "monthly",
      status: "active",
      notes: "",
    },
  });

  const totalAmount = useWatch({ control: form.control, name: "totalAmount" });
  const totalInstallments = useWatch({ control: form.control, name: "totalInstallments" });
  const paidInstallments = useWatch({ control: form.control, name: "paidInstallments" });

  useEffect(() => {
    if (totalAmount > 0 && totalInstallments > 0) {
      form.setValue("installmentAmount", Number((totalAmount / totalInstallments).toFixed(2)));
    }
  }, [totalAmount, totalInstallments, form]);

  const remInst = totalInstallments - paidInstallments;
  const remBal = (form.getValues("installmentAmount") || 0) * remInst;

  const onSubmit = (data: CreateInstallment) => {
    createMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/installments'] });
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
          name="purchaseName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Purchase Name")}</FormLabel>
              <FormControl>
                <Input placeholder="E.g. New Laptop" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="totalAmount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Total Price")}</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="totalInstallments"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Total Installments")}</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="installmentAmount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Monthly Payment")}</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="paidInstallments"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Already Paid")}</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="provider"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("Provider")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="paypal">PayPal</SelectItem>
                    <SelectItem value="klarna">Klarna</SelectItem>
                    <SelectItem value="credit_card">Credit Card</SelectItem>
                    <SelectItem value="store_financing">Store Financing</SelectItem>
                    <SelectItem value="other">{t("Other")}</SelectItem>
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
                <FormLabel>Frequency</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="biweekly">Bi-weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div className="bg-muted p-3 rounded-lg text-sm flex flex-col gap-1 border border-border">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("Remaining Installments")}:</span>
            <span className="font-semibold">{remInst > 0 ? remInst : 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("Remaining Balance")}:</span>
            <span className="font-semibold">{formatCurrency(remBal > 0 ? remBal : 0)}</span>
          </div>
        </div>

        <FormField
          control={form.control}
          name="firstPaymentDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>First Payment Date</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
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
