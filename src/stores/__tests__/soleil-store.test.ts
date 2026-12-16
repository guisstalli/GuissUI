import { act } from '@testing-library/react';

import { SOLEIL_STORAGE_KEY, useSoleilStore } from '../soleil-store';

describe('soleil-store', () => {
  beforeEach(() => {
    document.documentElement.classList.remove('soleil');
    window.localStorage.clear();
  });

  test('bascule la classe soleil sur <html> et la mémorise', () => {
    act(() => useSoleilStore.getState().toggle());
    expect(document.documentElement).toHaveClass('soleil');
    expect(window.localStorage.getItem(SOLEIL_STORAGE_KEY)).toBe('1');
    act(() => useSoleilStore.getState().toggle());
    expect(document.documentElement).not.toHaveClass('soleil');
  });

  test('hydrate lit la préférence mémorisée', () => {
    window.localStorage.setItem(SOLEIL_STORAGE_KEY, '1');
    act(() => useSoleilStore.getState().hydrate());
    expect(useSoleilStore.getState().actif).toBe(true);
    expect(document.documentElement).toHaveClass('soleil');
  });

  test('fonctionne même si localStorage lève une erreur', () => {
    const spy = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('bloqué');
      });
    expect(() => act(() => useSoleilStore.getState().hydrate())).not.toThrow();
    spy.mockRestore();
  });
});
