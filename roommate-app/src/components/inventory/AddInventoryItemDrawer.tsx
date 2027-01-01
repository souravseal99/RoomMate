import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Loader2, PackagePlus, Sparkles } from 'lucide-react';
import {
  useCreateInventoryMutation,
  useUpdateInventoryMutation,
} from '@/hooks/queries/useInventoryQueries';
import type { InventoryItem } from '@/types/inventoryTypes';

import { z } from 'zod';
import { inventoryItemSchema, type InventoryItemFormValues } from '@/schemas/inventorySchemas';

type FormInput = z.input<typeof inventoryItemSchema>;
type FormValues = InventoryItemFormValues;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  householdId: string;
  itemToEdit?: InventoryItem | null;
};

const PRESETS = [
  { name: 'Milk' },
  { name: 'Eggs' },
  { name: 'Bread' },
  { name: 'Coffee' },
  { name: 'Dish Soap' },
  { name: 'Olive Oil' },
  { name: 'Paper Towels' },
  { name: 'Bananas' },
];

export default function AddInventoryItemDrawer({
  open,
  onOpenChange,
  householdId,
  itemToEdit,
}: Props) {
  const createMutation = useCreateInventoryMutation();
  const updateMutation = useUpdateInventoryMutation();

  const isEditing = !!itemToEdit;

  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(inventoryItemSchema),
    defaultValues: {
      name: '',
      quantity: 1,
      lowThreshold: 1,
    },
  });

  useEffect(() => {
    if (itemToEdit) {
      form.reset({
        name: itemToEdit.name,
        quantity: itemToEdit.quantity,
        lowThreshold: itemToEdit.lowThreshold,
      });
    } else {
      form.reset({
        name: '',
        quantity: 1,
        lowThreshold: 1,
      });
    }
  }, [itemToEdit, open, form]);

  const onSubmit = async (values: FormValues) => {
    try {
      if (isEditing && itemToEdit) {
        await updateMutation.mutateAsync({
          itemId: itemToEdit.inventoryItemId,
          householdId,
          data: {
            name: values.name.trim(),
            quantity: values.quantity,
            lowThreshold: values.lowThreshold,
          },
        });
      } else {
        await createMutation.mutateAsync({
          name: values.name.trim(),
          quantity: values.quantity,
          lowThreshold: values.lowThreshold,
          householdId,
        });
      }
      form.reset();
      onOpenChange(false);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      form.setError('root', {
        message: err?.response?.data?.message || 'Could not save pantry item. Please try again.',
      });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;
  const currentItemName = form.watch('name');
  const rootError = form.formState.errors.root?.message;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md bg-card text-foreground border-border p-6 flex flex-col justify-between overflow-y-auto"
      >
        <div className="space-y-6">
          <SheetHeader className="p-0 pb-4 border-b border-border/60">
            <SheetTitle className="text-xl font-extrabold flex items-center gap-2">
              <PackagePlus className="w-5 h-5 text-primary" aria-hidden="true" />
              {isEditing ? 'Edit Supply Details' : 'Add Pantry Item'}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              {isEditing
                ? 'Update quantity and low-stock threshold for this household item.'
                : 'Track a shared household supply and set when restock alerts trigger.'}
            </SheetDescription>
          </SheetHeader>

          {rootError && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
            >
              {rootError}
            </div>
          )}

          {/* Preset Chips (only when creating new) */}
          {!isEditing && (
            <div className="space-y-2">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-primary" aria-hidden="true" /> Quick
                suggestions
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((preset) => {
                  const isSelected = currentItemName === preset.name;
                  return (
                    <Button
                      key={preset.name}
                      type="button"
                      variant="outline"
                      disabled={isPending}
                      aria-pressed={isSelected}
                      onClick={() => {
                        form.setValue('name', preset.name, { shouldValidate: true });
                      }}
                      className={`rm-press min-h-11 px-3.5 py-2 rounded-lg text-xs font-medium border motion-safe:transition-colors cursor-pointer flex items-center justify-center ${
                        isSelected
                          ? 'bg-primary/10 border-primary/40 text-primary'
                          : 'bg-muted/40 hover:bg-muted border-border text-foreground'
                      }`}
                    >
                      <span>{preset.name}</span>
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Item Name
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. Whole Milk"
                        className="bg-card border-border text-foreground text-base sm:text-sm font-semibold rounded-xl focus:border-primary min-h-[44px]"
                        disabled={isPending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-xs text-destructive font-medium" />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Current Qty
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          className="bg-card border-border text-foreground text-base sm:text-sm font-semibold tabular-nums rounded-xl focus:border-primary min-h-[44px]"
                          disabled={isPending}
                          {...field}
                          value={
                            typeof field.value === 'number' || typeof field.value === 'string'
                              ? field.value
                              : ''
                          }
                        />
                      </FormControl>
                      <FormMessage className="text-xs text-destructive font-medium" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="lowThreshold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Min Threshold
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          className="bg-card border-border text-foreground text-base sm:text-sm font-semibold tabular-nums rounded-xl focus:border-primary min-h-[44px]"
                          disabled={isPending}
                          {...field}
                          value={
                            typeof field.value === 'number' || typeof field.value === 'string'
                              ? field.value
                              : ''
                          }
                        />
                      </FormControl>
                      <FormMessage className="text-xs text-destructive font-medium" />
                    </FormItem>
                  )}
                />
              </div>

              <div className="pt-6 flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isPending}
                  className="flex-1 min-h-[44px] border-border font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 min-h-[44px] bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold rounded-xl shadow-xs motion-safe:active:scale-95 cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Loader2
                        className="w-4 h-4 mr-2 motion-safe:animate-spin"
                        aria-hidden="true"
                      />
                      Saving…
                    </>
                  ) : isEditing ? (
                    'Update Item'
                  ) : (
                    'Add to Pantry'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
