import { graphRepository } from './graphRepository.js';
import type {
  GraphEdge,
  GraphNode,
  GraphNodeType,
  RelationType,
  Citation,
  EdgeRevision
} from './graphSchema.js';

export interface CreateRelationshipInput {
  sourceId: string;
  sourceType: GraphNodeType;
  sourceLabel?: string;
  targetId: string;
  targetType: GraphNodeType;
  targetLabel?: string;
  relation: RelationType;
  confidence?: number;
  citations?: Citation[];
  createdBy: string;
  properties?: Record<string, any>;
  weight?: number;
}

export interface UpdateRelationshipInput {
  relation?: RelationType;
  confidence?: number;
  citations?: Citation[];
  properties?: Record<string, any>;
  weight?: number;
}

export class RelationshipService {
  /**
   * Ensures nodes exist in the graph registry before creating relationships
   */
  public async ensureNodeExists(
    id: string,
    type: GraphNodeType,
    label?: string
  ): Promise<GraphNode> {
    let node = await graphRepository.getNodeById(id);
    if (!node) {
      node = {
        id,
        type,
        label: label || `${type.toUpperCase()} (${id})`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await graphRepository.saveNode(node);
    }
    return node;
  }

  /**
   * Create an explicit typed relationship edge between two graph nodes
   */
  public async createRelationship(input: CreateRelationshipInput): Promise<GraphEdge> {
    // 1. Ensure source and target nodes exist in node registry
    await this.ensureNodeExists(input.sourceId, input.sourceType, input.sourceLabel);
    await this.ensureNodeExists(input.targetId, input.targetType, input.targetLabel);

    const now = new Date().toISOString();
    const edgeId = `edge-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    const initialRevision: EdgeRevision = {
      revisionId: `rev-${Date.now()}-1`,
      editedBy: input.createdBy,
      timestamp: now,
      changeDescription: 'Initial edge creation',
      previousState: {}
    };

    const edge: GraphEdge = {
      id: edgeId,
      sourceId: input.sourceId,
      sourceType: input.sourceType,
      targetId: input.targetId,
      targetType: input.targetType,
      relation: input.relation,
      confidence: typeof input.confidence === 'number' ? Math.min(1, Math.max(0, input.confidence)) : 1.0,
      citations: input.citations || [],
      createdBy: input.createdBy,
      weight: typeof input.weight === 'number' ? input.weight : 1.0,
      properties: input.properties || {},
      revisionHistory: [initialRevision],
      createdAt: now,
      updatedAt: now
    };

    await graphRepository.saveEdge(edge);
    return edge;
  }

  /**
   * Update edge attributes with complete revision audit history
   */
  public async updateRelationship(
    edgeId: string,
    updates: UpdateRelationshipInput,
    editorId: string,
    changeDescription: string
  ): Promise<GraphEdge> {
    const existing = await graphRepository.getEdgeById(edgeId);
    if (!existing) {
      throw new Error(`Relationship edge with ID ${edgeId} not found.`);
    }

    // Capture state before mutation for audit log
    const previousState = {
      relation: existing.relation,
      confidence: existing.confidence,
      citations: [...existing.citations],
      properties: { ...existing.properties }
    };

    if (updates.relation) existing.relation = updates.relation;
    if (typeof updates.confidence === 'number') existing.confidence = updates.confidence;
    if (updates.citations) existing.citations = updates.citations;
    if (updates.properties) existing.properties = { ...existing.properties, ...updates.properties };
    if (typeof updates.weight === 'number') existing.weight = updates.weight;

    existing.updatedAt = new Date().toISOString();

    const revision: EdgeRevision = {
      revisionId: `rev-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      editedBy: editorId,
      timestamp: existing.updatedAt,
      changeDescription: changeDescription || 'Updated edge properties',
      previousState
    };

    existing.revisionHistory.unshift(revision);
    await graphRepository.saveEdge(existing);
    return existing;
  }

  /**
   * Verify a relationship edge (editorial verification mark)
   */
  public async verifyRelationship(edgeId: string, editorId: string): Promise<GraphEdge> {
    const edge = await graphRepository.getEdgeById(edgeId);
    if (!edge) {
      throw new Error(`Relationship edge with ID ${edgeId} not found.`);
    }

    edge.verifiedBy = editorId;
    edge.verifiedAt = new Date().toISOString();
    edge.confidence = 1.0; // Human verification sets confidence to 100%

    const revision: EdgeRevision = {
      revisionId: `rev-verify-${Date.now()}`,
      editedBy: editorId,
      timestamp: edge.verifiedAt,
      changeDescription: 'Verified relationship accuracy',
      previousState: { confidence: edge.confidence }
    };

    edge.revisionHistory.unshift(revision);
    await graphRepository.saveEdge(edge);
    return edge;
  }

  /**
   * Delete a relationship edge
   */
  public async deleteRelationship(edgeId: string): Promise<boolean> {
    return graphRepository.deleteEdge(edgeId);
  }

  /**
   * Get all connected relationships for a specific entity ID
   */
  public async getEntityRelationships(
    entityId: string,
    direction: 'outgoing' | 'incoming' | 'both' = 'both',
    relations?: RelationType[]
  ): Promise<{ outgoing: GraphEdge[]; incoming: GraphEdge[] }> {
    const allEdges = await graphRepository.findEdgesForNode(entityId, direction, relations);

    const outgoing = allEdges.filter((e) => e.sourceId === entityId);
    const incoming = allEdges.filter((e) => e.targetId === entityId);

    return { outgoing, incoming };
  }
}

export const relationshipService = new RelationshipService();
