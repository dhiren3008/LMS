import { GraduationCap, LayoutDashboard, LogOut, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import type { SafeUser } from '@/types';

export interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

interface SidebarContentProps {
  user: SafeUser;
  dashboardPath: string;
  navItems: NavItem[];
  collapsed?: boolean;
  onLogout: () => void;
  onNavigate?: () => void;
  onCloseMobile?: () => void;
}

const ROLE_SUBTITLE: Record<SafeUser['role'], string> = {
  admin: 'Admin Console',
  instructor: 'Instructor Console',
  student: 'Student Portal',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Shared sidebar header, navigation links, and pinned user footer. */
export function SidebarContent({
  user,
  dashboardPath,
  navItems,
  collapsed = false,
  onLogout,
  onNavigate,
  onCloseMobile,
}: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand Header */}
      <div
        className={cn(
          'flex h-16 items-center border-b border-sidebar-border',
          collapsed ? 'justify-center px-2' : 'justify-between px-4',
        )}
      >
        <Link
          to={dashboardPath}
          onClick={onNavigate}
          title={collapsed ? 'Skillify' : undefined}
          className="flex items-center gap-3"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight">Skillify</span>
              <span className="block text-xs text-sidebar-foreground/70">
                {ROLE_SUBTITLE[user.role]}
              </span>
            </div>
          )}
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1 text-sidebar-foreground/80 hover:bg-sidebar-accent md:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className={cn('flex-1 space-y-1 overflow-y-auto py-4', collapsed ? 'px-2' : 'px-3')}>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'flex items-center rounded-lg py-2 text-sm font-medium transition-colors',
                  collapsed ? 'justify-center px-2' : 'gap-3 px-3',
                  isActive
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                    : 'text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Pinned User Footer */}
      <div className="border-t border-sidebar-border p-3">
        <div
          className={cn(
            'flex items-center rounded-lg py-2',
            collapsed ? 'flex-col gap-2 px-0' : 'gap-3 px-2',
          )}
        >
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              title={collapsed ? `${user.name} (${user.role})` : undefined}
              className="h-9 w-9 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div
              title={collapsed ? `${user.name} (${user.role})` : undefined}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-xs font-semibold text-sidebar-primary-foreground"
            >
              {getInitials(user.name)}
            </div>
          )}
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs capitalize text-sidebar-foreground/70">
                {user.role}
              </p>
            </div>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onLogout}
            className="shrink-0 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            aria-label="Logout"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
