import { AlertTriangle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';

interface DeleteAccountDialogProps {
  open: boolean;
  confirmationText: string;
  isDeleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmationTextChange: (value: string) => void;
  onConfirm: () => void;
}

export function DeleteAccountDialog({
  open,
  confirmationText,
  isDeleting,
  onOpenChange,
  onConfirmationTextChange,
  onConfirm,
}: Readonly<DeleteAccountDialogProps>) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[420px] bg-card text-card-foreground border-destructive/30 rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <AlertDialogHeader className="text-left space-y-2">
          <AlertDialogTitle className="text-lg font-bold text-destructive flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-destructive" />
            Confirm Account Deletion
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs text-muted-foreground space-y-2">
            <p>This will permanently delete your account, session tokens, and memberships.</p>
            <p className="font-semibold text-foreground">
              Type <span className="font-mono text-destructive">DELETE</span> to confirm:
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="py-2">
          <Input
            value={confirmationText}
            onChange={(e) => onConfirmationTextChange(e.target.value)}
            placeholder="DELETE"
            className="min-h-[44px] bg-surface-container border-border rounded-xl text-sm text-center font-mono font-bold"
          />
        </div>

        <AlertDialogFooter className="flex items-center justify-end gap-2">
          <AlertDialogCancel className="min-h-[44px] px-4 rounded-xl text-xs font-semibold">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={confirmationText !== 'DELETE' || isDeleting}
            className="min-h-[44px] px-5 rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground font-bold text-xs disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete My Account'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
