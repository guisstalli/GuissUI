'use client';

import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  type LucideIcon,
  Redo2,
  Underline,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/utils';

import { InsererImageDialog } from './inserer-image-dialog';
import { InsererLienDialog } from './inserer-lien-dialog';

const STYLES = [
  { valeur: 'texte', libelle: 'Texte' },
  { valeur: 'titre', libelle: 'Titre' },
  { valeur: 'sous-titre', libelle: 'Sous-titre' },
  { valeur: 'citation', libelle: 'Citation' },
] as const;

type Style = (typeof STYLES)[number]['valeur'];

function styleCourant(editor: Editor): Style {
  if (editor.isActive('blockquote')) return 'citation';
  if (editor.isActive('heading', { level: 2 })) return 'titre';
  if (editor.isActive('heading', { level: 3 })) return 'sous-titre';
  return 'texte';
}

function appliquerStyle(editor: Editor, style: Style): void {
  const suite = editor.chain().focus();
  if (editor.isActive('blockquote')) suite.lift('blockquote');
  if (style === 'titre') suite.setHeading({ level: 2 }).run();
  else if (style === 'sous-titre') suite.setHeading({ level: 3 }).run();
  else if (style === 'citation') suite.setParagraph().setBlockquote().run();
  else suite.setParagraph().run();
}

interface OutilProps {
  icone: LucideIcon;
  libelle: string;
  actif?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function Outil({ icone: Icone, libelle, actif, ...props }: OutilProps) {
  return (
    <button
      type="button"
      title={libelle}
      aria-label={libelle}
      aria-pressed={actif}
      // Le bouton ne prend pas le focus : la sélection du texte reste visible.
      onMouseDown={(e) => e.preventDefault()}
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-md transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40',
        actif && 'bg-accent text-primary ring-1 ring-inset ring-border',
      )}
      {...props}
    >
      <Icone className="size-4" aria-hidden="true" />
    </button>
  );
}

const Trait = () => (
  <span
    className="mx-1 hidden h-5 w-px bg-border sm:block"
    aria-hidden="true"
  />
);

export function BarreOutils({ editor }: { editor: Editor }) {
  const [imageOuverte, setImageOuverte] = useState(false);
  const [lienOuvert, setLienOuvert] = useState(false);
  const suite = () => editor.chain().focus();
  const centre = editor.isActive({ textAlign: 'center' });
  const droite = editor.isActive({ textAlign: 'right' });

  return (
    <div
      role="toolbar"
      aria-label="Mise en forme"
      className="flex flex-wrap items-center gap-0.5 border-b border-border bg-card p-1.5"
    >
      <select
        aria-label="Style du paragraphe"
        value={styleCourant(editor)}
        onChange={(e) => appliquerStyle(editor, e.target.value as Style)}
        className="h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {STYLES.map(({ valeur, libelle }) => (
          <option key={valeur} value={valeur}>
            {libelle}
          </option>
        ))}
      </select>
      <Trait />
      <Outil
        icone={Bold}
        libelle="Gras"
        actif={editor.isActive('bold')}
        onClick={() => suite().toggleBold().run()}
      />
      <Outil
        icone={Italic}
        libelle="Italique"
        actif={editor.isActive('italic')}
        onClick={() => suite().toggleItalic().run()}
      />
      <Outil
        icone={Underline}
        libelle="Souligné"
        actif={editor.isActive('underline')}
        onClick={() => suite().toggleUnderline().run()}
      />
      <Trait />
      <Outil
        icone={List}
        libelle="Liste à puces"
        actif={editor.isActive('bulletList')}
        onClick={() => suite().toggleBulletList().run()}
      />
      <Outil
        icone={ListOrdered}
        libelle="Liste numérotée"
        actif={editor.isActive('orderedList')}
        onClick={() => suite().toggleOrderedList().run()}
      />
      <Trait />
      <Outil
        icone={AlignLeft}
        libelle="Aligner à gauche"
        actif={!centre && !droite}
        onClick={() => suite().unsetTextAlign().run()}
      />
      <Outil
        icone={AlignCenter}
        libelle="Centrer"
        actif={centre}
        onClick={() => suite().setTextAlign('center').run()}
      />
      <Outil
        icone={AlignRight}
        libelle="Aligner à droite"
        actif={droite}
        onClick={() => suite().setTextAlign('right').run()}
      />
      <Trait />
      <Outil
        icone={Link2}
        libelle="Lien"
        actif={editor.isActive('link')}
        onClick={() => setLienOuvert(true)}
      />
      <Outil
        icone={ImagePlus}
        libelle="Image"
        onClick={() => setImageOuverte(true)}
      />
      <Trait />
      <Outil
        icone={Undo2}
        libelle="Annuler"
        disabled={!editor.can().undo()}
        onClick={() => suite().undo().run()}
      />
      <Outil
        icone={Redo2}
        libelle="Refaire"
        disabled={!editor.can().redo()}
        onClick={() => suite().redo().run()}
      />
      {/* Montées à l'ouverture seulement : chaque ouverture part de zéro. */}
      {imageOuverte && (
        <InsererImageDialog
          onFermer={() => setImageOuverte(false)}
          onInserer={({ url_1600, alt, credit }) =>
            suite()
              .insertContent({
                type: 'figure',
                content: [
                  { type: 'image', attrs: { src: url_1600, alt } },
                  {
                    type: 'figcaption',
                    content: [{ type: 'text', text: credit }],
                  },
                ],
              })
              .run()
          }
        />
      )}
      {lienOuvert && (
        <InsererLienDialog
          editor={editor}
          onFermer={() => setLienOuvert(false)}
        />
      )}
    </div>
  );
}
