import { useState, useMemo, useId } from 'react';
import { Search, Trash2, Loader2 } from 'lucide-react';
import type { ExpenseResponse } from '@/types/expenseTypes';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatCurrency } from '@/utils/utils';

interface SharedActivityLedgerProps {
  expenses: ExpenseResponse[];
  currentUserId: string;
  onDeleteExpense: (expenseId: string) => void;
  deletingExpenseId?: string | null;
}

export function SharedActivityLedger({
  expenses,
  currentUserId,
  onDeleteExpense,
  deletingExpenseId,
}: SharedActivityLedgerProps) {
  const searchInputId = useId();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<
    'All' | 'Groceries' | 'Utilities' | 'Supplies'
  >('All');

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const payerName = expense.paidBy?.name || 'Unknown';
      const q = searchQuery.toLowerCase();
      const desc = expense.description.toLowerCase();
      const cat = (expense.category || '').toLowerCase();
      const matchesSearch =
        desc.includes(q) || payerName.toLowerCase().includes(q) || cat.includes(q);

      if (!matchesSearch) return false;

      if (selectedFilter === 'Groceries') {
        return (
          cat.includes('groc') ||
          desc.includes('grocer') ||
          desc.includes('food') ||
          desc.includes('trader')
        );
      }
      if (selectedFilter === 'Utilities') {
        return (
          cat.includes('util') ||
          desc.includes('util') ||
          desc.includes('wi-fi') ||
          desc.includes('wifi') ||
          desc.includes('electric')
        );
      }
      if (selectedFilter === 'Supplies') {
        return (
          cat.includes('suppl') ||
          cat.includes('clean') ||
          desc.includes('supply') ||
          desc.includes('clean') ||
          desc.includes('coffee')
        );
      }

      return true;
    });
  }, [expenses, searchQuery, selectedFilter]);

  return (
    <Card className="@container w-full bg-card rounded-2xl shadow-xs p-5 sm:p-6 border-border gap-4">
      {/* Header and Controls */}
      <CardHeader className="p-0 flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-2 border-b border-border/40 space-y-0">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle className="font-display font-extrabold text-lg text-foreground">
              <h2>Shared Activity Ledger</h2>
            </CardTitle>
            <Badge
              variant="outline"
              className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-mono text-[10px] font-bold border-primary/25 tabular-nums"
            >
              {filteredExpenses.length} {filteredExpenses.length === 1 ? 'Record' : 'Records'}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Chronological communal spending events with immutable split tracing
          </p>
        </div>

        {/* Search & Category Filter Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Search bar */}
          <search className="relative">
            <label htmlFor={searchInputId} className="sr-only">
              Search shared expenses
            </label>
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <Input
              id={searchInputId}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search receipts..."
              className="w-full sm:w-52 pl-9 pr-3 h-11 min-h-[44px] bg-surface-container text-foreground rounded-xl font-mono text-base sm:text-xs border-border/50"
            />
          </search>

          {/* Segmented Category Filter */}
          <div
            role="group"
            aria-label="Filter expenses by category"
            className="inline-flex items-center p-1 gap-1 rounded-xl bg-surface-container border border-border/50 overflow-x-auto no-scrollbar shrink-0"
          >
            {(['All', 'Groceries', 'Utilities', 'Supplies'] as const).map((filter) => {
              const isActive = selectedFilter === filter;
              return (
                <Button
                  key={filter}
                  type="button"
                  aria-pressed={isActive}
                  variant="ghost"
                  onClick={() => setSelectedFilter(filter)}
                  className={`h-9 min-h-[36px] min-w-[56px] px-3.5 rounded-lg text-xs whitespace-nowrap border motion-safe:transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-card text-foreground font-bold shadow-xs border-border/60 hover:bg-card'
                      : 'bg-transparent text-muted-foreground font-medium border-transparent hover:text-foreground hover:bg-surface-container-high/70'
                  }`}
                >
                  {filter}
                </Button>
              );
            })}
          </div>
        </div>
      </CardHeader>

      {/* Transactions Table / List */}
      <CardContent className="p-0">
        {filteredExpenses.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-xs space-y-1">
            <p className="font-semibold text-foreground">No matching expenses found</p>
            <p>Try clearing your search query or log a new bill using the dock above.</p>
          </div>
        ) : (
          <div className="divide-y divide-border/40 overflow-hidden">
            {filteredExpenses.map((expense) => {
              const isPayer = expense.paidById === currentUserId;
              const payerName = isPayer ? 'You' : expense.paidBy?.name || 'Unknown';
              const splitCount = Math.max(1, expense.splits?.length || 1);
              const perPersonShare = (expense.amount / splitCount).toFixed(2);
              const formattedDate = new Date(expense.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              });
              const isDeleting = deletingExpenseId === expense.expenseId;

              return (
                <div
                  key={expense.expenseId}
                  className="py-3 px-2 flex flex-col @lg:flex-row @lg:items-center justify-between gap-3 hover:bg-surface-container/50 rounded-xl transition-colors group"
                >
                  {/* Left: Payer avatar, description, metadata */}
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="w-10 h-10 shrink-0">
                      <AvatarFallback
                        className={`font-bold text-xs shadow-xs ${
                          isPayer
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-surface-container-high text-foreground'
                        }`}
                      >
                        {(payerName[0] || 'U').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground truncate">
                          {expense.description}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground font-medium pt-0.5">
                        <span>
                          Paid by <strong className="text-foreground">{payerName}</strong>
                        </span>
                        <span aria-hidden="true">•</span>
                        <span>{formattedDate}</span>
                        <span aria-hidden="true">•</span>
                        <span className="font-mono text-primary font-semibold tabular-nums">
                          Split {splitCount}-{splitCount === 1 ? 'way' : 'ways'} (
                          {formatCurrency(Number(perPersonShare))} ea)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Amount and Actions */}
                  <div className="flex items-center justify-between @lg:justify-end gap-3 @lg:gap-4 shrink-0 pl-13 @lg:pl-0 w-full @lg:w-auto">
                    <div className="text-left @lg:text-right">
                      <div className="font-mono font-extrabold text-base text-foreground tabular-nums">
                        {formatCurrency(expense.amount)}
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground uppercase tabular-nums">
                        {isPayer
                          ? 'You paid total'
                          : `Your share: ${formatCurrency(Number(perPersonShare))}`}
                      </span>
                    </div>

                    {/* Delete action button */}
                    {isPayer ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove ${expense.description}`}
                        onClick={() => onDeleteExpense(expense.expenseId)}
                        disabled={isDeleting}
                        className="min-h-[44px] min-w-[44px] rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors flex items-center justify-center cursor-pointer motion-safe:active:scale-95 disabled:opacity-50"
                      >
                        {isDeleting ? (
                          <Loader2
                            className="w-4 h-4 motion-safe:animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        )}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Only ${payerName} can remove this expense`}
                        title={`Only ${payerName} can remove this expense`}
                        disabled
                        className="min-h-[44px] min-w-[44px] rounded-lg text-muted-foreground flex items-center justify-center disabled:opacity-35"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default SharedActivityLedger;
