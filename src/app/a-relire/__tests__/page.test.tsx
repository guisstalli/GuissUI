import { rtlRender, screen } from '@/testing/test-utils';

import ARelirePage from '../page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/a-relire',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/app/_shell', () => ({
  AppShell: ({
    children,
    title,
    fil,
  }: {
    children: React.ReactNode;
    title: string;
    fil: { libelle: string; href: string }[];
  }) => (
    <>
      {fil.map(({ libelle, href }) => (
        <a key={href} href={href}>
          {libelle}
        </a>
      ))}
      <h1>{title}</h1>
      {children}
    </>
  ),
}));

// L'écran a son propre test ; ici, seulement l'en-tête.
vi.mock('@/features/administration/components/capability-gate', () => ({
  CapabilityGate: () => null,
}));

test('le fil d’Ariane ramène au tableau de bord', () => {
  rtlRender(<ARelirePage />);
  expect(screen.getByRole('link', { name: 'Tableau de bord' })).toHaveAttribute(
    'href',
    '/tableau-de-bord',
  );
});
