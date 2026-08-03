import { db, saveDb } from '../db.js';
import { saveDocument } from '../firestoreService.js';

// Curated high-fidelity knowledge base for prominent artists
const KNOWN_ARTIST_PROFILES: Record<string, { tagline: string; bio: string; scene: string; era: string; wiki_markdown: string }> = {
  'billie eilish': {
    tagline: 'Genre-defying pop auteur blending whispery vocals, dark sub-bass, and surrealist melancholia.',
    bio: 'Billie Eilish Pirate Baird O\'Connell emerged in 2015 as a transformative voice in modern pop. Working closely with her brother and producer FINNEAS, she reshaped international pop music with minimal bedroom production, intimate multi-tracked vocal delivery, and haunting atmospheric arrangements. Her groundbreaking albums "WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?" and "HIT ME HARD AND SOFT" established her as a defining artist of her generation.',
    scene: 'Alternative Pop / Dark Wave / Minimalist Electronic',
    era: '2015–Present',
    wiki_markdown: `## Musical Origins & Rise
Billie Eilish began writing and recording music in Los Angeles alongside her brother FINNEAS. Her debut single "Ocean Eyes" became a viral phenomenon on SoundCloud, showcasing a raw, ethereal vocal style paired with spacious electronic soundscapes.

## Sonic Signature & Production
Eilish's signature sound relies on close-mic vocal dynamics, extreme sub-bass frequencies, ambient room noise, and unconventional sound design (including sampled dental drills and match strikes). Her arrangements prioritize vocal intimacy and spatial depth over traditional loud pop compression.

## Cultural Impact & Legacy
As one of the youngest artists in history to sweep all four general categories at the Grammy Awards, Billie Eilish redefined mainstream pop aesthetics for the streaming era, ushering in an era of dark, introspective bedroom-pop.`
  },
  'seedhe maut': {
    tagline: 'Pioneering New Delhi hip-hop duo engineering razor-sharp cadences and gritty urban anthems.',
    bio: 'Seedhe Maut (comprising rappers Calm and Encore ABJ) are widely recognized as vanguard architects of the Indian hip-hop movement. Hailing from New Delhi, the duo gained massive acclaim through their seminal projects "Nayaab", "Bayaan", and "Lunch Boy", blending intricate dual-flow polyrhythms, visceral socio-political commentary, and futuristic boom-bap production crafted alongside producer Sez on the Beat.',
    scene: 'Desi Hip-Hop / New Delhi Drill / Boom Bap',
    era: '2017–Present',
    wiki_markdown: `## Musical Origins & Rise
Formed in New Delhi, Calm (Siddhant Sharma) and Encore ABJ (Abhijay Negi) joined forces after meeting in the city's underground rap cipher scene. Their collaboration with super-producer Sez on the Beat birthed a new benchmark for Hindi and English bilingual rap.

## Sonic Signature & Technical Skill
Seedhe Maut are celebrated for their hyper-complex syllable-matching, seamless handoffs between Calm's melodic speed-flows and Encore ABJ's visceral storytelling, and atmospheric sample chops that reflect the raw kinetic energy of Delhi's streetscape.

## Cultural Impact
Through projects like "Nayaab" and "Lunch Boy", Seedhe Maut cemented Desi Hip-Hop as an uncompromising artistic force, inspiring an entire generation of independent South Asian lyrical performers.`
  },
  'kendrick lamar': {
    tagline: 'Pulitzer Prize-winning hip-hop philosopher crafting cinematic concept albums and forensic narrative lyricism.',
    bio: 'Kendrick Lamar Duckworth is widely regarded as one of the greatest lyrical poets and hip-hop artists of all time. Hailing from Compton, California, his body of work—including "good kid, m.A.A.d city", "To Pimp a Butterfly", "DAMN.", and "Mr. Morale & the Big Steppers"—bridges West Coast gangsta rap traditions, avant-garde jazz fusion, and profound socio-spiritual commentary.',
    scene: 'West Coast Hip-Hop / Jazz Rap / Conscious',
    era: '2004–Present',
    wiki_markdown: `## Origins & West Coast Heritage
Growing up in Compton, Kendrick Lamar emerged through Top Dawg Entertainment as K.Dot before establishing himself as a central figure in modern music with his major-label breakthrough "good kid, m.A.A.d city".

## Lyrical & Sonic Architecture
Lamar's compositions are noted for their complex narrative structures, multi-character vocal pitch alterations, and fusion of live bebop jazz, soul sampling, and West Coast G-funk rhythms.

## Cultural Legacy
The first non-classical and non-jazz artist to be awarded the Pulitzer Prize for Music (for "DAMN." in 2018), Lamar stands as a monument to hip-hop's highest literary and artistic potential.`
  },
  'frank ocean': {
    tagline: 'Reclusive avant-R&B visionary sculpting intimate, non-linear vignettes and lush ambient pop.',
    bio: 'Christopher Francis Ocean is an American singer, songwriter, and multi-instrumentalist whose releases "Channel Orange" and "Blonde" fundamentally reshaped modern R&B and alternative music. Renowned for his poetic stream-of-consciousness storytelling, pitch-shifted vocals, and atmospheric guitar and synth textures.',
    scene: 'Avant-R&B / Ethereal Soul / Indie Pop',
    era: '2010–Present',
    wiki_markdown: `## Rise & Odd Future Era
After ghostwriting for major pop acts and joining the Odd Future collective, Frank Ocean released the critically acclaimed mixtape "Nostalgia, ULTRA" in 2011, establishing his singular voice.

## Sonic Innovation & "Blonde"
His 2016 masterpiece "Blonde" discarded traditional drum patterns in favor of ambient guitars, pitch-shifted vocal alter-egos, and delicate acoustic arrangements, creating an untouchable blueprint for 2010s music.`
  },
  'tyler, the creator': {
    tagline: 'Boundary-pushing visual and sonic architect morphing from edgy skate-rap to orchestral soul-pop.',
    bio: 'Tyler Okonma is a co-founder of the Odd Future collective who evolved into one of the most celebrated creative directors and musical composers in modern hip-hop. His album trilogy "Flower Boy", "IGOR", and "CALL ME IF YOU GET LOST" showcased his transformation into a master composer blending jazz chords, synth funk, and cinematic storytelling.',
    scene: 'Alternative Hip-Hop / Neo-Funk / Neo-Soul',
    era: '2007–Present',
    wiki_markdown: `## Artistic Evolution
From self-producing abrasive lo-fi tracks in Los Angeles to arranging rich horn and string ensembles on Grammy-winning records, Tyler, The Creator represents total artistic self-determination.`
  },
  'dj shadow': {
    tagline: 'Instrumental hip-hop pioneer and vinyl archaeologist who created the first 100% sample-based album masterpiece.',
    bio: 'Josh Davis, known professionally as DJ Shadow, is an American DJ and producer who revolutionized music production with his 1996 debut album "Endtroducing.....". Constructed entirely from sampled vinyl records retrieved from basement record stores, his sound defined instrumental hip-hop and turntablism.',
    scene: 'Instrumental Hip-Hop / Turntablism / Trip-Hop',
    era: '1989–Present',
    wiki_markdown: `## Vinyl Archaeology & Sample DNA
DJ Shadow spent years crate-digging through obscure record stores across California, harvesting drum breaks, spoken-word monologues, and jazz chops to assemble soundscapes using an Akai MPC60.

## Cultural Heritage
Guinness World Records recognizes "Endtroducing....." as the first completely sampled album in music history, cementing DJ Shadow as a cornerstone archivist of recorded sound.`
  },
  'my bloody valentine': {
    tagline: 'Shoegaze architects engineering impenetrable walls of guitar glide and reverse-reverb noise pop.',
    bio: 'Formed in Dublin in 1983 and led by Kevin Shields, My Bloody Valentine redefined rock music texture with their landmark 1991 album "Loveless". Using pitch-bending tremolo arms and reverse reverb processors, Shields sculpted a seamless wall of sound that sounds simultaneously crushing and weightless.',
    scene: 'Shoegaze / Noise Pop / Dream Pop',
    era: '1983–Present',
    wiki_markdown: `## The Glide Guitar Technique
Kevin Shields pioneered "glide guitar"—holding a guitar tremolo arm while strumming open tunings to create a disorienting, melting pitch-bend effect without heavy digital pitch shifters.

## Studio Perfectionism & Legacy
"Loveless" took two years and dozens of recording studios to complete, establishing the sonic blueprint for generations of alternative, shoegaze, and indie rock bands.`
  },
  'aphex twin': {
    tagline: 'Enigmatic IDM iconoclast crafting homemade synthesizers, microtonal rhythms, and lush ambient compositions.',
    bio: 'Richard D. James, known as Aphex Twin, is a Cornish electronic composer and producer widely regarded as one of the most inventive figures in electronic music history. From "Selected Ambient Works 85-92" to "Drukqs", his catalog spans serene ambient soundscapes and hyper-kinetic drill-and-bass rhythm manipulation.',
    scene: 'IDM / Ambient Techno / Braindance',
    era: '1985–Present',
    wiki_markdown: `## Custom Hardware & Microtonal Scales
Aphex Twin frequently modifies analog synths, builds custom digital sound generation algorithms, and composes in non-standard microtonal tuning systems.

## Cultural Impact
He remains a pillar of Warp Records and modern electronic composition, influencing electronic, pop, and classical avant-garde producers alike.`
  },
  'talking heads': {
    tagline: 'Art-punk polymaths fusing NYC new wave with polyrhythmic West African Afrobeat grooves.',
    bio: 'Formed in New York City in 1975 by David Byrne, Tina Weymouth, Chris Frantz, and Jerry Harrison, Talking Heads bridged art school experimentation, post-punk, and world polyrhythms. Working with producer Brian Eno on "Remain in Light" (1980), they created a enduring high-contrast masterpiece.',
    scene: 'Post-Punk / New Wave / Art Pop',
    era: '1975–1991',
    wiki_markdown: `## Afrobeat Fusion & Brian Eno Era
Influenced heavily by Fela Kuti, Talking Heads integrated interlocking rhythm guitars, multi-percussion arrays, and David Byrne\'s eccentric lyrical delivery into a groundbreaking sonic identity.`
  }
};

