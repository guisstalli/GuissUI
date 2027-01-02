import { z } from 'zod';

// =============================================================================
// Statuts — doivent refléter apps/ai_reports/enums.py (ReportStatus) exactement
// =============================================================================

export const REPORT_STATUS = {
  PENDING: 'PENDING',
  DRAFT: 'DRAFT',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  DELIVERED: 'DELIVERED',
  FAILED: 'FAILED',
  INTERRUPTED: 'INTERRUPTED',
} as const;

export type ReportStatus = (typeof REPORT_STATUS)[keyof typeof REPORT_STATUS];

/**
 * Statuts TERMINAUX — le polling s'arrête dès qu'on en atteint un. On raisonne
 * en « terminal » (liste fermée, stable) plutôt qu'en « en cours » : si le
 * backend ajoute un statut intermédiaire (GENERATING, QUEUED…), le polling
 * continue au lieu de s'arrêter en silence sur un « En cours » figé.
 */
export const REPORT_STATUS_TERMINAL: ReportStatus[] = [
  REPORT_STATUS.DRAFT,
  REPORT_STATUS.APPROVED,
  REPORT_STATUS.REJECTED,
  REPORT_STATUS.DELIVERED,
  REPORT_STATUS.FAILED,
  REPORT_STATUS.INTERRUPTED,
];

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  PENDING: 'En cours',
  DRAFT: 'À relire',
  APPROVED: 'Approuvé',
  REJECTED: 'Rejeté',
  DELIVERED: 'Diffusé',
  FAILED: 'Échoué',
  INTERRUPTED: 'Interrompu',
};

// =============================================================================
// Schémas Zod — réponses API
// =============================================================================

export const reportListItemSchema = z.object({
  id: z.number(),
  status: z.string(),
  report_type: z.string().nullable(),
  requester_email: z.string().nullable(),
  verification_passed: z.boolean().nullable(),
  // DecimalField DRF → sérialisé en chaîne ("0.0423")
  cost_usd: z.string(),
  created_at: z.string(),
});

export const reportDetailSchema = reportListItemSchema.extend({
  risk_tier: z.string().nullable(),
  filters: z.record(z.unknown()),
  prompt: z.string().nullable(),
  // Contenu du rapport, rendu directement dans l'espace de travail plutôt que
  // téléchargé. Absent de `reportListItemSchema` : le backend ne l'expose que
  // sur le détail, pour ne pas transporter le texte intégral dans une liste.
  // Vide tant que le rapport est en PENDING, et en cas d'échec.
  markdown: z.string().nullable(),
  // Texte tel que le modèle l'a produit, conservé par le serveur dès la
  // première correction du relecteur. Vide tant que personne n'a corrigé :
  // c'est ce qui permet de montrer l'écart plutôt que le seul résultat final.
  markdown_original: z.string().nullable().optional(),
  pdf_url: z.string().nullable(),
  docx_url: z.string().nullable(),
  llm_backend: z.string(),
  model_used: z.string(),
  prompt_version: z.string().optional(),
  tokens_in: z.number(),
  tokens_out: z.number(),
  verification_report: z.unknown(),
  approved_by_email: z.string().nullable(),
  approved_at: z.string().nullable(),
  rejection_reason: z.string().nullable(),
  delivered_at: z.string().nullable(),
  error_message: z.string().nullable(),
  updated_at: z.string(),
});

/**
 * Carte « source » lisible construite côté backend (services/sources.py) :
 * libellé FR de l'outil, filtres traduits, effectif du périmètre.
 */
export const distributionSchema = z.object({
  cle: z.string(),
  valeurs: z.array(z.object({ label: z.string(), valeur: z.number() })),
});

export const sourceDisplaySchema = z.object({
  tool: z.string(),
  label: z.string(),
  filters: z.array(z.object({ label: z.string(), value: z.string() })),
  cell_count: z.number().nullable(),
  // Répartitions déjà agrégées et suppressées, telles que la réponse les cite.
  // `.optional()` : les messages enregistrés avant cette version n'en portent
  // pas, et un historique ne doit pas devenir illisible pour autant.
  distributions: z.array(distributionSchema).optional(),
});

export type Distribution = z.infer<typeof distributionSchema>;

/**
 * Pas de la trajectoire agentique (miroir de AgentStep backend) : pensée,
 * outils appelés, erreurs d'outils du pas (auto-corrigées par l'agent).
 */
export const trajectoryStepSchema = z.object({
  index: z.number(),
  text: z.string(),
  tool_calls: z.array(z.string()),
  errors: z.array(z.string()),
});

/**
 * Artefact produit pendant un tour — aujourd'hui un rapport déclenché par
 * l'outil `generate_report`. C'est ce descripteur qui permet d'ancrer une carte
 * cliquable dans le fil : sans lui, la trajectoire ne porte que le NOM de
 * l'outil et l'utilisateur doit aller chercher le rapport dans la liste.
 *
 * `status` est un indice d'affichage initial (souvent PENDING) : l'état courant
 * vient du détail du rapport, sondé par le panneau.
 */
