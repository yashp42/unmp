import { doc, getDoc, setDoc, collection, query, where, getDocs, deleteDoc } from 'firebase/firestore';
import { getDb, handleFirestoreError, OperationType } from '../firestoreService.js';
import { db as memoryDb, saveDb } from '../db.js';
import type {
  GraphNode,
  GraphEdge,
  GraphNodeType,
  RelationType,
  GraphFilterQuery,
  EdgeRevision
} from './graphSchema.js';

// Initialize memory DB containers for graph storage if absent
if (!(memoryDb as any).graph_nodes) {
  (memoryDb as any).graph_nodes = [];
}
if (!(memoryDb as any).graph_edges) {
  (memoryDb as any).graph_edges = [];
}

function sanitizeForFirestore(obj: any): any {
  if (obj === null || obj === undefined) return null;
  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore);
  }
  if (typeof obj === 'object') {
    const clean: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      if (obj[key] !== undefined) {
        clean[key] = sanitizeForFirestore(obj[key]);
      }
    }
    return clean;
  }
  return obj;
}

export class GraphRepository {
  private get nodesMemory(): GraphNode[] {
    if (!(memoryDb as any).graph_nodes) {
      (memoryDb as any).graph_nodes = [];
    }
    return (memoryDb as any).graph_nodes;
  }

  private get edgesMemory(): GraphEdge[] {
    if (!(memoryDb as any).graph_edges) {
      (memoryDb as any).graph_edges = [];
    }
    return (memoryDb as any).graph_edges;
  }

  // --- NODE OPERATIONS ---

  /**
   * Save or update a graph node entity
   */
  public async saveNode(node: GraphNode): Promise<void> {
    const list = this.nodesMemory;
    const existingIdx = list.findIndex((n) => n.id === node.id);
    if (existingIdx >= 0) {
      list[existingIdx] = { ...list[existingIdx], ...node, updatedAt: new Date().toISOString() };
    } else {
      list.push(node);
    }
    saveDb();

    const fDb = getDb();
    if (!fDb) return;

    try {
      const docRef = doc(fDb, 'graph_nodes', node.id);
      await setDoc(docRef, sanitizeForFirestore(node), { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `graph_nodes/${node.id}`);
    }
  }

  /**
   * Get node by ID
   */
  public async getNodeById(id: string): Promise<GraphNode | null> {
    const match = this.nodesMemory.find((n) => n.id === id);
    if (match) return match;

    const fDb = getDb();
    if (!fDb) return null;

    try {
      const docRef = doc(fDb, 'graph_nodes', id);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as GraphNode;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `graph_nodes/${id}`);
    }

    return null;
  }

  /**
   * List nodes filtered by type
   */
  public async listNodes(type?: GraphNodeType): Promise<GraphNode[]> {
    let results = [...this.nodesMemory];
    if (type) {
      results = results.filter((n) => n.type === type);
    }

    const fDb = getDb();
    if (fDb && results.length === 0) {
      try {
        const colRef = collection(fDb, 'graph_nodes');
        let q = query(colRef);
        if (type) {
          q = query(q, where('type', '==', type));
        }
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as GraphNode);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'graph_nodes');
      }
    }

    return results;
  }

  // --- EDGE OPERATIONS ---

  /**
   * Save or update an explicit graph relationship edge
   */
  public async saveEdge(edge: GraphEdge): Promise<void> {
    const list = this.edgesMemory;
    const existingIdx = list.findIndex((e) => e.id === edge.id);
    if (existingIdx >= 0) {
      list[existingIdx] = { ...list[existingIdx], ...edge, updatedAt: new Date().toISOString() };
    } else {
      list.push(edge);
    }
    saveDb();

    const fDb = getDb();
    if (!fDb) return;

    try {
      const docRef = doc(fDb, 'graph_edges', edge.id);
      await setDoc(docRef, sanitizeForFirestore(edge), { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `graph_edges/${edge.id}`);
    }
  }

  /**
   * Get edge by ID
   */
  public async getEdgeById(id: string): Promise<GraphEdge | null> {
    const match = this.edgesMemory.find((e) => e.id === id);
    if (match) return match;

    const fDb = getDb();
    if (!fDb) return null;

    try {
      const docRef = doc(fDb, 'graph_edges', id);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as GraphEdge;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `graph_edges/${id}`);
    }

    return null;
  }

  /**
   * Find edges connected to a target node with direction and relation filters
   */
  public async findEdgesForNode(
    nodeId: string,
    direction: 'outgoing' | 'incoming' | 'both' = 'both',
    relations?: RelationType[]
  ): Promise<GraphEdge[]> {
    let edges = [...this.edgesMemory];

    if (direction === 'outgoing') {
      edges = edges.filter((e) => e.sourceId === nodeId);
    } else if (direction === 'incoming') {
      edges = edges.filter((e) => e.targetId === nodeId);
    } else {
      edges = edges.filter((e) => e.sourceId === nodeId || e.targetId === nodeId);
    }

    if (relations && relations.length > 0) {
      edges = edges.filter((e) => relations.includes(e.relation));
    }

    return edges;
  }

  /**
   * List all graph edges with flexible filtering options
   */
  public async listEdges(filters: GraphFilterQuery = {}): Promise<GraphEdge[]> {
    let results = [...this.edgesMemory];

    if (filters.relations && filters.relations.length > 0) {
      results = results.filter((e) => filters.relations!.includes(e.relation));
    }

    if (typeof filters.minConfidence === 'number') {
      results = results.filter((e) => e.confidence >= filters.minConfidence!);
    }

    if (filters.verifiedOnly) {
      results = results.filter((e) => Boolean(e.verifiedBy));
    }

    results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (filters.limit && filters.limit > 0) {
      results = results.slice(0, filters.limit);
    }

    return results;
  }

  /**
   * Delete an edge by ID
   */
  public async deleteEdge(id: string): Promise<boolean> {
    const list = this.edgesMemory;
    const idx = list.findIndex((e) => e.id === id);
    if (idx >= 0) {
      list.splice(idx, 1);
      saveDb();
    }

    const fDb = getDb();
    if (fDb) {
      try {
        const docRef = doc(fDb, 'graph_edges', id);
        await deleteDoc(docRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `graph_edges/${id}`);
      }
    }

    return true;
  }

  /**
   * Add a revision record to an edge's audit trail
   */
  public async addRevisionToEdge(edgeId: string, revision: EdgeRevision): Promise<GraphEdge | null> {
    const edge = await this.getEdgeById(edgeId);
    if (!edge) return null;

    if (!edge.revisionHistory) {
      edge.revisionHistory = [];
    }
    edge.revisionHistory.unshift(revision);
    edge.updatedAt = new Date().toISOString();

    await this.saveEdge(edge);
    return edge;
  }
}

export const graphRepository = new GraphRepository();
