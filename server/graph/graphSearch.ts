import { graphRepository } from './graphRepository.js';
import type { GraphNode, GraphEdge, GraphNodeType, RelationType } from './graphSchema.js';

export interface GraphSearchResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  totalNodesMatched: number;
  totalEdgesMatched: number;
}

export interface GraphStats {
  totalNodes: number;
  totalEdges: number;
  nodesByType: Record<string, number>;
  edgesByRelation: Record<string, number>;
  verifiedEdgesCount: number;
  unverifiedEdgesCount: number;
  avgConfidence: number;
}

export class GraphSearch {
  /**
   * Search nodes by label, subtitle, or property fields
   */
  public async searchNodes(
    queryStr: string,
    types?: GraphNodeType[],
    limit: number = 20
  ): Promise<GraphNode[]> {
    const allNodes = await graphRepository.listNodes();
    const q = queryStr.toLowerCase().trim();

    let matched = allNodes.filter((node) => {
      if (types && types.length > 0 && !types.includes(node.type)) {
        return false;
      }
      if (!q) return true;

      const labelMatch = node.label.toLowerCase().includes(q);
      const subtitleMatch = node.subtitle?.toLowerCase().includes(q) || false;
      const propMatch = JSON.stringify(node.properties || {}).toLowerCase().includes(q);

      return labelMatch || subtitleMatch || propMatch;
    });

    return matched.slice(0, limit);
  }

  /**
   * Search edges by relation type, citation text, or node identifiers
   */
  public async searchEdges(
    queryStr?: string,
    relations?: RelationType[],
    verifiedOnly?: boolean,
    limit: number = 50
  ): Promise<GraphEdge[]> {
    let edges = await graphRepository.listEdges({
      relations,
      verifiedOnly,
      limit: 1000
    });

    if (queryStr && queryStr.trim().length > 0) {
      const q = queryStr.toLowerCase().trim();
      edges = edges.filter((e) => {
        const relMatch = e.relation.toLowerCase().includes(q);
        const citMatch = e.citations.some(
          (c) =>
            c.sourceTitle.toLowerCase().includes(q) ||
            c.publication?.toLowerCase().includes(q) ||
            c.quote?.toLowerCase().includes(q)
        );
        const propMatch = JSON.stringify(e.properties || {}).toLowerCase().includes(q);
        const sourceMatch = e.sourceId.toLowerCase().includes(q);
        const targetMatch = e.targetId.toLowerCase().includes(q);

        return relMatch || citMatch || propMatch || sourceMatch || targetMatch;
      });
    }

    return edges.slice(0, limit);
  }

  /**
   * Unified search across nodes and edges
   */
  public async searchGraph(
    queryStr: string,
    options: {
      nodeTypes?: GraphNodeType[];
      relations?: RelationType[];
      verifiedOnly?: boolean;
      limit?: number;
    } = {}
  ): Promise<GraphSearchResult> {
    const limit = options.limit || 20;

    const [nodes, edges] = await Promise.all([
      this.searchNodes(queryStr, options.nodeTypes, limit),
      this.searchEdges(queryStr, options.relations, options.verifiedOnly, limit)
    ]);

    return {
      nodes,
      edges,
      totalNodesMatched: nodes.length,
      totalEdgesMatched: edges.length
    };
  }

  /**
   * Calculate graph-wide health, node density, and editorial verification metrics
   */
  public async getGraphStats(): Promise<GraphStats> {
    const nodes = await graphRepository.listNodes();
    const edges = await graphRepository.listEdges({ limit: 10000 });

    const nodesByType: Record<string, number> = {};
    for (const node of nodes) {
      nodesByType[node.type] = (nodesByType[node.type] || 0) + 1;
    }

    const edgesByRelation: Record<string, number> = {};
    let verifiedCount = 0;
    let totalConfidence = 0;

    for (const edge of edges) {
      edgesByRelation[edge.relation] = (edgesByRelation[edge.relation] || 0) + 1;
      if (edge.verifiedBy) {
        verifiedCount++;
      }
      totalConfidence += edge.confidence || 0;
    }

    const totalEdges = edges.length;
    const avgConfidence = totalEdges > 0 ? parseFloat((totalConfidence / totalEdges).toFixed(3)) : 0;

    return {
      totalNodes: nodes.length,
      totalEdges,
      nodesByType,
      edgesByRelation,
      verifiedEdgesCount: verifiedCount,
      unverifiedEdgesCount: totalEdges - verifiedCount,
      avgConfidence
    };
  }
}

export const graphSearch = new GraphSearch();