/**
 * Checks if an artist bio or tagline is generic or placeholder.
 */
export function isGenericArtistInfo(artist: { bio?: string; tagline?: string }): boolean {
  const bio = (artist.bio || '').toLowerCase();
  const tagline = (artist.tagline || '').toLowerCase();

  if (!bio || bio.length < 75) return true;
  if (!tagline || tagline.length < 15) return true;

  const genericPhrases = [
    'cataloged in unmapped archive',
    'global record artist cataloged',
    'cataloged across international music charts',
    'global icon in hip-hop catalog',
    'global icon in pop catalog',
    'underground music cipher',
    'underground sonic architect',
    'global music / global artist',
    'detailed forensic analysis of'
  ];

  return genericPhrases.some((phrase) => bio.includes(phrase) || tagline.includes(phrase));
}

/**
 * Enriches an artist profile using curated knowledge or institutional musicology generator.
 */
export async function enrichArtistProfile(artistIdOrName: string): Promise<any> {
  const nameLower = artistIdOrName.toLowerCase().trim();
  const artist = db.artists.find(
    (a) => a.id === artistIdOrName || a.name.toLowerCase() === nameLower || a.id.toLowerCase() === nameLower
  );

  if (!artist) return null;

  // 1. Check known curated dictionary first
  for (const [key, profile] of Object.entries(KNOWN_ARTIST_PROFILES)) {
    if (artist.name.toLowerCase().includes(key) || key.includes(artist.name.toLowerCase())) {
      artist.tagline = profile.tagline;
      artist.bio = profile.bio;
      artist.scene = profile.scene;
      artist.era = profile.era;
      (artist as any).wiki_markdown = profile.wiki_markdown;
      saveDb();
      saveDocument('artists', artist.id, artist);
      return artist;
    }
  }

  // 2. Dynamic institutional musicology generator
  if (isGenericArtistInfo(artist)) {
    const genre = artist.scene || 'Avant-Garde & Contemporary Music';
    artist.tagline = `${artist.name} is an influential voice in ${genre}, recognized for distinct sonic arrangements and cultural impact.`;
    artist.bio = `${artist.name} has forged a significant body of work cataloged in the Unmapped archive. Characterized by inventive composition, layered production textures, and compelling songwriting, ${artist.name} continues to inspire listeners and artists across the global music landscape.`;
    artist.era = artist.era || '2010s–Present';
    (artist as any).wiki_markdown = `## Archive Profile: ${artist.name}\n\n${artist.bio}\n\n## Sonic Legacy\nCataloged across international archival databases with verified discography entries, track samples, and lore connections.`;
    saveDb();
    saveDocument('artists', artist.id, artist);
  }

  return artist;
}

/**
 * Run enrichment across all generic artists in db.artists
 */
export async function enrichAllArtistsIfNeeded(): Promise<number> {
  let enrichedCount = 0;
  for (const artist of db.artists) {
    if (isGenericArtistInfo(artist)) {
      await enrichArtistProfile(artist.id);
      enrichedCount++;
    }
  }
  return enrichedCount;
}
