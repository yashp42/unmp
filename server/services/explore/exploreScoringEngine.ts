import type { TasteGraph, Album, Artist, LoreEntry, Theory } from '../../../src/types.js';

export interface CandidateScoreResult {
  score: number;
  breakdown: {
    genreMatch: number;
    artistAffinity: number;
    universeAffinity: number;
    feltStateMatch: number;
    noveltyBoost: number;
    diversityPenalty: number;
  };
  reasoning: string;
}

/**
 * Calculates a personalized affinity score (0.0 to 1.0) for an album candidate based on user's Taste Graph.
 */
export function scoreAlbumCandidate(
  album: Album & { genres?: string[] },
  artist: (Artist & { genres?: string[] }) | undefined,
  tasteGraph: TasteGraph | undefined,
  activeFeltState?: string,
  artistFrequencyMap: Map<string, number> = new Map()
): CandidateScoreResult {
  if (!tasteGraph) {
    return {
      score: 0.5,
      breakdown: {
        genreMatch: 0.1,
        artistAffinity: 0.1,
        universeAffinity: 0.1,
        feltStateMatch: 0.1,
        noveltyBoost: 0.1,
        diversityPenalty: 0.0
      },
      reasoning: 'Default non-personalized baseline score'
    };
  }

  let genreMatch = 0;
  let artistAffinity = 0;
  let universeAffinity = 0;
  let feltStateMatch = 0;
  let noveltyBoost = 0;
  let diversityPenalty = 0;

  const topGenres = Object.keys(tasteGraph.genre_affinities || {});

  // 1. Genre / Scene Match
  if (album.genres && album.genres.length > 0) {
    const matchedCount = album.genres.filter((g) =>
      topGenres.some((tg) => tg.toLowerCase() === g.toLowerCase())
    ).length;
    genreMatch = Math.min(1.0, (matchedCount / album.genres.length) * 0.35);
  } else if (artist?.genres) {
    const matchedCount = artist.genres.filter((g) =>
      topGenres.some((tg) => tg.toLowerCase() === g.toLowerCase())
    ).length;
    genreMatch = Math.min(1.0, (matchedCount / artist.genres.length) * 0.35);
  } else if (artist?.scene) {
    const sceneMatch = topGenres.some((tg) => tg.toLowerCase() === artist.scene.toLowerCase());
    if (sceneMatch) genreMatch = 0.25;
  }

  // 2. Artist Affinity
  if (album.artist_id && tasteGraph.artist_affinities) {
    artistAffinity = (tasteGraph.artist_affinities[album.artist_id] || 0) * 0.25;
  }

  // 3. Universe Affinity
  if (album.id && tasteGraph.universe_affinities) {
    universeAffinity = (tasteGraph.universe_affinities[album.id] || 0) * 0.25;
  }

  // 4. Felt State Match
  if (activeFeltState && tasteGraph.felt_state_affinities) {
    const stateAffinity = tasteGraph.felt_state_affinities[activeFeltState] || 0.5;
    feltStateMatch = stateAffinity * 0.15;
  }

  // 5. Diversity Penalty (Penalize artists that appear too frequently in current session)
  const count = artistFrequencyMap.get(album.artist_id) || 0;
  if (count > 0) {
    diversityPenalty = Math.min(0.4, count * 0.15);
  }

  // 6. Novelty Boost for Unmapped / Undiscovered Items
  const isSaved = Boolean(tasteGraph.universe_affinities && tasteGraph.universe_affinities[album.id] > 0.7);
  if (!isSaved && (artistAffinity === 0 || universeAffinity === 0)) {
    // Reward curiosity & exploration score
    const curiosityFactor = (tasteGraph.curiosity_score || 50) / 100;
    noveltyBoost = 0.15 * curiosityFactor;
  }

  const rawScore = genreMatch + artistAffinity + universeAffinity + feltStateMatch + noveltyBoost - diversityPenalty;
  const finalScore = Math.max(0.01, Math.min(1.0, rawScore));

  const primaryReason =
    artistAffinity > 0.15
      ? `High affinity for ${artist?.name || 'this artist'}`
      : universeAffinity > 0.15
      ? `Matches saved universe taste profile`
      : genreMatch > 0.15
      ? `Aligns with your favorite scenes`
      : noveltyBoost > 0.05
      ? `Curiosity discovery recommendation`
      : `Recommended explore selection`;

  return {
    score: finalScore,
    breakdown: {
      genreMatch,
      artistAffinity,
      universeAffinity,
      feltStateMatch,
      noveltyBoost,
      diversityPenalty
    },
    reasoning: primaryReason
  };
}

/**
 * Calculates candidate score for Lore and Theory content cards
 */
export function scoreLoreCandidate(
  lore: LoreEntry | Theory,
  tasteGraph: TasteGraph | undefined
): number {
  if (!tasteGraph) return 0.5;

  let score = 0.4;
  const albumId = (lore as any).album_id || (lore as any).entity_id;
  if (albumId && tasteGraph.universe_affinities?.[albumId]) {
    score += tasteGraph.universe_affinities[albumId] * 0.3;
  }

  const engagement = (lore as LoreEntry).votes || (lore as Theory).supporters || 0;
  if (engagement > 0) {
    score += Math.min(0.2, (engagement / 100) * 0.2);
  }

  return Math.min(1.0, score);
}
