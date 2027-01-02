'use client';

import { useState } from 'react';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { ChampSaisie } from '@/components/ui/champ-saisie/champ-saisie';
import { DialogFooter } from '@/components/ui/dialog/dialog';
import { classeChamp, Input } from '@/components/ui/input';
import { Segments } from '@/components/ui/segments/segments';
import { ecrireMontant } from '@/utils/montant';

import {
  type ResultatEnregistrement,
  useEnregistrerFacture,
} from '../api/enregistrer-facture';
import type { Facture, Prestation } from '../types/schemas';
import {
  corpsFacture,
  corpsLignes,
  type ErreursFacture,
  erreursFacture,
  lignesDuBrouillon,
  type SaisieFacture,
  totalSaisi,
} from '../utils/saisie-facture';
import {
  corpsPaiement,
  type ErreursPaiement,
  erreursPaiement,
  messageEncaisse,
  montantPaye,
  paiementVide,
  type SaisiePaiement,
} from '../utils/saisie-paiement';

import { ChampsPaiement } from './champs-paiement';
import { PrestationsAFacturer } from './prestations-a-facturer';

export interface RdvAFacturer {
  id: number;
  libelle: string;
  /** Brouillon que l'API crée à la confirmation : on le complète. */
  brouillon: Facture | null;
}

interface FormulaireFactureProps {
  prestations: readonly Prestation[];
  /** Absent : la personne n'a pas accès à l'agenda. */
  rdvs?: readonly RdvAFacturer[];
  /** Rendez-vous choisi d'avance (« Facturer » dans l'agenda). */
  rdvInitial?: number;
  sites: readonly { id: number; libelle: string }[];
  /** Site du jour. Sans lui, la personne choisit dans la liste. */
  siteId?: number;
  onTermine: (resultat: ResultatEnregistrement, message: string) => void;
}

