'use client';

import { Button } from '@/components/ui/button';
import { useNotifications } from '@/components/ui/notifications';

import { useActionCompte } from '../../api/action-compte';
import type { FicheCompte } from '../../types/compte';

import { AccesApplication } from './acces-application';
import { SectionCompte } from './section-compte';

interface AccesApplicationsProps {
  userId: number;
  fiche: FicheCompte;
}

export function AccesApplications({ userId, fiche }: AccesApplicationsProps) {
  const { addNotification } = useNotifications();
  const { mutate, isPending } = useActionCompte({
    onSuccess: () =>
      addNotification({
        type: 'success',
        title: 'Compte unique créé',
        message: 'Un lien pour choisir le mot de passe part par e-mail.',
      }),
  });
  const { actif, lie, joignable } = fiche.compte_unique;

  if (!actif) return null;

  return (
    <SectionCompte
      titre="Accès aux autres applications"
      aide="Le même compte ouvre toutes les applications autorisées ici."
    >
      {!lie ? (
        <div className="space-y-3">
          <p>Cette personne n&apos;a pas encore de compte unique.</p>
          {fiche.peut_donner_acces && (
            <Button
              variant="outline"
              disabled={isPending}
              onClick={() => mutate({ id: userId, action: 'unique' })}
            >
              Créer son compte unique
            </Button>
          )}
        </div>
      ) : !joignable ? (
        <p role="alert">
          Le service de connexion ne répond pas. Les accès réapparaîtront dès
          qu&apos;il sera rétabli.
        </p>
      ) : (
        fiche.applications.map((application) => (
          <AccesApplication
            key={application.code}
            userId={userId}
            application={application}
            modifiable={fiche.peut_donner_acces}
          />
        ))
      )}
    </SectionCompte>
  );
}
