import { useMemo, useState } from 'react';
import { GraduationCap, ShieldCheck, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { FilterBar, type FilterConfig } from '@/components/shared/FilterBar';
import { StatCard } from '@/components/shared/StatCard';
import { deleteUserAccount, getUsersManagementData } from '@/features/users/usersApi';
import { getUserManagementColumns } from '@/features/users/userTableColumns';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';
import type { SafeUser, UserRole } from '@/types';

const PAGE_SIZE = 5;

/** Admin Users & Role Access view with real-data stat cards, filters, pagination, and CRUD actions. */
export function ManageUsersPage() {
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const { data, loading, error, reload } = useAsyncData(
    getUsersManagementData,
    'Could not load users. Make sure json-server is running on port 3001.',
  );

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [userToDelete, setUserToDelete] = useState<SafeUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const query = debouncedSearch.trim().toLowerCase();

    return data.users.filter((user) => {
      if (
        query &&
        !user.name.toLowerCase().includes(query) &&
        !user.email.toLowerCase().includes(query)
      ) {
        return false;
      }
      if (roleFilter !== 'all' && user.role !== roleFilter) return false;
      if (statusFilter === 'active' && !user.active) return false;
      if (statusFilter === 'inactive' && user.active) return false;
      return true;
    });
  }, [data, debouncedSearch, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleRoleFilter = (role: UserRole) => {
    setRoleFilter((prev) => (prev === role ? 'all' : role));
    setPage(1);
  };

  const filters: FilterConfig[] = [
    {
      id: 'role',
      label: 'Filter by role',
      value: roleFilter,
      onChange: (val) => {
        setRoleFilter(val);
        setPage(1);
      },
      options: [
        { label: 'All roles', value: 'all' },
        { label: 'Admin', value: 'admin' },
        { label: 'Instructor', value: 'instructor' },
        { label: 'Student', value: 'student' },
      ],
    },
    {
      id: 'status',
      label: 'Filter by account status',
      value: statusFilter,
      onChange: (val) => {
        setStatusFilter(val);
        setPage(1);
      },
      options: [
        { label: 'All statuses', value: 'all' },
        { label: 'Active', value: 'active' },
        { label: 'Inactive', value: 'inactive' },
      ],
    },
  ];

  const columns = getUserManagementColumns({
    currentUserId: currentUser?.id,
    onView: (user) => navigate(`/admin/users/${user.id}`),
    onEdit: (user) => navigate(`/admin/users/${user.id}/edit`),
    onDelete: (user) => {
      setDeleteError(null);
      setUserToDelete(user);
    },
  });

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteUserAccount(userToDelete.id, currentUser?.id);
      setUserToDelete(null);
      reload();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete user. Please try again.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
          {data ? `${data.totalCount} Accounts` : 'Users & Roles'}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Admins"
          value={data?.adminCount ?? 0}
          icon={ShieldCheck}
          isLoading={loading}
          active={roleFilter === 'admin'}
          onClick={() => toggleRoleFilter('admin')}
        />
        <StatCard
          title="Instructors"
          value={data?.instructorCount ?? 0}
          icon={UserCheck}
          iconClassName="bg-secondary text-secondary-foreground"
          isLoading={loading}
          active={roleFilter === 'instructor'}
          onClick={() => toggleRoleFilter('instructor')}
        />
        <StatCard
          title="Students"
          value={data?.studentCount ?? 0}
          icon={GraduationCap}
          iconClassName="bg-success/10 text-success"
          isLoading={loading}
          active={roleFilter === 'student'}
          onClick={() => toggleRoleFilter('student')}
        />
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search name or email..."
        filters={filters}
        summary={
          data ? `${data.activeCount} active · ${data.inactiveCount} inactive` : undefined
        }
      />

      <DataTable
        columns={columns}
        data={paginatedUsers}
        keyExtractor={(row) => row.id}
        isLoading={loading}
        error={error}
        onRetry={reload}
        emptyMessage="No users match your current filters."
        pagination={{
          page: safePage,
          totalPages,
          totalItems: filteredUsers.length,
          itemLabel: 'users',
          onPageChange: setPage,
        }}
      />

      <ConfirmDialog
        open={userToDelete !== null}
        title="Delete user account?"
        description={`Are you sure you want to delete "${userToDelete?.name ?? ''}" (${userToDelete?.email ?? ''})? This action cannot be undone.`}
        confirmLabel="Delete user"
        variant="destructive"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setUserToDelete(null)}
      />
    </div>
  );
}
