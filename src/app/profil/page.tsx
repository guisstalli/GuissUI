'use client';

import { AppShell as Shell } from '@/app/_shell';
import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';
import { useGetMe } from '@/features/users/api/get-me';
import { ChangerMotDePasse } from '@/features/users/components/changer-mot-de-passe';
import { Deconnexion } from '@/features/users/components/deconnexion';
import { MesDroits } from '@/features/users/components/mes-droits';
import { MonCompte } from '@/features/users/components/mon-compte';

export default function ProfilPage() {
  const { data: user, isPending, isFetching, refetch } = useGetMe();

  return (
    <Shell title="Mon profil">
      {user ? (
        <div className="grid max-w-[1000px] items-start gap-5 lg:grid-cols-2">
          <MonCompte user={user} />
          <ChangerMotDePasse />
          <MesDroits role={user.role} className="lg:col-span-2" />
        </div>
      ) : isPending ? (
        <div
          role="status"
          className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-sm text-muted-foreground"
        >
          <Spinner size="lg" />
          Chargement du profil…
        </div>
      ) : (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
          <p role="alert" className="text-sm text-danger">
            Impossible de charger le profil.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              Réessayer
            </Button>
            {/* Seul endroit où se déconnecter : il reste même en panne. */}
            <Deconnexion />
          </div>
        </div>
      )}
    </Shell>
  );
}
