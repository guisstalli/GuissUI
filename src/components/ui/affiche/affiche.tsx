import { cn } from '@/lib/utils';

export interface AfficheProps {
  titre: string;
  /** Date ISO « AAAA-MM-JJ ». */
  date: string;
  heureDebut?: string;
  heureFin?: string;
  image?: { url_1600: string; url_640: string; alt: string } | null;
  cadrage?: { x: number; y: number };
  /** Mot court posé sur la photo : « Gratuit », « Complet », « Annulée ». */
  etiquette?: string;
  etat?: 'normal' | 'passee' | 'annulee';
  className?: string;
}

const INSECABLE = '\u00a0';

/** « 08:00:00 » devient « 8 h », « 10:30 » devient « 10 h 30 », sans coupure de ligne. */
export function heureCourte(heure: string): string {
  const [h, m] = heure.split(':');
  const minutes = m && m !== '00' ? `${INSECABLE}${m}` : '';
  return `${Number(h)}${INSECABLE}h${minutes}`;
}

function partiesDate(iso: string) {
  const [annee, mois, jour] = iso.split('-').map(Number);
  if (!annee || !mois || !jour) return null;
  // Midi UTC : aucun fuseau ne fait basculer le jour.
  const date = new Date(Date.UTC(annee, mois - 1, jour, 12));
  const lire = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('fr-FR', { ...options, timeZone: 'UTC' }).format(
      date,
    );
  const semaine = lire({ weekday: 'long' });
  return {
    jour: String(jour),
    mois: lire({ month: 'long' }),
    semaine: semaine.charAt(0).toUpperCase() + semaine.slice(1),
  };
}

/**
 * L'affiche d'une journée : la photo en haut, les mots sur un bandeau plein.
 * Le texte n'est jamais posé sur la photo, il reste donc lisible avec n'importe quelle image.
 */
export function Affiche({
  titre,
  date,
  heureDebut,
  heureFin,
  image,
  cadrage,
  etiquette,
  etat = 'normal',
  className,
}: AfficheProps) {
  const quand = partiesDate(date);
  const horaire = [heureDebut, heureFin]
    .filter((h): h is string => Boolean(h))
    .map(heureCourte)
    .join(' à ');

  return (
    <div
      className={cn(
        'affiche',
        etat === 'passee' && 'passee',
        etat === 'annulee' && 'annulee',
        className,
      )}
    >
      <div className="ph">
        {image ? (
          // Image déjà réduite par l'API : next/image la recompresserait pour rien.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.url_640}
            srcSet={`${image.url_640} 640w, ${image.url_1600} 1600w`}
            sizes="(max-width: 640px) 100vw, 480px"
            alt={image.alt}
            loading="lazy"
            style={{
              objectPosition: `${cadrage?.x ?? 50}% ${cadrage?.y ?? 50}%`,
            }}
          />
        ) : (
          <div className="ph-neutre" aria-hidden="true" />
        )}
      </div>
      {etiquette ? <span className="et">{etiquette}</span> : null}
      <div className="bd">
        <span className="jr">{quand?.jour ?? '–'}</span>
        <span className="mt">
          {quand?.mois ?? 'Date à choisir'}
          <span className="q">
            {[quand?.semaine, horaire].filter(Boolean).join(', ')}
          </span>
        </span>
        <span className="tt">{titre || 'Titre de la journée'}</span>
      </div>
    </div>
  );
}
