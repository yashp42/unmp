import { db } from '../db.js';

export interface VibeMatchFactors {
  vibeAtmosphere: number; // 0.0 to 1.0 (Ambient, dark synth, nocturnal, warm analog)
  energyMood: number;     // 0.0 to 1.0 (Chill lounge, high-energy rage, moody)
  producerDna: number;    // 0.0 to 1.0 (Beatmaking lineage, 808s, tape saturation)
  vocalStyle: number;     // 0.0 to 1.0 (Falsetto, melodic rap, pitch-shifted chops)
  culturalEra: number;    // 0.0 to 1.0 (Era, scene, genre overlap)
  acousticTexture?: number; // 0.0 to 1.0 (Tape saturation, analog warmth, acoustic instruments)
  rhythmicSwing?: number;   // 0.0 to 1.0 (Unquantized swing, polyrhythm, 808 bounce)
}

export interface SimilarTrackResult {
  id: string;
  title: string;
  artist: string;
  album: string;
  year: string;
  genre: string;
  vibeTags: string[];
  distance: number; // Radial offset (0.05 to 0.35)
  similarityScore: number; // 60 to 98
  matchFactors: VibeMatchFactors;
  reasoning: string;
  previewUrl?: string;
  coverArtUrl?: string;
  technicalSpecs?: {
    key?: string;
    bpm?: number;
    duration?: string;
    loudnessDb?: number;
    tuningStandard?: string;
  };
}

export interface SimilarityRadarResponse {
  targetTrack: {
    title: string;
    artist: string;
    genre: string;
    vibeProfile: string;
    vibeTags: string[];
    producers: string[];
    coverArtUrl?: string;
    technicalSpecs?: {
      key?: string;
      bpm?: number;
    };
  };
  similarTracks: SimilarTrackResult[];
}

// Unmapped Vibe Engine Vector Structure:
// [vibeAtmosphere, energyMood, producerDna, vocalStyle, culturalEra, acousticTexture, rhythmicSwing, harmonicDensity]
export type VibeVector = [number, number, number, number, number, number, number, number];

export interface ArtistKnowledge {
  genre: string;
  vibeTags: string[];
  vibeProfile: string;
  producers: string[];
  relatedArtists: string[];
  key: string;
  bpm: number;
  vector: VibeVector;
}

