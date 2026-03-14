import { useState } from "react";
import {
  useListRecurringBills,
  useCreateRecurringBill,
  useDeleteRecurringBill,
  useUpdateRecurringBill,
} from "@workspace/api-client-react";
import type { CreateRecurringBill } from "@workspace/api-client-react/src/generated/api.schemas";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus, Trash2, CalendarClock, AlertCircle, CheckCircle2,
  Home, Zap, Droplets, Flame, Wifi, Smartphone, Shield,
  Play, GraduationCap, Landmark, MoreHorizontal,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/hooks/use-language";
import { cn } from "@/lib/utils";

const CATEGORY_CONFIG: Record<
  string,
  { icon: React.ElementType; color: string; bg: string; label: string }
> = {
  rent:         { icon: Home,          color: "text-blue-600",   bg: "bg-blue-100 dark:bg-blue-900/30",   label: "Rent / Housing" },
  electricity:  { icon: Zap,           color: "text-yellow-600", bg: "bg-yellow-100 dark:bg-yellow-900/30", label: "Electricity" },
  water:        { icon: Droplets,      color: "text-cyan-600",   bg: "bg-cyan-100 dark:bg-cyan-900/30",   label: "Water" },
  gas:          { icon: Flame,         color: "text-orange-600", bg: "bg-orange-100 dark:bg-orange-900/30", label: "Gas" },
  internet:     { icon: Wifi,          color: "text-indigo-600", bg: "bg-indigo-100 dark:bg-indigo-900/30", label: "Internet" },
  mobile:       { icon: Smartphone,    color: "text-purple-600", bg: "bg-purple-100 dark:bg-purple-900/30", label: "Mobile Phone" },
  insurance:    { icon: Shield,        color: "text-green-600",  bg: "bg-green-100 dark:bg-green-900/30",  label: "Insurance" },
  subscription: { icon: Play,          color: "text-red-600",    bg: "bg-red-100 dark:bg-red-900/30",      label: "Subscription" },
  school:       { icon: GraduationCap, color: "text-teal-600",   bg: "bg-teal-100 dark:bg-teal-900/30",   label: "School / Education" },
  loan:         { icon: Landmark,      color: "text-rose-600",   bg: "bg-rose-100 dark:bg-rose-900/30",   label: "Loan" },
  other:        { icon: MoreHorizontal, color: "text-gray-600",  bg: "bg-gray-100 dark:bg-gray-800/50",   label: "Other" },
};

const formSchema = z.object({
  title: z.string().min(2, "Title is required"),
  amount: z.coerce.number().positive("Must be greater than 0"),
  dueDay: z.coerce.number().min(1).max(31),
  frequency: z.enum(["weekly", "monthly", "quarterly", "yearly"]),
  category: z.enum([
    "rent", "electricity", "water", "gas", "internet", "mobile",
    "insurance", "subscription", "school", "loan", "other",
  ]),
  isPaid: z.boolean().default(false),
  reminderEnabled: z.boolean().default(true),
  notes: z.string().optional(),
});

type BillFormValues = z.infer<typeof formSchema>;

