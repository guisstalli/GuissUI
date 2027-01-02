import { TriangleAlert } from 'lucide-react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';

export function LignesRouges({ lignes }: { lignes: string[] }) {
  return lignes.map((ligne) => (
    <Bandeau key={ligne} ton="anormal" icone={TriangleAlert}>
      {ligne}
    </Bandeau>
  ));
}
