import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Home, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

interface OnboardingShellProps {
  title: string;
  subtitle: string;
  currentStepNumber: number;
  totalSteps: number;
  progressPercent: number;
  canGoBack: boolean;
  optional: boolean;
  isLastStep: boolean;
  isSubmitting: boolean;
  hideFooter?: boolean;
  nextLabel?: string;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
  children: ReactNode;
}

export function OnboardingShell({
  title,
  subtitle,
  currentStepNumber,
  totalSteps,
  progressPercent,
  canGoBack,
  optional,
  isLastStep,
  isSubmitting,
  hideFooter = false,
  nextLabel,
  onBack,
  onNext,
  onSkip,
  children,
}: Readonly<OnboardingShellProps>) {
  const { t } = useTranslation(['common', 'onboarding']);

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col">
      {/* Top Bar */}
      <header className="w-full border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
              <Home className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm tracking-tight text-foreground">
              {t('onboarding:brand')}
            </span>
          </div>
          <span className="text-xs font-semibold text-muted-foreground tabular-nums">
            {t('onboarding:stepCounter', { current: currentStepNumber, total: totalSteps })}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Onboarding progress"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="w-full h-1 bg-border/60"
        >
          <div
            className="h-full bg-primary motion-safe:transition-[width] duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main Step Card */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-2xl bg-card border border-border rounded-xl p-6 sm:p-8 flex flex-col gap-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground font-display">
              {title}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">{subtitle}</p>
          </div>

          <div className="min-w-0">{children}</div>

          {!hideFooter && (
            <div className="pt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3">
              <div>
                {canGoBack && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onBack}
                    disabled={isSubmitting}
                    className="min-h-[44px] rounded-xl cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 mr-1.5" />
                    {t('common:actions.back')}
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                {optional && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={onSkip}
                    disabled={isSubmitting}
                    className="min-h-[44px] rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {t('common:actions.skip')}
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={onNext}
                  disabled={isSubmitting}
                  className="min-h-[44px] px-6 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      {t('common:actions.saving')}
                    </>
                  ) : (
                    <>
                      {nextLabel ??
                        (isLastStep ? t('common:actions.finish') : t('common:actions.continue'))}
                      <ArrowRight className="w-4 h-4 ml-1.5" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
