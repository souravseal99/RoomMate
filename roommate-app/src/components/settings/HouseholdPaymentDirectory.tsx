import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Copy, Trash2, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/api/axios';
import useAuth from '@/hooks/useAuth';
import useHousehold from '@/hooks/useHousehold';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface PaymentHandle {
  upiId: string;
  confirmed: boolean;
  version: string;
  member: { userId: string };
}

const paymentDirectoryKey = (householdId: string) => ['payment-directory', householdId];

export default function HouseholdPaymentDirectory() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const { activeHousehold } = useHousehold();
  const householdId = activeHousehold?.householdId || '';
  const [upiId, setUpiId] = useState('');

  const directoryQuery = useQuery({
    queryKey: paymentDirectoryKey(householdId),
    enabled: Boolean(householdId),
    queryFn: async () => {
      const response = await api.get(`/payment-directory/${householdId}`);
      return (response?.entries ?? response?.data?.entries ?? []) as PaymentHandle[];
    },
    staleTime: 15_000,
  });

  const entries = directoryQuery.data ?? [];
  const ownEntry = entries.find((entry) => entry.member.userId === userId);
  const refreshDirectory = () =>
    queryClient.invalidateQueries({ queryKey: paymentDirectoryKey(householdId) });

  const saveMutation = useMutation({
    mutationFn: async () => {
      await api.put(`/payment-directory/${householdId}/me`, {
        upiId,
        version: ownEntry?.version ?? null,
      });
    },
    onSuccess: async () => {
      setUpiId('');
      await refreshDirectory();
      toast.success('UPI ID saved. Confirm it to make it visible to your household.');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Could not save your UPI ID');
      if (error?.response?.status === 409) void refreshDirectory();
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      if (!ownEntry) return;
      await api.post(`/payment-directory/${householdId}/me/confirm`, { version: ownEntry.version });
    },
    onSuccess: async () => {
      await refreshDirectory();
      toast.success('Your UPI ID is confirmed and available to household members.');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Could not confirm your UPI ID');
      if (error?.response?.status === 409) void refreshDirectory();
    },
  });

  const removeMutation = useMutation({
    mutationFn: async () => {
      if (!ownEntry) return;
      await api.delete(`/payment-directory/${householdId}/me`, {
        data: { version: ownEntry.version },
      });
    },
    onSuccess: async () => {
      await refreshDirectory();
      toast.success('Your UPI ID was removed.');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Could not remove your UPI ID');
      if (error?.response?.status === 409) void refreshDirectory();
    },
  });

  const memberName = (memberUserId: string) =>
    activeHousehold?.members?.find((member) => member.userId === memberUserId)?.user?.name ||
    'Household member';

  return (
    <Card className="rounded-xl p-5 sm:p-6 bg-card border-border shadow-none space-y-4">
      <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
        <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <Wallet className="w-4 h-4" />
        </span>
        <div>
          <h2 className="font-display font-bold text-base text-foreground">
            Household UPI directory
          </h2>
          <p className="text-xs text-muted-foreground">
            Save your UPI ID once and let roommates reuse it for settlements.
          </p>
        </div>
      </div>
      {!householdId ? (
        <p className="text-xs text-muted-foreground">
          Select a household to manage payment details.
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="household-upi-id" className="text-xs font-bold">
              Your UPI ID
            </Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                id="household-upi-id"
                value={upiId}
                onChange={(event) => setUpiId(event.target.value)}
                placeholder={ownEntry?.upiId || 'name@bank'}
                autoComplete="off"
                maxLength={100}
                className="min-h-11"
              />
              <Button
                type="button"
                onClick={() => saveMutation.mutate()}
                disabled={!upiId.trim() || saveMutation.isPending}
                className="min-h-11 rounded-xl shrink-0"
              >
                {saveMutation.isPending ? 'Saving…' : ownEntry ? 'Update ID' : 'Save ID'}
              </Button>
            </div>
            {ownEntry && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge variant={ownEntry.confirmed ? 'default' : 'secondary'}>
                  {ownEntry.confirmed ? 'Confirmed' : 'Awaiting your confirmation'}
                </Badge>
                {!ownEntry.confirmed && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => confirmMutation.mutate()}
                    disabled={confirmMutation.isPending}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Confirm my ID
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => removeMutation.mutate()}
                  disabled={removeMutation.isPending}
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                </Button>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Only you can edit, confirm, or remove your entry. Other members see it only after
              confirmation. Confirmation is self-attestation, not bank verification.
            </p>
          </div>
          <div className="border-t border-border/50 pt-3 space-y-3">
            <h3 className="text-sm font-semibold text-foreground">
              Confirmed household payment IDs
            </h3>
            {directoryQuery.isLoading ? (
              <p className="text-xs text-muted-foreground">Loading payment directory…</p>
            ) : directoryQuery.isError ? (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Could not load payment details.</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void directoryQuery.refetch()}
                >
                  Retry
                </Button>
              </div>
            ) : entries.filter((entry) => entry.confirmed && entry.member.userId !== userId)
                .length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No other roommates have confirmed a UPI ID yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {entries
                  .filter((entry) => entry.confirmed && entry.member.userId !== userId)
                  .map((entry) => (
                    <li
                      key={entry.member.userId}
                      className="flex items-center justify-between gap-3 rounded-xl bg-surface-container-low p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">
                          {memberName(entry.member.userId)}
                        </p>
                        <p className="text-xs text-muted-foreground break-all">{entry.upiId}</p>
                      </div>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Copy ${memberName(entry.member.userId)} UPI ID`}
                        onClick={() => {
                          void navigator.clipboard.writeText(entry.upiId).then(
                            () => toast.success('UPI ID copied'),
                            () => toast.error('Could not copy UPI ID')
                          );
                        }}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
