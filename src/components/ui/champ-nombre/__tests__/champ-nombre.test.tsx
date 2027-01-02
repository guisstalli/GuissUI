import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { ChampNombre } from '../champ-nombre';

function Cadre({
  initiale = null,
  signe,
  onLu,
}: {
  initiale?: number | null;
  signe?: boolean;
  onLu: (v: number | null) => void;
}) {
  const [valeur, setValeur] = useState<number | null>(initiale);
  return (
    <>
      <ChampNombre
        aria-label="Mesure"
        valeur={valeur}
        signe={signe}
        onChange={(v) => {
          setValeur(v);
          onLu(v);
        }}
      />
      <button type="button" onClick={() => setValeur(12)}>
        Recharger
      </button>
    </>
  );
}

it('lit la virgule et le point, et s’efface en « pas de mesure »', async () => {
  const onLu = vi.fn();
  render(<Cadre onLu={onLu} />);
  const champ = screen.getByRole('textbox', { name: 'Mesure' });
  await userEvent.type(champ, '14,5');
  expect(onLu).toHaveBeenLastCalledWith(14.5);
  await userEvent.clear(champ);
  expect(onLu).toHaveBeenLastCalledWith(null);
  await userEvent.type(champ, '0.5');
  expect(onLu).toHaveBeenLastCalledWith(0.5);
});

it('un texte qui n’est pas un nombre ne se tape pas', async () => {
  const onLu = vi.fn();
  render(<Cadre onLu={onLu} />);
  const champ = screen.getByRole('textbox', { name: 'Mesure' });
  await userEvent.type(champ, 'a-1b2');
  expect(champ).toHaveValue('12');
  await userEvent.type(champ, ',3,4');
  expect(champ).toHaveValue('12,34');
});

it('accepte un signe quand la mesure peut être négative', async () => {
  const onLu = vi.fn();
  render(<Cadre onLu={onLu} signe />);
  const champ = screen.getByRole('textbox', { name: 'Mesure' });
  await userEvent.type(champ, '-');
  expect(onLu).toHaveBeenLastCalledWith(null);
  await userEvent.type(champ, '1,25');
  expect(onLu).toHaveBeenLastCalledWith(-1.25);
});

it('suit une valeur changée ailleurs', async () => {
  render(<Cadre initiale={3} onLu={vi.fn()} />);
  const champ = screen.getByRole('textbox', { name: 'Mesure' });
  expect(champ).toHaveValue('3');
  await userEvent.click(screen.getByRole('button', { name: 'Recharger' }));
  expect(champ).toHaveValue('12');
});
