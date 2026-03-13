import { useState } from "react";
import { useListSavingsGoals, useCreateSavingsGoal, useDeleteSavingsGoal } from "@workspace/api-client-react";
import type { CreateSavingsGoal } from "@workspace/api-client-react/src/generated/api.schemas";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Target, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";

const formSchema = z.object({
  name: z.string().min(2, "Name required"),
  targetAmount: z.coerce.number().positive(),
  savedAmount: z.coerce.number().min(0),
  targetDate: z.string().min(1, "Required"),
  notes: z.string().optional(),
});

export default function SavingsGoals() {
  const { data: goals, isLoading } = useListSavingsGoals();
  const deleteMutation = useDeleteSavingsGoal();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this savings goal?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['/api/savings-goals'] });
          toast({ title: "Deleted successfully" });
        },
        onError: () => toast({ title: "Failed to delete", variant: "destructive" })
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-foreground">Savings Goals</h2>
          <p className="text-muted-foreground mt-1">Visualize and track your financial dreams.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="font-semibold shadow-lg hover:shadow-primary/25 transition-all">
              <Plus className="w-4 h-4 mr-2" /> Create Goal
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>New Savings Goal</DialogTitle>
            </DialogHeader>
            <GoalForm onSuccess={() => setIsDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1,2].map(i => <Skeleton key={i} className="h-48 w-full rounded-xl" />)}
        </div>
      ) : !goals || goals.length === 0 ? (
        <Card className="border-border border-dashed bg-card/50">
          <CardContent className="p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Target className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">No savings goals yet</h3>
            <p className="text-muted-foreground max-w-sm mt-2">
              Start building your emergency fund or saving for a vacation!
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {goals.map((goal) => {
            const isComplete = goal.progressPercent >= 100;
            return (
              <Card key={goal.id} className={`border-border shadow-sm transition-all hover:shadow-md ${isComplete ? 'border-success/50 bg-success/5' : ''}`}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="font-display text-xl">{goal.name}</CardTitle>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(goal.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Target Date: {formatDate(goal.targetDate)}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-end">
                    <span className="text-3xl font-display font-bold text-foreground">
                      {formatCurrency(goal.savedAmount)}
                    </span>
                    <span className="text-muted-foreground text-sm font-medium">
                      of {formatCurrency(goal.targetAmount)}
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    <Progress value={goal.progressPercent} className="h-3 bg-muted border border-border/50">
                      <div className={`h-full transition-all rounded-full ${isComplete ? 'bg-success' : 'bg-primary'}`} style={{ width: `${goal.progressPercent}%` }} />
                    </Progress>
                    <div className="flex justify-between text-xs font-semibold">
                      <span className={isComplete ? "text-success" : "text-primary"}>{Math.floor(goal.progressPercent)}% Reached</span>
                      <span className="text-muted-foreground">{formatCurrency(goal.remainingAmount)} left</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function GoalForm({ onSuccess }: { onSuccess: () => void }) {
  const createMutation = useCreateSavingsGoal();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<CreateSavingsGoal>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      targetAmount: 0,
      savedAmount: 0,
      targetDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
      notes: "",
    },
  });

  const onSubmit = (data: CreateSavingsGoal) => {
    createMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/savings-goals'] });
        toast({ title: "Goal created successfully" });
        onSuccess();
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Goal Name</FormLabel>
              <FormControl>
                <Input placeholder="E.g. Emergency Fund, Vacation..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="targetAmount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Target Amount ($)</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="savedAmount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Already Saved ($)</FormLabel>
                <FormControl>
                  <Input type="number" step="0.01" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="targetDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Target Date</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {createMutation.isError && (
          <div className="flex items-center gap-2 text-sm text-destructive mt-2">
            <AlertCircle className="w-4 h-4" /> Failed to create
          </div>
        )}

        <div className="pt-4 flex justify-end">
          <Button type="button" variant="outline" onClick={onSuccess} className="mr-2">Cancel</Button>
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? "Saving..." : "Create Goal"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
