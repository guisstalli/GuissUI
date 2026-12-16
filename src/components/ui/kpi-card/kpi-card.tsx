import { ArrowDown, ArrowUp } from 'lucide-react';
import Link from 'next/link';
import type { ComponentType, ReactNode } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  title: string;
  /**
   * Absente (`undefined`) quand le chiffre n'a pas pu être chargé : la carte
   * affiche « — » et le dit aux lecteurs d'écran, jamais un zéro de
   * substitution (un échec n'est pas un effectif nul).
   */
  value: number | string | undefined;
  subtitle?: string;
  icon?: ComponentType<{ className?: string }>;
  trend?: number;
  className?: string;
  children?: ReactNode;
  /** Quand elle est fournie, la carte entière est un lien vers cette page. */
  href?: string;
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  className,
  children,
  href,
}: KpiCardProps) {
  const hasTrend = trend !== undefined && trend !== 0;
  const isPositive = (trend ?? 0) > 0;

  const card = (
    <Card
      className={cn(
        'overflow-hidden',
        href && 'transition-colors hover:border-border-strong',
        className,
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {Icon && (
          <div className="bg-primary/10 flex size-9 items-center justify-center rounded-lg">
            <Icon className="size-5 text-primary" aria-hidden="true" />
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold tracking-tight text-foreground">
          {value === undefined ? (
            <>
              <span aria-hidden="true">—</span>
              <span className="sr-only">indisponible</span>
            </>
          ) : (
            value
          )}
        </div>
        <div className="mt-1 flex items-center gap-1.5">
          {hasTrend && (
            <span
              className={cn(
                'flex items-center gap-0.5 text-xs font-medium',
                isPositive ? 'text-emerald-600' : 'text-destructive',
              )}
              aria-label={`${isPositive ? 'Augmentation' : 'Diminution'} de ${Math.abs(trend ?? 0)}`}
            >
              {isPositive ? (
                <ArrowUp className="size-3" aria-hidden="true" />
              ) : (
                <ArrowDown className="size-3" aria-hidden="true" />
              )}
              {Math.abs(trend ?? 0)}
            </span>
          )}
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        {children}
      </CardContent>
    </Card>
  );

  if (!href) return card;

  return (
    <Link
      href={href}
      className="block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
    >
      {card}
    </Link>
  );
}
