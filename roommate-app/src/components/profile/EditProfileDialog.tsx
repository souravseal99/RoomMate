import type { FormEvent } from 'react';
import { User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface EditProfileDialogProps {
  open: boolean;
  editName: string;
  displayEmail: string;
  isSaving: boolean;
  onOpenChange: (open: boolean) => void;
  onEditNameChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
}

export function EditProfileDialog({
  open,
  editName,
  displayEmail,
  isSaving,
  onOpenChange,
  onEditNameChange,
  onSubmit,
}: Readonly<EditProfileDialogProps>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px] bg-card text-card-foreground border-border rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <DialogHeader className="text-left space-y-1 min-w-0">
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
            <User className="w-5 h-5 text-primary shrink-0" />
            <span>Edit Profile</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Update your display name visible to flatmates across all households.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="min-w-0 w-full space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="editName" className="text-xs font-bold text-foreground">
              Full Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="editName"
              value={editName}
              onChange={(e) => onEditNameChange(e.target.value)}
              placeholder="Enter your name"
              className="min-h-[44px] bg-surface-container border-border rounded-xl text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-foreground">Email Address</Label>
            <Input
              disabled
              value={displayEmail}
              className="min-h-[44px] bg-surface-container-low border-border/50 rounded-xl text-xs text-muted-foreground cursor-not-allowed"
            />
            <p className="text-[11px] text-muted-foreground italic">
              Email is tied to your login credentials and cannot be edited directly.
            </p>
          </div>

          <DialogFooter className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="min-h-[44px] px-4 rounded-xl text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving || !editName.trim()}
              className="min-h-[44px] px-5 rounded-xl text-xs font-bold"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
