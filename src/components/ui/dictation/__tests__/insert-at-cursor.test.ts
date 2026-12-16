import { insertAtCursor } from '../insert-at-cursor';

function champ(value: string, start: number, end = start) {
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setSelectionRange(start, end);
  return textarea;
}

describe('insertAtCursor', () => {
  it('insère au curseur sans toucher au reste du texte', () => {
    const el = champ('Allergie oculaire', 8);

    insertAtCursor(el, 'sévère');

    expect(el.value).toBe('Allergie sévère oculaire');
  });

  it('remplace la sélection', () => {
    const el = champ('Allergie oculaire', 9, 17);

    insertAtCursor(el, 'cutanée');

    expect(el.value).toBe('Allergie cutanée');
  });

  it('n ajoute pas d espace en début de champ vide', () => {
    const el = champ('', 0);

    insertAtCursor(el, 'flou visuel');

    expect(el.value).toBe('flou visuel');
  });

  it('déclenche un événement input pour que le formulaire voie le changement', () => {
    const el = champ('a', 1);
    const ecoute = vi.fn();
    el.addEventListener('input', ecoute);

    insertAtCursor(el, 'b');

    expect(ecoute).toHaveBeenCalledOnce();
  });
});
