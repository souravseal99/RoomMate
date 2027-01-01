import { useState, type FormEvent } from 'react';
import { AlertCircle, Calendar, Check, CheckCircle2, Edit2, Home, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import useAuth from '@/hooks/useAuth';
import useHousehold from '@/hooks/useHousehold';
import {
  useProfileQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useSessionsQuery,
  useRevokeOtherSessionsMutation,
  useDeleteAccountMutation,
} from '@/hooks/queries/useProfileQueries';
import { getInitials } from '@/utils/utils';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { HouseholdAffiliationsCard } from '@/components/profile/HouseholdAffiliationsCard';
import { ProfileSecurityCard } from '@/components/profile/ProfileSecurityCard';
import { EditProfileDialog } from '@/components/profile/EditProfileDialog';
import { DeleteAccountDialog } from '@/components/profile/DeleteAccountDialog';

export default function Profile() {
  const { name: authName, email: authEmail } = useAuth();
  const { activeHousehold, switchActiveHousehold } = useHousehold();
  const activeHouseholdId = activeHousehold?.householdId || '';

  const { data: profile, isLoading, isError, refetch } = useProfileQuery();
  const { data: sessions = [] } = useSessionsQuery();
  const updateProfileMutation = useUpdateProfileMutation();
  const changePasswordMutation = useChangePasswordMutation();
  const revokeOtherSessionsMutation = useRevokeOtherSessionsMutation();
  const deleteAccountMutation = useDeleteAccountMutation();

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');

  const displayName = profile?.name || authName || 'Roommate';
  const displayEmail = profile?.email || authEmail || '';
  const initials = getInitials(displayName);
  const joinedDate = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : 'Recently';

  const handleOpenEdit = () => {
    setEditName(displayName);
    setIsEditDialogOpen(true);
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = editName.trim();
    if (trimmed.length < 2) {
      toast.error('Name must be at least 2 characters long');
      return;
    }
    await updateProfileMutation.mutateAsync({ name: trimmed });
    setIsEditDialogOpen(false);
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Please enter your current password');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    try {
      await changePasswordMutation.mutateAsync({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      // Handled in mutation
    }
  };

  const handleDeleteAccountConfirm = async () => {
    if (deleteConfirmationText !== 'DELETE') {
      toast.error('Please type DELETE to confirm');
      return;
    }
    try {
      await deleteAccountMutation.mutateAsync();
    } catch {
      setIsDeleteDialogOpen(false);
    }
  };

  if (isLoading) {
    return (
      <div className="w-full max-w-[1220px] mx-auto space-y-6 py-8 motion-safe:animate-pulse">
        <div className="h-9 w-56 rounded-lg bg-surface-container" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 h-80 rounded-xl bg-surface-container" />
          <div className="lg:col-span-8 space-y-6">
            <div className="h-52 rounded-xl bg-surface-container" />
            <div className="h-64 rounded-xl bg-surface-container" />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="w-full max-w-[1220px] mx-auto py-8 pb-28">
        <Card className="rounded-xl p-6 bg-card border border-destructive/30 shadow-none flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 min-w-0">
              <h1 className="font-display font-semibold text-lg text-foreground">
                Could not load your profile
              </h1>
              <p className="text-sm text-muted-foreground">
                Something went wrong while fetching your account details. Please try again.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            className="min-h-11 px-4 rounded-lg border-border text-sm font-medium shrink-0 cursor-pointer"
          >
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1220px] mx-auto space-y-6 pb-28 motion-safe:animate-in motion-safe:fade-in duration-300">
      <div className="space-y-1">
        <h1 className="font-display font-semibold text-2xl sm:text-3xl text-foreground tracking-tight">
          Account &amp; Security
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your identity, household spaces, password, and active devices.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-4 lg:sticky lg:top-[88px] min-w-0 rounded-xl p-5 sm:p-6 bg-card border border-border shadow-none flex flex-col gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-display font-semibold text-2xl">
                {initials}
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-primary border-2 border-card flex items-center justify-center">
                <Check className="w-3 h-3 text-primary-foreground stroke-[3]" aria-hidden="true" />
              </div>
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-semibold text-xl text-foreground tracking-tight truncate">
                  {displayName}
                </h2>
                <Badge
                  variant="outline"
                  className="bg-surface-container text-foreground border-border text-xs font-medium px-2.5 py-0.5 rounded-full"
                >
                  Verified
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground truncate">{displayEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-muted-foreground flex-wrap border-t border-border/60 pt-4">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>Member since {joinedDate}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span>Good standing</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl p-3.5 bg-surface-container-low border border-border/60 flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                <span>Chores done</span>
              </span>
              <span className="text-2xl font-semibold text-foreground font-display tabular-nums">
                {profile?.stats?.choresCompleted ?? 0}
              </span>
            </div>

            <div className="rounded-xl p-3.5 bg-surface-container-low border border-border/60 flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                <span>Active spaces</span>
              </span>
              <span className="text-2xl font-semibold text-foreground font-display tabular-nums">
                {profile?.stats?.spacesCount ?? profile?.households?.length ?? 1}
              </span>
            </div>
          </div>

          <Button
            type="button"
            onClick={handleOpenEdit}
            className="rm-press w-full min-h-11 px-4 rounded-xl bg-surface-container hover:bg-surface-container-high text-foreground font-medium text-sm border border-border shadow-none transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <Edit2 className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <span>Edit profile</span>
          </Button>
        </Card>

        <div className="lg:col-span-8 min-w-0 flex flex-col gap-6">
          <HouseholdAffiliationsCard
            households={profile?.households ?? []}
            activeHouseholdId={activeHouseholdId}
            onSwitchHousehold={switchActiveHousehold}
          />

          <ProfileSecurityCard
            currentPassword={currentPassword}
            newPassword={newPassword}
            confirmPassword={confirmPassword}
            isChangingPassword={changePasswordMutation.isPending}
            sessions={sessions}
            isRevokingSessions={revokeOtherSessionsMutation.isPending}
            onCurrentPasswordChange={setCurrentPassword}
            onNewPasswordChange={setNewPassword}
            onConfirmPasswordChange={setConfirmPassword}
            onChangePasswordSubmit={handleChangePassword}
            onRevokeOtherSessions={() => revokeOtherSessionsMutation.mutate()}
            onOpenDeleteAccount={() => {
              setDeleteConfirmationText('');
              setIsDeleteDialogOpen(true);
            }}
          />
        </div>
      </div>

      <EditProfileDialog
        open={isEditDialogOpen}
        editName={editName}
        displayEmail={displayEmail}
        isSaving={updateProfileMutation.isPending}
        onOpenChange={setIsEditDialogOpen}
        onEditNameChange={setEditName}
        onSubmit={handleSaveProfile}
      />

      <DeleteAccountDialog
        open={isDeleteDialogOpen}
        confirmationText={deleteConfirmationText}
        isDeleting={deleteAccountMutation.isPending}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirmationTextChange={setDeleteConfirmationText}
        onConfirm={handleDeleteAccountConfirm}
      />
    </div>
  );
}
