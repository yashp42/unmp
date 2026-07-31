import { graphRepository } from './graphRepository.js';
import type { Citation, GraphEdge } from './graphSchema.js';

export interface AddCitationInput {
  sourceUrl?: string;
  sourceTitle: string;
  author?: string;
  publication?: string;
  quote?: string;
}

export class CitationService {
  /**
   * Add a citation reference to an existing graph relationship edge
   */
  public async addCitationToEdge(
    edgeId: string,
    input: AddCitationInput,
    editorId: string
  ): Promise<GraphEdge> {
    const edge = await graphRepository.getEdgeById(edgeId);
    if (!edge) {
      throw new Error(`Relationship edge with ID ${edgeId} not found.`);
    }

    const citation: Citation = {
      id: `cit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      sourceUrl: input.sourceUrl,
      sourceTitle: input.sourceTitle,
      author: input.author,
      publication: input.publication,
      quote: input.quote,
      verified: false
    };

    if (!edge.citations) {
      edge.citations = [];
    }
    edge.citations.push(citation);
    edge.updatedAt = new Date().toISOString();

    edge.revisionHistory.unshift({
      revisionId: `rev-cit-add-${Date.now()}`,
      editedBy: editorId,
      timestamp: edge.updatedAt,
      changeDescription: `Added citation source: "${input.sourceTitle}"`,
      previousState: {}
    });

    await graphRepository.saveEdge(edge);
    return edge;
  }

  /**
   * Verify an individual citation on a relationship edge
   */
  public async verifyCitation(
    edgeId: string,
    citationId: string,
    editorId: string
  ): Promise<GraphEdge> {
    const edge = await graphRepository.getEdgeById(edgeId);
    if (!edge) {
      throw new Error(`Relationship edge with ID ${edgeId} not found.`);
    }

    const citation = edge.citations?.find((c) => c.id === citationId);
    if (!citation) {
      throw new Error(`Citation ${citationId} not found on edge ${edgeId}.`);
    }

    citation.verified = true;
    citation.verifiedBy = editorId;
    citation.verifiedAt = new Date().toISOString();
    edge.updatedAt = new Date().toISOString();

    // Check if all citations are verified -> bump edge confidence
    const allVerified = edge.citations.every((c) => c.verified);
    if (allVerified) {
      edge.verifiedBy = editorId;
      edge.verifiedAt = citation.verifiedAt;
      edge.confidence = 1.0;
    }

    edge.revisionHistory.unshift({
      revisionId: `rev-cit-verify-${Date.now()}`,
      editedBy: editorId,
      timestamp: edge.updatedAt,
      changeDescription: `Verified citation "${citation.sourceTitle}"`,
      previousState: {}
    });

    await graphRepository.saveEdge(edge);
    return edge;
  }

  /**
   * Remove a citation from a relationship edge
   */
  public async removeCitationFromEdge(
    edgeId: string,
    citationId: string,
    editorId: string
  ): Promise<GraphEdge> {
    const edge = await graphRepository.getEdgeById(edgeId);
    if (!edge) {
      throw new Error(`Relationship edge with ID ${edgeId} not found.`);
    }

    const initialLength = edge.citations?.length || 0;
    edge.citations = (edge.citations || []).filter((c) => c.id !== citationId);

    if (edge.citations.length === initialLength) {
      throw new Error(`Citation ${citationId} not found on edge ${edgeId}.`);
    }

    edge.updatedAt = new Date().toISOString();
    edge.revisionHistory.unshift({
      revisionId: `rev-cit-del-${Date.now()}`,
      editedBy: editorId,
      timestamp: edge.updatedAt,
      changeDescription: `Removed citation ID ${citationId}`,
      previousState: {}
    });

    await graphRepository.saveEdge(edge);
    return edge;
  }

  /**
   * Search all citations across graph edges
   */
  public async searchCitations(queryStr?: string, verifiedOnly?: boolean): Promise<Citation[]> {
    const edges = await graphRepository.listEdges();
    let allCitations: Citation[] = [];

    for (const edge of edges) {
      if (edge.citations) {
        allCitations.push(...edge.citations);
      }
    }

    if (verifiedOnly) {
      allCitations = allCitations.filter((c) => c.verified);
    }

    if (queryStr && queryStr.trim().length > 0) {
      const q = queryStr.toLowerCase();
      allCitations = allCitations.filter(
        (c) =>
          c.sourceTitle.toLowerCase().includes(q) ||
          c.publication?.toLowerCase().includes(q) ||
          c.author?.toLowerCase().includes(q) ||
          c.quote?.toLowerCase().includes(q)
      );
    }

    return allCitations;
  }
}

export const citationService = new CitationService();
