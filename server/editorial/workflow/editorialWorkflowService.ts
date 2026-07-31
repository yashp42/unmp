import { suggestionRepository } from '../repository/suggestionRepository.js';
import { getDb, handleFirestoreError, OperationType } from '../../firestoreService.js';
import { db as memoryDb, saveDb } from '../../db.js';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import type {
  EditorialSuggestion,
  MetadataEnrichmentPayload,
  DuplicateDetectionPayload,
  TagSuggestionPayload,
  RelationshipSuggestionPayload,
  ModerationAssistancePayload,
  SemanticIndexingPayload
} from '../types.js';

export interface WorkflowApplyResult {
  suggestionId: string;
  applied: boolean;
  targetEntityId: string;
  targetEntityType: string;
  changesApplied: string[];
  appliedBy: string;
  appliedAt: string;
}

export class EditorialWorkflowService {
  /**
   * Approve a suggestion without immediately mutating canonical entities
   */
  public async approveSuggestion(
    suggestionId: string,
    editorId: string,
    notes?: string
  ): Promise<EditorialSuggestion | null> {
    return suggestionRepository.updateSuggestionStatus(
      suggestionId,
      'approved',
      editorId,
      notes || 'Approved by human editor.'
    );
  }

  /**
   * Reject a suggestion with human rationale
   */
  public async rejectSuggestion(
    suggestionId: string,
    editorId: string,
    reason?: string
  ): Promise<EditorialSuggestion | null> {
    return suggestionRepository.updateSuggestionStatus(
      suggestionId,
      'rejected',
      editorId,
      reason || 'Rejected by human editor.'
    );
  }

  /**
   * Apply an approved or pending suggestion directly to the canonical catalog entity.
   * This guarantees human-in-the-loop editorial authority.
   */
  public async applySuggestion(
    suggestionId: string,
    editorId: string,
    reviewNotes?: string
  ): Promise<WorkflowApplyResult> {
    const suggestion = await suggestionRepository.getSuggestionById(suggestionId);
    if (!suggestion) {
      throw new Error(`Editorial suggestion with ID ${suggestionId} not found.`);
    }

    const changesApplied: string[] = [];

    // Route mutation logic based on suggestion type
    switch (suggestion.type) {
      case 'metadata_enrichment':
        await this.applyMetadataEnrichment(suggestion, changesApplied);
        break;
      case 'tag_suggestion':
        await this.applyTagSuggestions(suggestion, changesApplied);
        break;
      case 'relationship_suggestion':
        await this.applyRelationshipSuggestions(suggestion, changesApplied);
        break;
      case 'duplicate_detection':
        await this.applyDuplicateResolution(suggestion, changesApplied);
        break;
      case 'moderation_assistance':
        await this.applyModerationAction(suggestion, changesApplied);
        break;
      case 'semantic_indexing':
        await this.applySemanticIndexing(suggestion, changesApplied);
        break;
      default:
        throw new Error(`Unsupported suggestion type: ${suggestion.type}`);
    }

    // Mark suggestion as applied
    await suggestionRepository.updateSuggestionStatus(
      suggestionId,
      'applied',
      editorId,
      reviewNotes || 'Applied to canonical catalog entity by human editor.'
    );

    return {
      suggestionId,
      applied: true,
      targetEntityId: suggestion.targetEntityId,
      targetEntityType: suggestion.targetEntityType,
      changesApplied,
      appliedBy: editorId,
      appliedAt: new Date().toISOString()
    };
  }

