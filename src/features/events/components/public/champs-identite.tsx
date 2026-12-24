import type { UseFormReturn } from 'react-hook-form';

import { Champ } from '@/components/public/champ/champ';
import { aujourdhui } from '@/utils/dates-fr';
import { normaliserTelephone } from '@/utils/phone';

import type { InscriptionPubliqueInput } from '../../types/schemas';

interface ChampsIdentiteProps {
  form: UseFormReturn<InscriptionPubliqueInput>;
}

export function ChampsIdentite({ form }: ChampsIdentiteProps) {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <>
      <div className="champs">
        <Champ id="prenom" libelle="Prénom" erreur={errors.prenom?.message}>
          {(attributs) => (
            <input
              {...attributs}
              autoComplete="given-name"
              {...register('prenom')}
            />
          )}
        </Champ>
        <Champ id="nom" libelle="Nom" erreur={errors.nom?.message}>
          {(attributs) => (
            <input
              {...attributs}
              autoComplete="family-name"
              {...register('nom')}
            />
          )}
        </Champ>
        <Champ
          id="naissance"
          libelle="Date de naissance"
          erreur={errors.date_de_naissance?.message}
        >
          {(attributs) => (
            <input
              {...attributs}
              type="date"
              max={aujourdhui()}
              autoComplete="bday"
              {...register('date_de_naissance')}
            />
          )}
        </Champ>
        <Champ id="sexe" libelle="Sexe" erreur={errors.sex?.message}>
          {(attributs) => (
            <select {...attributs} {...register('sex')}>
              <option value="">Choisir</option>
              <option value="F">Femme</option>
              <option value="H">Homme</option>
              <option value="A">Ne pas préciser</option>
            </select>
          )}
        </Champ>
      </div>
      <Champ
        id="telephone"
        libelle="Téléphone"
        facultatif
        aide="Sans numéro, nous ne pourrons pas vous prévenir d’un changement."
        erreur={errors.phone_number?.message}
      >
        {(attributs) => (
          <input
            {...attributs}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            {...register('phone_number', {
              setValueAs: (valeur?: string | null) =>
                normaliserTelephone(valeur ?? ''),
            })}
          />
        )}
      </Champ>
    </>
  );
}
