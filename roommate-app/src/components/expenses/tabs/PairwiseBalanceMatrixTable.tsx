import { useMemo } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { BalanceEntry } from '@/types/expenseTypes';
import type { HouseholdMember } from '@/types/householdTypes';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/utils/utils';

interface PairwiseBalanceMatrixTableProps {
  balances: BalanceEntry[];
  householdMembers: HouseholdMember[];
  currentUserId: string;
  onSettle: (target: {
    fromUserId: string;
    fromName: string;
    toUserId: string;
    toName: string;
    amount: number;
  }) => void;
}

export function PairwiseBalanceMatrixTable({
  balances,
  householdMembers,
  currentUserId,
  onSettle,
}: PairwiseBalanceMatrixTableProps) {
  // Build pairwise relationship list with robust member and balance resolution
  const pairwiseRows = useMemo(() => {
    const userEntry = balances.find((b) => b.userId === currentUserId);
    const userBalance = userEntry ? userEntry.balance : 0;

    const peers =
      householdMembers.length > 0
        ? householdMembers.filter(
            (m) => (m.userId || m.user?.userId || m.householdMemberId) !== currentUserId
          )
        : balances
            .filter((b) => b.userId !== currentUserId)
            .map((b) => ({
              householdMemberId: b.userId,
              userId: b.userId,
              householdId: '',
              role: 'MEMBER' as const,
              user: { userId: b.userId, name: b.name, email: '' },
            }));

    return peers.map((member) => {
      const memberUserId = member.userId || member.user?.userId || member.householdMemberId;
      const entry = balances.find(
        (b) =>
          b.userId === memberUserId || b.name?.toLowerCase() === member.user?.name?.toLowerCase()
      );
      const rawBalance = entry ? entry.balance : 0;

      let netAmount = 0;
      let owesYou = false;
      let youOwe = false;

      if (rawBalance < 0 && userBalance > 0) {
        netAmount = Math.min(Math.abs(rawBalance), userBalance);
        owesYou = true;
      } else if (rawBalance > 0 && userBalance < 0) {
        netAmount = Math.min(rawBalance, Math.abs(userBalance));
        youOwe = true;
      }

      return {
        member,
        netAmount,
        owesYou,
        youOwe,
        isSettled: netAmount < 0.01,
      };
    });
  }, [householdMembers, balances, currentUserId]);

  return (
    <Card className="@container bg-card rounded-2xl shadow-xs p-5 sm:p-6 border-border gap-4">
      <CardHeader className="p-0 flex flex-row items-center justify-between pb-2 border-b border-border/40 space-y-0">
        <div>
          <CardTitle
            id="pairwise-matrix-heading"
            className="font-display font-extrabold text-lg text-foreground"
          >
            <h2>Pairwise Balance Matrix</h2>
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Detailed bilateral standing between you and each individual flatmate
          </p>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {pairwiseRows.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground font-mono rounded-xl bg-surface-container/50 border border-dashed border-border/60">
            No other household members to compare yet.
          </div>
        ) : (
          <>
            {/* Desktop / Wide Container Table */}
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="pairwise-matrix-heading"
              className="hidden @xl:block overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Table className="w-full text-left text-xs">
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow className="border-b border-border/40 text-muted-foreground font-mono text-[11px] uppercase">
                    <TableHead scope="col" className="py-2.5 px-3 font-semibold">
                      Flatmate
                    </TableHead>
                    <TableHead scope="col" className="py-2.5 px-3 font-semibold">
                      Flow
                    </TableHead>
                    <TableHead scope="col" className="py-2.5 px-3 font-semibold">
                      Net Balance
                    </TableHead>
                    <TableHead scope="col" className="py-2.5 px-3 font-semibold text-right">
                      Settlement Action
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-border/40">
                  {pairwiseRows.map(({ member, netAmount, owesYou, youOwe, isSettled }) => {
                    const memberName = member.user?.name || 'Roommate';
                    const initial = (memberName[0] || 'U').toUpperCase();
                    const peerUserId =
                      member.userId || member.user?.userId || member.householdMemberId;

                    return (
                      <TableRow
                        key={peerUserId}
                        className="hover:bg-surface-container/50 transition-colors"
                      >
                        <TableCell className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="w-7 h-7 shrink-0">
                              <AvatarFallback className="bg-surface-container-high text-foreground font-bold text-xs">
                                {initial}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-bold text-foreground">{memberName}</span>
                          </div>
                        </TableCell>

                        <TableCell className="py-3 px-3 text-muted-foreground">
                          {owesYou ? (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-[11px]">
                              They <ArrowRight className="w-3 h-3" aria-hidden="true" /> You
                            </span>
                          ) : youOwe ? (
                            <span className="inline-flex items-center gap-1 text-destructive font-semibold text-[11px]">
                              You <ArrowRight className="w-3 h-3" aria-hidden="true" /> Them
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-muted-foreground text-[11px]">
                              <Check className="w-3 h-3" aria-hidden="true" /> Balanced
                            </span>
                          )}
                        </TableCell>

                        <TableCell className="py-3 px-3">
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              owesYou
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : youOwe
                                  ? 'text-destructive'
                                  : 'text-muted-foreground'
                            }`}
                          >
                            {owesYou
                              ? `+${formatCurrency(netAmount)}`
                              : youOwe
                                ? `-${formatCurrency(netAmount)}`
                                : formatCurrency(0)}
                          </span>
                        </TableCell>

                        <TableCell className="py-3 px-3 text-right">
                          {isSettled ? (
                            <span className="text-[11px] font-mono text-muted-foreground">
                              All Square
                            </span>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() =>
                                onSettle({
                                  fromUserId: youOwe ? currentUserId : peerUserId,
                                  fromName: youOwe ? 'You' : memberName,
                                  toUserId: youOwe ? peerUserId : currentUserId,
                                  toName: youOwe ? memberName : 'You',
                                  amount: netAmount,
                                })
                              }
                              className="px-3 min-h-[44px] rounded-lg bg-surface-container hover:bg-surface-container-high text-foreground font-bold text-xs transition-all cursor-pointer motion-safe:active:scale-95 border-border/50 h-auto py-1.5"
                            >
                              Settle Up
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Compact Container Stacked Cards */}
            <div className="@xl:hidden divide-y divide-border/40">
              {pairwiseRows.map(({ member, netAmount, owesYou, youOwe, isSettled }) => {
                const memberName = member.user?.name || 'Roommate';
                const initial = (memberName[0] || 'U').toUpperCase();
                const peerUserId = member.userId || member.user?.userId || member.householdMemberId;

                return (
                  <div
                    key={peerUserId}
                    className="py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar className="w-8 h-8 shrink-0">
                        <AvatarFallback className="bg-surface-container-high text-foreground font-bold text-xs">
                          {initial}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-bold text-foreground truncate">{memberName}</p>
                        <p className="text-[11px] font-mono">
                          {owesYou ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                              They owe you +{formatCurrency(netAmount)}
                            </span>
                          ) : youOwe ? (
                            <span className="text-destructive font-semibold">
                              You owe -{formatCurrency(netAmount)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">
                              Balanced · {formatCurrency(0)}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isSettled ? (
                        <span className="text-[11px] font-mono text-muted-foreground">
                          All Square
                        </span>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() =>
                            onSettle({
                              fromUserId: youOwe ? currentUserId : peerUserId,
                              fromName: youOwe ? 'You' : memberName,
                              toUserId: youOwe ? peerUserId : currentUserId,
                              toName: youOwe ? memberName : 'You',
                              amount: netAmount,
                            })
                          }
                          className="px-3 min-h-[44px] rounded-lg bg-surface-container hover:bg-surface-container-high text-foreground font-bold text-xs transition-all cursor-pointer motion-safe:active:scale-95 border-border/50"
                        >
                          Settle Up
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default PairwiseBalanceMatrixTable;
