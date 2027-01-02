'use client';

import { Suspense } from 'react';

import { PageGardee } from '@/app/_page-gardee';
import { AppShell as Shell } from '@/app/_shell';

import { ProcedureDepart } from './procedure-depart';

export default function DepartPage() {
  return (
    <PageGardee
      titre="Procédure de départ"
      droit="users.manage"
      permission="admin:users"
    >
      <Shell title="Procédure de départ">
        <Suspense>
          <ProcedureDepart />
        </Suspense>
      </Shell>
    </PageGardee>
  );
}
