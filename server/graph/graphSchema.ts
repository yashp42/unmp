export type GraphNodeType =
  | 'artist'
  | 'album'
  | 'track'
  | 'genre'
  | 'movement'
  | 'producer'
  | 'label'
  | 'person'
  | 'group'
  | 'cultural_event'
  | 'lore';

export type RelationType =
  // Musical lineage & sampling
  | 'samples'
  | 'sampled_in'
  | 'interpolates'
  | 'covers'
  | 'remixed'
  // Influences & Inspiration
  | 'influenced'
  | 'inspired_by'
  | 'references'
  | 'mood_cousin'
  | 'lyrical_twin'
  // Production & Credits
  | 'produced_by'
  | 'composed_by'
  | 'featured_on'
  | 'mixed_by'
  | 'engineered_by'
  // Industry & Groups
  | 'released_on'
  | 'member_of'
  | 'signed_to'
  | 'founded_by'
  // Cultural & Movements
  | 'belongs_to_movement'
  | 'associated_with_event'
  | 'defines_genre';

export interface Citation {
  id: string;
  sourceUrl?: string;
  sourceTitle: string;
  author?: string;
  publication?: string;
  quote?: string;
  verified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface EdgeRevision {
  revisionId: string;
  editedBy: string;
  timestamp: string;
  changeDescription: string;
  previousState: {
    relation?: RelationType;
    confidence?: number;
    citations?: Citation[];
    properties?: Record<string, any>;
  };
}

export interface GraphNode {
  id: string;
  type: GraphNodeType;
  label: string;
  subtitle?: string;
  imageUrl?: string;
  properties?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface GraphEdge {
  id: string;
  sourceId: string;
  sourceType: GraphNodeType;
  targetId: string;
  targetType: GraphNodeType;
  relation: RelationType;
  confidence: number; // 0.0 to 1.0
  citations: Citation[];
  createdBy: string;
  verifiedBy?: string;
  verifiedAt?: string;
  weight?: number; // Visual or graph traversal weight (e.g. 0.0 - 1.0)
  properties?: Record<string, any>; // e.g. sample timestamp (01:23), reference quote, etc.
  revisionHistory: EdgeRevision[];
  createdAt: string;
  updatedAt: string;
}

export interface GraphFilterQuery {
  nodeTypes?: GraphNodeType[];
  relations?: RelationType[];
  minConfidence?: number;
  verifiedOnly?: boolean;
  limit?: number;
  depth?: number;
}
