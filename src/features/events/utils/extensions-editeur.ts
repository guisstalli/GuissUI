import { Node } from '@tiptap/core';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import StarterKit from '@tiptap/starter-kit';

import { lienPermis } from './html-description';

/** L'API n'accepte aucun style : l'alignement passe par une classe. */
const AlignementParClasse = TextAlign.extend({
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          textAlign: {
            default: null,
            parseHTML: (element: HTMLElement) =>
              ['center', 'right'].find((sens) =>
                element.classList.contains(`ta-${sens}`),
              ) ?? null,
            renderHTML: ({ textAlign }: Record<string, unknown>) =>
              textAlign === 'center' || textAlign === 'right'
                ? { class: `ta-${textAlign}` }
                : {},
          },
        },
      },
    ];
  },
});

const Legende = Node.create({
  name: 'figcaption',
  content: 'text*',
  marks: '',
  defining: true,
  parseHTML: () => [{ tag: 'figcaption' }],
  renderHTML: () => ['figcaption', 0],
});

const Figure = Node.create({
  name: 'figure',
  group: 'block',
  content: 'image figcaption',
  isolating: true,
  draggable: true,
  parseHTML: () => [{ tag: 'figure' }],
  renderHTML: () => ['figure', 0],
});

export const extensionsEditeur = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    strike: false,
    horizontalRule: false,
  }),
  Underline,
  Link.configure({
    openOnClick: false,
    defaultProtocol: 'https',
    HTMLAttributes: { target: null, rel: null, class: null },
    isAllowedUri: (lien) => lienPermis(lien),
  }),
  AlignementParClasse.configure({
    types: ['heading', 'paragraph'],
    alignments: ['left', 'center', 'right'],
  }),
  Image,
  Legende,
  Figure,
];
