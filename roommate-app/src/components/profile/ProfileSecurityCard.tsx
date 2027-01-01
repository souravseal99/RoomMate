import type { FormEvent } from 'react';
import { AlertTriangle, KeyRound, Laptop, LogOut, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface ProfileSessionItem {
  sessionId: string;
  createdAt: string | Date;
}

interface ProfileSecurityCardProps {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  isChangingPassword: boolean;
  sessions: ProfileSessionItem[];
  isRevokingSessions: boolean;
  onCurrentPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onChangePasswordSubmit: (e: FormEvent) => void;
  onRevokeOtherSessions: () => void;
  onOpenDeleteAccount: () => void;
}

export function ProfileSecurityCard({
  currentPassword,
  newPassword,
  confirmPassword,
  isChangingPassword,
  sessions,
  isRevokingSessions,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onChangePasswordSubmit,
  onRevokeOtherSessions,
  onOpenDeleteAccount,
}: Readonly<ProfileSecurityCardProps>) {
  return (
    <>
      <Card className="rounded-xl p-5 sm:p-6 bg-card border-border shadow-none gap-4">
        <div className="flex items-center gap-2.5 border-b border-border/50 pb-3">
          <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4 stroke-[2.2]" />
          </span>
          <div>
            <h2 className="font-display font-bold text-base text-foreground">Update Password</h2>
            <p className="text-xs text-muted-foreground">
              Update your credentials for secure flatmate access
            </p>
          </div>
        </div>

        <form onSubmit={onChangePasswordSubmit} className="space-y-3.5 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor="currentPassword" className="text-xs font-bold text-foreground">
              Current Password
            </Label>
            <Input
              id="currentPassword"
              type="password"
              value={currentPassword}
              onChange={(e) => onCurrentPasswordChange(e.target.value)}
              placeholder="Enter current password"
              className="min-h-[44px] bg-surface-container border-border rounded-xl text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="newPassword" className="text-xs font-bold text-foreground">
                New Password
              </Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => onNewPasswordChange(e.target.value)}
                placeholder="Min 8 characters"
                className="min-h-[44px] bg-surface-container border-border rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-xs font-bold text-foreground">
                Confirm Password
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => onConfirmPasswordChange(e.target.value)}
                placeholder="Re-enter new password"
                className="min-h-[44px] bg-surface-container border-border rounded-xl text-xs"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={isChangingPassword || !currentPassword || !newPassword}
            className="w-full min-h-11 rounded-xl font-bold text-xs sm:text-sm mt-2 transition-colors cursor-pointer active:scale-95"
          >
            {isChangingPassword ? 'Updating Password...' : 'Save New Password'}
          </Button>
        </form>
      </Card>

      <Card className="rounded-xl p-5 sm:p-6 bg-card border-border shadow-none gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Laptop className="w-4 h-4 stroke-[2.2]" />
            </span>
            <div>
              <h2 className="font-display font-bold text-base text-foreground">
                Signed-In Devices
              </h2>
              <p className="text-xs text-muted-foreground">
                Devices authenticated with your account
              </p>
            </div>
          </div>

          {sessions.length > 1 && (
            <Button
              type="button"
              variant="outline"
              onClick={onRevokeOtherSessions}
              disabled={isRevokingSessions}
              className="min-h-11 px-3 rounded-xl text-xs font-semibold text-destructive hover:bg-destructive/10 border-border cursor-pointer active:scale-95 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5 mr-1" />
              Sign Out Other
            </Button>
          )}
        </div>

        <div className="space-y-2 pt-1">
          {sessions.length === 0 ? (
            <div className="p-4 rounded-xl bg-surface-container text-xs text-muted-foreground text-center">
              1 Active Device Session
            </div>
          ) : (
            sessions.map((s, idx) => (
              <div
                key={s.sessionId}
                className="p-3 rounded-xl bg-surface-container-low border border-border/50 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <Laptop className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <p className="font-semibold text-foreground">
                      {idx === 0 ? 'Current Browser Session' : 'Active Session'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Logged in {new Date(s.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {idx === 0 && (
                  <Badge
                    variant="outline"
                    className="bg-primary/10 text-primary border-primary/30 text-xs font-semibold shrink-0"
                  >
                    Active Now
                  </Badge>
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="rounded-xl p-5 sm:p-6 bg-card border-destructive/30 shadow-none gap-3">
        <div className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <h2 className="font-display font-bold text-base">Close Account</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Permanently delete your user profile and remove your access from shared living spaces.
          This action cannot be undone.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={onOpenDeleteAccount}
          className="min-h-11 px-4 rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10 text-xs font-bold transition-colors cursor-pointer active:scale-95"
        >
          <Trash2 className="w-4 h-4 mr-1.5" />
          Delete Account
        </Button>
      </Card>
    </>
  );
}
