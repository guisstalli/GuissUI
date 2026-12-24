'use client';

import { Globe, Menu, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

import {
  CENTRE_PUBLIC,
  SITE_PUBLIC,
  type RubriquePublique,
} from '@/config/site-public';

import { MenuPublic } from './menu-public';

const ID_MENU = 'menu-telephone';

export function EntetePublic({ rubrique }: { rubrique?: RubriquePublique }) {
  const [ouvert, setOuvert] = useState(false);
  const bouton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const fermer = (evenement: KeyboardEvent) => {
      if (evenement.key !== 'Escape') return;
      setOuvert(false);
      bouton.current?.focus();
    };
    document.addEventListener('keydown', fermer);
    return () => document.removeEventListener('keydown', fermer);
  }, [ouvert]);

  const Icone = ouvert ? X : Menu;

  return (
    <header className="top">
      <div className="c">
        <a className="mq" href={SITE_PUBLIC.accueil}>
          <Image src="/logo-guiss-rond.png" alt="" width={42} height={42} />
          <span>
            <b>Guiss</b>
            <span className="cap">{CENTRE_PUBLIC.nom}</span>
          </span>
        </a>
        <nav aria-label="Menu principal">
          <MenuPublic rubrique={rubrique} />
        </nav>
        <span className="dk langue sm">
          <Globe size={16} aria-hidden="true" />
          <span aria-hidden="true">FR</span>
          <span className="sr-only">Site en français</span>
        </span>
        <button
          ref={bouton}
          type="button"
          className="ln mb carre"
          aria-label={ouvert ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={ouvert}
          aria-controls={ID_MENU}
          onClick={() => setOuvert((etat) => !etat)}
        >
          <Icone size={24} aria-hidden="true" />
        </button>
      </div>
      {ouvert ? (
        <div id={ID_MENU} className="mb menu-telephone">
          <nav aria-label="Menu du téléphone">
            <MenuPublic rubrique={rubrique} onChoix={() => setOuvert(false)} />
          </nav>
        </div>
      ) : null}
    </header>
  );
}
