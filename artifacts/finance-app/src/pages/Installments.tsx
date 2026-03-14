import { useState, useEffect } from "react";
import { useListInstallments, useCreateInstallment, useDeleteInstallment } from "@workspace/api-client-react";
import type { CreateInstallment } from "@workspace/api-client-react/src/generated/api.schemas";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, ShoppingBag, AlertCircle, CreditCard, Calendar, Layers } from "lucide-react";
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
import { useLanguage } from "@/hooks/use-language";

const PROVIDER_CONFIG: Record<string, { label: string; color: string; bg: string; text: string }> = {
  paypal:          { label: "PayPal",          color: "#003087", bg: "bg-[#009CDE]/10", text: "text-[#003087] dark:text-[#009CDE]" },
  klarna:          { label: "Klarna",          color: "#FFB3C7", bg: "bg-pink-100 dark:bg-pink-900/20", text: "text-pink-700 dark:text-pink-400" },
  credit_card:     { label: "Credit Card",     color: "#6366F1", bg: "bg-indigo-100 dark:bg-indigo-900/20", text: "text-indigo-700 dark:text-indigo-400" },
  store_financing: { label: "Store Financing", color: "#F59E0B", bg: "bg-amber-100 dark:bg-amber-900/20", text: "text-amber-700 dark:text-amber-400" },
  other:           { label: "Other",           color: "#6B7280", bg: "bg-gray-100 dark:bg-gray-800/40",   text: "text-gray-600 dark:text-gray-400" },
};

const PROVIDER_INITIALS: Record<string, string> = {
  paypal: "PP", klarna: "KL", credit_card: "CC", store_financing: "SF", other: "OT",
};

const formSchema = z.object({
  purchaseName:      z.string().min(2, "Name required"),
  provider:          z.enum(["paypal", "klarna", "credit_card", "store_financing", "other"]),
  totalAmount:       z.coerce.number().positive("Must be > 0"),
  totalInstallments: z.coerce.number().positive().int(),
  paidInstallments:  z.coerce.number().min(0).int(),
  installmentAmount: z.coerce.number().positive("Must be > 0"),
  firstPaymentDate:  z.string().min(1, "Required"),
  frequency:         z.enum(["weekly", "biweekly", "monthly"]),
  status:            z.enum(["active", "completed", "overdue"]),
  notes:             z.string().optional(),
});

