'use client';

import { Lock } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CAPABILITY, useHasCapability } from '@/lib/capabilities';

import { useReglages } from '../api/get-reglages';
import { USAGES } from '../types';

import { CarteProfilModele } from './profil-modele';
import { ReglagesDictee } from './reglages-dictee';

/** Modèle de l'assistant par usage, et dictée vocale. */
export function ReglagesAssistant() {
  const modifiable = useHasCapability(CAPABILITY.AI_MODELS_MANAGE);
  const { data, isPending, isFetching, refetch } = useReglages();

  if (isPending) return <Skeleton className="h-72 max-w-[1100px] rounded-xl" />;
  if (!data) {
    return (
      <Bandeau
        ton="anormal"
        action={
          <Button
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            Réessayer
          </Button>
        }
      >
        Impossible de charger les réglages de l&apos;assistant.
      </Bandeau>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {!modifiable && (
        <Badge variant="neutre" className="whitespace-normal">
          <Lock aria-hidden="true" />
          Consultation seule : seul un super-utilisateur choisit le modèle
        </Badge>
      )}
      <div className="grid max-w-[1100px] items-start gap-5 lg:grid-cols-3">
        {USAGES.map((usage) => (
          <CarteProfilModele
            key={usage}
            usage={usage}
            reglages={data}
            modifiable={modifiable}
          />
        ))}
      </div>
      <ReglagesDictee reglages={data} modifiable={modifiable} />
    </div>
  );
}