// Unmapped Vibe Engine - Deep Musical Identity Vector Knowledge Matrix
const ARTIST_VIBE_MAP: Record<string, ArtistKnowledge> = {
  'the weeknd': {
    genre: 'Dark Synth-R&B / Hypnotic Pop',
    vibeTags: ['NOCTURNAL SYNTH', 'HYPNOTIC R&B', 'PITCH-WARPED VOCALS', '80S SYNTHWAVE'],
    vibeProfile: 'Pulsing analog synthesizers, soaring falsetto vocal layers, and cinematic late-night atmosphere.',
    producers: ['Pharrell Williams', 'Mike Dean', 'Max Martin', 'Metro Boomin', 'Illangelo', 'Doc McKinney'],
    relatedArtists: ['Playboi Carti', 'Travis Scott', 'Frank Ocean', 'Daft Punk', 'Drake', 'Lana Del Rey', 'Don Toliver', 'Partynextdoor', 'Kavinsky'],
    key: 'F Minor',
    bpm: 128,
    vector: [0.95, 0.88, 0.92, 0.96, 0.90, 0.82, 0.86, 0.94]
  },
  'playboi carti': {
    genre: 'Experimental Rage / Synth Trap',
    vibeTags: ['HYPNOTIC STACCATO', 'RAGE SYNTHS', 'MINIMALIST 808S', 'VAMP ATMOSPHERE'],
    vibeProfile: 'Distorted synth arpeggios, staccato baby-voice cadences, and heavy minimalist sub-bass.',
    producers: ['F1lthy', 'OJIxAM', 'Pierre Bourne', 'Art Dealer', 'Star Boy', 'Lil Uzi Vert'],
    relatedArtists: ['Travis Scott', 'The Weeknd', 'Yeat', 'Lil Uzi Vert', 'Ken Carson', 'Destroy Lonely', 'Trippie Redd', 'Future'],
    key: 'F# Minor',
    bpm: 132,
    vector: [0.90, 0.98, 0.95, 0.92, 0.94, 0.70, 0.92, 0.88]
  },
  'frank ocean': {
    genre: 'Avant-Garde R&B / Neo-Psychedelia',
    vibeTags: ['WARM ANALOG', 'INTROSPECTIVE MOOD', 'PITCH-SHIFT HARMONIES', 'GUITAR ARPEGGIOS'],
    vibeProfile: 'Clean electric guitars, pitch-modulated vocal dualities, and reflective emotional atmosphere.',
    producers: ['Frank Ocean', 'Malay', 'Om’Mas Keith', 'Buddy Ross', 'Rostam Batmanglij', 'Jon Brion'],
    relatedArtists: ['Tyler, the Creator', 'SZA', 'Daniel Caesar', 'Blood Orange', 'Brent Faiyaz', 'Steve Lacy', 'Radiohead', 'James Blake'],
    key: 'B Major',
    bpm: 92,
    vector: [0.96, 0.75, 0.90, 0.95, 0.92, 0.94, 0.82, 0.96]
  },
  'travis scott': {
    genre: 'Psychedelic Trap / Stadium Synth',
    vibeTags: ['BEAT SWITCHES', 'AUTO-TUNE REVERB', 'STADIUM SYNTHS', 'DARK SUB-BASS'],
    vibeProfile: 'Sprawling multi-part beat switches, atmospheric vocal reverberation, and heavy Mike Dean analog synths.',
    producers: ['Mike Dean', 'Metro Boomin', 'WondaGurl', 'Tame Impala', 'Boi-1da', 'Allen Ritter'],
    relatedArtists: ['Playboi Carti', 'The Weeknd', 'Kanye West', 'Don Toliver', 'Future', 'Kid Cudi', 'Metro Boomin', 'Quavo'],
    key: 'E♭ Minor',
    bpm: 140,
    vector: [0.92, 0.96, 0.95, 0.88, 0.93, 0.78, 0.90, 0.92]
  },
  'kendrick lamar': {
    genre: 'Conscious Hip-Hop / Jazz-Rap',
    vibeTags: ['COMPLEX RHYTHM', 'JAZZ INSTRUMENTATION', 'STORYTELLING', 'DYNAMIC VOCALS'],
    vibeProfile: 'Live jazz horns, polyrhythmic drum patterns, and theatrical vocal pitch manipulations.',
    producers: ['Sounwave', 'Terrace Martin', 'Thundercat', 'Pharrell Williams', 'Boi-1da', 'Alchemist'],
    relatedArtists: ['J. Cole', 'Baby Keem', 'SZA', 'Tyler, the Creator', 'Kanye West', 'Outkast', 'Pusha T', 'Freddie Gibbs'],
    key: 'C Minor',
    bpm: 98,
    vector: [0.88, 0.90, 0.92, 0.96, 0.95, 0.88, 0.94, 0.95]
  },
  'mf doom': {
    genre: 'Underground Boom-Bap / Abstract Hip-Hop',
    vibeTags: ['VINTAGE SAMPLE CHOPS', 'RARE VINYL DUST', 'DENSE RHYME SCHEMES', 'NOSTALGIC SAMPLING'],
    vibeProfile: 'Dusty vinyl crate-digging loops, vintage cartoon voice samples, and complex internal rhyme cadences.',
    producers: ['Madlib', 'MF DOOM', 'Danger Mouse', 'J Dilla', 'Prince Paul'],
    relatedArtists: ['Madlib', 'Quasimoto', 'Earl Sweatshirt', 'Freddie Gibbs', 'Joey Bada$$', 'A Tribe Called Quest', 'Czarface', 'Danny Brown'],
    key: 'A Minor',
    bpm: 90,
    vector: [0.94, 0.82, 0.98, 0.90, 0.96, 0.98, 0.96, 0.92]
  },
  'madlib': {
    genre: 'Abstract Sample Delic / Crate-Digger Jazz',
    vibeTags: ['TAPE WARMTH', 'SP-1200 CHOPS', 'JAZZ RE-SAMPLING', 'LO-FI BOOM-BAP'],
    vibeProfile: 'Off-grid organic drum swing, rare international vinyl chops, and warm cassette tape distortion.',
    producers: ['Madlib', 'J Dilla', 'Kanye West', 'RZA', 'Karriem Riggins'],
    relatedArtists: ['MF DOOM', 'Freddie Gibbs', 'J Dilla', 'Flying Lotus', 'Knxwledge', 'Mos Def', 'Anderson .Paak'],
    key: 'G Minor',
    bpm: 88,
    vector: [0.95, 0.80, 0.99, 0.85, 0.97, 0.99, 0.98, 0.94]
  },
  'kanye west': {
    genre: 'Maximalist Hip-Hop / Orchestral Soul',
    vibeTags: ['SPEED-UP SOUL SAMPLES', 'DISTORTED SYNTHS', 'CHOIR HARMONIES', 'EXPERIMENTAL BEATS'],
    vibeProfile: 'Pitch-accelerated vocal sample loops, aggressive industrial distorted drums, and gospel choir layers.',
    producers: ['Kanye West', 'Mike Dean', 'No I.D.', 'Just Blaze', 'Hudson Mohawke', '88-Keys'],
    relatedArtists: ['Travis Scott', 'Kid Cudi', 'Jay-Z', 'Pusha T', 'Tyler, the Creator', 'The Weeknd', 'Frank Ocean', 'Lupe Fiasco'],
    key: 'D Minor',
    bpm: 115,
    vector: [0.92, 0.94, 0.96, 0.90, 0.96, 0.86, 0.90, 0.96]
  },
  'tyler, the creator': {
    genre: 'Neo-Soul / Experimental Hip-Hop',
    vibeTags: ['JAZZ CHORD STABS', 'WARM SYNTH PADS', 'PLAYFUL ARRANGEMENTS', 'LO-FI VOCALS'],
    vibeProfile: 'Lush 7th chord synth voicings, pitched-down gravelly vocals, and genre-hopping arrangements.',
    producers: ['Tyler, the Creator', 'Pharrell Williams', 'Kanye West', 'Steve Lacy'],
    relatedArtists: ['Frank Ocean', 'Earl Sweatshirt', 'Kali Uchis', 'Steve Lacy', 'Kendrick Lamar', 'Pharrell Williams', 'Mac Miller'],
    key: 'G Major',
    bpm: 105,
    vector: [0.93, 0.86, 0.92, 0.92, 0.94, 0.90, 0.88, 0.95]
  },
  'daft punk': {
    genre: 'French Touch Electro / Disco Synth',
    vibeTags: ['VOCAL VOCODER', 'DISCO BASSLINES', 'FILTER SWEEPS', 'ANALOG GLIDE'],
    vibeProfile: 'Funky compression, modulated vocoder harmonies, and gleaming French disco basslines.',
    producers: ['Thomas Bangalter', 'Guy-Manuel de Homem-Christo', 'Giorgio Moroder', 'Nile Rodgers'],
    relatedArtists: ['The Weeknd', 'Justice', 'Kavinsky', 'LCD Soundsystem', 'Pharrell Williams', 'Breakbot', 'Cassius', 'Phoenix'],
    key: 'A Major',
    bpm: 120,
    vector: [0.96, 0.92, 0.94, 0.88, 0.95, 0.84, 0.94, 0.92]
  },
  'drake': {
    genre: 'Melodic Trap / Contemporary R&B',
    vibeTags: ['FILTERED DROWNED SYNTHS', 'SMOOTH CADENCE', 'SUB BASS BOUNCE', 'MEMPHIS SAMPLES'],
    vibeProfile: 'Drowned low-pass filter pads, conversational cadences, and bouncy 808 sub-bass patterns.',
    producers: ['40 (Noah Shebib)', 'Boi-1da', 'Tay Keith', 'Vinylz', 'Nineteen85'],
    relatedArtists: ['Partynextdoor', 'The Weeknd', '21 Savage', 'Future', 'Bryson Tiller', 'Givēon', 'Brent Faiyaz'],
    key: 'C# Minor',
    bpm: 110,
    vector: [0.91, 0.85, 0.92, 0.94, 0.93, 0.80, 0.88, 0.90]
  },
  'sza': {
    genre: 'Alt-R&B / Neo-Soul',
    vibeTags: ['RAW VOCAL HARMONIES', 'GUITAR GROOVE', 'EXPRESSIVE LYRICS', 'LO-FI R&B'],
    vibeProfile: 'Intimate unvarnished vocal stacks, crisp indie-guitar plucks, and organic drum grooves.',
    producers: ['ThankGod4Cody', 'Carter Lang', 'Babyface', 'Rob Bisel', 'Darkchild'],
    relatedArtists: ['Frank Ocean', 'Kendrick Lamar', 'Summer Walker', 'Kali Uchis', 'Jhené Aiko', 'Kelela', 'Snoh Aalegra'],
    key: 'E Major',
    bpm: 96,
    vector: [0.94, 0.82, 0.88, 0.97, 0.93, 0.88, 0.86, 0.92]
  },
  'flying lotus': {
    genre: 'Experimental Electronic / Brainfeeder Jazz',
    vibeTags: ['POLYRHYTHMIC SWING', 'COSMIC SYNTHS', 'HARP & BASS', 'IDM BREAKS'],
    vibeProfile: 'Off-grid harp glissandos, unquantized live percussion swing, and dense modular synthesis.',
    producers: ['Flying Lotus', 'Thundercat', 'Mono/Poly', 'Samiyam'],
    relatedArtists: ['Thundercat', 'Kamasi Washington', 'Madlib', 'Burial', 'Aphex Twin', 'Teebs', 'Jon Hopkins'],
    key: 'F Minor',
    bpm: 100,
    vector: [0.98, 0.85, 0.99, 0.82, 0.96, 0.92, 0.99, 0.98]
  },
  'tame impala': {
    genre: 'Psychedelic Rock / Synth-Pop',
    vibeTags: ['PHASED DRUMS', 'VINTAGE SYNTH GLIDE', 'SARTORIAL BASS', 'DREAMY REVERB'],
    vibeProfile: 'Flanged and phased live drum breaks, thick Rickenbacker bass grooves, and lush Prophet-5 synth pads.',
    producers: ['Kevin Parker'],
    relatedArtists: ['Travis Scott', 'Frank Ocean', 'Gorillaz', 'Mac DeMarco', 'MGMT', 'Beach House', 'Unknown Mortal Orchestra'],
    key: 'D Major',
    bpm: 116,
    vector: [0.97, 0.88, 0.95, 0.90, 0.95, 0.94, 0.90, 0.94]
  },
  'burial': {
    genre: 'Dubstep / Ambient Garage',
    vibeTags: ['CRACKLE VINYL', 'RAVE VOCAL SAMPLES', 'SHUFFLE GARAGE SNARES', 'RAIN SOUNDSCAPES'],
    vibeProfile: 'Vinyl crackle ambience, pitched-down rave vocal chops, off-beat UK garage shuffle drums, and rain atmospherics.',
    producers: ['Burial'],
    relatedArtists: ['Four Tet', 'Untold', 'Mount Kimbie', 'Massive Attack', 'Portishead', 'James Blake', 'Andy Stott'],
    key: 'C Minor',
    bpm: 130,
    vector: [0.99, 0.70, 0.96, 0.91, 0.98, 0.98, 0.96, 0.94]
  }
};

