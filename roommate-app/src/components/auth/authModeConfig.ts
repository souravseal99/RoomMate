import {
  AUTH_MODE_LOGIN,
  AUTH_MODE_REGISTER,
  loginSchema,
  registerSchema,
  type AuthMode,
} from '@/schemas/authSchemas';

export interface AuthModeConfig {
  mode: AuthMode;
  title: string;
  subtitle: string;
  submitLabel: string;
  passwordAutoComplete: 'current-password' | 'new-password';
  showForgotPassword: boolean;
  showRememberMe: boolean;
  showNameField: boolean;
  inviteTitle: string;
  inviteSubtitle: string;
  inviteCta: string;
  alternateMode: AuthMode;
  schema: typeof loginSchema | typeof registerSchema;
}

/**
 * Single source of truth for Login vs. Register copy, validation schema,
 * and field behavior (OCP — add a mode without branching across JSX).
 */
export const AUTH_MODE_CONFIG: Record<AuthMode, AuthModeConfig> = {
  [AUTH_MODE_LOGIN]: {
    mode: AUTH_MODE_LOGIN,
    title: 'Welcome back home',
    subtitle: 'Sign in to check the chore roster, split grocery receipts, and manage your flat.',
    submitLabel: 'Sign In to Account',
    passwordAutoComplete: 'current-password',
    showForgotPassword: true,
    showRememberMe: true,
    showNameField: false,
    inviteTitle: 'Have an invite code from flatmates?',
    inviteSubtitle: 'Create an account first to join your shared home',
    inviteCta: 'Create Account',
    alternateMode: AUTH_MODE_REGISTER,
    schema: loginSchema,
  },
  [AUTH_MODE_REGISTER]: {
    mode: AUTH_MODE_REGISTER,
    title: 'Join your household',
    subtitle: 'Create your flatmate profile to manage rosters, splits, and supplies.',
    submitLabel: 'Create Account & Join Flat',
    passwordAutoComplete: 'new-password',
    showForgotPassword: false,
    showRememberMe: false,
    showNameField: true,
    inviteTitle: 'Already registered for your flat?',
    inviteSubtitle: 'Sign in with your existing credentials',
    inviteCta: 'Sign In',
    alternateMode: AUTH_MODE_LOGIN,
    schema: registerSchema,
  },
};
