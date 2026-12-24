'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form/form';
import { Input } from '@/components/ui/form/input';
import { PhoneInput } from '@/components/ui/form/phone-input';
import { useNotifications } from '@/components/ui/notifications';

import { useUpdateCompte } from '../../api/update-compte';
import {
  ModifierCompteSchema,
  type FicheCompte,
  type ModifierCompteInput,
} from '../../types/compte';
import type { UserListItem } from '../../types/schemas';

import { SectionCompte } from './section-compte';

const CLASSE_SELECT =
  'focus:ring-ring/50 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm outline-none focus:border-ring focus:ring disabled:opacity-50';

const CHAMPS_TEXTE = [
  { nom: 'first_name', libelle: 'Prénom' },
  { nom: 'last_name', libelle: 'Nom' },
] as const;

interface IdentiteFormProps {
  user: UserListItem;
  fiche: FicheCompte;
}

export function IdentiteForm({ user, fiche }: IdentiteFormProps) {
  const { addNotification } = useNotifications();
  const profil = user.user_profile;
  const form = useForm<ModifierCompteInput>({
    resolver: zodResolver(ModifierCompteSchema),
    defaultValues: {
      title: (profil?.title ?? '') as ModifierCompteInput['title'],
      first_name: profil?.first_name ?? '',
      last_name: profil?.last_name ?? '',
      phone_number: user.phone_number?.replace(/\s/g, '') ?? '',
      numero_ordre: profil?.numero_ordre ?? '',
      email: user.email,
      role: user.role,
    },
  });
  const { dirtyFields, isDirty } = form.formState;
  const { mutate, isPending } = useUpdateCompte({
    onSuccess: () =>
      addNotification({ type: 'success', title: 'Fiche enregistrée' }),
  });

  // Seuls les champs touchés partent : le serveur ne juge que ce qui change.
  const enregistrer = (valeurs: ModifierCompteInput) =>
    mutate({
      id: user.id,
      data: Object.fromEntries(
        Object.keys(dirtyFields).map((champ) => [
          champ,
          valeurs[champ as keyof ModifierCompteInput],
        ]),
      ),
    });

  const verrouille = !fiche.peut_modifier;
  const sensibleVerrouille = verrouille || !fiche.peut_changer_role_et_email;

  return (
    <SectionCompte titre="Fiche">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(enregistrer)}
          className="space-y-4"
          noValidate
        >
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Civilité</FormLabel>
                <FormControl>
                  <select
                    {...field}
                    disabled={verrouille}
                    className={CLASSE_SELECT}
                  >
                    <option value="">Non précisée</option>
                    <option value="MR">M.</option>
                    <option value="MME">Mme</option>
                    <option value="MLLE">Mlle</option>
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {CHAMPS_TEXTE.map(({ nom, libelle }) => (
              <FormField
                key={nom}
                control={form.control}
                name={nom}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{libelle}</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={verrouille} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
          </div>
          <FormField
            control={form.control}
            name="phone_number"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Téléphone (facultatif)</FormLabel>
                <FormControl>
                  <PhoneInput
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    disabled={verrouille}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {user.role === 'DOCTEUR' && (
            <FormField
              control={form.control}
              name="numero_ordre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Numéro d&apos;ordre (facultatif)</FormLabel>
                  <FormControl>
                    <Input {...field} disabled={verrouille} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Adresse e-mail</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    {...field}
                    disabled={sensibleVerrouille}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Rôle dans l&apos;application</FormLabel>
                <FormControl>
                  <select
                    {...field}
                    disabled={sensibleVerrouille}
                    className={CLASSE_SELECT}
                  >
                    {fiche.roles_possibles.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.libelle}
                      </option>
                    ))}
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {(dirtyFields.role || dirtyFields.email) && (
            <p role="status" className="text-muted-foreground">
              Cette personne sera déconnectée et devra se reconnecter.
            </p>
          )}
          {fiche.peut_modifier && (
            <Button type="submit" disabled={!isDirty || isPending}>
              {isPending ? 'Enregistrement…' : 'Enregistrer la fiche'}
            </Button>
          )}
        </form>
      </Form>
    </SectionCompte>
  );
}
