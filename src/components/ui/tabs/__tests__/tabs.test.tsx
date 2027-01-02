import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '../tabs';

describe('Tabs charte v13', () => {
  test('change de panneau au clic', async () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">Premier</TabsTrigger>
          <TabsTrigger value="b">Second</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Contenu A</TabsContent>
        <TabsContent value="b">Contenu B</TabsContent>
      </Tabs>,
    );
    expect(screen.getByText('Contenu A')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Second' }));
    expect(await screen.findByText('Contenu B')).toBeInTheDocument();
  });

  test('l onglet actif est sur fond de carte, plus gras, avec un trait bleu', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">Premier</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    const onglet = screen.getByRole('tab');
    expect(onglet).toHaveClass(
      'data-[state=active]:bg-card',
      'data-[state=active]:font-semibold',
    );
    expect(onglet).toHaveClass(
      'data-[state=active]:shadow-[0_1px_2px_rgba(15,23,42,.1),inset_0_-2px_0_var(--primary)]',
    );
  });

  test('variante « ligne » : trait sous l onglet actif, flèches du clavier', async () => {
    render(
      <Tabs defaultValue="a">
        <TabsList variant="ligne">
          <TabsTrigger value="a">Acuité visuelle</TabsTrigger>
          <TabsTrigger value="b">Réfraction</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Contenu A</TabsContent>
        <TabsContent value="b">Contenu B</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole('tablist')).toHaveClass('border-b');
    expect(screen.getByRole('tab', { name: 'Réfraction' })).toHaveClass(
      'data-[state=active]:after:bg-primary',
    );

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByText('Contenu B')).toBeInTheDocument();
  });
});
