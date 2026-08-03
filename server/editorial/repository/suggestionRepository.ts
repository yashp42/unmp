import { doc, getDoc, setDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { getDb, handleFirestoreError, OperationType } from '../../firestoreService.js';
import { db as memoryDb, saveDb } from '../../db.js';
import type { EditorialSuggestion, SuggestionStatus, SuggestionType, TargetEntityType } from '../types.js';

// Extend memory DB dynamically if needed
if (!(memoryDb as any).editorial_suggestions) {
  (memoryDb as any).editorial_suggestions = [];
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

export class SuggestionRepository {
  private get suggestionsMemory(): EditorialSuggestion[] {
    if (!(memoryDb as any).editorial_suggestions) {
      (memoryDb as any).editorial_suggestions = [];
    }
    return (memoryDb as any).editorial_suggestions;
  }

  /**
   * Save a new editorial suggestion
   */
  public async saveSuggestion(suggestion: EditorialSuggestion): Promise<void> {
    const list = this.suggestionsMemory;
    const existingIndex = list.findIndex((s) => s.id === suggestion.id);
    if (existingIndex >= 0) {
      list[existingIndex] = { ...list[existingIndex], ...suggestion };
    } else {
      list.push(suggestion);
    }
    saveDb();

    const fDb = getDb();
    if (!fDb) return;

    try {
      const docRef = doc(fDb, 'editorial_suggestions', suggestion.id);
      await setDoc(docRef, sanitizeForFirestore(suggestion), { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `editorial_suggestions/${suggestion.id}`);
    }
  }

  /**
   * Get a suggestion by ID
   */
  public async getSuggestionById(id: string): Promise<EditorialSuggestion | null> {
    const memoryMatch = this.suggestionsMemory.find((s) => s.id === id);
    if (memoryMatch) return memoryMatch;

    const fDb = getDb();
    if (!fDb) return null;

    try {
      const docRef = doc(fDb, 'editorial_suggestions', id);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as EditorialSuggestion;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `editorial_suggestions/${id}`);
    }

    return null;
  }

  /**
   * Query suggestions by status, type, or target entity
   */
  public async listSuggestions(options: {
    status?: SuggestionStatus;
    type?: SuggestionType;
    targetEntityType?: TargetEntityType;
    targetEntityId?: string;
    limit?: number;
  } = {}): Promise<EditorialSuggestion[]> {
    let results = [...this.suggestionsMemory];

    if (options.status) {
      results = results.filter((s) => s.status === options.status);
    }
    if (options.type) {
      results = results.filter((s) => s.type === options.type);
    }
    if (options.targetEntityType) {
      results = results.filter((s) => s.targetEntityType === options.targetEntityType);
    }
    if (options.targetEntityId) {
      results = results.filter((s) => s.targetEntityId === options.targetEntityId);
    }

    results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (options.limit && options.limit > 0) {
      results = results.slice(0, options.limit);
    }

    // Optionally combine with Firestore
    const fDb = getDb();
    if (fDb && results.length === 0) {
      try {
        const colRef = collection(fDb, 'editorial_suggestions');
        let q = query(colRef);
        if (options.status) {
          q = query(q, where('status', '==', options.status));
        }
        if (options.type) {
          q = query(q, where('type', '==', options.type));
        }
        const snap = await getDocs(q);
        const docs = snap.docs.map((d) => d.data() as EditorialSuggestion);
        return docs;
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'editorial_suggestions');
      }
    }

    return results;
  }

  /**
   * Update suggestion status (approve, reject, apply) with editorial audit details
   */
  public async updateSuggestionStatus(
    id: string,
    status: SuggestionStatus,
    reviewedBy: string,
    reviewNotes?: string
  ): Promise<EditorialSuggestion | null> {
    const suggestion = await this.getSuggestionById(id);
    if (!suggestion) return null;

    suggestion.status = status;
    suggestion.reviewedBy = reviewedBy;
    suggestion.reviewedAt = new Date().toISOString();
    if (reviewNotes) {
      suggestion.reviewNotes = reviewNotes;
    }

    await this.saveSuggestion(suggestion);
    return suggestion;
  }
}

export const suggestionRepository = new SuggestionRepository();
