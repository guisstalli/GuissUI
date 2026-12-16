/**
 * Insère `text` à l'emplacement du curseur (ou remplace la sélection), sans jamais écraser le reste du champ.
 *
 * `setRangeText` change la valeur sans passer par le setter instrumenté de React ; l'événement `input` qui suit est donc vu
 * comme un vrai changement, et `onChange` (React Hook Form compris) se déclenche.
 */
export function insertAtCursor(
  element: HTMLTextAreaElement | HTMLInputElement,
  text: string,
): void {
  const start = element.selectionStart ?? element.value.length;
  const end = element.selectionEnd ?? start;
  const before = element.value.slice(0, start);
  const separator = before.length > 0 && !/\s$/.test(before) ? ' ' : '';
  element.focus();
  element.setRangeText(separator + text, start, end, 'end');
  element.dispatchEvent(new Event('input', { bubbles: true }));
}
