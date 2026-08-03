/**
 * Advanced Multi-Vector Weighted Similarity Engine
 * 
 * Implements weighted Euclidean distance and Jaccard similarity matrices
 * for high-dimensional track feature vectors (tempo, energy, valence, genre tags, producer DNA).
 * Designed for modular, high-throughput batch execution scalable to 1M+ entities.
 */

export interface TrackAcousticFeatures {
  id: string;
  title: string;
  artist: string;
  tempo: number;      // BPM (e.g., 60 - 200)
  energy: number;     // 0.0 - 1.0 (intensity, loudness, sub-bass)
  valence: number;    // 0.0 - 1.0 (musical positiveness, atmosphere)
  genreTags: string[]; // e.g., ['dark synth', 'rage', 'alt-r&b']
  producerDna?: number; // 0.0 - 1.0 (beatmaker signature)
  vocalStyle?: number;  // 0.0 - 1.0 (pitch shifts, falsetto, melodic)
}

export interface FeatureWeights {
  tempo: number;     // Default 1.0
  energy: number;    // Default 1.0
  valence: number;   // Default 1.0
  genre: number;     // Default 1.0
  producer?: number; // Default 1.0
  vocal?: number;    // Default 1.0
}

export interface SimilarityMatchScore {
  trackId: string;
  track: TrackAcousticFeatures;
  euclideanDistance: number;
  similarityScorePct: number; // 0 to 100
  breakdown: {
    tempoDelta: number;
    energyDelta: number;
    valenceDelta: number;
    genreOverlapScore: number;
  };
}

export const DEFAULT_WEIGHTS: FeatureWeights = {
  tempo: 1.0,
  energy: 1.0,
  valence: 1.0,
  genre: 1.0,
  producer: 1.0,
  vocal: 1.0
};

/**
 * Normalizes tempo (BPM) to a scaled 0.0 - 1.0 float value.
 * Range assumed between 40 BPM and 220 BPM.
 */
export function normalizeTempo(bpm: number): number {
  const minBpm = 40;
  const maxBpm = 220;
  const clamped = Math.min(maxBpm, Math.max(minBpm, bpm));
  return (clamped - minBpm) / (maxBpm - minBpm);
}

/**
 * Computes Jaccard Distance between two sets of categorical genre/vibe tags.
 * Distance = 1.0 - (Intersection / Union)
 */
export function calculateGenreJaccardDistance(tagsA: string[], tagsB: string[]): number {
  if (!tagsA.length || !tagsB.length) return 0.5;
  
  const setA = new Set(tagsA.map((t) => t.toLowerCase().trim()));
  const setB = new Set(tagsB.map((t) => t.toLowerCase().trim()));
  
  let intersectionCount = 0;
  setA.forEach((tag) => {
    if (setB.has(tag)) intersectionCount++;
  });
  
  const unionCount = new Set([...setA, ...setB]).size;
  if (unionCount === 0) return 1.0;
  
  const similarity = intersectionCount / unionCount;
  return 1.0 - similarity; // Distance where 0.0 = identical, 1.0 = disjoint
}

/**
 * Calculates Weighted Euclidean Distance between two track feature vectors.
 * 
 * Formula:
 * d(x, y) = sqrt( sum( w_i * (x_i - y_i)^2 ) / sum(w_i) )
 */
export function calculateWeightedEuclideanDistance(
  t1: TrackAcousticFeatures,
  t2: TrackAcousticFeatures,
  weights: FeatureWeights = DEFAULT_WEIGHTS
): number {
  const normTempo1 = normalizeTempo(t1.tempo);
  const normTempo2 = normalizeTempo(t2.tempo);

  const deltaTempo = normTempo1 - normTempo2;
  const deltaEnergy = t1.energy - t2.energy;
  const deltaValence = t1.valence - t2.valence;
  const genreDistance = calculateGenreJaccardDistance(t1.genreTags, t2.genreTags);

  const deltaProducer = (t1.producerDna ?? 0.8) - (t2.producerDna ?? 0.8);
  const deltaVocal = (t1.vocalStyle ?? 0.8) - (t2.vocalStyle ?? 0.8);

  const wTempo = Math.max(0, weights.tempo);
  const wEnergy = Math.max(0, weights.energy);
  const wValence = Math.max(0, weights.valence);
  const wGenre = Math.max(0, weights.genre);
  const wProducer = Math.max(0, weights.producer ?? 1.0);
  const wVocal = Math.max(0, weights.vocal ?? 1.0);

  const totalWeight = wTempo + wEnergy + wValence + wGenre + wProducer + wVocal;
  if (totalWeight <= 0) return 0;

  const weightedSum =
    wTempo * Math.pow(deltaTempo, 2) +
    wEnergy * Math.pow(deltaEnergy, 2) +
    wValence * Math.pow(deltaValence, 2) +
    wGenre * Math.pow(genreDistance, 2) +
    wProducer * Math.pow(deltaProducer, 2) +
    wVocal * Math.pow(deltaVocal, 2);

  return Math.sqrt(weightedSum / totalWeight);
}

/**
 * Converts a Euclidean distance into an intuitive similarity percentage score (0-100%).
 */
export function distanceToSimilarityScore(distance: number): number {
  // Distance 0.0 -> 100% match, distance >= 0.8 -> ~50% or lower
  const score = Math.max(0, 100 * Math.exp(-2.2 * distance));
  return Math.round(score);
}

/**
 * Modular Batch Distance Search Utility
 * Computes top-K nearest acoustic neighbors from a corpus of track feature vectors.
 * Optimized for fast execution across large multi-entity corpuses.
 */
export function findTopKSimilarTracks(
  target: TrackAcousticFeatures,
  corpus: TrackAcousticFeatures[],
  weights: FeatureWeights = DEFAULT_WEIGHTS,
  k: number = 6
): SimilarityMatchScore[] {
  const results: SimilarityMatchScore[] = [];

  for (let i = 0; i < corpus.length; i++) {
    const candidate = corpus[i];
    if (candidate.id === target.id) continue;

    const dist = calculateWeightedEuclideanDistance(target, candidate, weights);
    const scorePct = distanceToSimilarityScore(dist);

    results.push({
      trackId: candidate.id,
      track: candidate,
      euclideanDistance: dist,
      similarityScorePct: scorePct,
      breakdown: {
        tempoDelta: Math.abs(target.tempo - candidate.tempo),
        energyDelta: Math.abs(target.energy - candidate.energy),
        valenceDelta: Math.abs(target.valence - candidate.valence),
        genreOverlapScore: 1.0 - calculateGenreJaccardDistance(target.genreTags, candidate.genreTags)
      }
    });
  }

  // Sort by lowest Euclidean distance (highest similarity)
  results.sort((a, b) => a.euclideanDistance - b.euclideanDistance);

  return results.slice(0, k);
}
