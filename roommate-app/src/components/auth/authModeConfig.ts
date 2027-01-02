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
    title: 'Welcome back',
    subtitle: 'Sign in to open your shared home.',
    submitLabel: 'Sign in',
    passwordAutoComplete: 'current-password',
    showForgotPassword: true,
    showRememberMe: true,
    showNameField: false,
    alternateMode: AUTH_MODE_REGISTER,
    schema: loginSchema,
  },
  [AUTH_MODE_REGISTER]: {
    mode: AUTH_MODE_REGISTER,
    title: 'Create your account',
    subtitle: 'Start a flat or join one with an invite code.',
    submitLabel: 'Create account',
    passwordAutoComplete: 'new-password',
    showForgotPassword: false,
    showRememberMe: false,
    showNameField: true,
    alternateMode: AUTH_MODE_LOGIN,
    schema: registerSchema,
  },
};
