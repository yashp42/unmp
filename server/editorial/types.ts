export type SuggestionType =
  | 'metadata_enrichment'
  | 'duplicate_detection'
  | 'tag_suggestion'
  | 'relationship_suggestion'
  | 'moderation_assistance'
  | 'semantic_indexing';

export type SuggestionStatus = 'pending' | 'approved' | 'rejected' | 'applied';

export type TargetEntityType = 'artist' | 'album' | 'track' | 'lore' | 'theory' | 'sample';

export interface EditorialSuggestion<T = any> {
  id: string;
  targetEntityId: string;
  targetEntityType: TargetEntityType;
  type: SuggestionType;
  confidenceScore: number; // 0.0 to 1.0
  reasoning: string; // Internal rationale from editorial assistant for human editor review
  suggestedData: T; // Proposed changes, tags, relationship edges, flags, or vector embeddings
  originalData?: any; // Snapshot of entity before suggestion
  status: SuggestionStatus;
  reviewedBy?: string; // Editor user ID / handle / email
  reviewedAt?: string; // ISO timestamp
  reviewNotes?: string; // Notes supplied by editor during review
  createdAt: string; // ISO timestamp
  metadata?: {
    modelUsed?: string;
    promptVersion?: string;
    tokensUsed?: number;
    batchId?: string;
  };
}

// Payload schemas for specific suggestion types
export interface MetadataEnrichmentPayload {
  field: string;
  currentValue: any;
  suggestedValue: any;
  sources?: string[];
}

export interface DuplicateDetectionPayload {
  candidateEntityId: string;
  candidateEntityType: TargetEntityType;
  candidateTitleOrName: string;
  similarityScore: number; // 0.0 to 1.0
  matchingAttributes: string[];
  recommendedAction: 'merge' | 'link' | 'keep_separate';
}

export interface TagSuggestionPayload {
  existingTags: string[];
  suggestedTags: Array<{
    tag: string;
    category: 'genre' | 'scene' | 'motif' | 'felt_state' | 'era' | 'mood';
    relevanceScore: number;
  }>;
}

export interface RelationshipSuggestionPayload {
  sourceEntityId: string;
  sourceEntityType: TargetEntityType;
  targetEntityId: string;
  targetEntityType: TargetEntityType;
  relationshipType: 'production-lineage' | 'mood-cousin' | 'lyrical-twin' | 'sample' | 'influence' | 'scene-overlap';
  description: string;
  proposedWeight: number; // 0.0 to 1.0
}

export interface ModerationAssistancePayload {
  flagReason: 'inappropriate' | 'spam' | 'factually_incorrect' | 'copyright_violation' | 'low_quality';
  flaggedTextSegment?: string;
  suggestedCorrection?: string;
  severity: 'low' | 'medium' | 'high';
}

export interface SemanticIndexingPayload {
  dimensions: number;
  embeddingPreview: number[]; // First N float elements
  semanticKeywords: string[];
  clusterCategory: string;
}
