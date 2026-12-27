import { useState, type FormEvent } from 'react';
import { Calendar, Check, CheckCircle2, Edit2, Home, Shield, Sparkles } from 'lucide-react';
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

  const { data: profile, isLoading } = useProfileQuery();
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
      <div className="w-full max-w-[1360px] mx-auto space-y-6 py-8 motion-safe:animate-pulse">
        <div className="h-44 w-full rounded-3xl bg-surface-container" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 h-80 rounded-3xl bg-surface-container" />
          <div className="lg:col-span-6 h-80 rounded-3xl bg-surface-container" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1360px] mx-auto space-y-6 pb-28 motion-safe:animate-in motion-safe:fade-in duration-300">
      <Card className="rounded-3xl p-6 sm:p-8 bg-card border-border shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="flex items-center gap-5 min-w-0">
          <div className="relative shrink-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-primary text-primary-foreground flex items-center justify-center font-display font-extrabold text-2xl sm:text-3xl shadow-md border-2 border-primary/20">
              {initials}
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-card flex items-center justify-center shadow-xs">
              <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
            </div>
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-display font-black text-2xl sm:text-3xl text-foreground tracking-tight truncate">
                {displayName}
              </h1>
              <Badge
                variant="outline"
                className="bg-primary/10 text-primary border-primary/20 text-xs font-bold px-2.5 py-0.5 rounded-full"
              >
                Verified Flatmate
              </Badge>
            </div>

            <p className="text-sm text-muted-foreground truncate font-medium">{displayEmail}</p>

            <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1 flex-wrap">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                <span>Member since {joinedDate}</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Good Standing</span>
              </span>
            </div>
          </div>
        </div>

        <Button
          type="button"
          onClick={handleOpenEdit}
          className="min-h-[44px] px-5 rounded-2xl bg-surface-container hover:bg-surface-container-high text-foreground font-bold text-xs sm:text-sm border border-border shadow-2xs transition-all cursor-pointer active:scale-95 flex items-center gap-2 shrink-0 self-start md:self-center"
        >
          <Edit2 className="w-4 h-4 text-primary" />
          <span>Edit Profile</span>
        </Button>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card className="rounded-2xl p-4 bg-card border-border shadow-2xs flex flex-col justify-between">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Chores Done</span>
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-foreground font-display">
              {profile?.stats?.choresCompleted ?? 0}
            </span>
            <span className="text-xs font-semibold text-emerald-600">Verified</span>
          </div>
        </Card>

        <Card className="rounded-2xl p-4 bg-card border-border shadow-2xs flex flex-col justify-between">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Home className="w-4 h-4 text-primary" />
            <span>Active Spaces</span>
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-foreground font-display">
              {profile?.stats?.spacesCount ?? profile?.households?.length ?? 1}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">Households</span>
          </div>
        </Card>

        <Card className="rounded-2xl p-4 bg-card border-border shadow-2xs flex flex-col justify-between">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-primary" />
            <span>Reputation</span>
          </span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-primary font-display">100%</span>
            <span className="text-xs font-semibold text-primary">Reliable</span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 min-w-0 flex flex-col gap-6">
          <HouseholdAffiliationsCard
            households={profile?.households ?? []}
            activeHouseholdId={activeHouseholdId}
            onSwitchHousehold={switchActiveHousehold}
          />
        </div>

        <div className="lg:col-span-6 min-w-0 flex flex-col gap-6">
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
