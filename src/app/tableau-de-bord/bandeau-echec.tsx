import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';

interface BandeauEchecProps {
  requetes: ReadonlyArray<{ isError: boolean; refetch: () => unknown }>;
}

/** Dit qu'une partie des chiffres manque, et relance seulement celle-là. */
export function BandeauEchec({ requetes }: BandeauEchecProps) {
  const echecs = requetes.filter(({ isError }) => isError);
  if (echecs.length === 0) return null;

  return (
    <Bandeau
      ton="anormal"
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={() => echecs.forEach(({ refetch }) => refetch())}
        >
          Réessayer
        </Button>
      }
    >
      Chargement des chiffres impossible. Les chiffres ne sont pas des zéros :
      ils sont indisponibles.
    </Bandeau>
  );
}
