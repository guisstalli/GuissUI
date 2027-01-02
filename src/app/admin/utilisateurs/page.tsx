'use client';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';
import { UsersTable } from '@/features/admin/components/users-table';

export default function AdminUsersPage() {
  return (
    <PageGardee
      titre="Utilisateurs"
      droit="access.supervision"
      permission="users:view"
    >
      <Shell title="Utilisateurs">
        <UsersTable />
      </Shell>
    </PageGardee>
  );
}
