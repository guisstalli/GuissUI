import { Badge } from '@/components/ui/badge';

/** « Ajouté » ou « Retiré », pour un changement pas encore enregistré. */
export function EtatChangement({ ajout }: { ajout: boolean }) {
  return (
    <Badge variant={ajout ? 'succes' : 'danger'}>
      {ajout ? 'Ajouté' : 'Retiré'}
    </Badge>
  );
}
