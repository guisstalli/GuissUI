'use client';

import { AppShell as Shell } from '@/app/_shell';
import { UsersTable } from '@/features/admin/components/users-table';
import { CapabilityGate } from '@/features/administration/components/capability-gate';
import { CAPABILITY } from '@/lib/capabilities';

export default function AdminUsersPage() {
  return (
    <Shell title="Gestion des utilisateurs">
      <CapabilityGate capability={CAPABILITY.USERS_MANAGE}>
        <UsersTable />
      </CapabilityGate>
    </Shell>
  );
}
