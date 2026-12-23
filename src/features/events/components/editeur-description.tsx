'use client';

import { EditorContent, useEditor } from '@tiptap/react';

import { cn } from '@/lib/utils';

import { extensionsEditeur } from '../utils/extensions-editeur';
import {
  compterMots,
  nettoyerCollage,
  nettoyerHtml,
} from '../utils/html-description';

import { BarreOutils } from './barre-outils';
import { STYLE_DESCRIPTION } from './style-description';

interface EditeurDescriptionProps {
  valeur: string;
  onChange: (html: string) => void;
}

/**
 * Éditeur « comme Word » de la description. À charger à la demande
 * (`next/dynamic`) : Tiptap ne doit pas alourdir les autres écrans.
 */
export default function EditeurDescription({
  valeur,
  onChange,
}: EditeurDescriptionProps) {
  const editor = useEditor({
    extensions: extensionsEditeur,
    content: valeur,
    // Le serveur Next.js ne peut pas rendre l'éditeur.
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': 'Description de l’événement',
        class: cn(STYLE_DESCRIPTION, 'min-h-[440px] outline-none'),
      },
      handleDOMEvents: {
        // Ctrl+B met en gras ici : sans cela, il replie aussi le menu latéral.
        keydown: (_vue, e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b')
            e.stopPropagation();
          return false;
        },
      },
      // Copié depuis ce même éditeur : déjà propre, et `data-pm-slice` sert.
      transformPastedHTML: (html) =>
        html.includes('data-pm-slice') ? html : nettoyerCollage(html),
    },
    onUpdate: ({ editor: e }) => onChange(nettoyerHtml(e.getHTML())),
  });

  if (!editor) return null;
  const mots = compterMots(valeur);

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <BarreOutils editor={editor} />
      <div className="max-h-[620px] overflow-y-auto bg-muted p-3 sm:p-6">
        <EditorContent
          editor={editor}
          className="mx-auto max-w-[720px] bg-white px-5 py-6 text-[#121212] shadow-sm sm:px-12 sm:py-11"
        />
      </div>
      <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
        {mots} {mots > 1 ? 'mots' : 'mot'}. Vous pouvez coller un texte depuis
        Word.
      </p>
    </div>
  );
}
