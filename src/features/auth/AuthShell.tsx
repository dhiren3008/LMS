import type { ReactNode } from 'react';
import { BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from 'cn';

const AUTH_TABS = [
  { key: 'login', label: 'Sign In', to: '/login' },
  { key: 'register', label: 'Create Account', to: '/register' },
] as const;

interface AuthShellProps {
  activeTab?: 'login' | 'register';
  title: string;
  subtitle: string;
  children: ReactNode;
}

/** Shared header, centered card with Sign In / Create Account tabs, and minimal footer. */
export function AuthShell({ activeTab, title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top Bar */}
      <header className="w-full px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link to="/login" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <BookOpen className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-semibold text-foreground">Skillify</span>
              <span className="block text-xs text-muted-foreground">
                Online Learning Platform
              </span>
            </div>
          </Link>
        </div>
      </header>

      {/* Centered Auth Card */}
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>

          {activeTab && (
            <div className="mt-5 grid grid-cols-2 rounded-lg bg-muted p-1">
              {AUTH_TABS.map((tab) => (
                <Link
                  key={tab.key}
                  to={tab.to}
                  className={cn(
                    'rounded-md py-1.5 text-center text-sm font-medium transition-colors',
                    activeTab === tab.key
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-6">{children}</div>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="w-full px-6 py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>Protected by role-based access control</span>
          <span>Skillify</span>
        </div>
      </footer>
    </div>
  );
}
