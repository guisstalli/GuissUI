import { CalendarPlus } from 'lucide-react';
import Link from 'next/link';

import { TitreFocus } from '@/components/public/titre-focus/titre-focus';
import { Affiche } from '@/components/ui/affiche/affiche';
import { paths } from '@/config/paths';
import { CENTRE_PUBLIC } from '@/config/site-public';
import { telechargerAgenda } from '@/utils/agenda';

import type { DemandeEnvoyee as Demande } from '../../hooks/use-demande-rdv';

const PHOTO = {
  url_1600: '/images/optometriste-lampe-a-fente.webp',
  url_640: '/images/optometriste-lampe-a-fente.webp',
  alt: 'Une personne examinée à la lampe à fente',
  credit: 'Photo : Gkbediako, Wikimedia Commons, CC BY-SA 4.0, recadrée',
};

interface DemandeEnvoyeeProps {
  demande: Demande;
  onChangerHeure: () => void;
}

export function DemandeEnvoyee({
  demande,
  onChangerHeure,
}: DemandeEnvoyeeProps) {
  const { confirmation, saisie, motif, ancienneRestante } = demande;
  const adresse = `${CENTRE_PUBLIC.nom}, ${CENTRE_PUBLIC.adresse}`;

  const ajouterAgenda = () =>
    telechargerAgenda({
      identifiant: confirmation.numero_rdv,
      titre: 'Rendez-vous au centre de vision (à confirmer)',
      date: confirmation.date,
      heureDebut: confirmation.heure_debut,
      heureFin: confirmation.heure_fin,
      lieu: adresse,
      description: `Numéro : ${confirmation.numero_rdv}`,
    });

  return (
    <div className="colonnes">
      <div className="pile" style={{ flex: '1 1 460px', gap: 26 }}>
        <TitreFocus className="se d">Demande envoyée</TitreFocus>
        <p className="le">
          Le centre doit encore la confirmer. Vous recevrez un message au{' '}
          <span className="whitespace-nowrap">{saisie.patient_phone}</span>.
        </p>
        {ancienneRestante ? (
          <p className="alerte" role="alert">
            Votre première demande n’a pas pu être annulée.{' '}
            <Link href={paths.rdv.publicCancel.getHref(ancienneRestante)}>
              Annuler la première demande
            </Link>
          </p>
        ) : null}
        <dl className="fa w-full">
          <div>
            <dt>Numéro</dt>
            <dd>
              <strong>{confirmation.numero_rdv}</strong>, à garder
            </dd>
          </div>
          <div>
            <dt>Pour</dt>
            <dd>
              {saisie.patient_prenom} {saisie.patient_nom}
            </dd>
          </div>
          <div>
            <dt>Adresse</dt>
            <dd>{CENTRE_PUBLIC.adresse}</dd>
          </div>
          <div>
            <dt>À apporter</dt>
            <dd>
              Vos lunettes si vous en portez, vos anciennes ordonnances et une
              pièce d’identité
            </dd>
          </div>
        </dl>
        <div className="actions">
          <button type="button" className="bt" onClick={ajouterAgenda}>
            <CalendarPlus size={18} aria-hidden="true" />
            Ajouter à mon agenda
          </button>
          <button type="button" className="bt s" onClick={onChangerHeure}>
            Changer l’heure
          </button>
        </div>
        <Link
          className="ln"
          href={paths.rdv.publicCancel.getHref(confirmation.token_annulation)}
        >
          Annuler ce rendez-vous
        </Link>
      </div>
      <div style={{ flex: '0 1 420px', minWidth: 'min(100%, 300px)' }}>
        <Affiche
          titre={motif}
          date={confirmation.date}
          heureDebut={confirmation.heure_debut}
          image={PHOTO}
          etiquette="En attente de confirmation"
        />
        <p className="cap" style={{ paddingTop: 12 }}>
          {PHOTO.credit}
        </p>
      </div>
    </div>
  );
}