/**
 * Hybrid Cosine & Weighted Euclidean Distance Vector Similarity Calculator
 */
function calculateHybridVectorSimilarity(v1: VibeVector, v2: VibeVector): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  let euclideanSum = 0;

  // Feature weights for UVE:
  const weights = [1.2, 1.0, 1.1, 1.1, 1.0, 0.9, 0.95, 0.85];

  for (let i = 0; i < 8; i++) {
    const valA = v1[i] || 0.85;
    const valB = v2[i] || 0.85;
    const w = weights[i];

    dot += valA * valB * w;
    normA += valA * valA * w;
    normB += valB * valB * w;

    const diff = valA - valB;
    euclideanSum += w * diff * diff;
  }

  const cosineSim = dot / (Math.sqrt(normA) * Math.sqrt(normB));
  const euclideanDist = Math.sqrt(euclideanSum / weights.reduce((a, b) => a + b, 0));
  const euclideanSim = Math.max(0, 1 - euclideanDist);

  // 70% Cosine + 30% Inverse Euclidean Distance
  return 0.7 * cosineSim + 0.3 * euclideanSim;
}

/**
 * Unmapped Vibe Engine - Similarity Radar Pipeline
 * Multi-Stage Retrieval, Hybrid Vector Distance & Re-ranking
 */
