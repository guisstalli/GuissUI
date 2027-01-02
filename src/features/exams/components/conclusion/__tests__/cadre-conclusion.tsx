import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { type ComponentProps, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { vi } from 'vitest';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';

import type { Rappel } from '../../../api/rappels';
import {
  EXAMEN_ADULTE,
  EXAMEN_ENFANT,
} from '../../../hooks/__tests__/serveur-examen';
import { useOrdonnanceEnCours } from '../../../hooks/use-ordonnance-en-cours';
import type { ExamenDetailApi } from '../../../utils/mesures-du-jour';
import { EtapeConclusion } from '../etape-conclusion';

export const API = env.API_URL;

export const DROITS: Record<string, string[]> = {
  DOCTEUR: [
    'exams.read',
    'exams.technical.write',
    'exams.clinical.write',
    'exams.conclusion.write',
    'patients.egress',
  ],
  DATA_ENTRY: [
    'exams.read',
    'exams.technical.write',
    'exams.clinical.write',
    'exams.conclusion.write',
  ],
  TECHNICIEN: ['exams.read', 'exams.technical.write'],
  STAFF: ['exams.read'],
};

export const ORDONNANCE_OPTIQUE = {
  id: 5,
  type_ordonnance: 'OPTIQUE',
  type_ordonnance_label: 'Correction optique',
  generated_at: '2026-12-16T10:00:00Z',
  validite_mois: 36,
  has_file: true,
  medecin: { id: 1, email: '', first_name: 'Awa', last_name: 'Sarr' },
  prescription_data: {
    correction_optique: {
      prescrit: true,
      od: { sphere: -1.25, cylindre: -0.75, axe: 90 },
      og: { sphere: -2, cylindre: null, axe: null },
      dp: 62,
    },
    notes_generales: '',
  },
};

/** Ce que l'API répond autour de la conclusion, pour un rôle donné. */
export function installerApi({
  role,
  rappels = [],
  ordonnances = [],
  aRelire = [],
}: {
  role: string;
  rappels?: Partial<Rappel>[];
  ordonnances?: unknown[];
  aRelire?: unknown[];
}) {
  const appels: { methode: string; chemin: string; corps?: unknown }[] = [];
  const noter = async (request: Request) => {
    const texte = await request.clone().text();
    appels.push({
      methode: request.method,
      chemin: new URL(request.url).pathname,
      ...(texte && { corps: JSON.parse(texte) }),
    });
  };
  server.use(
    http.get(`${API}/users/me/capabilities/`, () =>
      HttpResponse.json({
        capabilities: DROITS[role] ?? [],
        is_superuser: role === 'SUPERUSER',
      }),
    ),
    http.get(`${API}/analytics/rappels/:type/:id/`, async ({ request }) => {
      await noter(request);
      return HttpResponse.json({
        rappels: rappels.map((r) => ({ reponse: null, motif: null, ...r })),
      });
    }),
    http.post(`${API}/analytics/rappels/:type/:id/`, async ({ request }) => {
      await noter(request);
      return HttpResponse.json({});
    }),
    http.get(
      `${API}/depistage/examens/:type/:id/ordonnances/`,
      async ({ request }) => {
        await noter(request);
        return HttpResponse.json(ordonnances);
      },
    ),
    http.get(`${API}/analytics/a-relire/`, async ({ request }) => {
      await noter(request);
      return HttpResponse.json({ count: aRelire.length, results: aRelire });
    }),
  );
  return {
    appels,
    vers: (fin: string) => appels.filter(({ chemin }) => chemin.endsWith(fin)),
  };
}

type Props = ComponentProps<typeof EtapeConclusion>;

function Cadre(props: Partial<Props> & { examen: ExamenDetailApi }) {
  const type = props.type ?? 'adulte';
  const conclusion = props.examen.clinical_examen?.conclusion;
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Interieur {...props} type={type} conclusion={conclusion} />
    </QueryClientProvider>
  );
}

function Interieur({
  conclusion,
  ...props
}: Partial<Props> & {
  type: Props['type'];
  examen: ExamenDetailApi;
  conclusion: unknown;
}) {
  const form = useForm({
    defaultValues: {
      conclusion: {
        vision: null,
        cat: null,
        traitement: null,
        observation: null,
        diagnostic_cim_11: [],
        ...(conclusion as object),
      },
    },
  });
  const ordonnance = useOrdonnanceEnCours({
    type: props.type,
    examId: props.examen.id,
    examen: props.examen,
  });
  return (
    <FormProvider {...form}>
      <EtapeConclusion
        retourHref="/patients/2"
        ordonnance={ordonnance}
        isSaving={false}
        isCompleting={false}
        isUncompleting={false}
        mesuresManquantes={null}
        conclusionModifiee={() => form.formState.isDirty}
        onEnregistrer={vi.fn()}
        onTerminer={vi.fn()}
        onRouvrir={vi.fn()}
        {...props}
      />
    </FormProvider>
  );
}

export const adulte = (surcharge: object = {}): ExamenDetailApi =>
  ({ ...EXAMEN_ADULTE, ...surcharge }) as unknown as ExamenDetailApi;

export const enfant = (surcharge: object = {}): ExamenDetailApi =>
  ({ ...EXAMEN_ENFANT, ...surcharge }) as unknown as ExamenDetailApi;

/** Examen adulte avec cette conclusion. */
export const avecConclusion = (
  conclusion: object | null,
  surcharge: object = {},
): ExamenDetailApi =>
  adulte({
    clinical_examen: { ...EXAMEN_ADULTE.clinical_examen, conclusion },
    ...surcharge,
  });

export const rendreConclusion = (
  props: Partial<Props> & { examen: ExamenDetailApi },
) => {
  const view = render(<Cadre {...props} />);
  return {
    ...view,
    /** L'examen relu du serveur, sans quitter la page. */
    relire: (examen: ExamenDetailApi) =>
      view.rerender(<Cadre {...props} examen={examen} />),
  };
};
