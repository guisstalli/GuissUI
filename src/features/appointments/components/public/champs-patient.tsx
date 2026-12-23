import type { UseFormReturn } from 'react-hook-form';

import { Champ } from '@/components/public/champ/champ';

import type { IdentiteRdv } from '../../types/schemas';

export function ChampsPatient({ form }: { form: UseFormReturn<IdentiteRdv> }) {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <section aria-labelledby="question-qui" className="grid gap-[18px]">
      <h2 className="se h2" id="question-qui">
        Qui vient ?
      </h2>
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
          id="telephone"
          libelle="Téléphone"
          aide="Pour vous prévenir si l’heure change."
          erreur={errors.telephone?.message}
        >
          {(attributs) => (
            <input
              {...attributs}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              {...register('telephone')}
            />
          )}
        </Champ>
        <Champ
          id="email"
          libelle="E-mail"
          facultatif
          erreur={errors.email?.message}
        >
          {(attributs) => (
            <input
              {...attributs}
              type="email"
              autoComplete="email"
              {...register('email')}
            />
          )}
        </Champ>
      </div>
      <label className="accord" htmlFor="rappel">
        <input id="rappel" type="checkbox" {...register('rappel')} />
        <span>Me rappeler le rendez-vous la veille, sur WhatsApp</span>
      </label>
    </section>
  );
}
