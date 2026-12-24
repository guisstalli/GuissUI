'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type FieldPath, useForm } from 'react-hook-form';

import { TitreFocus } from '@/components/public/titre-focus/titre-focus';
import { erreursParChamp } from '@/utils/erreurs-formulaire';

import { useRegisterEvent } from '../../api/register-event';
import {
  type EventPublic,
  type InscriptionConfirmation,
  type InscriptionPubliqueInput,
  inscriptionPubliqueSchemaFor,
} from '../../types/schemas';
import { places } from '../../utils/journee';

import { ChampsConducteur } from './champs-conducteur';
import { ChampsIdentite } from './champs-identite';

type NomChamp = FieldPath<InscriptionPubliqueInput>;

const CHAMPS: readonly NomChamp[] = [
  'nom',
  'prenom',
  'date_de_naissance',
  'sex',
  'phone_number',
  'driver_data.numero_permis',
  'driver_data.type_permis',
  'driver_data.service',
  'driver_data.zone_de_residence',
];

const estChamp = (nom: string): nom is NomChamp =>
  (CHAMPS as readonly string[]).includes(nom);

interface FormulaireInscriptionProps {
  journee: EventPublic;
  regions: readonly string[];
  /** Vrai quand le formulaire revient après une première inscription. */
  autrePersonne: boolean;
  onInscrit: (confirmation: InscriptionConfirmation) => void;
}

export function FormulaireInscription({
  journee,
  regions,
  autrePersonne,
  onInscrit,
}: FormulaireInscriptionProps) {
  const form = useForm<InscriptionPubliqueInput>({
    resolver: zodResolver(
      inscriptionPubliqueSchemaFor(journee.pour_conducteurs),
    ),
    defaultValues: {
      nom: '',
      prenom: '',
      phone_number: '',
      date_de_naissance: '',
      accord_whatsapp: false,
    },
  });
  const inscription = useRegisterEvent(journee.slug, { onSuccess: onInscrit });
  const compte = places(journee);

  const envoyer = (valeurs: InscriptionPubliqueInput) =>
    inscription.mutate(valeurs, {
      onError: (erreur) => {
        Object.entries(erreursParChamp(erreur)).forEach(([nom, message]) => {
          if (estChamp(nom)) form.setError(nom, { message });
        });
      },
    });

  return (
    <form
      noValidate
      className="grid gap-[26px]"
      aria-label="Inscription à la journée"
      onSubmit={(evenement) => void form.handleSubmit(envoyer)(evenement)}
    >
      <div className="grid gap-3">
        {autrePersonne ? (
          <TitreFocus className="se titre-page">
            S’inscrire à la journée
          </TitreFocus>
        ) : (
          <h1 className="se titre-page">S’inscrire à la journée</h1>
        )}
        <p className="mu">Deux minutes. Le reste sera demandé sur place.</p>
      </div>
      <ChampsIdentite form={form} />
      {journee.pour_conducteurs ? (
        <ChampsConducteur form={form} regions={regions} />
      ) : null}
      <label className="accord" htmlFor="accord-whatsapp">
        <input
          id="accord-whatsapp"
          type="checkbox"
          {...form.register('accord_whatsapp')}
        />
        <span>
          J’accepte de recevoir la confirmation et le rappel de cette journée
          sur WhatsApp
        </span>
      </label>
      {inscription.error ? (
        <p className="alerte" role="alert">
          {inscription.error.message}
        </p>
      ) : null}
      <div className="actions" style={{ columnGap: 16 }}>
        <button type="submit" className="bt" disabled={inscription.isPending}>
          {inscription.isPending ? 'Envoi…' : 'Confirmer mon inscription'}
        </button>
        {compte ? (
          <span className="sm mu">
            {compte.libres} restante
            {(journee.places_restantes ?? 0) > 1 ? 's' : ''}
          </span>
        ) : null}
      </div>
    </form>
  );
}
