'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { useNotifications } from '@/components/ui/notifications';

import {
  useSetSitesDuCompte,
  useSitesDuCompte,
  useSitesPossibles,
} from '../../api/sites-compte';

import { SectionCompte } from './section-compte';

export function SitesDuCompte({ userId }: { userId: number }) {
  const { addNotification } = useNotifications();
  const { data: possibles } = useSitesPossibles();
  const { data: actuels } = useSitesDuCompte(userId);
  const [choix, setChoix] = useState<number[] | null>(null);
  const { mutate, isPending } = useSetSitesDuCompte({
    onSuccess: () =>
      addNotification({ type: 'success', title: 'Lieux enregistrés' }),
  });

  if (!possibles || !actuels) return null;
  const coches = choix ?? actuels.site_ids;

  return (
    <SectionCompte
      titre="Lieux"
      aide="Les lieux auxquels cette personne est rattachée."
    >
      {possibles.results.length === 0 ? (
        <p className="text-muted-foreground">Aucun lieu enregistré.</p>
      ) : (
        <ul className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-2">
          {possibles.results.map((site) => (
            <li key={site.id}>
              <label className="flex min-h-9 cursor-pointer items-center gap-3 rounded px-2 hover:bg-muted">
                <Checkbox
                  checked={coches.includes(site.id)}
                  onCheckedChange={(coche) =>
                    setChoix(
                      coche
                        ? [...coches, site.id]
                        : coches.filter((id) => id !== site.id),
                    )
                  }
                />
                {site.libelle}
              </label>
            </li>
          ))}
        </ul>
      )}
      <Button
        variant="outline"
        disabled={!choix || isPending}
        onClick={() => mutate({ id: userId, siteIds: coches })}
      >
        Enregistrer les lieux
      </Button>
    </SectionCompte>
  );
}
