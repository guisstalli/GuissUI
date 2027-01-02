'use client';

import { Banknote, Check, MoreHorizontal, Printer } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown/dropdown';
import { Initiales } from '@/components/ui/initiales/initiales';
import { useNotifications } from '@/components/ui/notifications';
import {
  TableBody,
  TableCell,
  TableElement as Table,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table/table';
import { messageEchecPdf } from '@/utils/download-pdf';
import { ecrireMontant } from '@/utils/montant';

import { useEmettreFacture } from '../api/emettre-facture';
import { useDownloadFacturePdf } from '../api/facture-pdf';
import type { Facture } from '../types/schemas';
import { ETATS_FACTURE, nomFacture, prestationsDe } from '../utils/factures';

import { AnnulerFactureDialog } from './annuler-facture-dialog';
import { EncaisserDialog } from './encaisser-dialog';

interface FacturesTableProps {
  factures: readonly Facture[];
  /** Encaisser, finaliser, annuler. Sans ce droit, seul le reçu reste. */
  gere: boolean;
  /** Brouillon vide d'un rendez-vous : il se remplit avant d'être finalisé. */
  onCompleter: (rendezVousId: number) => void;
}

const dateCourte = (iso: string) => new Date(iso).toLocaleDateString('fr-FR');

export function FacturesTable({
  factures,
  gere,
  onCompleter,
}: FacturesTableProps) {
  const [aEncaisser, setAEncaisser] = useState<Facture | null>(null);
  const [aAnnuler, setAAnnuler] = useState<Facture | null>(null);

  return (
    <>
      <Table>
        <caption className="sr-only">Factures</caption>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Patient</TableHead>
            <TableHead className="hidden md:table-cell">Prestations</TableHead>
            <TableHead>Montant</TableHead>
            <TableHead className="hidden sm:table-cell">État</TableHead>
            <TableHead className="hidden lg:table-cell">Date</TableHead>
            <TableHead className="hidden lg:table-cell">N°</TableHead>
            <TableHead className="pr-4 text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {factures.map((facture) => {
            const etat = ETATS_FACTURE[facture.statut];
            const partiel =
              facture.statut === 'emise' && Number(facture.montant_paye) > 0;
            return (
              <TableRow key={facture.id} className="h-12">
                <TableCell className="pl-4">
                  <span className="flex items-center gap-2.5">
                    <Initiales
                      nom={nomFacture(facture)}
                      className="hidden sm:inline-flex"
                    />
                    <span>
                      <span className="block font-semibold">
                        {nomFacture(facture)}
                      </span>
                      <span className="block text-xs tabular-nums text-muted-foreground lg:hidden">
                        {facture.numero} · {dateCourte(facture.date_emission)}
                      </span>
                    </span>
                  </span>
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">
                  {prestationsDe(facture) || 'À compléter'}
                </TableCell>
                <TableCell className="tabular-nums">
                  <span className="whitespace-nowrap font-medium">
                    {ecrireMontant(facture.montant_total)}
                  </span>
                  {partiel && (
                    <span className="block whitespace-nowrap text-xs text-warning">
                      reste {ecrireMontant(facture.reste_a_payer)}
                    </span>
                  )}
                  <Badge
                    variant={etat.variante}
                    className="mt-1 flex w-fit sm:hidden"
                  >
                    {etat.libelle}
                  </Badge>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Badge variant={etat.variante}>{etat.libelle}</Badge>
                </TableCell>
                <TableCell className="hidden whitespace-nowrap tabular-nums text-muted-foreground lg:table-cell">
                  {dateCourte(facture.date_emission)}
                </TableCell>
                <TableCell className="hidden whitespace-nowrap tabular-nums text-muted-foreground lg:table-cell">
                  {facture.numero}
                </TableCell>
                <TableCell className="pr-4">
                  <span className="flex items-center justify-end gap-2">
                    {facture.statut === 'payee' && <Recu facture={facture} />}
                    {gere && facture.statut === 'emise' && (
                      <Button
                        variant="outline"
                        icon={<Banknote aria-hidden="true" />}
                        aria-label={`Encaisser la facture de ${nomFacture(facture)}`}
                        onClick={() => setAEncaisser(facture)}
                      >
                        Encaisser
                      </Button>
                    )}
                    {gere && facture.statut === 'brouillon' && (
                      <Finaliser facture={facture} onCompleter={onCompleter} />
                    )}
                    {/* modal={false} : ce menu ouvre une fenêtre. */}
                    {gere &&
                      (facture.statut === 'brouillon' ||
                        facture.statut === 'emise') && (
                        <DropdownMenu modal={false}>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Autres actions pour ${facture.numero}`}
                            >
                              <MoreHorizontal aria-hidden="true" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem
                              className="text-danger focus:text-danger"
                              onSelect={() => setAAnnuler(facture)}
                            >
                              Annuler la facture
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {aEncaisser && (
        <EncaisserDialog
          facture={aEncaisser}
          onFermer={() => setAEncaisser(null)}
        />
      )}
      {aAnnuler && (
        <AnnulerFactureDialog
          facture={aAnnuler}
          onFermer={() => setAAnnuler(null)}
        />
      )}
    </>
  );
}

function Finaliser({
  facture,
  onCompleter,
}: {
  facture: Facture;
  onCompleter: (rendezVousId: number) => void;
}) {
  const { addNotification } = useNotifications();
  const emettre = useEmettreFacture({
    mutationConfig: {
      onSuccess: () =>
        addNotification({
          type: 'success',
          title: `Finalisé : ${facture.numero}`,
        }),
    },
  });
  return (
    <Button
      variant="outline"
      icon={<Check aria-hidden="true" />}
      aria-label={`Finaliser la facture de ${nomFacture(facture)}`}
      isLoading={emettre.isPending}
      disabled={emettre.isPending}
      onClick={() =>
        facture.lignes.length === 0 && facture.rendez_vous_id !== null
          ? onCompleter(facture.rendez_vous_id)
          : emettre.mutate(facture.id)
      }
    >
      Finaliser
    </Button>
  );
}

/** Le PDF de la facture : il porte les paiements reçus. */
function Recu({ facture }: { facture: Facture }) {
  const [enCours, setEnCours] = useState(false);
  const { addNotification } = useNotifications();
  const { download } = useDownloadFacturePdf();

  const telecharger = async () => {
    setEnCours(true);
    try {
      await download(facture.id, facture.numero);
    } catch (erreur) {
      addNotification({
        type: 'error',
        title: 'Téléchargement échoué',
        message: messageEchecPdf(
          erreur,
          `Impossible de télécharger le reçu ${facture.numero}.`,
        ),
      });
    } finally {
      setEnCours(false);
    }
  };

  return (
    <Button
      variant="outline"
      icon={<Printer aria-hidden="true" />}
      aria-label={`Reçu de ${nomFacture(facture)}`}
      isLoading={enCours}
      disabled={enCours}
      onClick={() => void telecharger()}
    >
      Reçu
    </Button>
  );
}
