'use client';

import { Lock } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type ReactNode, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Button } from '@/components/ui/button';
import { EtatVide } from '@/components/ui/etat-vide/etat-vide';
import { LibelleSection } from '@/components/ui/libelle-section/libelle-section';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGardeNavigation } from '@/hooks/use-garde-navigation';
import { useUser } from '@/lib/auth';
import { getRoleLabel, ROLES } from '@/lib/authorization';
import { administre, estCompteSupprime, nomDuCompte } from '@/lib/comptes';

import { useCapabilityRegistry } from '../../api/get-capability-registry';
import { useComptes } from '../../api/get-comptes';
import { usePermissionGroups } from '../../api/get-permission-groups';
import type { Compte, PermissionGroup } from '../../types/schemas';
import {
  appliquer,
  basculer,
  type Changement,
} from '../../utils/brouillon-droits';
import { nomDuDroit, rangerParFamille } from '../../utils/familles-droits';

import { CarteListe, Choix, PastilleCompte } from './colonne';
import { CreerGroupe } from './creer-groupe';
import { DetailGroupe, resumeDuGroupe } from './detail-groupe';
import { DetailPersonne } from './detail-personne';
import { RefusAttribution } from './refus-attribution';
import { VerifierDroits } from './verifier-droits';

const ONGLETS = ['groupes', 'personnes'] as const;
type Onglet = (typeof ONGLETS)[number];

interface DroitsProps {
  changerRole: (compte: Compte, fermer: () => void) => ReactNode;
}

