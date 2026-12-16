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

  test('l onglet actif prend le fond de la page', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">Premier</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    expect(screen.getByRole('tab')).toHaveClass(
      'data-[state=active]:bg-background',
    );
  });
});