export default function Installments() {
  const { data: installments, isLoading } = useListInstallments();
  const deleteMutation = useDeleteInstallment();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleDelete = (id: number) => {
    if (!confirm(t("Delete") + "?")) return;
    deleteMutation.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/installments"] });
          queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
          toast({ title: t("Installment removed") });
        },
        onError: () => toast({ title: t("Error"), variant: "destructive" }),
      }
    );
  };

  const active    = installments?.filter(i => i.status !== "completed") ?? [];
  const completed = installments?.filter(i => i.status === "completed") ?? [];

  const totalMonthly   = active.reduce((s, i) => s + i.installmentAmount, 0);
  const totalRemaining = active.reduce((s, i) => s + i.remainingBalance, 0);

  return (
    <div className="space-y-6 pb-24 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground">{t("Installments")}</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {t("Track PayPal, Klarna, credit card, and other instalment plans.")}
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="font-semibold shadow-lg w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" /> {t("Add Installment")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md w-full max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("Add Installment")}</DialogTitle>
            </DialogHeader>
            <InstallmentForm onSuccess={() => setIsDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary cards */}
      {!isLoading && active.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <Card className="border-border shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("Active Plans")}</p>
              <p className="text-xl sm:text-2xl font-display font-bold text-foreground mt-1">{active.length}</p>
            </CardContent>
          </Card>
          <Card className="border-border shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("Monthly Total")}</p>
              <p className="text-xl sm:text-2xl font-display font-bold text-destructive mt-1">{formatCurrency(totalMonthly)}</p>
            </CardContent>
          </Card>
          <Card className="border-border shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{t("Total Owed")}</p>
              <p className="text-xl sm:text-2xl font-display font-bold text-orange-600 dark:text-orange-400 mt-1">{formatCurrency(totalRemaining)}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-64 w-full rounded-2xl" />)}
        </div>
      ) : !installments || installments.length === 0 ? (
        <Card className="border-dashed border-border bg-card/50">
          <CardContent className="p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">{t("No installment plans yet")}</h3>
            <p className="text-muted-foreground text-sm mt-2 max-w-xs">
              {t("Add your PayPal, Klarna, or credit card instalment plans to track what you owe each month.")}
            </p>
            <Button className="mt-6" onClick={() => setIsDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" /> {t("Add Installment")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {/* Active Plans */}
          {active.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">{t("Active")} ({active.length})</h3>
                <div className="flex-1 h-px bg-border" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {active.map(inst => (
                  <InstallmentCard key={inst.id} inst={inst} onDelete={handleDelete} deleteDisabled={deleteMutation.isPending} t={t} />
                ))}
              </div>
            </div>
          )}

          {/* Completed Plans */}
          {completed.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider">{t("Completed")} ({completed.length})</h3>
                <div className="flex-1 h-px bg-green-200 dark:bg-green-900/40" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 opacity-70">
                {completed.map(inst => (
                  <InstallmentCard key={inst.id} inst={inst} onDelete={handleDelete} deleteDisabled={deleteMutation.isPending} t={t} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function InstallmentCard({
  inst,
  onDelete,
  deleteDisabled,
  t,
}: {
  inst: any;
  onDelete: (id: number) => void;
  deleteDisabled: boolean;
  t: (key: string) => string;
}) {
  const provider = PROVIDER_CONFIG[inst.provider] ?? PROVIDER_CONFIG.other;
  const initials = PROVIDER_INITIALS[inst.provider] ?? "??";
  const progress = Math.min(100, (inst.paidInstallments / inst.totalInstallments) * 100);
  const remaining = inst.totalInstallments - inst.paidInstallments;
  const isCompleted = inst.status === "completed";
  const isOverdue   = inst.status === "overdue";

  return (
    <Card className={cn(
      "border-border shadow-sm flex flex-col transition-all",
      isOverdue ? "border-destructive/50" : "hover:shadow-md"
    )}>
      {/* Card Header: Provider + Name + Status */}
      <CardHeader className="pb-3 border-b border-border/50">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0", provider.bg, provider.text)}>
              {initials}
            </div>
            <div>
              <CardTitle className="font-display text-base leading-tight">{inst.purchaseName}</CardTitle>
              <p className={cn("text-xs font-semibold uppercase mt-0.5", provider.text)}>{provider.label}</p>
            </div>
          </div>
          <Badge
            variant={isCompleted ? "secondary" : "default"}
            className={cn(
              "text-[10px] px-2 capitalize",
              isOverdue && "bg-destructive text-destructive-foreground",
              isCompleted && "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-0"
            )}
          >
            {isCompleted ? t("Completed") : isOverdue ? t("Overdue") : t("Active")}
          </Badge>
        </div>
      </CardHeader>

      {/* Card Body: All key fields */}
      <CardContent className="py-4 flex-1 space-y-4">
        {/* Progress bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{t("Progress")}</span>
            <span className="font-semibold text-foreground">{inst.paidInstallments} / {inst.totalInstallments}</span>
          </div>
          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={cn("h-full rounded-full transition-all", isCompleted ? "bg-green-500" : "bg-primary")}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Fields grid */}
        <div className="grid grid-cols-2 gap-2">
          <FieldTile label={t("Monthly Payment")} value={formatCurrency(inst.installmentAmount)} highlight="none" />
          <FieldTile label={t("Remaining Installments")} value={`${remaining > 0 ? remaining : 0} ${t("left")}`} highlight="none" />
          <FieldTile label={t("Total Price")} value={formatCurrency(inst.totalAmount)} highlight="none" />
          <FieldTile label={t("Remaining Balance")} value={formatCurrency(inst.remainingBalance)} highlight="danger" />
        </div>
      </CardContent>

      {/* Card Footer: Next Due + Delete */}
      <CardFooter className="pt-0 pb-4 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Calendar className="w-3.5 h-3.5" />
          <span>{t("Next Due")}: <span className="font-semibold text-foreground">{formatDate(inst.nextDueDate)}</span></span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          onClick={() => onDelete(inst.id)}
          disabled={deleteDisabled}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </CardFooter>
    </Card>
  );
}

function FieldTile({ label, value, highlight }: { label: string; value: string; highlight: "danger" | "none" }) {
  return (
    <div className={cn(
      "rounded-xl p-2.5 border",
      highlight === "danger"
        ? "bg-destructive/5 border-destructive/15"
        : "bg-muted/30 border-border"
    )}>
      <p className={cn("text-[10px] font-semibold uppercase mb-1", highlight === "danger" ? "text-destructive/70" : "text-muted-foreground")}>
        {label}
      </p>
      <p className={cn("text-sm font-bold", highlight === "danger" ? "text-destructive" : "text-foreground")}>
        {value}
      </p>
    </div>
  );
}

function InstallmentForm({ onSuccess }: { onSuccess: () => void }) {
  const createMutation = useCreateInstallment();
  const queryClient   = useQueryClient();
  const { toast }     = useToast();
  const { t }         = useLanguage();

  const form = useForm<CreateInstallment>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      purchaseName:      "",
      provider:          "klarna",
      totalAmount:       0,
      totalInstallments: 12,
      paidInstallments:  0,
      installmentAmount: 0,
      firstPaymentDate:  new Date().toISOString().split("T")[0],
      frequency:         "monthly",
      status:            "active",
      notes:             "",
    },
  });

  const totalAmount       = useWatch({ control: form.control, name: "totalAmount" });
  const totalInstallments = useWatch({ control: form.control, name: "totalInstallments" });
  const paidInstallments  = useWatch({ control: form.control, name: "paidInstallments" });
  const installmentAmount = useWatch({ control: form.control, name: "installmentAmount" });

  useEffect(() => {
    if (totalAmount > 0 && totalInstallments > 0) {
      form.setValue("installmentAmount", Number((totalAmount / totalInstallments).toFixed(2)));
    }
  }, [totalAmount, totalInstallments]);

  const remInst = Math.max(0, totalInstallments - paidInstallments);
  const remBal  = Number(((installmentAmount || 0) * remInst).toFixed(2));

  const onSubmit = (data: CreateInstallment) => {
    createMutation.mutate(
      { data },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/installments"] });
          queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
          toast({ title: t("Installment added") });
          form.reset();
          onSuccess();
        },
        onError: (err) => toast({ title: t("Error"), description: err.message, variant: "destructive" }),
      }
    );
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
        {/* Purchase name */}
        <FormField control={form.control} name="purchaseName" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("Purchase Name")}</FormLabel>
            <FormControl><Input placeholder={t("e.g. MacBook Pro, Samsung TV")} {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        {/* Provider */}
        <FormField control={form.control} name="provider" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("Provider")}</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="paypal">PayPal</SelectItem>
                <SelectItem value="klarna">Klarna</SelectItem>
                <SelectItem value="credit_card">{t("Credit Card")}</SelectItem>
                <SelectItem value="store_financing">{t("Store Financing")}</SelectItem>
                <SelectItem value="other">{t("Other")}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />

        {/* Total amount + installments */}
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="totalAmount" render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Total Price")} (€)</FormLabel>
              <FormControl><Input type="number" step="0.01" min="0.01" placeholder="0.00" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="totalInstallments" render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Total Installments")}</FormLabel>
              <FormControl><Input type="number" min="1" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        {/* Monthly payment + already paid */}
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="installmentAmount" render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Monthly Payment")} (€)</FormLabel>
              <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="paidInstallments" render={({ field }) => (
            <FormItem>
              <FormLabel>{t("Already Paid")}</FormLabel>
              <FormControl><Input type="number" min="0" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
        </div>

        {/* Auto-calculated summary */}
        <div className="bg-muted/50 border border-border rounded-xl p-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("Remaining Installments")}</span>
            <span className="font-semibold">{remInst}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t("Remaining Balance")}</span>
            <span className="font-semibold text-destructive">{formatCurrency(remBal)}</span>
          </div>
        </div>

        {/* First payment date */}
        <FormField control={form.control} name="firstPaymentDate" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("First Payment Date")}</FormLabel>
            <FormControl><Input type="date" {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />

        {/* Frequency */}
        <FormField control={form.control} name="frequency" render={({ field }) => (
          <FormItem>
            <FormLabel>{t("Frequency")}</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="weekly">{t("Weekly")}</SelectItem>
                <SelectItem value="biweekly">{t("Bi-weekly")}</SelectItem>
                <SelectItem value="monthly">{t("Monthly")}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />

        {createMutation.isError && (
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="w-4 h-4" /> {t("Error saving installment")}
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row justify-end gap-2">
          <Button type="button" variant="outline" onClick={onSuccess} className="sm:w-auto w-full">{t("Cancel")}</Button>
          <Button type="submit" disabled={createMutation.isPending} className="sm:w-auto w-full">
            {createMutation.isPending ? t("Saving") + "…" : t("Add Installment")}
          </Button>
        </div>
      </form>
    </Form>
  );
}