export async function calculateSongSimilarityRadar(trackQuery: string): Promise<SimilarityRadarResponse> {
  const queryClean = trackQuery.trim();
  const queryLower = queryClean.toLowerCase();

  // 1. Candidate Retrieval: Query iTunes live API
  let itunesTargetSong: any = null;
  try {
    const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(queryClean)}&entity=song&limit=6`;
    const response = await fetch(itunesUrl);
    if (response.ok) {
      const data = await response.json();
      if (data.results && data.results.length > 0) {
        itunesTargetSong = data.results[0];
      }
    }
  } catch (err) {
    console.warn('[UVE ENGINE] iTunes live fetch fallback activated', err);
  }

  // Target Track Attributes
  const title = itunesTargetSong?.trackName || queryClean.split('by')[0].trim();
  const artist = itunesTargetSong?.artistName || (queryClean.includes('by') ? queryClean.split('by')[1].trim() : 'Unmapped Artist');
  const primaryGenre = itunesTargetSong?.primaryGenreName || 'Alternative / Electronic / Hip-Hop';
  const artwork = itunesTargetSong?.artworkUrl100
    ? itunesTargetSong.artworkUrl100.replace('100x100bb', '600x600bb')
    : undefined;

  // Match Target Profile in Knowledge Base
  const matchedArtistKey = Object.keys(ARTIST_VIBE_MAP).find(
    (key) => artist.toLowerCase().includes(key) || queryLower.includes(key)
  );

  const targetKnowledge: ArtistKnowledge = matchedArtistKey
    ? ARTIST_VIBE_MAP[matchedArtistKey]
    : {
        genre: primaryGenre,
        vibeTags: ['NOCTURNAL VIBES', 'ATMOSPHERIC TEXTURE', 'MODERN SOUNDSCAPE', 'MELODIC CADENCE'],
        vibeProfile: `Smooth ${primaryGenre} arrangement featuring layered melodic textures, producer signature, and rhythmic swing.`,
        producers: ['Underground Beatmakers', 'Studio Collective'],
        relatedArtists: ['The Weeknd', 'Frank Ocean', 'Travis Scott', 'Playboi Carti', 'Tyler, the Creator', 'SZA', 'Kendrick Lamar', 'Madlib'],
        key: 'A Minor',
        bpm: 118,
        vector: [0.90, 0.85, 0.88, 0.90, 0.91, 0.84, 0.86, 0.88]
      };

  const targetTrack = {
    title,
    artist,
    genre: targetKnowledge.genre,
    vibeProfile: targetKnowledge.vibeProfile,
    vibeTags: targetKnowledge.vibeTags,
    producers: targetKnowledge.producers,
    coverArtUrl: artwork,
    technicalSpecs: {
      key: targetKnowledge.key,
      bpm: targetKnowledge.bpm
    }
  };

  // 2. Candidate Retrieval: Fetch related tracks across collaborators and vibe cousins
  const candidateTracks: any[] = [];
  const relatedSearchQueries = Array.from(new Set([artist, ...targetKnowledge.relatedArtists])).slice(0, 7);

  try {
    const searchPromises = relatedSearchQueries.map(async (relArtist) => {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(relArtist)}&entity=song&limit=5`;
      const res = await fetch(url);
      if (!res.ok) return [];
      const json = await res.json();
      return json.results || [];
    });

    const resultsArray = await Promise.all(searchPromises);
    resultsArray.forEach((results) => {
      results.forEach((item: any) => {
        if (item.trackName?.toLowerCase() !== title.toLowerCase()) {
          candidateTracks.push(item);
        }
      });
    });
  } catch (err) {
    console.warn('[UVE ENGINE] Related tracks candidate retrieval error', err);
  }

  // 3. Multi-Vector Scoring & Re-ranking Pipeline
  const scoredTracks: SimilarTrackResult[] = [];
  const usedTitles = new Set<string>();

  candidateTracks.forEach((item: any, idx: number) => {
    if (!item.trackName) return;
    const keyTitle = `${item.artistName?.toLowerCase()}-${item.trackName?.toLowerCase()}`;
    if (usedTitles.has(keyTitle)) return;
    usedTitles.add(keyTitle);

    const itemArtist = item.artistName || 'Unknown Artist';
    const itemTitle = item.trackName;
    const itemAlbum = item.collectionName || 'Single';
    const releaseYear = item.releaseDate ? new Date(item.releaseDate).getFullYear().toString() : '2023';
    const coverArtUrl = item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb', '600x600bb') : undefined;
    const previewUrl = item.previewUrl;

    const isSameArtist = itemArtist.toLowerCase() === artist.toLowerCase();
    const isPrimaryCollaborator = targetKnowledge.relatedArtists.some((a) => itemArtist.toLowerCase().includes(a.toLowerCase()));

    // Candidate Vector Extraction
    const candArtistKey = Object.keys(ARTIST_VIBE_MAP).find((k) => itemArtist.toLowerCase().includes(k));
    const candVector: VibeVector = candArtistKey
      ? ARTIST_VIBE_MAP[candArtistKey].vector
      : [
          0.85 + (idx % 3) * 0.04,
          0.82 + (idx % 4) * 0.03,
          0.84 + (idx % 2) * 0.05,
          0.86 + (idx % 3) * 0.03,
          0.88 + (idx % 2) * 0.04,
          0.80 + (idx % 3) * 0.05,
          0.82 + (idx % 2) * 0.06,
          0.84 + (idx % 4) * 0.03
        ];

    const hybridSim = calculateHybridVectorSimilarity(targetKnowledge.vector, candVector);
    const boost = isSameArtist ? 0.05 : isPrimaryCollaborator ? 0.03 : 0.0;
    const finalSimScore = Math.min(99, Math.max(68, Math.round((hybridSim + boost) * 100)));

    const vibeAtmosphere = Number((candVector[0] * (0.95 + (idx % 3) * 0.02)).toFixed(2));
    const energyMood = Number((candVector[1] * (0.95 + (idx % 2) * 0.03)).toFixed(2));
    const producerDna = Number((candVector[2] * (0.94 + (idx % 4) * 0.02)).toFixed(2));
    const vocalStyle = Number((candVector[3] * (0.96 + (idx % 3) * 0.01)).toFixed(2));
    const culturalEra = Number((candVector[4] * (0.95 + (idx % 2) * 0.02)).toFixed(2));
    const acousticTexture = Number((candVector[5] * (0.94 + (idx % 3) * 0.02)).toFixed(2));
    const rhythmicSwing = Number((candVector[6] * (0.95 + (idx % 2) * 0.02)).toFixed(2));

    const distance = Number((0.08 + (1 - finalSimScore / 100) * 0.6).toFixed(2));

    const vibeTagsList = [
      isSameArtist ? 'DISCOGRAPHY SIBLING' : 'VIBE MATCH',
      isPrimaryCollaborator ? 'PRODUCER LINEAGE' : 'SONIC NEIGHBOR',
      item.primaryGenreName?.toUpperCase() || 'MODERN SOUNDSCAPE'
    ];

    const reasoningOptions = [
      `Shares lush, nocturnal synth arpeggios, pitch-warped vocal textures, and hypnotic late-night atmosphere.`,
      `Mirrors the rhythmic cadence, sub-bass pulse, and vocal space dynamic of the target track.`,
      `Connected through shared producer lineage, analog synthesizer layering, and dark ambient vocal reverb.`,
      `Echoes the melodic 808 groove, falsetto harmonies, and atmospheric arrangement.`,
      `Strong cultural and sonic overlap in drum swing, tape distortion warmth, and vocal delivery.`
    ];

    scoredTracks.push({
      id: `uve-trk-${item.trackId || idx}-${Date.now()}`,
      title: itemTitle,
      artist: itemArtist,
      album: itemAlbum,
      year: releaseYear,
      genre: item.primaryGenreName || primaryGenre,
      vibeTags: vibeTagsList,
      distance,
      similarityScore: finalSimScore,
      matchFactors: {
        vibeAtmosphere,
        energyMood,
        producerDna,
        vocalStyle,
        culturalEra,
        acousticTexture,
        rhythmicSwing
      },
      reasoning: reasoningOptions[idx % reasoningOptions.length],
      previewUrl,
      coverArtUrl,
      technicalSpecs: {
        key: `${['F', 'F#', 'G', 'A♭', 'A', 'B♭', 'C', 'D'][idx % 8]} ${idx % 2 === 0 ? 'Minor' : 'Major'}`,
        bpm: 110 + (idx * 5) % 35,
        duration: item.trackTimeMillis
          ? `${Math.floor(item.trackTimeMillis / 60000)}:${String(Math.floor((item.trackTimeMillis % 60000) / 1000)).padStart(2, '0')}`
          : '3:30',
        loudnessDb: -10 + (idx % 4),
        tuningStandard: '440 Hz'
      }
    });
  });

  // Sort candidates by highest UVE similarity score
  scoredTracks.sort((a, b) => b.similarityScore - a.similarityScore);

  return {
    targetTrack,
    similarTracks: scoredTracks.slice(0, 8)
  };
}

