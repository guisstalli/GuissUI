import { SOLEIL_INIT_SCRIPT } from '../soleil-script';
import { SOLEIL_STORAGE_KEY } from '../soleil-store';

describe('script d initialisation plein soleil', () => {
  beforeEach(() => {
    document.documentElement.classList.remove('soleil');
    window.localStorage.clear();
  });

  test('pose la classe avant hydratation quand la préférence est active', () => {
    window.localStorage.setItem(SOLEIL_STORAGE_KEY, '1');
    new Function(SOLEIL_INIT_SCRIPT)();
    expect(document.documentElement).toHaveClass('soleil');
  });

  test('ne fait rien sans préférence', () => {
    new Function(SOLEIL_INIT_SCRIPT)();
    expect(document.documentElement).not.toHaveClass('soleil');
  });

  test('ne lève pas si localStorage est bloqué', () => {
    const spy = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('bloqué');
      });
    expect(() => new Function(SOLEIL_INIT_SCRIPT)()).not.toThrow();
    spy.mockRestore();
  });
});
