import { useNavigate } from 'react-router-dom';
import { Home } from 'lucide-react';
import useAuth from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

function ErrorPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const handleBack = () => navigate(isAuthenticated ? '/dashboard' : '/login', { replace: true });

  return (
    <main className="min-h-screen w-full flex items-center justify-center bg-background text-foreground p-4">
      <div className="w-full max-w-sm rounded-xl bg-card border border-border p-6 sm:p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-surface-container text-primary flex items-center justify-center mx-auto">
          <Home className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            Page not found
          </h1>
          <p className="text-sm text-muted-foreground">
            This room does not exist or may have moved.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleBack}
          className="min-h-11 w-full rounded-xl cursor-pointer"
        >
          {isAuthenticated ? 'Back to Overview' : 'Back to Sign in'}
        </Button>
      </div>
    </main>
  );
}

export default ErrorPage;
