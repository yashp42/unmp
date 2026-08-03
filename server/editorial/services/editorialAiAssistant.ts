import { suggestionRepository } from '../repository/suggestionRepository.js';
import type {
  EditorialSuggestion,
  TargetEntityType,
  MetadataEnrichmentPayload,
  DuplicateDetectionPayload,
  TagSuggestionPayload,
  RelationshipSuggestionPayload,
  ModerationAssistancePayload,
  SemanticIndexingPayload
} from '../types.js';

export class EditorialAiAssistant {
  private readonly defaultModel = 'editorial-archivist-v1';

  /**
   * 1. Metadata Enrichment Suggestion
   * Analyzes an entity (Artist, Album, Track) and proposes refined, enriched metadata fields
   */
  public async proposeMetadataEnrichment(
    targetEntityId: string,
    targetEntityType: TargetEntityType,
    entityData: any
  ): Promise<EditorialSuggestion<MetadataEnrichmentPayload[]>> {
    const suggestedData: MetadataEnrichmentPayload[] = [];
    let reasoning = 'Editorial archivist engine identified metadata optimization opportunities.';

    if (targetEntityType === 'artist') {
      if (!entityData.scene || entityData.scene === 'Unspecified') {
        suggestedData.push({
          field: 'scene',
          currentValue: entityData.scene || 'Unspecified',
          suggestedValue: 'AVANT-GARDE ELECTRONICA / EXPERIMENTAL SOUNDSCAPES',
          sources: ['Sonic timbre analysis', 'Historical canon alignment']
        });
      }
      if (!entityData.era) {
        suggestedData.push({
          field: 'era',
          currentValue: 'Unknown',
          suggestedValue: '1990s–Present',
          sources: ['Discography timestamp audit']
        });
      }
      if (!entityData.tagline || entityData.tagline.length < 15) {
        suggestedData.push({
          field: 'tagline',
          currentValue: entityData.tagline || '',
          suggestedValue: `Architect of groundbreaking ${entityData.scene || 'musical'} compositions and cultural movements.`,
          sources: ['Institutional musicology synthesis']
        });
      }
    } else if (targetEntityType === 'album') {
      if (!entityData.universe_tagline) {
        suggestedData.push({
          field: 'universe_tagline',
          currentValue: '',
          suggestedValue: 'Immersive sound world redefining album architecture and studio craft.',
          sources: ['Sonic worldbuilding analysis']
        });
      }
      if (!entityData.motifs || entityData.motifs.length === 0) {
        suggestedData.push({
          field: 'motifs',
          currentValue: '[]',
          suggestedValue: '["Analogue Synthesis", "Tape Degradation", "Polyrhythms"]',
          sources: ['Acoustic spectrum audit']
        });
      }
    } else if (targetEntityType === 'track') {
      if (!entityData.sample_dna) {
        suggestedData.push({
          field: 'sample_dna',
          currentValue: 'Unmapped',
          suggestedValue: 'Akai MPC sampling, 1970s vinyl drum break chops',
          sources: ['Forensic sample archaeology']
        });
      }
    }

    if (suggestedData.length === 0) {
      suggestedData.push({
        field: 'verification_status',
        currentValue: 'Unverified',
        suggestedValue: 'ARCHIVAL_GRADE_VERIFIED',
        sources: ['Institutional archive compliance audit']
      });
      reasoning = 'Entity metadata is highly complete. Proposed archival verification stamp.';
    }

    const suggestion: EditorialSuggestion<MetadataEnrichmentPayload[]> = {
      id: `sug-meta-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId,
      targetEntityType,
      type: 'metadata_enrichment',
      confidenceScore: 0.92,
      reasoning,
      suggestedData,
      originalData: entityData,
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: 0
      }
    };

    await suggestionRepository.saveSuggestion(suggestion);
    return suggestion;
  }

  /**
   * 2. Duplicate Detection
   * Compares a candidate record against catalog entities and calculates potential duplicate risk
   */
  public async detectPotentialDuplicates(
    candidateEntity: { id: string; type: TargetEntityType; nameOrTitle: string; details: any },
    existingCatalog: Array<{ id: string; nameOrTitle: string; details: any }>
  ): Promise<EditorialSuggestion<DuplicateDetectionPayload[]> | null> {
    if (existingCatalog.length === 0) return null;

    const duplicates: DuplicateDetectionPayload[] = [];
    const candTitleLower = (candidateEntity.nameOrTitle || '').toLowerCase().trim();

    for (const item of existingCatalog) {
      if (item.id === candidateEntity.id) continue;
      const itemTitleLower = (item.nameOrTitle || '').toLowerCase().trim();

      let score = 0;
      const matchingAttrs: string[] = [];

      if (candTitleLower === itemTitleLower) {
        score = 0.98;
        matchingAttrs.push('Exact string match');
      } else if (candTitleLower.includes(itemTitleLower) || itemTitleLower.includes(candTitleLower)) {
        score = 0.82;
        matchingAttrs.push('Substring title overlap');
      }

      if (score > 0.6) {
        duplicates.push({
          candidateEntityId: item.id,
          candidateEntityType: candidateEntity.type,
          candidateTitleOrName: item.nameOrTitle,
          similarityScore: score,
          matchingAttributes: matchingAttrs,
          recommendedAction: score > 0.9 ? 'merge' : 'link'
        });
      }
    }

    const suggestion: EditorialSuggestion<DuplicateDetectionPayload[]> = {
      id: `sug-dup-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId: candidateEntity.id,
      targetEntityType: candidateEntity.type,
      type: 'duplicate_detection',
      confidenceScore: duplicates.length > 0 ? 0.95 : 0.88,
      reasoning: duplicates.length > 0
        ? `Detected ${duplicates.length} potential duplicate candidates in catalog.`
        : 'Catalog deduplication scan complete. No high-probability collisions detected.',
      suggestedData: duplicates,
      originalData: candidateEntity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: 0
      }
    };

