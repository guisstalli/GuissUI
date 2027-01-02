import { z } from 'zod';

// =============================================================================
// Schémas Zod — réponses API
// =============================================================================

export const proposalSchema = z.object({
  id: z.number(),
  operation: z.string(),
  status: z.string(),
  proposed_text: z.string(),
  rationale: z.string(),
  source_experience_ids: z.array(z.number()),
  target_id: z.number().nullable(),
  target_text: z.string().nullable(),
  /** true = la cible a changé depuis la proposition ; POST apply → 409 garanti */
  target_stale: z.boolean(),
  reviewed_at: z.string().nullable(),
  reviewed_by_email: z.string().nullable(),
  review_reason: z.string(),
  applied_insight_id: z.number().nullable(),
  retracted_at: z.string().nullable(),
  retracted_by_email: z.string().nullable(),
  /** true = la règle appliquée a été retirée. Status reste "applied". */
  is_retracted: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Proposal = z.infer<typeof proposalSchema>;
