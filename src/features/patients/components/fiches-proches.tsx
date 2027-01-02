import Link from 'next/link';
import { isValidPhoneNumber } from 'react-phone-number-input';

import { Button } from '@/components/ui/button';
import { Initiales } from '@/components/ui/initiales/initiales';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { paths } from '@/config/paths';

import type { Candidat, RechercheCandidats } from '../api/find-candidats';

/** L'identité saisie, telle que l'API la cherche. */
export const rechercheDepuis = ({
  nom,
  prenom,
  naissance,
  telephone,
}: {
  nom: string;
  prenom: string;
  /** AAAA-MM-JJ. */
  naissance: string;
  telephone: string;
}): RechercheCandidats => ({
  name: prenom.trim(),
  last_name: nom.trim(),
  annee_naissance: Number(naissance.slice(0, 4)),
  ...(telephone && isValidPhoneNumber(telephone)
    ? { phone_number: telephone }
    : {}),
});

/** Le téléphone seul est déjà annoncé sous son champ. */
export const candidatsAMontrer = (candidats: Candidat[]): Candidat[] =>
  candidats.filter(({ raisons }) => raisons.join() !== 'téléphone');

interface FichesProchesProps {
  candidats: Candidat[];
  onAutrePersonne: () => void;
}

/**
 * « Une fiche ressemble à celle-ci » : beaucoup de personnes portent presque
 * le même nom, seul l'agent peut trancher. La fiche s'ouvre dans un nouvel
 * onglet pour ne pas perdre la saisie.
 */
export function FichesProches({
  candidats,
  onAutrePersonne,
}: FichesProchesProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-1 rounded-[10px] border border-warning bg-warning-subtle px-2.5 py-2"
    >
      <LibelleSection>
        {candidats.length > 1
          ? 'Des fiches ressemblent à celle-ci'
          : 'Une fiche ressemble à celle-ci'}
      </LibelleSection>
      <ul>
        {candidats.map((candidat) => {
          const nom = `${candidat.name} ${candidat.last_name}`;
          return (
            <li
              key={candidat.id}
              className="flex flex-wrap items-center gap-2.5 py-1 text-sm"
            >
              <Initiales nom={nom} className="size-7 text-[11px]" />
              <span className="min-w-0 flex-1 font-medium">
                {nom}, né(e) en {candidat.annee_naissance}
                {candidat.site && (
                  <span className="font-normal text-muted-foreground">
                    {' '}
                    · {candidat.site}
                  </span>
                )}
              </span>
              <Button variant="outline" asChild>
                <Link
                  href={paths.patients.detail.getHref(candidat.id)}
                  target="_blank"
                  rel="noopener"
                  aria-label={`Ouvrir la fiche de ${nom} (nouvel onglet)`}
                >
                  Ouvrir sa fiche
                </Link>
              </Button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={onAutrePersonne}
        className="min-h-6 self-start text-[13px] underline"
      >
        C&apos;est une autre personne
      </button>
    </div>
  );
}
