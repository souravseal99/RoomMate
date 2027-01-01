import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { DoorOpen, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { joinHouseholdSchema, type JoinHouseholdInput } from '@/schemas/householdSchemas';
import { useJoinHouseholdMutation } from '@/hooks/queries/useHouseholdQueries';
import useHousehold from '@/hooks/useHousehold';
import { toast } from 'sonner';

type Props = {
  onSuccess?: () => void;
  initialCode?: string;
};

export default function JoinHouseholdForm({ onSuccess, initialCode = '' }: Props) {
  const navigate = useNavigate();
  const { switchActiveHousehold } = useHousehold();
  const joinMutation = useJoinHouseholdMutation();

  const form = useForm<JoinHouseholdInput>({
    resolver: zodResolver(joinHouseholdSchema),
    defaultValues: {
      inviteCode: initialCode ? initialCode.trim().toUpperCase() : '',
    },
  });

  useEffect(() => {
    if (initialCode) {
      form.setValue('inviteCode', initialCode.trim().toUpperCase(), {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
  }, [initialCode, form]);

  const onSubmit = async (values: JoinHouseholdInput) => {
    const formattedCode = values.inviteCode.trim().toUpperCase();
    try {
      const response = await joinMutation.mutateAsync(formattedCode);
      const joinedHousehold = response?.data?.household;

      if (joinedHousehold?.householdId) {
        switchActiveHousehold(joinedHousehold.householdId);
      }

      toast.success(
        joinedHousehold?.householdName
          ? `Welcome to "${joinedHousehold.householdName}"!`
          : 'Joined household successfully!'
      );

      form.reset();
      onSuccess?.();
      navigate('/dashboard');
    } catch (err: any) {
      const status = err?.response?.status;
      let errorMessage = 'Failed to join household. Please check the code.';

      if (status === 404) {
        errorMessage = 'Household not found with this invite code.';
      } else if (status === 409) {
        errorMessage = 'You are already a member of this household.';
      } else if (err?.response?.data?.message) {
        errorMessage = err.response.data.message;
      }

      form.setError('inviteCode', { message: errorMessage });
      toast.error(errorMessage);
    }
  };

  return (
    <Card className="bg-surface-container border border-border p-5 flex flex-col h-full relative rounded-xl select-none">
      <CardContent className="p-0 flex flex-col h-full">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
            <DoorOpen className="w-5 h-5 text-primary" />
            Join Existing
          </h3>
        </div>
        <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
          Got an invite code? Enter it below to join your roommates instantly.
        </p>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 flex flex-col flex-1">
            <FormField
              control={form.control}
              name="inviteCode"
              render={({ field }) => (
                <FormItem className="flex-1 flex flex-col justify-center">
                  <FormLabel className="text-xs font-bold text-foreground text-center block font-mono">
                    Enter Invite Code
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g. HGNIIO9Q"
                      className="bg-surface border-border text-foreground text-center font-mono font-bold tracking-widest text-lg uppercase py-5 min-h-[48px] rounded-xl focus:ring-primary"
                      disabled={joinMutation.isPending}
                      {...field}
                      onChange={(e) => {
                        field.onChange(e.target.value.toUpperCase().replace(/\s+/g, ''));
                      }}
                    />
                  </FormControl>
                  <FormMessage className="text-xs text-destructive font-medium text-center" />
                </FormItem>
              )}
            />

            <div className="pt-4 mt-auto">
              <Button
                type="submit"
                disabled={joinMutation.isPending}
                className="w-full min-h-[44px] bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-2.5 rounded-xl active:scale-95 transition-colors shadow-xs cursor-pointer border-b-2 border-primary-fixed-dim"
              >
                {joinMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    <span>Joining...</span>
                  </>
                ) : (
                  <span>Join Space</span>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