export default function RecurringBills() {
  const { data: bills, isLoading } = useListRecurringBills();
  const deleteMutation = useDeleteRecurringBill();
  const updateMutation = useUpdateRecurringBill();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/recurring-bills"] });
    queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Remove this recurring bill?")) return;
    deleteMutation.mutate(
      { id },
      {
        onSuccess: () => { invalidate(); toast({ title: "Bill removed" }); },
        onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
      }
    );
  };

  const handleTogglePaid = (bill: NonNullable<typeof bills>[0]) => {
    setTogglingId(bill.id);
    updateMutation.mutate(
      {
        id: bill.id,
        data: {
          title: bill.title,
          amount: bill.amount,
          dueDay: bill.dueDay,
          frequency: bill.frequency as any,
          category: bill.category as any,
          isPaid: !bill.isPaid,
          reminderEnabled: bill.reminderEnabled,
          notes: bill.notes ?? undefined,
        },
      },
      {
        onSuccess: () => {
          invalidate();
          toast({
            title: !bill.isPaid ? "✓ Marked as paid" : "Marked as unpaid",
          });
        },
        onError: () => toast({ title: "Failed to update", variant: "destructive" }),
        onSettled: () => setTogglingId(null),
      }
    );
  };

  const totalMonthly = bills?.reduce((acc, b) => acc + b.amount, 0) ?? 0;
  const totalPaid = bills?.filter(b => b.isPaid).reduce((acc, b) => acc + b.amount, 0) ?? 0;
  const totalUnpaid = totalMonthly - totalPaid;
  const paidCount = bills?.filter(b => b.isPaid).length ?? 0;
  const totalCount = bills?.length ?? 0;

  const unpaidBills = bills?.filter(b => !b.isPaid).sort((a, b) => a.dueDay - b.dueDay) ?? [];
  const paidBills = bills?.filter(b => b.isPaid).sort((a, b) => a.dueDay - b.dueDay) ?? [];

  return (
    <div className="space-y-6 pb-24 lg:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-foreground">
            {t("Recurring Bills")}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Monthly fixed obligations — toggle each one as you pay it.
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="font-semibold shadow-lg w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" /> {t("Add Bill")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md w-full max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Recurring Bill</DialogTitle>
            </DialogHeader>
            <BillForm onSuccess={() => setIsDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card className="border-border shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Monthly</p>
            <p className="text-xl sm:text-2xl font-display font-bold text-foreground mt-1">
              {formatCurrency(totalMonthly)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{totalCount} bills</p>
          </CardContent>
        </Card>
        <Card className="border-border shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Still Due</p>
            <p className="text-xl sm:text-2xl font-display font-bold text-destructive mt-1">
              {formatCurrency(totalUnpaid)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{totalCount - paidCount} unpaid</p>
          </CardContent>
        </Card>
        <Card className="border-border shadow-sm col-span-2 sm:col-span-1">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Paid This Month</p>
            <p className="text-xl sm:text-2xl font-display font-bold text-green-600 dark:text-green-400 mt-1">
              {formatCurrency(totalPaid)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{paidCount} of {totalCount} paid</p>
          </CardContent>
        </Card>
      </div>

      {/* Progress Bar */}
      {totalCount > 0 && (
        <Card className="border-border shadow-sm">
          <CardContent className="p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-foreground">Monthly Progress</span>
              <span className="text-sm font-semibold text-muted-foreground">{paidCount}/{totalCount} paid</span>
            </div>
            <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full transition-all duration-500"
                style={{ width: totalCount > 0 ? `${(paidCount / totalCount) * 100}%` : "0%" }}
              />
            </div>
            <div className="flex justify-between mt-1.5">
              <span className="text-xs text-green-600 dark:text-green-400 font-medium">{formatCurrency(totalPaid)} paid</span>
              <span className="text-xs text-destructive font-medium">{formatCurrency(totalUnpaid)} remaining</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bills List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : totalCount === 0 ? (
        <Card className="border-dashed border-border bg-card/50">
          <CardContent className="p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <CalendarClock className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">No recurring bills yet</h3>
            <p className="text-muted-foreground max-w-sm mt-2 text-sm">
              Add your rent, electricity, internet and other fixed monthly costs here.
            </p>
            <Button className="mt-6" onClick={() => setIsDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add First Bill
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Unpaid Section */}
          {unpaidBills.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-destructive uppercase tracking-wider">
                  Unpaid — {formatCurrency(totalUnpaid)}
                </h3>
                <div className="flex-1 h-px bg-destructive/20" />
              </div>
              {unpaidBills.map((bill) => (
                <BillCard
                  key={bill.id}
                  bill={bill}
                  toggling={togglingId === bill.id}
                  onTogglePaid={() => handleTogglePaid(bill)}
                  onDelete={() => handleDelete(bill.id)}
                  deleteDisabled={deleteMutation.isPending}
                />
              ))}
            </div>
          )}

          {/* Paid Section */}
          {paidBills.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider">
                  Paid — {formatCurrency(totalPaid)}
                </h3>
                <div className="flex-1 h-px bg-green-200 dark:bg-green-900/40" />
              </div>
              {paidBills.map((bill) => (
                <BillCard
                  key={bill.id}
                  bill={bill}
                  toggling={togglingId === bill.id}
                  onTogglePaid={() => handleTogglePaid(bill)}
                  onDelete={() => handleDelete(bill.id)}
                  deleteDisabled={deleteMutation.isPending}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function BillCard({
  bill,
  toggling,
  onTogglePaid,
  onDelete,
  deleteDisabled,
}: {
  bill: {
    id: number;
    title: string;
    amount: number;
    dueDay: number;
    category: string;
    frequency: string;
    isPaid: boolean;
  };
  toggling: boolean;
  onTogglePaid: () => void;
  onDelete: () => void;
  deleteDisabled: boolean;
}) {
  const config = CATEGORY_CONFIG[bill.category] ?? CATEGORY_CONFIG.other;
  const Icon = config.icon;
  const { t } = useLanguage();

  return (
    <Card
      className={cn(
        "border-border shadow-sm transition-all duration-200",
        bill.isPaid ? "opacity-70" : "hover:shadow-md"
      )}
    >
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center gap-4">
          {/* Category Icon */}
          <div
            className={cn(
              "w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0",
              config.bg
            )}
          >
            <Icon className={cn("w-5 h-5", config.color)} />
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={cn(
                  "font-semibold text-base truncate",
                  bill.isPaid ? "line-through text-muted-foreground" : "text-foreground"
                )}
              >
                {bill.title}
              </span>
              {bill.isPaid && (
                <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
              )}
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-xs text-muted-foreground">
                {t("Due Day")} <span className="font-semibold text-foreground">{bill.dueDay}</span>
              </span>
              <span className="text-muted-foreground">·</span>
              <Badge
                variant="outline"
                className="text-[10px] uppercase tracking-wide font-semibold h-4 px-1.5 border-border"
              >
                {t(config.label)}
              </Badge>
              <Badge
                variant="secondary"
                className="text-[10px] uppercase font-medium h-4 px-1.5 capitalize"
              >
                {t(bill.frequency.charAt(0).toUpperCase() + bill.frequency.slice(1))}
              </Badge>
            </div>
          </div>

          {/* Amount + Controls */}
          <div className="flex flex-col items-end gap-2 flex-shrink-0">
            <span
              className={cn(
                "text-lg font-bold",
                bill.isPaid ? "text-muted-foreground" : "text-foreground"
              )}
            >
              {formatCurrency(bill.amount)}
            </span>
            <div className="flex items-center gap-2">
              {/* Paid Toggle */}
              <button
                onClick={onTogglePaid}
                disabled={toggling}
                className={cn(
                  "text-xs font-semibold px-2.5 py-1 rounded-full border transition-all",
                  bill.isPaid
                    ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800 hover:bg-green-100"
                    : "bg-muted text-muted-foreground border-border hover:bg-muted/80",
                  toggling && "opacity-50 cursor-not-allowed"
                )}
              >
                {toggling ? "…" : bill.isPaid ? "✓ Paid" : "Mark paid"}
              </button>
              {/* Delete */}
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                onClick={onDelete}
                disabled={deleteDisabled}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function BillForm({ onSuccess }: { onSuccess: () => void }) {
  const createMutation = useCreateRecurringBill();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { t } = useLanguage();

  const form = useForm<BillFormValues>({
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

  const onSubmit = (data: BillFormValues) => {
    createMutation.mutate(
      { data: data as CreateRecurringBill },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/recurring-bills"] });
          queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
          toast({ title: "Bill added successfully" });
          form.reset();
          onSuccess();
        },
        onError: (err) => {
          toast({ title: "Error saving bill", description: err.message, variant: "destructive" });
        },
      }
    );
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
        {/* Bill Name */}
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bill Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Netflix, Rent, Electricity" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Amount + Due Day */}
        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Amount (€)</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" min="0.01" placeholder="0.00" {...field} />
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
                <FormLabel>Due Day of Month</FormLabel>
                <FormControl>
                  <Input type="number" min={1} max={31} placeholder="1–31" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Category + Frequency */}
        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {Object.entries(CATEGORY_CONFIG).map(([value, cfg]) => (
                      <SelectItem key={value} value={value}>
                        {cfg.label}
                      </SelectItem>
                    ))}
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
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Notes */}
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes (optional)</FormLabel>
              <FormControl>
                <Input placeholder="Any extra details..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {createMutation.isError && (
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="w-4 h-4" /> Failed to save bill
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row justify-end gap-2">
          <Button type="button" variant="outline" onClick={onSuccess} className="sm:w-auto w-full">
            {t("Cancel")}
          </Button>
          <Button type="submit" disabled={createMutation.isPending} className="sm:w-auto w-full">
            {createMutation.isPending ? "Saving…" : "Add Bill"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
