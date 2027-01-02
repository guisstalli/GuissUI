import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { api } from '@/lib/api-client';

export interface NoteMemoire {
  id: number;
  note: string;
  created_at: string;
}

export interface MemoireAssistantResponse {
  notes: string[];
  items?: NoteMemoire[];
}

export const MEMOIRE_QUERY_KEY = ['ai-memory'] as const;

export const getMemoireAssistant = (): Promise<MemoireAssistantResponse> =>
  api.get<MemoireAssistantResponse>('/ai-reports/memoire/', {
    silentErrors: true,
  });

export const getMemoireAssistantQueryOptions = () =>
  queryOptions({
    queryKey: MEMOIRE_QUERY_KEY,
    queryFn: getMemoireAssistant,
  });

export const useMemoireAssistant = (enabled = true) =>
  useQuery({ ...getMemoireAssistantQueryOptions(), enabled });

export const useSupprimerNoteMemoire = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete<void>(`/ai-reports/memoire/${id}/`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MEMOIRE_QUERY_KEY });
    },
  });
};

export const useEffacerMemoireAssistant = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.delete<{ effacees: number; simulation: boolean }>(
        '/ai-reports/memoire/',
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MEMOIRE_QUERY_KEY });
    },
  });
};
