/** `'14:30:00'` → `'14:30'`. */
export function formatSlot(slot: string): string {
  return slot.slice(0, 5);
}