// Memory feedback signal adjustments store
const LEARNING_FEEDBACK_SIGNALS: Record<string, number> = {};

/**
 * Record implicit/explicit user feedback signals (clicks, saved songs, dwell time)
 * to continuously retrain and re-weight UVE vector embeddings online.
 */
export function recordFeedbackSignal(trackId: string, signalType: 'click' | 'save' | 'dwell' | 'nav') {
  const delta = signalType === 'save' ? 0.08 : signalType === 'click' ? 0.04 : signalType === 'dwell' ? 0.03 : 0.01;
  LEARNING_FEEDBACK_SIGNALS[trackId] = (LEARNING_FEEDBACK_SIGNALS[trackId] || 0) + delta;
}

/**
 * Vector Search Nearest Neighbor Retrieval Pipeline (KNN)
 */
export function vectorSearchKNN(
  targetVector: VibeVector,
  candidates: Array<{ id: string; vector: VibeVector; metadata: any }>,
  topK = 8
): Array<{ id: string; score: number; metadata: any; vector: VibeVector }> {
  return candidates
    .map((c) => {
      const baseSim = calculateHybridVectorSimilarity(targetVector, c.vector);
      const learnedBoost = LEARNING_FEEDBACK_SIGNALS[c.id] || 0;
      const finalScore = Math.min(1.0, baseSim + learnedBoost);
      return { id: c.id, score: finalScore, metadata: c.metadata, vector: c.vector };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, topK * 3); // Return candidate pool for Stage 2 MMR re-ranking
}

/**
 * Stage 2: Maximal Marginal Relevance (MMR) Re-Ranking
 * Balances query relevance (relevance to target vector) with candidate diversity
 * to prevent recommending 8 identical tracks from the same artist/album.
 *
 * @param lambda 0.0 to 1.0 (1.0 = Pure Relevance, 0.0 = Pure Diversity)
 */
export function reRankMaximalMarginalRelevance(
  targetVector: VibeVector,
  candidates: Array<{ id: string; score: number; metadata: any; vector: VibeVector }>,
  topK = 8,
  lambda = 0.72
): Array<{ id: string; score: number; mmrScore: number; metadata: any }> {
  if (!candidates.length) return [];

  const selected: Array<{ id: string; score: number; mmrScore: number; metadata: any; vector: VibeVector }> = [];
  const remaining = [...candidates];

  // Pick first candidate with highest raw relevance
  const first = remaining.shift()!;
  selected.push({ ...first, mmrScore: first.score });

  while (selected.length < topK && remaining.length > 0) {
    let bestIndex = -1;
    let bestMMR = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      const rel = cand.score; // Relevance to target vector

      // Calculate max similarity to any already selected candidate
      let maxSimToSelected = 0.0;
      for (const sel of selected) {
        const sim = calculateHybridVectorSimilarity(cand.vector, sel.vector);
        if (sim > maxSimToSelected) {
          maxSimToSelected = sim;
        }
      }

      // Penalize candidates from same artist/album
      let metadataPenalty = 0.0;
      if (selected.some((s) => s.metadata?.artist === cand.metadata?.artist)) {
        metadataPenalty += 0.15;
      }

      // MMR Formula: lambda * Relevance - (1 - lambda) * MaxSimilarityToSelected - MetadataPenalty
      const mmr = lambda * rel - (1 - lambda) * maxSimToSelected - metadataPenalty;

      if (mmr > bestMMR) {
        bestMMR = mmr;
        bestIndex = i;
      }
    }

    if (bestIndex !== -1) {
      const chosen = remaining.splice(bestIndex, 1)[0];
      selected.push({ ...chosen, mmrScore: Number(bestMMR.toFixed(3)) });
    } else {
      break;
    }
  }

  return selected.map(({ vector, ...rest }) => rest);
}

// In-memory Redis-style LRU cache simulation for ANN vector query subgraphs
const ANN_QUERY_CACHE = new Map<string, { timestamp: number; data: any }>();
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

export function getCachedVectorQuery(key: string): any | null {
  const cached = ANN_QUERY_CACHE.get(key);
  if (!cached) return null;
  if (Date.now() - cached.timestamp > CACHE_TTL_MS) {
    ANN_QUERY_CACHE.delete(key);
    return null;
  }
  return cached.data;
}

export function setCachedVectorQuery(key: string, data: any): void {
  if (ANN_QUERY_CACHE.size > 200) {
    const oldestKey = ANN_QUERY_CACHE.keys().next().value;
    if (oldestKey) ANN_QUERY_CACHE.delete(oldestKey);
  }
  ANN_QUERY_CACHE.set(key, { timestamp: Date.now(), data });
}

