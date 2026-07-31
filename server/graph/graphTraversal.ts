import { graphRepository } from './graphRepository.js';
import type { GraphNode, GraphEdge, GraphNodeType, RelationType } from './graphSchema.js';

export interface SubgraphResult {
  startNodeId: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  depthReached: number;
}

export interface PathHop {
  node: GraphNode;
  viaEdge?: GraphEdge;
}

export interface ShortestPathResult {
  found: boolean;
  length: number;
  path: PathHop[];
}

export class GraphTraversal {
  /**
   * Multi-hop subgraph extraction centered around a start node
   */
  public async traverseSubgraph(
    startNodeId: string,
    maxDepth: number = 2,
    options: {
      allowedRelations?: RelationType[];
      allowedNodeTypes?: GraphNodeType[];
      minConfidence?: number;
      verifiedOnly?: boolean;
    } = {}
  ): Promise<SubgraphResult> {
    const visitedNodeIds = new Set<string>([startNodeId]);
    const collectedEdges = new Map<string, GraphEdge>();
    const collectedNodes = new Map<string, GraphNode>();

    const startNode = await graphRepository.getNodeById(startNodeId);
    if (startNode) {
      collectedNodes.set(startNode.id, startNode);
    }

    let currentFrontier = [startNodeId];
    let currentDepth = 0;

    while (currentFrontier.length > 0 && currentDepth < maxDepth) {
      const nextFrontier: string[] = [];

      for (const nodeId of currentFrontier) {
        const edges = await graphRepository.findEdgesForNode(
          nodeId,
          'both',
          options.allowedRelations
        );

        for (const edge of edges) {
          // Filter checks
          if (typeof options.minConfidence === 'number' && edge.confidence < options.minConfidence) {
            continue;
          }
          if (options.verifiedOnly && !edge.verifiedBy) {
            continue;
          }

          collectedEdges.set(edge.id, edge);

          const neighborId = edge.sourceId === nodeId ? edge.targetId : edge.sourceId;

          if (!visitedNodeIds.has(neighborId)) {
            visitedNodeIds.add(neighborId);
            nextFrontier.push(neighborId);

            const neighborNode = await graphRepository.getNodeById(neighborId);
            if (neighborNode) {
              if (!options.allowedNodeTypes || options.allowedNodeTypes.includes(neighborNode.type)) {
                collectedNodes.set(neighborNode.id, neighborNode);
              }
            }
          }
        }
      }

      currentFrontier = nextFrontier;
      currentDepth++;
    }

    return {
      startNodeId,
      nodes: Array.from(collectedNodes.values()),
      edges: Array.from(collectedEdges.values()),
      depthReached: currentDepth
    };
  }

  /**
   * BFS Shortest Path finder between two entities in the knowledge graph
   */
  public async findShortestPath(
    startNodeId: string,
    targetNodeId: string,
    maxDepth: number = 5
  ): Promise<ShortestPathResult> {
    if (startNodeId === targetNodeId) {
      const node = await graphRepository.getNodeById(startNodeId);
      return {
        found: true,
        length: 0,
        path: node ? [{ node }] : []
      };
    }

    const queue: Array<{ nodeId: string; path: Array<{ nodeId: string; edgeId?: string }> }> = [
      { nodeId: startNodeId, path: [{ nodeId: startNodeId }] }
    ];
    const visited = new Set<string>([startNodeId]);

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current.path.length > maxDepth + 1) continue;

      const edges = await graphRepository.findEdgesForNode(current.nodeId, 'both');

      for (const edge of edges) {
        const neighborId = edge.sourceId === current.nodeId ? edge.targetId : edge.sourceId;

        if (neighborId === targetNodeId) {
          // Target found! Reconstruct full path
          const fullPathNodesAndEdges: PathHop[] = [];
          const rawPath = [...current.path, { nodeId: targetNodeId, edgeId: edge.id }];

          for (let i = 0; i < rawPath.length; i++) {
            const item = rawPath[i];
            const node = await graphRepository.getNodeById(item.nodeId);
            const viaEdge = item.edgeId ? await graphRepository.getEdgeById(item.edgeId) : undefined;

            if (node) {
              fullPathNodesAndEdges.push({ node, viaEdge });
            }
          }

          return {
            found: true,
            length: rawPath.length - 1,
            path: fullPathNodesAndEdges
          };
        }

        if (!visited.has(neighborId)) {
          visited.add(neighborId);
          queue.push({
            nodeId: neighborId,
            path: [...current.path, { nodeId: neighborId, edgeId: edge.id }]
          });
        }
      }
    }

    return { found: false, length: -1, path: [] };
  }

  /**
   * Trace upstream and downstream sample lineage for a track
   */
  public async traceSampleChain(trackId: string): Promise<{
    sampledBy: GraphEdge[];
    samplesFrom: GraphEdge[];
  }> {
    const edges = await graphRepository.findEdgesForNode(trackId, 'both', ['samples', 'sampled_in']);
    const samplesFrom = edges.filter((e) => e.sourceId === trackId && e.relation === 'samples');
    const sampledBy = edges.filter(
      (e) => (e.targetId === trackId && e.relation === 'samples') || (e.sourceId === trackId && e.relation === 'sampled_in')
    );

    return { samplesFrom, sampledBy };
  }

  /**
   * Trace influence tree for an artist
   */
  public async traceInfluenceTree(artistId: string): Promise<{
    influencedBy: GraphEdge[];
    influencedOthers: GraphEdge[];
  }> {
    const edges = await graphRepository.findEdgesForNode(artistId, 'both', ['influenced', 'inspired_by']);
    const influencedBy = edges.filter(
      (e) => (e.targetId === artistId && e.relation === 'influenced') || (e.sourceId === artistId && e.relation === 'inspired_by')
    );
    const influencedOthers = edges.filter(
      (e) => (e.sourceId === artistId && e.relation === 'influenced') || (e.targetId === artistId && e.relation === 'inspired_by')
    );

    return { influencedBy, influencedOthers };
  }
}

export const graphTraversal = new GraphTraversal();