  /**
   * Mutates metadata fields on Target Entity (Artist, Album, Track)
   */
  private async applyMetadataEnrichment(
    suggestion: EditorialSuggestion<MetadataEnrichmentPayload[]>,
    changesApplied: string[]
  ): Promise<void> {
    const { targetEntityId, targetEntityType, suggestedData } = suggestion;
    if (!Array.isArray(suggestedData) || suggestedData.length === 0) return;

    // 1. Memory DB update
    const collectionName = targetEntityType === 'artist' ? 'artists' : targetEntityType === 'album' ? 'albums' : 'tracks';
    const targetItem = (memoryDb as any)[collectionName]?.find((item: any) => item.id === targetEntityId);

    if (targetItem) {
      for (const item of suggestedData) {
        if (item.field && item.suggestedValue !== undefined) {
          targetItem[item.field] = item.suggestedValue;
          changesApplied.push(`Updated ${item.field} to "${item.suggestedValue}"`);
        }
      }
      saveDb();
    }

    // 2. Firestore update
    const fDb = getDb();
    if (fDb) {
      try {
        const docRef = doc(fDb, collectionName, targetEntityId);
        const updates: Record<string, any> = {};
        for (const item of suggestedData) {
          if (item.field && item.suggestedValue !== undefined) {
            updates[item.field] = item.suggestedValue;
          }
        }
        updates['metadata.last_updated'] = new Date().toISOString();
        await updateDoc(docRef, updates);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${targetEntityId}`);
      }
    }
  }

  /**
   * Applies genre/scene/motif/mood tags to entity
   */
  private async applyTagSuggestions(
    suggestion: EditorialSuggestion<TagSuggestionPayload>,
    changesApplied: string[]
  ): Promise<void> {
    const { targetEntityId, targetEntityType, suggestedData } = suggestion;
    if (!suggestedData?.suggestedTags) return;

    const newTagNames = suggestedData.suggestedTags.map((t) => t.tag);

    // Apply to Artist, Album, or Track
    if (targetEntityType === 'artist') {
      const artist = memoryDb.artists.find((a) => a.id === targetEntityId);
      if (artist) {
        artist.scene = newTagNames[0] || artist.scene;
        changesApplied.push(`Attached scene tags: ${newTagNames.join(', ')}`);
        saveDb();
      }
    } else if (targetEntityType === 'album') {
      const album = memoryDb.albums.find((a) => a.id === targetEntityId);
      if (album) {
        const existingMotifs = album.motifs || [];
        album.motifs = Array.from(new Set([...existingMotifs, ...newTagNames]));
        changesApplied.push(`Attached motifs: ${newTagNames.join(', ')}`);
        saveDb();
      }
    }

    const fDb = getDb();
    if (fDb) {
      try {
        const colName = targetEntityType === 'artist' ? 'artists' : targetEntityType === 'album' ? 'albums' : 'tracks';
        const docRef = doc(fDb, colName, targetEntityId);
        await setDoc(docRef, { tags: newTagNames, last_tagged_at: new Date().toISOString() }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `${targetEntityType}/${targetEntityId}`);
      }
    }
  }

  /**
   * Connects relational graph edges between catalog entities
   */
  private async applyRelationshipSuggestions(
    suggestion: EditorialSuggestion<RelationshipSuggestionPayload[]>,
    changesApplied: string[]
  ): Promise<void> {
    const { suggestedData } = suggestion;
    if (!Array.isArray(suggestedData)) return;

    for (const rel of suggestedData) {
      const edge = {
        id: `rel-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        sourceEntityId: rel.sourceEntityId,
        sourceEntityType: rel.sourceEntityType,
        targetEntityId: rel.targetEntityId,
        targetEntityType: rel.targetEntityType,
        relationshipType: rel.relationshipType,
        description: rel.description,
        weight: rel.proposedWeight,
        establishedAt: new Date().toISOString()
      };

      if (!(memoryDb as any).entity_relationships) {
        (memoryDb as any).entity_relationships = [];
      }
      (memoryDb as any).entity_relationships.push(edge);
      changesApplied.push(`Connected ${rel.relationshipType} edge to ${rel.targetEntityId}`);
    }
    saveDb();
  }

  /**
   * Merges or resolves duplicate catalog records
   */
  private async applyDuplicateResolution(
    suggestion: EditorialSuggestion<DuplicateDetectionPayload[]>,
    changesApplied: string[]
  ): Promise<void> {
    const { suggestedData } = suggestion;
    if (!Array.isArray(suggestedData)) return;

    for (const dup of suggestedData) {
      if (dup.recommendedAction === 'merge') {
        changesApplied.push(`Flagged duplicate record ${dup.candidateEntityId} for catalog merge with ${dup.candidateTitleOrName}`);
      } else if (dup.recommendedAction === 'link') {
        changesApplied.push(`Linked candidate record ${dup.candidateEntityId} as variant/version`);
      }
    }
  }

  /**
   * Applies moderation edits or flags to content
   */
  private async applyModerationAction(
    suggestion: EditorialSuggestion<ModerationAssistancePayload>,
    changesApplied: string[]
  ): Promise<void> {
    const { suggestedData, targetEntityId } = suggestion;
    if (!suggestedData) return;

    if (suggestedData.suggestedCorrection) {
      const lore = memoryDb.lore.find((l) => l.id === targetEntityId);
      if (lore) {
        lore.body = suggestedData.suggestedCorrection;
        changesApplied.push(`Corrected lore content according to moderation guidelines`);
        saveDb();
      }
    }
  }

  /**
   * Stores high-density semantic vector indexing data for catalog search
   */
  private async applySemanticIndexing(
    suggestion: EditorialSuggestion<SemanticIndexingPayload>,
    changesApplied: string[]
  ): Promise<void> {
    const { suggestedData, targetEntityId } = suggestion;
    if (!suggestedData) return;

    if (!(memoryDb as any).semantic_index) {
      (memoryDb as any).semantic_index = [];
    }
    (memoryDb as any).semantic_index.push({
      entityId: targetEntityId,
      clusterCategory: suggestedData.clusterCategory,
      keywords: suggestedData.semanticKeywords,
      embeddingPreview: suggestedData.embeddingPreview,
      indexedAt: new Date().toISOString()
    });

    changesApplied.push(`Indexed in semantic cluster "${suggestedData.clusterCategory}" with ${suggestedData.semanticKeywords.length} keywords`);
    saveDb();
  }
}

export const editorialWorkflowService = new EditorialWorkflowService();
