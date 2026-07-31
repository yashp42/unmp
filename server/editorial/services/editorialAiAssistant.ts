import { GoogleGenAI, Type } from '@google/genai';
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

let aiInstance: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (!aiInstance && process.env.GEMINI_API_KEY) {
    aiInstance = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return aiInstance;
}

export class EditorialAiAssistant {
  private readonly defaultModel = 'gemini-2.5-flash';

  /**
   * Helper to generate structured JSON using Gemini API
   */
  private async generateStructuredOutput<T>(
    prompt: string,
    responseSchema?: any
  ): Promise<{ data: T | null; reasoning: string; confidence: number; tokensUsed: number }> {
    const ai = getAiClient();
    if (!ai) {
      throw new Error('GEMINI_API_KEY environment variable is missing or not configured');
    }

    const config: any = {
      responseMimeType: 'application/json',
      temperature: 0.2
    };

    if (responseSchema) {
      config.responseSchema = responseSchema;
    }

    const response = await ai.models.generateContent({
      model: this.defaultModel,
      contents: prompt,
      config
    });

    const text = response.text || '{}';
    let parsed: any = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = {};
    }

    return {
      data: parsed.suggestionPayload || parsed,
      reasoning: parsed.reasoning || 'AI assistant identified potential metadata optimization.',
      confidence: typeof parsed.confidenceScore === 'number' ? Math.min(1, Math.max(0, parsed.confidenceScore)) : 0.85,
      tokensUsed: response.usageMetadata?.totalTokenCount || 0
    };
  }

  /**
   * 1. Metadata Enrichment Suggestion
   * Analyzes an entity (Artist, Album, Track) and proposes refined, enriched metadata fields
   */
  public async proposeMetadataEnrichment(
    targetEntityId: string,
    targetEntityType: TargetEntityType,
    entityData: any
  ): Promise<EditorialSuggestion<MetadataEnrichmentPayload[]>> {
    const prompt = `
You are an internal music catalog editorial assistant for Unmapped.
Review the following catalog ${targetEntityType} record and propose structured metadata enrichment suggestions.
Do not auto-publish. Provide structured suggestions for internal human editors to review.

Current Entity Record:
${JSON.stringify(entityData, null, 2)}

Respond strictly in JSON format matching this structure:
{
  "reasoning": "Internal rationale explaining why these fields are enriched based on musical context.",
  "confidenceScore": 0.88,
  "suggestionPayload": [
    {
      "field": "scene",
      "currentValue": "Indie",
      "suggestedValue": "MODERN HYPERPOP / EXPERIMENTAL ELECTRONICA",
      "sources": ["Sonic timbre analysis", "Subgenre cross-reference"]
    }
  ]
}
`;

    const result = await this.generateStructuredOutput<MetadataEnrichmentPayload[]>(prompt);

    const suggestion: EditorialSuggestion<MetadataEnrichmentPayload[]> = {
      id: `sug-meta-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId,
      targetEntityType,
      type: 'metadata_enrichment',
      confidenceScore: result.confidence,
      reasoning: result.reasoning,
      suggestedData: Array.isArray(result.data) ? result.data : [],
      originalData: entityData,
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: result.tokensUsed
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

    const prompt = `
You are an internal catalog deduplication assistant for Unmapped.
Compare the incoming ${candidateEntity.type} against existing catalog items to identify potential duplicate entries.

Candidate:
- ID: ${candidateEntity.id}
- Title/Name: ${candidateEntity.nameOrTitle}
- Details: ${JSON.stringify(candidateEntity.details)}

Catalog Items:
${JSON.stringify(existingCatalog.slice(0, 15), null, 2)}

Respond strictly in JSON format matching this structure:
{
  "reasoning": "Detailed breakdown of textual, metadata, or identifier overlap.",
  "confidenceScore": 0.92,
  "suggestionPayload": [
    {
      "candidateEntityId": "existing-id-123",
      "candidateEntityType": "${candidateEntity.type}",
      "candidateTitleOrName": "Matched Name",
      "similarityScore": 0.95,
      "matchingAttributes": ["Name phonetics", "Release year match", "Artist alignment"],
      "recommendedAction": "merge"
    }
  ]
}
`;

    const result = await this.generateStructuredOutput<DuplicateDetectionPayload[]>(prompt);

    const suggestion: EditorialSuggestion<DuplicateDetectionPayload[]> = {
      id: `sug-dup-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId: candidateEntity.id,
      targetEntityType: candidateEntity.type,
      type: 'duplicate_detection',
      confidenceScore: result.confidence,
      reasoning: result.reasoning,
      suggestedData: Array.isArray(result.data) ? result.data : [],
      originalData: candidateEntity,
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: result.tokensUsed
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
    const prompt = `
You are an internal musicologist assistant for Unmapped catalog taxonomy.
Propose structured tags (genre, scene, motif, felt_state, era, mood) for the following entity:

Entity Record:
${JSON.stringify(entityData, null, 2)}

Respond strictly in JSON format matching this structure:
{
  "reasoning": "Internal musicological rationale for proposed tags.",
  "confidenceScore": 0.90,
  "suggestionPayload": {
    "existingTags": [],
    "suggestedTags": [
      {
        "tag": "Deconstructed Club",
        "category": "scene",
        "relevanceScore": 0.94
      },
      {
        "tag": "Binaural Isolation",
        "category": "felt_state",
        "relevanceScore": 0.88
      }
    ]
  }
}
`;

    const result = await this.generateStructuredOutput<TagSuggestionPayload>(prompt);

    const suggestion: EditorialSuggestion<TagSuggestionPayload> = {
      id: `sug-tag-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId,
      targetEntityType,
      type: 'tag_suggestion',
      confidenceScore: result.confidence,
      reasoning: result.reasoning,
      suggestedData: result.data || { existingTags: [], suggestedTags: [] },
      originalData: entityData,
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: result.tokensUsed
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
    const prompt = `
You are an internal music lineage assistant for Unmapped.
Analyze the source entity and candidate entities to suggest relational links (production-lineage, mood-cousin, lyrical-twin, sample, influence, scene-overlap).

Source Entity (${sourceEntityType}):
${JSON.stringify(sourceData, null, 2)}

Candidate Related Entities:
${JSON.stringify(candidateEntities.slice(0, 15), null, 2)}

Respond strictly in JSON format matching this structure:
{
  "reasoning": "Musicological justification for proposed relational edges.",
  "confidenceScore": 0.87,
  "suggestionPayload": [
    {
      "sourceEntityId": "${sourceEntityId}",
      "sourceEntityType": "${sourceEntityType}",
      "targetEntityId": "candidate-id-456",
      "targetEntityType": "album",
      "relationshipType": "mood-cousin",
      "description": "Shares similar microtonal synthesizer textures and melancholic ambient pacing.",
      "proposedWeight": 0.82
    }
  ]
}
`;

    const result = await this.generateStructuredOutput<RelationshipSuggestionPayload[]>(prompt);

    const suggestion: EditorialSuggestion<RelationshipSuggestionPayload[]> = {
      id: `sug-rel-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId: sourceEntityId,
      targetEntityType: sourceEntityType,
      type: 'relationship_suggestion',
      confidenceScore: result.confidence,
      reasoning: result.reasoning,
      suggestedData: Array.isArray(result.data) ? result.data : [],
      originalData: sourceData,
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: result.tokensUsed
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
    const prompt = `
You are an internal editorial moderation assistant for Unmapped.
Review the following community text submission for quality, spam, factual consistency, or appropriateness.
Do not auto-delete. Submit moderation findings as an internal suggestion for admin review.

Content to Audit:
"${contentSegment}"

Respond strictly in JSON format matching this structure:
{
  "reasoning": "Assessment of content tone, factual integrity, or appropriateness.",
  "confidenceScore": 0.95,
  "suggestionPayload": {
    "flagReason": "low_quality",
    "flaggedTextSegment": "${contentSegment.slice(0, 100)}",
    "suggestedCorrection": "Clean up unverified claims or format text with proper artist citation.",
    "severity": "low"
  }
}
`;

    const result = await this.generateStructuredOutput<ModerationAssistancePayload>(prompt);

    const suggestion: EditorialSuggestion<ModerationAssistancePayload> = {
      id: `sug-mod-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId,
      targetEntityType,
      type: 'moderation_assistance',
      confidenceScore: result.confidence,
      reasoning: result.reasoning,
      suggestedData: result.data || { flagReason: 'low_quality', severity: 'low' },
      originalData: { contentSegment },
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: result.tokensUsed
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
    const prompt = `
You are an internal vector indexing assistant for Unmapped.
Extract semantic keywords, conceptual clusters, and indexing descriptors for catalog search optimization.

Entity Record:
${JSON.stringify(entityData, null, 2)}

Respond strictly in JSON format matching this structure:
{
  "reasoning": "Semantic clustering rationale based on acoustic and textual traits.",
  "confidenceScore": 0.93,
  "suggestionPayload": {
    "dimensions": 8,
    "embeddingPreview": [0.12, -0.45, 0.78, 0.33, -0.19, 0.91, 0.04, -0.62],
    "semanticKeywords": ["ambient decay", "analog tape flutter", "sub-bass wobble", "dystopian nocturnal"],
    "clusterCategory": "HYPERPOP_NOCTURNE"
  }
}
`;

    const result = await this.generateStructuredOutput<SemanticIndexingPayload>(prompt);

    const suggestion: EditorialSuggestion<SemanticIndexingPayload> = {
      id: `sug-sem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      targetEntityId,
      targetEntityType,
      type: 'semantic_indexing',
      confidenceScore: result.confidence,
      reasoning: result.reasoning,
      suggestedData: result.data || {
        dimensions: 8,
        embeddingPreview: [],
        semanticKeywords: [],
        clusterCategory: 'UNASSIGNED'
      },
      originalData: entityData,
      status: 'pending',
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: this.defaultModel,
        tokensUsed: result.tokensUsed
      }
    };

    await suggestionRepository.saveSuggestion(suggestion);
    return suggestion;
  }
}

export const editorialAiAssistant = new EditorialAiAssistant();
