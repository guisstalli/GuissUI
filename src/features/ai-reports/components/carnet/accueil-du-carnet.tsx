'use client';

import Link from 'next/link';

import { Bandeau } from '@/components/ui/bandeau/bandeau';
import { Skeleton } from '@/components/ui/skeleton';
import { paths } from '@/config/paths';

import { useConversations } from '../../api/get-conversations';

const NOMBRE_RECENTES = 8;

/** Uniquement des questions que les outils de l'assistant savent compter. */
const FREQUENTES = [
  "Combien d'examens ont été faits aujourd'hui ?",
  'Combien de patients ont été examinés ce mois-ci ?',
  'Quels sont les facteurs de risque les plus fréquents ?',
];

const classeQuestion =
  'cible block w-full py-2 text-left text-sm font-medium text-primary underline-offset-[3px] hover:underline';

function QuestionsRecentes() {
  const { data, isPending, isError } = useConversations({
    params: { limit: NOMBRE_RECENTES },
  });

  if (isPending) return <Skeleton className="h-24" />;
  if (isError) {
    return (
      <Bandeau ton="anormal">
        Impossible de charger vos questions récentes.
      </Bandeau>
    );
  }
  if (data.results.length === 0) {
    return (
      <p className="py-2 text-[13px] text-muted-foreground">
        Aucune question pour l&apos;instant.
      </p>
    );
  }
  return (
    <ul className="border-t border-border-strong">
      {data.results.map(({ id, title, updated_at }) => (
        <li key={id} className="border-b border-border">
          <Link
            href={paths.aiReports.conversation.getHref(id)}
            className={classeQuestion}
          >
            {title}
            <span className="block text-xs font-normal text-muted-foreground">
              {new Date(updated_at).toLocaleDateString('fr-FR')}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Carnet vide : reprendre une question récente ou en poser une fréquente. */
export function AccueilDuCarnet({
  avecFrequentes,
  onDemander,
}: {
  avecFrequentes: boolean;
  onDemander: (question: string) => void;
}) {
  return (
    <div className="grid min-h-0 flex-1 content-start gap-8 overflow-y-auto py-5 sm:grid-cols-2">
      <section aria-labelledby="questions-recentes">
        <h2 id="questions-recentes" className="mb-2 text-lg font-semibold">
          Vos questions récentes
        </h2>
        <QuestionsRecentes />
      </section>
      {avecFrequentes && (
        <section aria-labelledby="questions-frequentes">
          <h2 id="questions-frequentes" className="mb-2 text-lg font-semibold">
            Questions fréquentes
          </h2>
          <ul className="border-t border-border-strong">
            {FREQUENTES.map((question) => (
              <li key={question} className="border-b border-border">
                <button
                  type="button"
                  className={classeQuestion}
                  onClick={() => onDemander(question)}
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
