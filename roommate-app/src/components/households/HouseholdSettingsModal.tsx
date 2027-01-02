import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit3, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { updateHouseholdSchema, type UpdateHouseholdInput } from '@/schemas/householdSchemas';
import { useUpdateHouseholdMutation } from '@/hooks/queries/useHouseholdQueries';
import { useToast } from '@/hooks/use-toast';
import type { HouseholdResponse } from '@/types/householdTypes';

type Props = {
  household: HouseholdResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function HouseholdSettingsModal({ household, open, onOpenChange }: Props) {
  const { toast } = useToast();
  const updateMutation = useUpdateHouseholdMutation();

  const form = useForm<UpdateHouseholdInput>({
    resolver: zodResolver(updateHouseholdSchema) as any,
    defaultValues: {
      name: household.name,
      settings: {
        unitOrApt: household.settings?.unitOrApt || '',
        targetRoommates: household.settings?.targetRoommates ?? 4,
        billingCycleDay: household.settings?.billingCycleDay ?? 1,
        trashDay: (household.settings?.trashDay as any) || 'Wednesday',
        wifiSsid: household.settings?.wifiSsid || '',
        wifiPassword: household.settings?.wifiPassword || '',
        landlordContact: household.settings?.landlordContact || '',
        plumberContact: household.settings?.plumberContact || '',
        currency: household.settings?.currency || 'USD',
      },
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        name: household.name,
        settings: {
          unitOrApt: household.settings?.unitOrApt || '',
          targetRoommates: household.settings?.targetRoommates ?? 4,
          billingCycleDay: household.settings?.billingCycleDay ?? 1,
          trashDay: (household.settings?.trashDay as any) || 'Wednesday',
          wifiSsid: household.settings?.wifiSsid || '',
          wifiPassword: household.settings?.wifiPassword || '',
          landlordContact: household.settings?.landlordContact || '',
          plumberContact: household.settings?.plumberContact || '',
          currency: household.settings?.currency || 'USD',
        },
      });
    }
  }, [open, household, form]);

  const onSubmit = async (values: UpdateHouseholdInput) => {
    try {
      await updateMutation.mutateAsync({
        householdId: household.householdId,
        name: values.name,
        settings: values.settings,
      });

      toast({
        title: 'Settings Saved',
        description: `Successfully updated settings for "${values.name}".`,
      });

      onOpenChange(false);
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message || 'Failed to update household settings. Please try again.';
      form.setError('name', { message: errorMessage });
      toast({
        title: 'Update Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card text-foreground border border-border max-w-lg p-0 flex flex-col gap-0 shadow-xl rounded-xl max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <DialogHeader className="p-6 bg-surface-container border-b border-border/60 min-w-0">
          <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
            <Edit3 className="w-5 h-5 text-primary shrink-0" />
            <span>Space Settings &amp; Living Vitals</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-1">
            Update your flat display name, apartment unit, Wi-Fi credentials, and schedules.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-4 min-w-0 w-full">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-w-0">
              {/* Household Name */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2 min-w-0">
                    <FormLabel className="text-xs font-bold text-foreground">
                      Household Display Name
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Downtown Apartment"
                        className="bg-surface border-border text-foreground font-medium min-h-[44px] rounded-xl"
                        disabled={updateMutation.isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-destructive font-medium" />
                  </FormItem>
                )}
              />

              {/* Unit / Apt # */}
              <FormField
                control={form.control}
                name="settings.unitOrApt"
                render={({ field }) => (
                  <FormItem className="min-w-0">
                    <FormLabel className="text-xs font-bold text-foreground">
                      Unit / Apartment #
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Unit 4B"
                        className="w-full bg-surface border-border text-foreground font-medium min-h-[44px] rounded-xl text-base sm:text-sm"
                        disabled={updateMutation.isPending}
                        {...field}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* Target Roommate Capacity */}
              <FormField
                control={form.control}
                name="settings.targetRoommates"
                render={({ field }) => (
                  <FormItem className="min-w-0">
                    <FormLabel className="text-xs font-bold text-foreground">
                      Target Capacity
                    </FormLabel>
                    <Select
                      value={String(field.value ?? 4)}
                      onValueChange={(val) => field.onChange(Number(val))}
                      disabled={updateMutation.isPending}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full min-h-[44px] bg-surface border-border text-foreground text-sm sm:text-xs rounded-xl cursor-pointer">
                          <SelectValue placeholder="Select capacity" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent
                        position="popper"
                        className="bg-popover text-popover-foreground border-border rounded-xl shadow-lg"
                      >
                        {[2, 3, 4, 5, 6, 7, 8, 10].map((num) => (
                          <SelectItem
                            key={num}
                            value={String(num)}
                            className="text-xs cursor-pointer"
                          >
                            {num} Roommate Slots
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              {/* Billing Rollover Day */}
              <FormField
                control={form.control}
                name="settings.billingCycleDay"
                render={({ field }) => (
                  <FormItem className="min-w-0">
                    <FormLabel className="text-xs font-bold text-foreground">
                      Billing Rollover Day
                    </FormLabel>
                    <Select
                      value={String(field.value ?? 1)}
                      onValueChange={(val) => field.onChange(Number(val))}
                      disabled={updateMutation.isPending}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full min-h-[44px] bg-surface border-border text-foreground text-sm sm:text-xs rounded-xl cursor-pointer">
                          <SelectValue placeholder="Select billing day" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent
                        position="popper"
                        className="bg-popover text-popover-foreground border-border rounded-xl shadow-lg"
                      >
                        <SelectItem value="1" className="text-xs cursor-pointer">
                          1st of Month (Standard)
                        </SelectItem>
                        <SelectItem value="5" className="text-xs cursor-pointer">
                          5th of Month
                        </SelectItem>
                        <SelectItem value="10" className="text-xs cursor-pointer">
                          10th of Month
                        </SelectItem>
                        <SelectItem value="15" className="text-xs cursor-pointer">
                          15th of Month
                        </SelectItem>
                        <SelectItem value="20" className="text-xs cursor-pointer">
                          20th of Month
                        </SelectItem>
                        <SelectItem value="25" className="text-xs cursor-pointer">
                          25th of Month
                        </SelectItem>
                        <SelectItem value="28" className="text-xs cursor-pointer">
                          28th of Month
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              {/* Trash Night */}
              <FormField
                control={form.control}
                name="settings.trashDay"
                render={({ field }) => (
                  <FormItem className="min-w-0">
                    <FormLabel className="text-xs font-bold text-foreground">
                      Trash Pickup Night
                    </FormLabel>
                    <Select
                      value={field.value ?? 'Wednesday'}
                      onValueChange={field.onChange}
                      disabled={updateMutation.isPending}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full min-h-[44px] bg-surface border-border text-foreground text-sm sm:text-xs rounded-xl cursor-pointer">
                          <SelectValue placeholder="Select trash night" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent
                        position="popper"
                        className="bg-popover text-popover-foreground border-border rounded-xl shadow-lg"
                      >
                        {[
                          'Sunday',
                          'Monday',
                          'Tuesday',
                          'Wednesday',
                          'Thursday',
                          'Friday',
                          'Saturday',
                        ].map((day) => (
                          <SelectItem key={day} value={day} className="text-xs cursor-pointer">
                            {day} Night
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />

              {(['landlordContact', 'plumberContact'] as const).map((name) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={`settings.${name}`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {name === 'landlordContact' ? 'Landlord contact' : 'Plumber contact'}
                      </FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ''} maxLength={100} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}

              {/* Wi-Fi SSID */}
              <FormField
                control={form.control}
                name="settings.wifiSsid"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold text-foreground">
                      Wi-Fi Network Name
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Loft_4B_5G"
                        className="bg-surface border-border text-foreground font-medium min-h-[44px] rounded-xl"
                        disabled={updateMutation.isPending}
                        {...field}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              {/* Wi-Fi Password */}
              <FormField
                control={form.control}
                name="settings.wifiPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold text-foreground">
                      Wi-Fi Password
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        placeholder="e.g. SecretPassword123"
                        className="bg-surface border-border text-foreground font-mono font-medium min-h-[44px] rounded-xl"
                        disabled={updateMutation.isPending}
                        {...field}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="pt-4 flex items-center justify-end gap-2 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={updateMutation.isPending}
                className="bg-surface border-border hover:bg-surface-container text-foreground cursor-pointer min-h-[44px] rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateMutation.isPending}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold active:scale-95 transition-colors cursor-pointer min-h-[44px] rounded-xl border-b-2 border-primary-fixed-dim"
              >
                {updateMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
