'use client';

import { createPortal } from 'react-dom';

import type { PersonneAAppeler } from '../../types/centre';
import { afficherTelephone } from '../../utils/telephone';

type AAppelerImpressionProps = { personnes: PersonneAAppeler[] };

/**
 * Feuille imprimée : posée directement sous <body>, car la coque de
 * l'application défile dans une zone fixe et couperait la liste à une page.
 * La règle `.feuille-impression` est dans globals.css.
 */
export function AAppelerImpression({ personnes }: AAppelerImpressionProps) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <section
      className="feuille-impression"
      aria-hidden="true"
      data-testid="feuille-a-appeler"
    >
      <h1>Personnes à appeler</h1>
      <p>{new Date().toLocaleDateString('fr-FR', { dateStyle: 'full' })}</p>
      <table>
        <thead>
          <tr>
            <th>Nom</th>
            <th>Téléphone</th>
            <th>Quoi</th>
            <th>À dire</th>
            <th>Prévenu</th>
          </tr>
        </thead>
        <tbody>
          {personnes.map((personne) => (
            <tr key={personne.id}>
              <td>{personne.nom}</td>
              <td>
                {personne.telephone
                  ? afficherTelephone(personne.telephone)
                  : 'Aucun numéro'}
              </td>
              <td>{personne.quoi}</td>
              <td>{personne.quoi_dire}</td>
              <td />
            </tr>
          ))}
        </tbody>
      </table>
    </section>,
    document.body,
  );
}
