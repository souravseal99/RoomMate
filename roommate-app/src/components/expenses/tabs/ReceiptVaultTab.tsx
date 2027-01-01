import { useState, useMemo } from 'react';
import { Upload, FileText, Eye, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import type { ExpenseResponse } from '@/types/expenseTypes';
import type { HouseholdMember } from '@/types/householdTypes';
import { formatCurrency } from '@/utils/utils';

interface StoredReceipt {
  id: string;
  merchant: string;
  amount: number;
  uploadedBy: string;
  date: string;
  tag: string;
  splitInfo: string;
}

interface ReceiptVaultTabProps {
  expenses?: ExpenseResponse[];
  householdMembers?: HouseholdMember[];
}

export function ReceiptVaultTab({ expenses = [], householdMembers = [] }: ReceiptVaultTabProps) {
  const [selectedReceipt, setSelectedReceipt] = useState<StoredReceipt | null>(null);

  const receipts: StoredReceipt[] = useMemo(() => {
    if (expenses.length === 0) return [];
    return expenses.map((e) => {
      const splitCount = e.splits?.length || householdMembers.length || 1;
      const perPerson = (e.amount / splitCount).toFixed(2);
      const dateStr = new Date(e.createdAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      return {
        id: e.expenseId,
        merchant: e.description,
        amount: e.amount,
        uploadedBy: e.paidBy?.name || 'Roommate',
        date: dateStr,
        tag: e.category || 'Shared',
        splitInfo: `Split ${splitCount}-ways (${formatCurrency(Number(perPerson))} ea)`,
      };
    });
  }, [expenses, householdMembers]);

  const handleUploadClick = () => {
    toast.info(
      'Receipt uploads are not enabled yet. Downloadable slips are generated from logged bills.'
    );
  };

  const handleDownload = (receipt: StoredReceipt) => {
    const slipText = `==============================
DIGITAL DOMESTIC RECEIPT
==============================
MERCHANT: ${receipt.merchant}
DATE: ${receipt.date}
BILLED BY: ${receipt.uploadedBy}
CATEGORY: ${receipt.tag}
ALLOCATION: ${receipt.splitInfo}
TOTAL: ${formatCurrency(receipt.amount)}
==============================
RoomMate Domestic Ledger
`;
    const blob = new Blob([slipText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `receipt-${receipt.merchant.toLowerCase().replace(/\s+/g, '-')}.txt`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Receipt for ${receipt.merchant} downloaded.`);
  };

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in duration-300">
      {/* 1. Upload Dropzone Banner */}
      <Card className="bg-card rounded-2xl p-6 sm:p-8 border-2 border-dashed border-border hover:border-primary/60 focus-within:border-primary/60 transition-colors flex flex-col items-center justify-center text-center gap-3 group shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center motion-safe:group-hover:scale-110 transition-transform">
          <Upload className="w-6 h-6 stroke-[2.2]" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display font-extrabold text-base text-foreground group-hover:text-primary transition-colors">
            Drop receipts or invoice scans here
          </h2>
          <p className="text-xs text-muted-foreground max-w-md">
            Drag in grocery store receipts, utility statements, or restaurant slips. Automatic
            itemized OCR will extract totals and flatmate shares.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleUploadClick}
          className="px-4 min-h-[44px] bg-primary text-primary-foreground font-bold text-xs rounded-xl shadow-sm border-b-2 border-primary-fixed-dim hover:bg-primary/90 transition-all motion-safe:active:scale-95 cursor-pointer"
        >
          Select File to Scan
        </Button>
      </Card>

      {/* 2. Stored Receipts Vault Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-1 border-b border-border/40">
          <div>
            <h2 className="font-display font-extrabold text-lg text-foreground tabular-nums">
              Stored Domestic Receipts ({receipts.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Archived digital slips verifying recent shared expenses
            </p>
          </div>
        </div>

        {receipts.length === 0 ? (
          <div className="p-8 text-center flex flex-col items-center justify-center gap-2 rounded-2xl bg-surface-container border border-dashed border-border/80">
            <FileText className="w-8 h-8 text-muted-foreground/60 mb-1" aria-hidden="true" />
            <p className="text-sm font-bold text-foreground">No digital receipts in vault yet</p>
            <p className="text-xs text-muted-foreground max-w-sm">
              Logged expenses and grocery slips will automatically be archived here as itemized
              domestic receipts.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {receipts.map((receipt) => (
              <Card
                key={receipt.id}
                className="bg-card rounded-2xl p-5 border-border shadow-xs hover:border-primary/40 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-primary shrink-0 border border-border/60">
                      <FileText className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-foreground truncate">
                        {receipt.merchant}
                      </h3>
                      <p className="text-xs text-muted-foreground pt-0.5 truncate">
                        Uploaded by <strong>{receipt.uploadedBy}</strong> • {receipt.date}
                      </p>
                    </div>
                  </div>

                  <div className="font-mono font-extrabold text-base text-foreground tabular-nums shrink-0">
                    {formatCurrency(receipt.amount)}
                  </div>
                </div>

                {/* Tag and Split info */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge
                    variant="secondary"
                    className="px-2.5 py-0.5 rounded-full bg-surface-container text-foreground text-[10px] font-mono font-bold"
                  >
                    {receipt.tag}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border-primary/25 text-[10px] font-mono font-bold tabular-nums"
                  >
                    {receipt.splitInfo}
                  </Badge>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-border/40">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setSelectedReceipt(receipt)}
                    className="text-xs text-primary font-bold hover:underline flex items-center gap-1.5 cursor-pointer min-h-[44px] px-2 h-auto"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>View Slip</span>
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Download receipt for ${receipt.merchant}`}
                    onClick={() => handleDownload(receipt)}
                    className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded-lg hover:bg-surface-container min-h-[44px] min-w-[44px] flex items-center justify-center"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* View Slip Modal */}
      {selectedReceipt && (
        <Dialog open={!!selectedReceipt} onOpenChange={(open) => !open && setSelectedReceipt(null)}>
          <DialogContent className="bg-card rounded-2xl max-w-md w-full p-6 border-border shadow-xl space-y-4 max-h-[90vh] overflow-y-auto overflow-x-hidden">
            <DialogHeader className="pb-2 border-b border-border/40 text-left min-w-0">
              <DialogTitle className="font-bold text-base text-foreground">
                Digital Slip: {selectedReceipt.merchant}
              </DialogTitle>
            </DialogHeader>

            <div className="bg-surface-container rounded-xl p-4 font-mono text-xs space-y-2 border border-border/50 tabular-nums">
              <div className="flex justify-between border-b border-border/40 pb-2 gap-3">
                <span>MERCHANT:</span>
                <span className="font-bold text-foreground truncate">
                  {selectedReceipt.merchant}
                </span>
              </div>
              <div className="flex justify-between">
                <span>DATE:</span>
                <span>{selectedReceipt.date}</span>
              </div>
              <div className="flex justify-between">
                <span>SUBMITTER:</span>
                <span>{selectedReceipt.uploadedBy}</span>
              </div>
              <div className="flex justify-between">
                <span>SPLIT:</span>
                <span className="text-primary font-bold">{selectedReceipt.splitInfo}</span>
              </div>
              <div className="flex justify-between border-t border-border/40 pt-2 font-extrabold text-sm">
                <span>TOTAL BILLED:</span>
                <span className="text-foreground">{formatCurrency(selectedReceipt.amount)}</span>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="w-full min-h-[44px] bg-primary text-primary-foreground font-bold text-xs rounded-xl shadow-sm hover:bg-primary/90 transition-all cursor-pointer"
              >
                Done
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

export default ReceiptVaultTab;