export function FormulaireFacture({
  prestations,
  rdvs,
  rdvInitial,
  sites,
  siteId: siteDuJour,
  onTermine,
}: FormulaireFactureProps) {
  const brouillonDe = (rdv: number | null) =>
    rdvs?.find(({ id }) => id === rdv)?.brouillon ?? null;
  /** Reprend ce qui a déjà été écrit sur le brouillon du rendez-vous. */
  const reprise = (rdv: number | null): Partial<SaisieFacture> => {
    const brouillon = brouillonDe(rdv);
    return brouillon && brouillon.lignes.length > 0
      ? {
          lignes: lignesDuBrouillon(brouillon, prestations),
          notes: brouillon.notes,
        }
      : {};
  };

  const [saisie, setSaisie] = useState<SaisieFacture>(() => ({
    source: rdvs && rdvs.length > 0 ? 'rdv' : 'libre',
    rdv: rdvInitial ?? null,
    nom: '',
    prenom: '',
    telephone: '',
    lignes: [],
    notes: '',
    ...reprise(rdvInitial ?? null),
  }));
  /** Lignes et notes viennent d'un brouillon, pas de la personne. */
  const [reprises, setReprises] = useState(
    () => reprise(rdvInitial ?? null).lignes !== undefined,
  );
  const [paiement, setPaiement] = useState<SaisiePaiement>(paiementVide);
  const [siteChoisi, setSiteChoisi] = useState<number | undefined>();
  const [erreurs, setErreurs] = useState<ErreursFacture>({});
  const [erreursPaye, setErreursPaye] = useState<ErreursPaiement>({});

  const brouillon = saisie.source === 'rdv' ? brouillonDe(saisie.rdv) : null;
  const siteId = brouillon?.site_id ?? siteDuJour ?? siteChoisi;
  const nomDuSite =
    brouillon?.site_libelle ??
    sites.find(({ id }) => id === siteDuJour)?.libelle;
  const total = totalSaisi(saisie.lignes);

  const enregistrer = useEnregistrerFacture();

  const modifier = (changement: Partial<SaisieFacture>) => {
    setErreurs({});
    setSaisie((avant) => ({ ...avant, ...changement }));
    // Le montant payé suit de nouveau le total quand les lignes changent.
    if (changement.lignes) setPaiement((p) => ({ ...p, montant: null }));
  };

  /**
   * Change de patient. Ce qui a été repris du brouillon de l'un ne doit pas
   * partir sur la facture de l'autre ; ce que la personne a choisi reste.
   */
  const changerPatient = (changement: Partial<SaisieFacture>) => {
    const suite = reprise(changement.rdv ?? null);
    modifier({
      ...changement,
      ...(reprises && { lignes: [], notes: '' }),
      ...suite,
    });
    setReprises(suite.lignes !== undefined);
  };

  const valider = (encaisse: boolean) => {
    const surFacture = erreursFacture(saisie, siteId);
    const surPaiement = encaisse ? erreursPaiement(paiement, total) : {};
    setErreurs(surFacture);
    setErreursPaye(surPaiement);
    if (
      siteId === undefined ||
      Object.keys(surFacture).length + Object.keys(surPaiement).length > 0
    ) {
      return;
    }
    enregistrer.mutate(
      {
        facture: brouillon
          ? { brouillonId: brouillon.id, changement: corpsLignes(saisie) }
          : { creation: corpsFacture(saisie, siteId) },
        paiement: encaisse ? corpsPaiement(paiement, total) : undefined,
      },
      {
        onSuccess: (resultat) =>
          onTermine(
            resultat,
            resultat.etape === 'encaissee'
              ? messageEncaisse(montantPaye(paiement, total), total)
              : `Brouillon enregistré : ${resultat.facture.numero}`,
          ),
      },
    );
  };

  return (
    <>
      <div className="space-y-5">
        {nomDuSite ? (
          <p className="text-sm text-muted-foreground">
            Site de la facture : {nomDuSite}
          </p>
        ) : (
          <ChampSaisie
            libelle="Site de la facture"
            valeur={String(siteChoisi ?? '')}
            onChange={(id) => {
              setErreurs({});
              setSiteChoisi(id ? Number(id) : undefined);
            }}
            options={sites.map(({ id, libelle }) => ({
              valeur: String(id),
              libelle,
            }))}
            erreur={erreurs.site}
            obligatoire
          />
        )}

        <section aria-label="Patient" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Patient</h3>
            {rdvs && (
              <Segments
                libelle="Patient"
                usage="reponse"
                options={[
                  { valeur: 'rdv', libelle: 'Rendez-vous du jour' },
                  { valeur: 'libre', libelle: 'Sans rendez-vous' },
                ]}
                valeur={saisie.source}
                // Changer de source vide les valeurs de l'autre.
                onChange={(source) =>
                  changerPatient({
                    source,
                    rdv: null,
                    nom: '',
                    prenom: '',
                    telephone: '',
                  })
                }
              />
            )}
          </div>
          {saisie.source === 'rdv' ? (
            <ChampSaisie
              libelle="Rendez-vous"
              valeur=""
              onChange={() => undefined}
              erreur={erreurs.patient}
              obligatoire
              rendre={(attributs) => (
                <select
                  {...attributs}
                  aria-required="true"
                  className={classeChamp}
                  value={saisie.rdv ?? ''}
                  onChange={(e) =>
                    changerPatient({ rdv: Number(e.target.value) || null })
                  }
                >
                  <option value="">
                    {rdvs?.length
                      ? 'Choisir le rendez-vous'
                      : 'Aucun patient présent à facturer'}
                  </option>
                  {rdvs?.map(({ id, libelle }) => (
                    <option key={id} value={id}>
                      {libelle}
                    </option>
                  ))}
                </select>
              )}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <ChampSaisie
                libelle="Nom"
                maxLength={100}
                valeur={saisie.nom}
                onChange={(nom) => modifier({ nom })}
                erreur={erreurs.patient}
                obligatoire
              />
              <ChampSaisie
                libelle="Prénom"
                maxLength={100}
                valeur={saisie.prenom}
                onChange={(prenom) => modifier({ prenom })}
                obligatoire
              />
              <ChampSaisie
                libelle="Téléphone (facultatif)"
                valeur={saisie.telephone}
                onChange={(telephone) => modifier({ telephone })}
                erreur={erreurs.telephone}
                rendre={(attributs) => (
                  <Input
                    {...attributs}
                    type="tel"
                    autoComplete="off"
                    placeholder="77 123 45 67"
                    value={saisie.telephone}
                    onChange={(e) => modifier({ telephone: e.target.value })}
                  />
                )}
              />
            </div>
          )}
        </section>

        <PrestationsAFacturer
          prestations={prestations}
          lignes={saisie.lignes}
          erreur={erreurs.lignes}
          onChange={(lignes) => modifier({ lignes })}
        />

        <p
          aria-live="polite"
          className="flex items-baseline justify-between rounded-lg bg-surface-muted px-3 py-2.5 text-sm"
        >
          <span>Total</span>
          <strong className="text-lg tabular-nums">
            {ecrireMontant(total)}
          </strong>
        </p>

        <section aria-label="Encaissement" className="space-y-3">
          <h3 className="text-sm font-semibold">Encaissement</h3>
          <ChampsPaiement
            libelleMontant="Montant payé (F CFA)"
            saisie={paiement}
            du={total}
            erreurs={erreursPaye}
            onChange={(changement) => {
              setErreursPaye({});
              setPaiement((avant) => ({ ...avant, ...changement }));
            }}
          />
        </section>

        <ChampSaisie
          libelle="Notes (facultatif)"
          valeur={saisie.notes}
          onChange={(notes) => modifier({ notes })}
        />

        {enregistrer.isError && (
          <Bandeau ton="anormal">
            {enregistrer.error.message || "La facture n'a pas été enregistrée."}{' '}
            Rien n&apos;est encaissé. Vérifiez la liste avant de recommencer.
          </Bandeau>
        )}
      </div>

      <DialogFooter className="gap-2 sm:space-x-0">
        <Button
          variant="outline"
          disabled={enregistrer.isPending}
          onClick={() => valider(false)}
        >
          Enregistrer en brouillon
        </Button>
        <Button
          isLoading={enregistrer.isPending}
          disabled={enregistrer.isPending}
          onClick={() => valider(true)}
        >
          Créer et encaisser
        </Button>
      </DialogFooter>
    </>
  );
}
