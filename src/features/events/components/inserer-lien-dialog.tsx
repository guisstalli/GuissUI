'use client';

import type { Editor } from '@tiptap/react';
import { type FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';
import { Label } from '@/components/ui/form/label';
import { Input } from '@/components/ui/input';

import { lienPermis } from '../utils/html-description';

interface InsererLienDialogProps {
  editor: Editor;
  onFermer: () => void;
}

/** « guisstalli.com » est compris comme « https://guisstalli.com ». */
function completer(saisie: string): string | null {
  const lien = saisie.trim();
  if (lienPermis(lien)) return lien;
  if (/^[^\s@]+@[^\s@]+\.\w+$/.test(lien)) return `mailto:${lien}`;
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(lien) ? `https://${lien}` : null;
}

export function InsererLienDialog({
  editor,
  onFermer,
}: InsererLienDialogProps) {
  const actuel = (editor.getAttributes('link').href as string) ?? '';
  const [saisie, setSaisie] = useState(actuel);
  const [erreur, setErreur] = useState(false);

  const valider = (e: FormEvent) => {
    e.preventDefault();
    const href = completer(saisie);
    if (!href) {
      setErreur(true);
      return;
    }
    const suite = editor.chain().focus();
    if (editor.state.selection.empty && !actuel) {
      suite
        .insertContent({
          type: 'text',
          text: saisie.trim(),
          marks: [{ type: 'link', attrs: { href } }],
        })
        .run();
    } else suite.extendMarkRange('link').setLink({ href }).run();
    onFermer();
  };

  return (
    <Dialog open onOpenChange={onFermer}>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={valider} className="grid gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>Lien</DialogTitle>
            <DialogDescription>
              Une page web, une adresse e-mail ou un numéro (tel:…).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="lien-adresse">Adresse</Label>
            <Input
              id="lien-adresse"
              value={saisie}
              onChange={(e) => {
                setSaisie(e.target.value);
                setErreur(false);
              }}
              placeholder="https://"
              aria-invalid={erreur}
              aria-describedby={erreur ? 'lien-erreur' : undefined}
            />
            {erreur && (
              <p
                id="lien-erreur"
                role="alert"
                className="text-sm text-destructive"
              >
                Cette adresse n’est pas valable.
              </p>
            )}
          </div>
          <DialogFooter>
            {actuel && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  editor
                    .chain()
                    .focus()
                    .extendMarkRange('link')
                    .unsetLink()
                    .run();
                  onFermer();
                }}
              >
                Retirer le lien
              </Button>
            )}
            <Button type="submit">Ajouter le lien</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
