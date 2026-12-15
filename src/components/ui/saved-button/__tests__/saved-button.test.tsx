import { act, render, renderHook, screen } from '@testing-library/react';

import { SavedButton, useSavedStatus } from '../saved-button';

describe('SavedButton', () => {
  test('affiche le libellé au repos', () => {
    render(<SavedButton status="idle">Enregistrer</SavedButton>);
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeEnabled();
  });

  test('affiche Enregistré sur place et l annonce aux lecteurs d écran', () => {
    render(<SavedButton status="saved">Enregistrer</SavedButton>);
    expect(screen.getByRole('button')).toHaveTextContent('Enregistré');
    expect(screen.getByRole('status')).toHaveTextContent('Enregistré');
  });

  test('est inactif pendant l enregistrement', () => {
    render(<SavedButton status="saving">Enregistrer</SavedButton>);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});

describe('useSavedStatus', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test('repasse à idle après le délai', () => {
    const { result } = renderHook(() => useSavedStatus(1500));
    expect(result.current.status).toBe('idle');
    act(() => result.current.markSaving());
    expect(result.current.status).toBe('saving');
    act(() => result.current.markSaved());
    expect(result.current.status).toBe('saved');
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(result.current.status).toBe('idle');
  });
});
