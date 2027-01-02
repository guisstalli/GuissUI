'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Sparkles } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { Textarea } from '@/components/ui/form/textarea';
import { classeChamp } from '@/components/ui/input';
import { useNotifications } from '@/components/ui/notifications';
import { aujourdhui, lundiDeLaSemaine } from '@/utils/dates-fr';

import { useGenerateReport } from '../../api/generate-report';
import {
  AUTRE_DEMANDE,
  genererRapportSchema,
  type GenererRapportValues,
} from '../../types';
import { TYPES_DE_RAPPORT } from '../../utils/titre-rapport';

const PERIODES: Record<GenererRapportValues['periode'], string> = {
  jour: "Aujourd'hui",
  semaine: 'Cette semaine',
  mois: 'Ce mois',
};

/** La période finit aujourd'hui : l'API refuse une fin dans le futur. */
function datesDe(periode: GenererRapportValues['periode']) {
  const fin = aujourdhui();
  const debut = {
    jour: fin,
    semaine: lundiDeLaSemaine(fin),
    mois: `${fin.slice(0, 7)}-01`,
  }[periode];
  return { date_start: debut, date_end: fin };
}

function Champ({
  id,
  libelle,
  erreur,
  children,
}: {
  id: string;
  libelle: string;
  erreur?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {libelle}
      </label>
      {children}
      {erreur && (
        <p id={`${id}-erreur`} role="alert" className="text-[13px] text-danger">
          {erreur}
        </p>
      )}
    </div>
  );
}

const DEPART: GenererRapportValues = {
  type: '',
  site: '',
  periode: 'jour',
  consignes: '',
};

/** Bouton « Générer un rapport » et son dialogue. */
export function GenererRapport({
  sites,
}: {
  sites: { id: number; libelle: string }[];
}) {
  const id = useId();
  const { addNotification } = useNotifications();
  const [ouvert, setOuvert] = useState(false);
  const { register, handleSubmit, reset, watch, setValue, formState } =
    useForm<GenererRapportValues>({
      resolver: zodResolver(genererRapportSchema),
      defaultValues: DEPART,
    });
  const { errors } = formState;
  const type = watch('type');
  const libre = type === AUTRE_DEMANDE;

  const demande = useGenerateReport({
    mutationConfig: {
      onSuccess: () => {
        setOuvert(false);
        reset(DEPART);
        addNotification({
          type: 'success',
          title: 'Demande enregistrée',
          message: 'Le rapport sera prêt dans quelques minutes.',
        });
      },
    },
  });

  const basculer = (suivant: boolean) => {
    if (!suivant) {
      reset(DEPART);
      demande.reset();
    }
    setOuvert(suivant);
  };

  const attributs = (champ: 'type' | 'site' | 'consignes') => ({
    id: `${id}-${champ}`,
    'aria-invalid': Boolean(errors[champ]),
    'aria-describedby': errors[champ] ? `${id}-${champ}-erreur` : undefined,
    ...register(champ),
  });

  return (
    <>
      <Button onClick={() => basculer(true)}>
        <Sparkles className="mr-1.5 size-4" aria-hidden="true" />
        Générer un rapport
      </Button>
      <Dialog open={ouvert} onOpenChange={basculer}>
        <DialogContent className="max-h-dvh max-w-[460px] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Générer un rapport</DialogTitle>
            <DialogDescription>
              Un médecin relit le rapport avant tout envoi.
            </DialogDescription>
          </DialogHeader>
          <form
            noValidate
            className="flex flex-col gap-3.5"
            onSubmit={handleSubmit((valeurs) =>
              demande.mutate({
                ...(libre ? {} : { report_type: valeurs.type }),
                ...(valeurs.consignes ? { prompt: valeurs.consignes } : {}),
                filters: {
                  ...datesDe(valeurs.periode),
                  ...(valeurs.type === 'single_site'
                    ? { site_id: [Number(valeurs.site)] }
                    : {}),
                },
              }),
            )}
          >
            <Champ
              id={`${id}-type`}
              libelle="Type de rapport"
              erreur={errors.type?.message}
            >
              <select
                className={classeChamp}
                {...attributs('type')}
                onChange={(event) => {
                  setValue('type', event.target.value, {
                    shouldValidate: formState.isSubmitted,
                  });
                  setValue('site', '');
                }}
              >
                <option value="">Choisir…</option>
                {Object.entries(TYPES_DE_RAPPORT).map(([cle, titre]) => (
                  <option key={cle} value={cle}>
                    {titre}
                  </option>
                ))}
                <option value={AUTRE_DEMANDE}>Autre demande</option>
              </select>
            </Champ>
            {type === 'single_site' && (
              <Champ
                id={`${id}-site`}
                libelle="Site"
                erreur={errors.site?.message}
              >
                <select className={classeChamp} {...attributs('site')}>
                  <option value="">Choisir…</option>
                  {sites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.libelle}
                    </option>
                  ))}
                </select>
              </Champ>
            )}
            <Champ id={`${id}-periode`} libelle="Période">
              <select
                id={`${id}-periode`}
                className={classeChamp}
                {...register('periode')}
              >
                {Object.entries(PERIODES).map(([cle, libelle]) => (
                  <option key={cle} value={cle}>
                    {libelle}
                  </option>
                ))}
              </select>
            </Champ>
            <Champ
              id={`${id}-consignes`}
              libelle={libre ? 'Consignes' : 'Consignes (facultatif)'}
              erreur={errors.consignes?.message}
            >
              <Textarea
                rows={3}
                maxLength={4000}
                placeholder={
                  libre
                    ? 'Exemple : nombre de myopes par classe d’âge, ce mois-ci.'
                    : 'Exemple : détailler par site.'
                }
                {...attributs('consignes')}
              />
            </Champ>
            {demande.isError && (
              <p role="alert" className="text-[13px] text-danger">
                {demande.error.message ||
                  "La demande n'a pas pu être enregistrée. Réessayez."}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={demande.isPending}
                onClick={() => basculer(false)}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={demande.isPending}>
                {demande.isPending ? 'Envoi…' : 'Générer le rapport'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