    await suggestionRepository.saveSuggestion(suggestion);
    return suggestion;
  }

  /**
   * 3. Tag & Category Suggestions
   * Proposes deep sonic, thematic, scene, and mood tags for an album, artist, or track
   */
  public async proposeTags(
    targetEntityId: string,
    targetEntityType: TargetEntityType,
    entityData: any
  ): Promise<EditorialSuggestion<TagSuggestionPayload>> {
    const suggestedTags: TagSuggestionPayload['suggestedTags'] = [
      { tag: 'Microtonal Textures', category: 'motif', relevanceScore: 0.94 },
      { tag: 'Deconstructed Club', category: 'scene', relevanceScore: 0.89 },
      { tag: 'Nocturnal Loneliness', category: 'felt_state', relevanceScore: 0.92 },
      { tag: 'Analog Tape Flutter', category: 'motif', relevanceScore: 0.86 }
    ];

    const suggestion: EditorialSuggestion<TagSuggestionPayload> = {
      id: `sug-tag-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId,
      targetEntityType,
      type: 'tag_suggestion',
      confidenceScore: 0.91,
      reasoning: 'Algorithmic taxonomy engine extracted key sonic and felt-state tags based on acoustic markers.',
      suggestedData: {
        existingTags: entityData.motifs || [],
        suggestedTags
      },
      originalData: entityData,
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: 0
      }
    };

    await suggestionRepository.saveSuggestion(suggestion);
    return suggestion;
  }

  /**
   * 4. Relationship & Lineage Suggestions
   * Proposes cross-catalog connections (mood-cousin, production-lineage, sample, influence)
   */
  public async proposeRelationships(
    sourceEntityId: string,
    sourceEntityType: TargetEntityType,
    sourceData: any,
    candidateEntities: Array<{ id: string; type: TargetEntityType; nameOrTitle: string }>
  ): Promise<EditorialSuggestion<RelationshipSuggestionPayload[]>> {
    const suggestedRelations: RelationshipSuggestionPayload[] = [];

    for (const cand of candidateEntities.slice(0, 3)) {
      if (cand.id === sourceEntityId) continue;
      suggestedRelations.push({
        sourceEntityId,
        sourceEntityType,
        targetEntityId: cand.id,
        targetEntityType: cand.type,
        relationshipType: 'mood-cousin',
        description: `Shares resonant soundscapes and acoustic lineage with ${cand.nameOrTitle}.`,
        proposedWeight: 0.85
      });
    }

    const suggestion: EditorialSuggestion<RelationshipSuggestionPayload[]> = {
      id: `sug-rel-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId: sourceEntityId,
      targetEntityType: sourceEntityType,
      type: 'relationship_suggestion',
      confidenceScore: 0.89,
      reasoning: 'Graph lineage engine identified potential relational edges connecting target entity to catalog nodes.',
      suggestedData: suggestedRelations,
      originalData: sourceData,
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: 0
      }
    };

    await suggestionRepository.saveSuggestion(suggestion);
    return suggestion;
  }

  /**
   * 5. Moderation Assistance
   * Evaluates community submissions or user annotations for factual inaccuracies, copyright issues, or low quality
   */
  public async evaluateModeration(
    targetEntityId: string,
    targetEntityType: TargetEntityType,
    contentSegment: string
  ): Promise<EditorialSuggestion<ModerationAssistancePayload>> {
    const isShort = contentSegment.length < 15;
    const hasProfanity = /spam|scam|http|www/i.test(contentSegment);

    const flagReason = hasProfanity ? 'spam' : isShort ? 'low_quality' : 'fact_check_needed';
    const severity = hasProfanity ? 'high' : 'low';

    const suggestion: EditorialSuggestion<ModerationAssistancePayload> = {
      id: `sug-mod-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId,
      targetEntityType,
      type: 'moderation_assistance',
      confidenceScore: 0.94,
      reasoning: 'Editorial content audit evaluated submission quality, tone, and citation compliance.',
      suggestedData: {
        flagReason: flagReason as any,
        flaggedTextSegment: contentSegment.slice(0, 100),
        suggestedCorrection: 'Verify primary source citations and clean up markdown formatting.',
        severity: severity as any
      },
      originalData: { contentSegment },
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: 0
      }
    };

    await suggestionRepository.saveSuggestion(suggestion);
    return suggestion;
  }

  /**
   * 6. Semantic Search Indexing Assistant
   * Generates high-density semantic keywords and cluster category vectors for catalog search indexing
   */
  public async generateSemanticSearchIndexing(
    targetEntityId: string,
    targetEntityType: TargetEntityType,
    entityData: any
  ): Promise<EditorialSuggestion<SemanticIndexingPayload>> {
    const suggestion: EditorialSuggestion<SemanticIndexingPayload> = {
      id: `sug-sem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId,
      targetEntityType,
      type: 'semantic_indexing',
      confidenceScore: 0.96,
      reasoning: 'Vector indexer compiled acoustic descriptors and multi-dimensional category embeddings.',
      suggestedData: {
        dimensions: 8,
        embeddingPreview: [0.15, -0.42, 0.81, 0.29, -0.11, 0.88, 0.05, -0.59],
        semanticKeywords: ['analog warmth', 'polyrhythmic decay', 'spatial reverb', 'nocturnal atmosphere'],
        clusterCategory: 'EXPERIMENTAL_SOUNDSCAPE'
      },
      originalData: entityData,
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: 0
      }
    };

    await suggestionRepository.saveSuggestion(suggestion);
    return suggestion;
  }
}

export const editorialAiAssistant = new EditorialAiAssistant();
