import { useState } from "react";
import { useListPaypalTransactions, useImportPaypalCsv, useDeletePaypalTransaction } from "@workspace/api-client-react";
import { formatCurrency, formatDate, getStatusColor } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UploadCloud, Trash2, Search, FileSpreadsheet, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function PayPal() {
  const { data: transactions, isLoading } = useListPaypalTransactions();
  const deleteMutation = useDeletePaypalTransaction();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this transaction?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['/api/paypal-transactions'] });
          toast({ title: "Deleted successfully" });
        },
        onError: () => toast({ title: "Failed to delete", variant: "destructive" })
      });
    }
  };

  const filtered = transactions?.filter(tx => 
    tx.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (tx.transactionId && tx.transactionId.toLowerCase().includes(searchTerm.toLowerCase()))
  ) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-foreground">PayPal Transactions</h2>
          <p className="text-muted-foreground mt-1">Manage imported transactions from PayPal.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="secondary" className="font-semibold shadow-sm hover:shadow-md transition-all">
              <UploadCloud className="w-4 h-4 mr-2" /> Import CSV
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Import PayPal CSV</DialogTitle>
            </DialogHeader>
            <CsvImportForm onSuccess={() => setIsDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border shadow-sm">
        <div className="p-4 border-b border-border/50 flex items-center gap-2 bg-muted/20">
          <Search className="w-5 h-5 text-muted-foreground" />
          <Input 
            placeholder="Search by description or ID..." 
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
          ) : filtered.length === 0 ? (
            <div className="p-12 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4 text-[#003087] dark:text-[#0079C1]">
                {/* Fallback to simple icon since we don't have branded one */}
                <FileSpreadsheet className="w-8 h-8 opacity-50" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">No PayPal transactions</h3>
              <p className="text-muted-foreground max-w-sm mt-2">
                Import your PayPal CSV export to see transactions here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {filtered.map((tx) => (
                <div key={tx.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/30 transition-colors group">
                  <div className="flex items-start gap-4">
                    <div className="mt-1">
                      <div className={`w-2 h-2 rounded-full ${tx.transactionType === 'income' ? 'bg-success' : 'bg-destructive'}`} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground text-sm">{tx.description}</h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">{formatDate(tx.date)}</span>
                        <span className="text-[10px] text-muted-foreground uppercase tracking-wider bg-muted px-1.5 py-0.5 rounded">
                          ID: {tx.transactionId || 'N/A'}
                        </span>
                        <Badge variant="outline" className={`text-[10px] uppercase border-0 ${getStatusColor(tx.status)}`}>
                          {tx.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4 ml-6 sm:ml-0">
                    <span className={`text-base font-bold ${tx.transactionType === 'income' ? 'text-success' : 'text-foreground'}`}>
                      {tx.transactionType === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8"
                      onClick={() => handleDelete(tx.id)}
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

function CsvImportForm({ onSuccess }: { onSuccess: () => void }) {
  const [csvData, setCsvData] = useState("");
  const importMutation = useImportPaypalCsv();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvData.trim()) return;

    importMutation.mutate({ data: { csvData } }, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: ['/api/paypal-transactions'] });
        queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
        toast({ 
          title: "Import Complete", 
          description: `Imported ${res.imported} transactions. Skipped ${res.skipped}.` 
        });
        onSuccess();
      },
      onError: (err) => {
        toast({ title: "Import Failed", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Paste CSV Content</label>
        <Textarea 
          placeholder="Date, Time, TimeZone, Name, Type, Status, Currency, Gross, Fee, Net..."
          className="min-h-[200px] font-mono text-xs p-3 bg-muted/30"
          value={csvData}
          onChange={(e) => setCsvData(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Log in to PayPal, go to Activity &gt; Statements &gt; Standard, and download a CSV. Paste the contents here.
        </p>
      </div>

      {importMutation.isError && (
        <div className="flex items-center gap-2 text-sm text-destructive mt-2">
          <AlertCircle className="w-4 h-4" /> Import failed
        </div>
      )}

      <div className="pt-4 flex justify-end">
        <Button type="button" variant="outline" onClick={onSuccess} className="mr-2">Cancel</Button>
        <Button type="submit" disabled={importMutation.isPending || !csvData.trim()}>
          {importMutation.isPending ? "Importing..." : "Process Import"}
        </Button>
      </div>
    </form>
  );
}
