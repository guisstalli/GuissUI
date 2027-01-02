import type { QueryClient } from '@tanstack/react-query';

/** Un examen a changé : sa page, les listes et la fiche du patient le relisent. */
export function invaliderExamens(queryClient: QueryClient): void {
  for (const cle of ['exams', 'patient-exams', 'a-relire']) {
    void queryClient.invalidateQueries({ queryKey: [cle] });
  }
}