/** Groupes de droits et droits d'une personne, avec un seul brouillon. */
export function Droits({ changerRole }: DroitsProps) {
  const { user } = useUser();
  const moi = { id: Number(user?.id), role: user?.role };
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const requeteGroupes = usePermissionGroups();
  const requeteRegistre = useCapabilityRegistry();
  const requeteComptes = useComptes();
  const requetes = [requeteGroupes, requeteRegistre, requeteComptes];

  const [brouillon, setBrouillon] = useState<Changement[]>([]);
  const [verifie, setVerifie] = useState(false);
  const [refus, setRefus] = useState('');
  useGardeNavigation(
    () => brouillon.length > 0,
    'Vos changements de droits ne sont pas enregistrés. Ils seront perdus.',
  );

  if (requetes.some(({ isLoadingError }) => isLoadingError)) {
    return (
      <Bandeau
        ton="anormal"
        action={
          <Button
            variant="outline"
            onClick={() =>
              requetes.forEach(
                ({ isLoadingError, refetch }) => isLoadingError && refetch(),
              )
            }
          >
            Réessayer
          </Button>
        }
      >
        Les droits n&apos;ont pas pu être chargés.
      </Bandeau>
    );
  }
  const groupes = requeteGroupes.data;
  const registre = requeteRegistre.data;
  const comptes = requeteComptes.data?.results;
  if (!groupes || !registre || !comptes) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  const familles = rangerParFamille(registre);
  const roleDe = (id: number) => comptes.find((c) => c.id === id)?.role;
  const groupeModifiable = ({ id }: PermissionGroup) => {
    if (moi.role === ROLES.SUPERUSER) return true;
    const enregistre = groupes.find((groupe) => groupe.id === id);
    return !!enregistre?.user_ids.every((membre) =>
      administre(moi.role, roleDe(membre) ?? ROLES.SUPERUSER),
    );
  };
  const lectureDe = (compte: Compte): string => {
    if (compte.role === ROLES.SUPERUSER) {
      return "Super-utilisateur : tous les droits d'office, sans groupe.";
    }
    if (compte.id === moi.id) return 'Votre compte : lecture seule ici.';
    if (!administre(moi.role, compte.role)) {
      return 'Compte de votre rang ou plus haut : lecture seule ici.';
    }
    return compte.is_active ? '' : 'Compte désactivé : lecture seule.';
  };
  const personnes = comptes.filter((compte) => !estCompteSupprime(compte));
  const candidats = personnes.filter((compte) => lectureDe(compte) === '');

  const demande = params.get('onglet');
  const onglet = ONGLETS.find((cle) => cle === demande) ?? 'groupes';
  const choisi = (cle: string) => Number(params.get(cle));
  const groupe =
    groupes.find(({ id }) => id === choisi('groupe')) ?? groupes[0];
  const personne =
    personnes.find(({ id }) => id === choisi('compte')) ?? personnes[0];

  const montrer = (suivant: {
    onglet: Onglet;
    groupe?: number;
    compte?: number;
  }) => {
    const adresse = new URLSearchParams();
    for (const [cle, valeur] of Object.entries(suivant)) {
      if (valeur) adresse.set(cle, String(valeur));
    }
    router.replace(`${pathname}?${adresse}`, { scroll: false });
  };

  const onBasculer = (changement: Changement) =>
    setBrouillon((b) => basculer(b, changement));
  const n = brouillon.length;
  const pied = (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
      <span role="status" className="text-[13px] text-muted-foreground">
        {n === 0
          ? 'Aucun changement en cours'
          : `${n} changement${n > 1 ? 's' : ''} à vérifier`}
      </span>
      <span className="flex flex-wrap gap-2">
        {n > 0 && (
          <Button variant="outline" onClick={() => setBrouillon([])}>
            Annuler les changements
          </Button>
        )}
        <Button disabled={n === 0} onClick={() => setVerifie(true)}>
          Vérifier et enregistrer
        </Button>
      </span>
    </div>
  );

  const ligneGroupe = (g: PermissionGroup) => (
    <li key={g.id}>
      <Choix
        actif={g.id === groupe?.id}
        onChoisir={() => montrer({ onglet: 'groupes', groupe: g.id })}
        titre={g.name}
        detail={resumeDuGroupe(appliquer(g, brouillon))}
        apres={
          groupeModifiable(g) ? undefined : (
            <>
              <Lock
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <span className="sr-only">lecture seule</span>
            </>
          )
        }
      />
    </li>
  );
  const duSysteme = groupes.filter(({ is_system }) => is_system);
  const autres = groupes.filter(({ is_system }) => !is_system);

  return (
    <>
      <Tabs
        value={onglet}
        onValueChange={(valeur) => montrer({ onglet: valeur as Onglet })}
        className="gap-4"
      >
        <TabsList variant="ligne" aria-label="Droits">
          <TabsTrigger value="groupes">Groupes</TabsTrigger>
          <TabsTrigger value="personnes">Personnes</TabsTrigger>
        </TabsList>

        <TabsContent
          value="groupes"
          className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]"
        >
          <CarteListe titre="Groupes">
            {duSysteme.length > 0 && (
              <>
                <LibelleSection>Groupes du système</LibelleSection>
                <ul>{duSysteme.map(ligneGroupe)}</ul>
                <LibelleSection>Autres groupes</LibelleSection>
              </>
            )}
            {autres.length === 0 && <EtatVide>Aucun groupe.</EtatVide>}
            <ul>{autres.map(ligneGroupe)}</ul>
            <CreerGroupe
              groupes={groupes}
              onCree={({ id }) => montrer({ onglet: 'groupes', groupe: id })}
            />
            <p className="border-t border-border pt-2 text-[13px] text-muted-foreground">
              Super-utilisateur : tous les droits d&apos;office, sans groupe.
            </p>
            <p className="text-[13px] text-muted-foreground">
              Un groupe ajoute des droits à ceux du rôle. Il n&apos;en retire
              jamais.
            </p>
          </CarteListe>
          {groupe && (
            <DetailGroupe
              key={groupe.id}
              groupe={groupe}
              brouillon={brouillon}
              familles={familles}
              comptes={comptes}
              candidats={candidats}
              modifiable={groupeModifiable(groupe)}
              onBasculer={onBasculer}
              onSupprime={() => {
                setBrouillon((b) => b.filter((c) => c.groupe !== groupe.id));
                montrer({ onglet: 'groupes' });
              }}
              pied={pied}
            />
          )}
        </TabsContent>

        <TabsContent
          value="personnes"
          className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]"
        >
          <CarteListe titre="Personnes">
            <ul className="max-h-[60vh] overflow-y-auto">
              {personnes.map((compte) => (
                <li key={compte.id}>
                  <Choix
                    actif={compte.id === personne?.id}
                    onChoisir={() =>
                      montrer({ onglet: 'personnes', compte: compte.id })
                    }
                    titre={nomDuCompte(compte)}
                    detail={getRoleLabel(compte.role)}
                    avant={<PastilleCompte compte={compte} />}
                    apres={
                      compte.is_active ? undefined : (
                        <Badge variant="neutre">Désactivé</Badge>
                      )
                    }
                  />
                </li>
              ))}
            </ul>
          </CarteListe>
          {personne && (
            <DetailPersonne
              key={personne.id}
              compte={personne}
              groupes={groupes}
              brouillon={brouillon}
              familles={familles}
              lecture={lectureDe(personne)}
              groupeModifiable={groupeModifiable}
              onBasculer={onBasculer}
              changerRole={changerRole}
              pied={pied}
            />
          )}
        </TabsContent>
      </Tabs>

      {verifie && (
        <VerifierDroits
          brouillon={brouillon}
          groupes={groupes}
          comptes={comptes}
          registre={registre}
          onEnregistre={(faits) =>
            setBrouillon((b) => b.filter((c) => !faits.includes(c)))
          }
          onRefus={(message) => {
            setVerifie(false);
            setRefus(message);
          }}
          onClose={() => setVerifie(false)}
        />
      )}
      {refus && (
        <RefusAttribution
          message={refus}
          nommer={(code) => nomDuDroit(code, registre)}
          onClose={() => setRefus('')}
        />
      )}
    </>
  );
}
