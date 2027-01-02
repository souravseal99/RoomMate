import { useEffect, useState } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Fingerprint, Loader2, Lock, Mail, User } from 'lucide-react';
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
    toast.info('Passkey sign-in is optional and coming soon', {
      description: 'Use Google, GitHub, or your email and password for now.',
    });
  };

  const handleSocialAuth = (provider: OAuthProviderKey) => {
    window.location.assign(getOAuthStartUrl(provider, rememberMe));
  };

  return (
    <AuthPageShell>
      {/* Heading */}
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold text-foreground tracking-tight">{config.title}</h2>
        <p className="text-sm text-muted-foreground">{config.subtitle}</p>
      </div>

      {/* Single Mode Switcher */}
      <div className="grid grid-cols-2 p-1 bg-surface-container rounded-xl gap-1">
        <button
          type="button"
          aria-pressed={mode === AUTH_MODE_LOGIN}
          onClick={() => navigate(buildModeUrl(AUTH_MODE_LOGIN))}
          className={cn(
            'min-h-11 rounded-lg text-sm font-medium transition-colors cursor-pointer',
            mode === AUTH_MODE_LOGIN
              ? 'bg-card dark:bg-surface-container-highest text-foreground font-semibold shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          Sign in
        </button>
        <button
          type="button"
          aria-pressed={mode === AUTH_MODE_REGISTER}
          onClick={() => navigate(buildModeUrl(AUTH_MODE_REGISTER))}
          className={cn(
            'min-h-11 rounded-lg text-sm font-medium transition-colors cursor-pointer',
            mode === AUTH_MODE_REGISTER
              ? 'bg-card dark:bg-surface-container-highest text-foreground font-semibold shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          Create account
        </button>
      </div>

      {/* OAuth Entry */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => handleSocialAuth('google')}
          className="min-h-11 flex items-center justify-center gap-2 px-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-border transition-colors text-xs font-semibold text-foreground active:scale-[0.98] cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
          className="min-h-11 flex items-center justify-center gap-2 px-3 rounded-xl bg-surface-container-low hover:bg-surface-container border border-border transition-colors text-xs font-semibold text-foreground active:scale-[0.98] cursor-pointer"
        >
          <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
          </svg>
          <span>Continue with GitHub</span>
        </button>
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-foreground/10" />
        <span className="text-xs text-muted-foreground">or continue with email</span>
        <div className="flex-1 h-px bg-foreground/10" />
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
        className="flex flex-col gap-3.5"
      >
        {config.showNameField && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-foreground" htmlFor="roommate-name">
              Full name
            </label>
            <div className="relative flex items-center">
              <User className="absolute left-3.5 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                id="roommate-name"
                {...form.register('name')}
                type="text"
                autoComplete="name"
                placeholder="Alex Chen"
                aria-invalid={Boolean(form.formState.errors.name)}
                className="pl-10 pr-4 h-11 rounded-xl text-sm"
              />
            </div>
            {form.formState.errors.name && (
              <p className="text-xs text-destructive font-medium">
                {form.formState.errors.name?.message as string}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-foreground" htmlFor="roommate-email">
            Email
          </label>
          <div className="relative flex items-center">
            <Mail className="absolute left-3.5 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              id="roommate-email"
              {...form.register('email')}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(form.formState.errors.email)}
              className="pl-10 pr-4 h-11 rounded-xl text-sm"
            />
          </div>
          {form.formState.errors.email && (
            <p className="text-xs text-destructive font-medium">
              {form.formState.errors.email?.message as string}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-foreground" htmlFor="roommate-password">
              Password
            </label>
            {config.showForgotPassword && (
              <button
                type="button"
                onClick={() =>
                  toast.info('Reset password', {
                    description: 'Ask your household admin if you need help getting back in.',
                  })
                }
                className="text-xs text-primary hover:underline cursor-pointer"
              >
                Forgot password?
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
              placeholder="Enter your password"
              aria-invalid={Boolean(form.formState.errors.password)}
              className="pl-10 pr-12 h-11 rounded-xl text-sm"
            />
            <button
              type="button"
              aria-label="Toggle password visibility"
              aria-pressed={showPassword}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-0 w-11 h-11 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {form.formState.errors.password && (
            <p className="text-xs text-destructive font-medium">
              {form.formState.errors.password?.message as string}
            </p>
          )}
        </div>

        {config.showRememberMe && (
          <label className="min-h-11 flex items-center gap-2.5 cursor-pointer select-none">
            <Checkbox checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
            <span className="text-xs text-muted-foreground">Keep me signed in</span>
          </label>
        )}

        <Button
          type="submit"
          disabled={isPending}
          className="w-full mt-1 min-h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm active:scale-[0.98] transition-colors cursor-pointer"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{isRegister ? 'Creating account...' : 'Signing in...'}</span>
            </>
          ) : (
            <span>{config.submitLabel}</span>
          )}
        </Button>
      </form>

      {/* Optional Passkey Entry (Compact) */}
      <button
        type="button"
        onClick={handlePasskeyAuth}
        className="flex items-center justify-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer py-1"
      >
        <Fingerprint className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
        <span>Use passkey (optional)</span>
      </button>
    </AuthPageShell>
  );
}
