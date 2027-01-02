import Link from 'next/link';
import { useFormContext, useWatch } from 'react-hook-form';

import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { paths } from '@/config/paths';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';

import { usePermisDejaPris } from '../api/get-dossier-conducteur';
import {
  avisPermis,
  champsVisibles,
  type ChampPermis,
  type PermisSaisie,
} from '../types/permis';

/** Le formulaire porte ces champs sous `permis`. */
export type FormulaireAvecPermis = { permis: PermisSaisie };

interface ChampsPermisProps {
  /** Sert aux avis : délivré trop tôt, trop d'années de conduite. */
  naissance?: string | null;
  /** Patient dont c'est la fiche : son propre numéro n'est pas un doublon. */
  patientId?: number;
  disposition?: 'pile' | 'ligne';
  /** Limite les champs montrés (la fiche les répartit en rubriques). */
  champs?: ChampPermis[];
  className?: string;
}

/** Les champs du permis, pour la création comme pour la fiche. */
export function ChampsPermis({
  naissance,
  patientId,
  disposition = 'pile',
  champs,
  className,
}: ChampsPermisProps) {
  const {
    control,
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext<FormulaireAvecPermis>();
  const permis = useWatch({ control, name: 'permis' });
  const avis = avisPermis(permis, naissance);
  const numero = useDebounce(permis.numero_permis, 500);
  const dejaPris = usePermisDejaPris(numero, patientId);

  const changer = (champ: ChampPermis, valeur: string) => {
    setValue(`permis.${champ}`, valeur, { shouldDirty: true });
    clearErrors(`permis.${champ}`);
    // L'API refuse une précision quand le type n'est pas « Autres ».
    if (champ === 'type_permis' && valeur !== 'Autres') {
      setValue('permis.autre_type_permis', '', { shouldDirty: true });
    }
  };

  return (
    <div
      className={cn(
        disposition === 'pile' && 'grid gap-x-3.5 gap-y-3 sm:grid-cols-3',
        className,
      )}
    >
      {champsVisibles(permis)
        .filter(({ champ }) => !champs || champs.includes(champ))
        .map(({ champ, libelle, options, type, indice }) => (
          <ChampSaisie
            key={champ}
            libelle={
              champ === 'prise_en_charge' ? `${libelle} (facultatif)` : libelle
            }
            obligatoire={champ !== 'prise_en_charge'}
            disposition={disposition}
            options={options}
            type={type}
            indice={indice}
            maxLength={champ === 'numero_permis' ? 15 : undefined}
            valeur={permis[champ]}
            onChange={(valeur) => changer(champ, valeur)}
            erreur={errors.permis?.[champ]?.message}
            avis={avis[champ]}
          >
            {champ === 'numero_permis' && dejaPris && (
              <p role="status" className="text-xs text-danger">
                Ce numéro de permis est déjà enregistré (fiche de {dejaPris.nom}
                ).{' '}
                <Link
                  href={paths.patients.detail.getHref(dejaPris.id)}
                  className="underline"
                >
                  Ouvrir la fiche qui porte ce permis
                </Link>
              </p>
            )}
          </ChampSaisie>
        ))}
    </div>
  );
}