export const reportArtifactSchema = z.object({
  type: z.literal('report'),
  report_id: z.number(),
  status: z.string(),
  report_type: z.string(),
});

/** Champ ouvert : un type d'artefact inconnu du client est simplement ignoré
 *  au rendu plutôt que de faire échouer le parsing du tour. */
export const chatArtifactSchema = reportArtifactSchema;

/** Réponse du POST /ai-reports/chat/ (assistant AGENTIQUE — boucle ReAct). */
export const chatResponseSchema = z.object({
  answer_markdown: z.string(),
  tools_used: z.array(z.string()),
  conversation_id: z.number(),
  message_id: z.number(),
  trajectory: z.array(trajectoryStepSchema),
  artifacts: z.array(chatArtifactSchema).default([]),
  // Cartes des sources du tour : elles donnent leur destination aux marqueurs
  // « [n] » du texte. `default([])` couvre une réponse d'une version anterieure.
  sources_display: z.array(sourceDisplaySchema).default([]),
});

// =============================================================================
// Conversations — fil persistant de l'assistant (miroir des serializers backend)
// =============================================================================

export const conversationListItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  /** Épinglée en tête du carnet (absent des anciens payloads). */
  pinned: z.boolean().default(false),
  created_at: z.string(),
  updated_at: z.string(),
  message_count: z.number(),
});

export const conversationMessageSchema = z.object({
  id: z.number(),
  role: z.enum(['USER', 'ASSISTANT']),
  content: z.string(),
  status: z.enum(['SUCCESS', 'FAILED']),
  error_message: z.string(),
  sources: z.unknown(),
  sources_display: z.array(sourceDisplaySchema).nullable(),
  verification: z.unknown(),
  tools_used: z.array(z.string()),
  /** Artefacts persistés du tour — permettent de retrouver la carte de rapport
   *  après un rechargement du fil. `default([])` couvre les messages
   *  antérieurs à la migration, qui n'ont pas le champ. */
  artifacts: z.array(chatArtifactSchema).default([]),
  created_at: z.string(),
});

export const conversationDetailSchema = z.object({
  id: z.number(),
  title: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  messages: z.array(conversationMessageSchema),
});

export type ReportListItem = z.infer<typeof reportListItemSchema>;
export type ReportDetail = z.infer<typeof reportDetailSchema>;
export type SourceDisplay = z.infer<typeof sourceDisplaySchema>;
export type ChatResponse = z.infer<typeof chatResponseSchema>;
export type ChatArtifact = z.infer<typeof chatArtifactSchema>;
export type ReportArtifact = z.infer<typeof reportArtifactSchema>;
export type ConversationListItem = z.infer<typeof conversationListItemSchema>;
export type ConversationMessage = z.infer<typeof conversationMessageSchema>;
export type ConversationDetail = z.infer<typeof conversationDetailSchema>;

/** Réponse du POST generate (202 Accepted — génération asynchrone Celery) */
export type GenerateReportResponse = {
  report_id: number;
};

// =============================================================================
// Schémas Zod — formulaires
// =============================================================================

/** Valeur du type « Autre demande », qui n'a pas de recette côté serveur. */
export const AUTRE_DEMANDE = 'autre';

export const genererRapportSchema = z
  .object({
    type: z.string().min(1, 'Choisissez le type de rapport.'),
    site: z.string(),
    periode: z.enum(['jour', 'semaine', 'mois']),
    consignes: z.string().trim().max(4000, 'Maximum 4000 caractères'),
  })
  .superRefine(({ type, site, consignes }, ctx) => {
    if (type === 'single_site' && !site) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['site'],
        message: 'Choisissez le site.',
      });
    }
    if (type === AUTRE_DEMANDE && !consignes) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['consignes'],
        message: 'Écrivez ce que le rapport doit contenir.',
      });
    }
  });
export type GenererRapportValues = z.infer<typeof genererRapportSchema>;

// =============================================================================
// Chat — modèle de VUE du fil (dérivé du cache TanStack + bulles en vol)
// =============================================================================

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  /** Question (user) ou answer_markdown (assistant) */
  content: string;
  sources?: unknown;
  sources_display?: SourceDisplay[];
  verification?: unknown;
  tools_used?: string[];
  timestamp: number;
  /** Rapports déclenchés pendant ce tour — rendus en cartes sous la réponse */
  artifacts?: ChatArtifact[];
  /** Message d'erreur affiché dans le fil (429, indisponibilité…) */
  isError?: boolean;
};

/** Projette un message persisté (API) vers le modèle de vue du fil. */
export const toChatMessage = (message: ConversationMessage): ChatMessage => {
  const isFailed = message.status === 'FAILED';
  return {
    id: String(message.id),
    role: message.role === 'USER' ? 'user' : 'assistant',
    content: isFailed
      ? "L'assistant n'a pas pu répondre à cette question."
      : message.content,
    sources: message.sources ?? undefined,
    sources_display: message.sources_display ?? undefined,
    verification: message.verification ?? undefined,
    tools_used: message.tools_used,
    timestamp: Date.parse(message.created_at),
    artifacts: message.artifacts,
    isError: isFailed,
  };
};
