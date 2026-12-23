import type { UseFormReturn } from 'react-hook-form';

import { Champ } from '@/components/public/champ/champ';

import {
  type InscriptionPubliqueInput,
  SERVICE_OPTIONS,
  TYPE_PERMIS_OPTIONS,
} from '../../types/schemas';

interface ChampsConducteurProps {
  form: UseFormReturn<InscriptionPubliqueInput>;
  regions: readonly string[];
}

/** Ce que l'accueil doit déjà savoir d'un conducteur ; le reste se lit sur son permis. */
export function ChampsConducteur({ form, regions }: ChampsConducteurProps) {
  const erreurs = form.formState.errors.driver_data;
  return (
    <fieldset className="m-0 grid gap-[18px] border-0 p-0">
      <legend className="se h3 mb-3 p-0">Votre permis</legend>
      <p className="mu sm -mt-2">
        Le reste de votre dossier sera complété sur place, avec votre permis.
      </p>
      <div className="champs">
        <Champ
          id="numero-permis"
          libelle="Numéro de permis"
          erreur={erreurs?.numero_permis?.message}
        >
          {(attributs) => (
            <input
              {...attributs}
              autoComplete="off"
              {...form.register('driver_data.numero_permis')}
            />
          )}
        </Champ>
        <Champ
          id="type-permis"
          libelle="Type de permis"
          erreur={erreurs?.type_permis?.message}
        >
          {(attributs) => (
            <select
              {...attributs}
              {...form.register('driver_data.type_permis')}
            >
              <option value="">Choisir</option>
              {TYPE_PERMIS_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Champ>
        <Champ
          id="service"
          libelle="Service"
          erreur={erreurs?.service?.message}
        >
          {(attributs) => (
            <select {...attributs} {...form.register('driver_data.service')}>
              <option value="">Choisir</option>
              {SERVICE_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Champ>
        <Champ
          id="region"
          libelle="Région de résidence"
          erreur={erreurs?.zone_de_residence?.message}
        >
          {(attributs) => (
            <select
              {...attributs}
              {...form.register('driver_data.zone_de_residence')}
            >
              <option value="">Choisir</option>
              {regions.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          )}
        </Champ>
      </div>
    </fieldset>
  );
}
