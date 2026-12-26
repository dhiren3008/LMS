import { Eye, Pencil, Trash2 } from 'lucide-react';
import type { DataTableColumn } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import type { SafeUser } from '@/types';

interface UserColumnActions {
  currentUserId?: string;
  onView: (user: SafeUser) => void;
  onEdit: (user: SafeUser) => void;
  onDelete: (user: SafeUser) => void;
}

/** Build table columns for the Admin Users & Roles table. */
export function getUserManagementColumns({
  currentUserId,
  onView,
  onEdit,
  onDelete,
}: UserColumnActions): DataTableColumn<SafeUser>[] {
  return [
    {
      key: 'user',
      header: 'User',
      render: (row) => (
        <div className="flex items-center gap-3">
          <UserAvatar name={row.name} src={row.avatar} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-foreground">
              {row.name}
              {row.id === currentUserId && (
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">(You)</span>
              )}
            </p>
            <p className="truncate text-xs text-muted-foreground">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => <StatusBadge status={row.role} />,
    },
    {
      key: 'status',
      header: 'Account Status',
      render: (row) => <StatusBadge status={row.active ? 'active' : 'inactive'} />,
    },
    {
      key: 'createdAt',
      header: 'Joined',
      render: (row) => (
        <span className="text-muted-foreground">
          {new Date(row.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (row) => {
        const isSelf = row.id === currentUserId;
        return (
          <div className="inline-flex items-center justify-end gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => onView(row)}
              aria-label={`View ${row.name}`}
              title="View user details"
            >
              <Eye className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => onEdit(row)}
              aria-label={`Edit ${row.name}`}
              title="Edit user"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={isSelf}
              onClick={() => onDelete(row)}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
              aria-label={`Delete ${row.name}`}
              title={isSelf ? 'You cannot delete your own account' : 'Delete user'}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];
}
