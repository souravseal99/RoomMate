import { useEffect, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Fingerprint,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import type { AuthFormInputData } from '@/types/authTypes';
import { AUTH_MODE_LOGIN, AUTH_MODE_REGISTER, type AuthMode } from '@/schemas/authSchemas';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/utils/utils';
import { getOAuthStartUrl, type OAuthProviderKey } from '@/api/authApi';
import { AUTH_MODE_CONFIG } from './authModeConfig';
import { AuthPageShell } from './AuthPageShell';

interface AuthFormValues {
  name?: string;
  email: string;
  password: string;
  rememberMe?: boolean;
}

export function AuthForm({ mode, onSubmit, isLoading = false }: Readonly<AuthFormInputData>) {
  const config = AUTH_MODE_CONFIG[mode];
  const isRegister = mode === AUTH_MODE_REGISTER;
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const form = useForm<AuthFormValues>({
    resolver: zodResolver(config.schema) as Resolver<AuthFormValues>,
    defaultValues: { name: '', email: '', password: '' },
  });

  // Preserve typed email/password when toggling tabs, clearing stale validation errors only
  useEffect(() => {
    form.clearErrors();
  }, [mode, form]);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteCode = (searchParams.get('code') || '').trim().toUpperCase();
  const buildModeUrl = (targetMode: AuthMode) => {
    const base = targetMode === AUTH_MODE_REGISTER ? '/register' : '/login';
    return inviteCode ? `${base}?code=${encodeURIComponent(inviteCode)}` : base;
  };

  const isPending = isLoading || form.formState.isSubmitting;

  const handlePasskeyAuth = () => {
    toast.info('Passkey authentication simulated for demo environment', {
      description: 'Use your flatmate credentials below to complete standard sign in.',
    });
  };

  const handleSocialAuth = (provider: OAuthProviderKey) => {
    window.location.assign(getOAuthStartUrl(provider, rememberMe));
  };

  return (
    <AuthPageShell>
      {/* Welcome Title */}
      <div className="flex flex-col gap-1 transition-opacity duration-200">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          {config.title}
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">{config.subtitle}</p>
      </div>

      {/* 1-Tap Biometric / Keyholder Passkey Hero Button */}
      <div className="p-4 rounded-xl bg-surface-container-low border border-border/60 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-inner">
            <Fingerprint className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground">Household Quick Passkey</span>
            <span className="text-xs text-muted-foreground">
              Instant unlock via TouchID, FaceID or Keychain
            </span>
          </div>
        </div>
        <Button
          type="button"
          onClick={handlePasskeyAuth}
          className="px-4 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-xs active:translate-y-0.5 transition-all whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Unlock with Passkey</span>
        </Button>
      </div>

      {/* Mode Switcher Tabs (Sign In / Register) */}
      <div className="flex items-center p-1 bg-surface-container-low rounded-xl self-start gap-1 border border-border/40">
        <button
          type="button"
          onClick={() => navigate(buildModeUrl(AUTH_MODE_LOGIN))}
          className={cn(
            'px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer',
            mode === AUTH_MODE_LOGIN
              ? 'bg-foreground text-background shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => navigate(buildModeUrl(AUTH_MODE_REGISTER))}
          className={cn(
            'px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer',
            mode === AUTH_MODE_REGISTER
              ? 'bg-foreground text-background shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          New Flatmate / Join Flat
        </button>
      </div>

      {/* Social Tactile Sign-in Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => handleSocialAuth('google')}
          className="flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-border/60 transition-all text-xs font-semibold text-foreground active:scale-[0.98] shadow-xs cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              fill="#EA4335"
            />
          </svg>
          <span>Continue with Google</span>
        </button>
        <button
          type="button"
          onClick={() => handleSocialAuth('github')}
          className="flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-border/60 transition-all text-xs font-semibold text-foreground active:scale-[0.98] shadow-xs cursor-pointer"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
          </svg>
          <span>Continue with GitHub</span>
        </button>
      </div>

      {/* Divider */}
      <div className="relative flex items-center justify-center my-1">
        <div className="w-full h-px bg-border" />
        <span className="absolute bg-card px-3 text-[11px] font-semibold text-muted-foreground tracking-wider uppercase">
          Or Use Flatmate Credentials
        </span>
      </div>

      {/* Primary Form */}
      <form
        onSubmit={form.handleSubmit((values) =>
          onSubmit(
            isRegister
              ? { name: values.name ?? '', email: values.email, password: values.password }
              : { email: values.email, password: values.password, rememberMe }
          )
        )}
        className="flex flex-col gap-4"
      >
        {/* Smoothly animated Name field (no layout jump or remount) */}
        <div
          aria-hidden={!config.showNameField}
          className={cn(
            'grid transition-all duration-200 ease-out motion-reduce:transition-none',
            config.showNameField
              ? 'grid-rows-[1fr] opacity-100'
              : 'grid-rows-[0fr] opacity-0 pointer-events-none -mb-4'
          )}
        >
          <div className="overflow-hidden">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-foreground" htmlFor="roommate-name">
                Full Name
              </label>
              <div className="relative flex items-center">
                <User className="absolute left-3.5 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="roommate-name"
                  {...form.register('name')}
                  type="text"
                  tabIndex={config.showNameField ? 0 : -1}
                  autoComplete="name"
                  placeholder="Alex Chen"
                  aria-invalid={Boolean(form.formState.errors.name)}
                  className="pl-10 pr-4 py-2.5 h-11 rounded-xl text-sm shadow-inner"
                />
              </div>
              {config.showNameField && form.formState.errors.name && (
                <p className="text-xs text-destructive font-medium mt-0.5">
                  {form.formState.errors.name?.message as string}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-foreground" htmlFor="roommate-email">
              Flatmate Email or Handle
            </label>
            <span className="text-[11px] text-muted-foreground">e.g. sam@flat4b.house</span>
          </div>
          <div className="relative flex items-center">
            <Mail className="absolute left-3.5 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              id="roommate-email"
              {...form.register('email')}
              type="email"
              autoComplete="email"
              placeholder="name@example.com or flat handle"
              aria-invalid={Boolean(form.formState.errors.email)}
              className="pl-10 pr-4 py-2.5 h-11 rounded-xl text-sm shadow-inner"
            />
          </div>
          {form.formState.errors.email && (
            <p className="text-xs text-destructive font-medium mt-0.5">
              {form.formState.errors.email?.message as string}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-foreground" htmlFor="roommate-password">
              Passcode / Keyphrase
            </label>
            {config.showForgotPassword && (
              <button
                type="button"
                onClick={() =>
                  toast.info('Passcode Reset', {
                    description: 'Ask your flat admin to share the house keyphrase.',
                  })
                }
                className="text-[11px] text-primary hover:underline cursor-pointer"
              >
                Forgot passcode?
              </button>
            )}
          </div>
          <div className="relative flex items-center">
            <Lock className="absolute left-3.5 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              id="roommate-password"
              {...form.register('password')}
              type={showPassword ? 'text' : 'password'}
              autoComplete={config.passwordAutoComplete}
              placeholder="Enter your secret flat passcode"
              aria-invalid={Boolean(form.formState.errors.password)}
              className="pl-10 pr-10 py-2.5 h-11 rounded-xl text-sm shadow-inner"
            />
            <button
              type="button"
              aria-label="Toggle password visibility"
              aria-pressed={showPassword}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {form.formState.errors.password && (
            <p className="text-xs text-destructive font-medium mt-0.5">
              {form.formState.errors.password?.message as string}
            </p>
          )}
        </div>

        {/* Smoothly animated Remember Me row */}
        <div
          aria-hidden={!config.showRememberMe}
          className={cn(
            'grid transition-all duration-200 ease-out motion-reduce:transition-none',
            config.showRememberMe
              ? 'grid-rows-[1fr] opacity-100'
              : 'grid-rows-[0fr] opacity-0 pointer-events-none -mb-4'
          )}
        >
          <div className="overflow-hidden">
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <Checkbox
                  tabIndex={config.showRememberMe ? 0 : -1}
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span className="text-xs text-foreground font-medium">
                  Keep my flatmate profile active on this device
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Submit Action */}
        <Button
          type="submit"
          disabled={isPending}
          className="w-full mt-2 py-3 px-6 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 shadow-md active:translate-y-0.5 transition-all cursor-pointer min-h-[44px]"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Authenticating resident...</span>
            </>
          ) : (
            <>
              <span>{config.submitLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </Button>
      </form>

      {/* Got an Invite Code Card */}
      <div
        onClick={() => navigate(buildModeUrl(config.alternateMode))}
        className="flex items-center justify-between p-4 rounded-xl bg-primary/10 border border-primary/20 shadow-xs cursor-pointer group hover:bg-primary/15 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-card flex items-center justify-center text-primary shadow-xs">
            <UserPlus className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">{config.inviteTitle}</span>
            <span className="text-[11px] text-muted-foreground">{config.inviteSubtitle}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[11px] px-2 py-0.5 rounded bg-card text-primary font-semibold shadow-xs">
            {config.inviteCta}
          </span>
          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>
    </AuthPageShell>
  );
}
