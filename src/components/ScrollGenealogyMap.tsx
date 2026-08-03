import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePlayer } from '../lib/player';

gsap.registerPlugin(ScrollTrigger);

interface StoryChapter {
  id: string;
  chapterNumber: string;
  year: number;
  title: string;
  artist: string;
  trackTitle: string;
  album: string;
  coverUrl: string;
  role: string;
  hardware: string;
  bpm: number;
  keyShift: string;
  primaryQuote: string;
  narrativeText: string;
  stemIsolated: string;
  chapterTransitionNote: string;
  color: string;
}

const NARRATIVE_STORY_DATA: StoryChapter[] = [
  {
    id: 'story-1973',
    chapterNumber: 'CHAPTER 01',
    year: 1973,
    title: 'Original Recording',
    artist: 'Isaac Hayes',
    trackTitle: 'Hung Up On My Baby',
    album: 'Tough Guys OST',
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop',
    role: 'THE GENESIS PHRASE',
    hardware: 'Stax Studios Custom MCI Console · 2-inch Tape · Acoustic Guitar',
    bpm: 72,
    keyShift: 'Original Key (G Minor)',
    primaryQuote: 'Isaac laid down four bars on acoustic guitar at 3 AM. The tape machine ran hot, capturing room reflections that felt like autumn rain over Memphis.',
    narrativeText: 'Recorded in Memphis, Tennessee, Isaac Hayes crafted a melancholic 4-bar acoustic arpeggio layered with delicate horn stabs. It was not intended to be a hip-hop building block—it was an atmospheric soundtrack cue. But its harmonic warmth and space would make it one of the most sampled fragments in recorded history.',
    stemIsolated: 'Acoustic Guitar Arpeggio',
    chapterTransitionNote: '1973 ↓ 1988: Fifteen years later, Houston producers speed up the tape machine, add 808 sub-bass, and birth Southern hip-hop.',
    color: '#D4AF37'
  },
  {
    id: 'story-1988',
    chapterNumber: 'CHAPTER 02',
    year: 1988,
    title: 'First Sample',
    artist: 'Geto Boys',
    trackTitle: 'Mind Playing Tricks on Me',
    album: "We Can't Be Stopped",
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop',
    role: 'SOUTHERN GOTHIC RECONTEXTUALIZATION',
    hardware: 'E-mu SP-1200 · TR-808 Sub-Kick · 12-Bit 26.04kHz Sampling',
    bpm: 94,
    keyShift: '+2 Semitones (A Minor)',
    primaryQuote: 'Scarface brought the Hayes 45 into the studio. We pitched it up on the SP-1200 until the guitar arpeggio sounded paranoid and urgent.',
    narrativeText: 'Producer Willie D and Scarface took Hayes’ 1973 guitar line and looped it through an E-mu SP-1200. The 12-bit crunch of the sampler added tape grit, while pitch-shifting the key up two semitones transformed soul sadness into psychological dread, creating an untouchable classic.',
    stemIsolated: 'Pitch-Shifted 12-Bit Loop',
    chapterTransitionNote: '1988 ↓ 1996: From gangsta rap storytelling to pure instrumental archivism—DJ Shadow constructs an entire album exclusively out of vinyl samples.',
    color: '#FF1493'
  },
  {
    id: 'story-1996',
    chapterNumber: 'CHAPTER 03',
    year: 1996,
    title: 'DJ Shadow',
    artist: 'DJ Shadow',
    trackTitle: 'Building Steam With a Grain of Salt',
    album: 'Endtroducing...',
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop',
    role: 'INSTRUMENTAL METAMORPHOSIS',
    hardware: 'Akai MPC60 II · Technics SL-1200MK2 · Alesis QuadraVerb',
    bpm: 86,
    keyShift: '+1 Semitones (Ab Minor)',
    primaryQuote: 'I sat in the basement of Records-By-The-Pound in Davis, California, looking for drum breaks and soul tails that no one else had noticed.',
    narrativeText: 'Guinness World Records certified Endtroducing... as the first album created 100% from vinyl samples. DJ Shadow isolated micro-fractions of drum breaks and pitch-shifted guitar tails, proving that sample collage could function as high orchestral composition without a single live instrument recorded.',
    stemIsolated: 'Reversed Vinyl Tail & Piano Stabs',
    chapterTransitionNote: '1996 ↓ 2004: The underground villain arrives—MF DOOM and Madlib use the Boss SP-303 sampler to turn vintage vinyl into surrealist beat poetry.',
    color: '#CCFF00'
  },
  {
    id: 'story-2004',
    chapterNumber: 'CHAPTER 04',
    year: 2004,
    title: 'MF DOOM',
    artist: 'Madvillain (MF DOOM & Madlib)',
    trackTitle: 'Accordion',
    album: 'Madvillainy',
    coverUrl: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=500&auto=format&fit=crop',
    role: 'UNDERGROUND RECONTEXTUALIZATION',
    hardware: 'Boss SP-303 Dr. Sample · Cassette Four-Track Tape · Shure SM58',
    bpm: 92,
    keyShift: '-1 Semitones (F# Minor)',
    primaryQuote: 'Madlib made the beat in a hotel room in Los Angeles on a portable Boss SP-303 with no display screen. DOOM recorded vocals in one continuous take.',
    narrativeText: 'Madlib flipped an obscure accordion motif alongside micro-chopped soul drums on a low-fidelity handheld sampler. DOOM’s internal rhyming scheme weaves seamlessly through the sample cuts, establishing Madvillainy as the definitive masterpiece of 2000s indie hip-hop.',
    stemIsolated: 'Lo-Fi Accordion Loop & Off-Beat Snare',
    chapterTransitionNote: '2004 ↓ 2017: Underground sampling ascends to Pulitzer Prize history as 9th Wonder constructs a multi-generational masterwork for Kendrick Lamar.',
    color: '#0055FF'
  },
  {
    id: 'story-2017',
    chapterNumber: 'CHAPTER 05',
    year: 2017,
    title: 'Kendrick Lamar',
    artist: 'Kendrick Lamar (Prod. 9th Wonder)',
    trackTitle: 'DUCKWORTH.',
    album: 'DAMN.',
    coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=500&auto=format&fit=crop',
    role: 'PULITZER CANONIZATION',
    hardware: 'Akai MPC2000XL · Pro Tools HD · FL Studio Sample Engine',
    bpm: 88,
    keyShift: 'Dynamic Multi-Key Reverse Shifts',
    primaryQuote: 'I played three distinct sample flips for Kendrick. He said, "Don’t stop—put all three together in one song." That became DUCKWORTH.',
    narrativeText: 'On the closing track of DAMN.—the first non-classical, non-jazz album to win the Pulitzer Prize for Music—producer 9th Wonder stitches together three radically different sample sources into a single narrative arc. Decades of sample history converge in a story about destiny, chance, and lineage.',
    stemIsolated: 'Reverse Soul Chop & Multi-Phase Transition',
    chapterTransitionNote: 'CANON COMPLETE: Fifty years of audio history woven through a single continuous thread.',
    color: '#E84C8A'
  }
];

export const ScrollGenealogyMap: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeStoryId, setActiveStoryId] = useState<string>(NARRATIVE_STORY_DATA[0].id);
  const [playingEraId, setPlayingEraId] = useState<string | null>(null);

  const { playTrack } = usePlayer();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end']
  });

  const scaleY = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001
  });

  useEffect(() => {
    if (!containerRef.current) return;

    const storyElements = containerRef.current.querySelectorAll('.story-card');

    storyElements.forEach((el) => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: () => {
          const id = el.getAttribute('data-story-id');
          if (id) setActiveStoryId(id);
        },
        onEnterBack: () => {
          const id = el.getAttribute('data-story-id');
          if (id) setActiveStoryId(id);
        }
      });
    });

    return () => {
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  const handlePlaySampleAudio = (story: StoryChapter) => {
    if (playingEraId === story.id) {
      setPlayingEraId(null);
    } else {
      setPlayingEraId(story.id);
      playTrack({
        id: story.id,
        title: story.trackTitle,
        artist_id: story.artist,
        artist_name: story.artist,
        album_id: story.album,
        lore_count: 8,
        duration: '03:45',
        duration_seconds: 225,
        bpm: story.bpm,
        key_signature: story.keyShift,
        audio_url: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3'
      });
    }
  };

  const scrollToChapter = (chapterId: string) => {
    const el = document.getElementById(chapterId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div ref={containerRef} className="relative w-full my-8 bg-white text-[#111111] py-12 px-4 md:px-8 border-2 border-[var(--ink)] shadow-[6px_6px_0_0_var(--ink)] space-y-12">
      {/* Narrative Header */}
      <div className="max-w-4xl mx-auto text-center space-y-4">
        <div className="inline-flex items-center gap-2 tag-chip bg-[#111111] text-[#CCFF00] font-bold uppercase">
          <span>THE SAMPLE STORY PATH</span>
        </div>

        <h2 className="font-display font-black text-4xl md:text-6xl tracking-tighter text-[var(--ink)] uppercase leading-none">
          NOT A TIMELINE. A STORY.
        </h2>

        <p className="font-editorial italic text-xl md:text-2xl text-[var(--ink-soft)] max-w-3xl mx-auto leading-relaxed">
          Follow the 50-year transformation of a single sound recording—from Memphis soul studios to Southern gothic rap, instrumental turntablism, underground poetry, and Pulitzer-winning storytelling.
        </p>

        {/* Narrative Chain Breadcrumb Bar */}
        <div className="pt-4 border-t-2 border-[var(--ink)] max-w-3xl mx-auto">
          <div className="meta-ink font-bold text-xs mb-3 uppercase">
            NARRATIVE ARC MAP (CLICK ANY CHAPTER TO JUMP):
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 font-mono text-xs font-bold">
            {NARRATIVE_STORY_DATA.map((ch, idx) => (
              <React.Fragment key={`nav-${ch.id}`}>
                <button
                  onClick={() => scrollToChapter(ch.id)}
                  className={`px-3 py-1.5 border-2 transition-all uppercase ${
                    activeStoryId === ch.id
                      ? 'bg-[var(--ink)] text-[var(--acid)] border-[var(--ink)] shadow-[2px_2px_0_0_var(--ink)]'
                      : 'bg-white text-[var(--ink)] border-[var(--ink)] hover:bg-[var(--parchment-deep)]'
                  }`}
                >
                  {ch.year} · {ch.title}
                </button>
                {idx < NARRATIVE_STORY_DATA.length - 1 && (
                  <span className="text-[var(--hyperpop)] font-black">↓</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Main Narrative Story Flow */}
      <div className="max-w-5xl mx-auto relative grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Central Connecting Line */}
        <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-1 bg-neutral-300 -translate-x-1/2 z-0">
          <motion.div
            style={{ scaleY }}
            className="w-full h-full bg-[var(--ink)] origin-top shadow-sm"
          />
        </div>

        {/* Story Chapters */}
        <div className="md:col-span-12 space-y-20 relative z-10">
          {NARRATIVE_STORY_DATA.map((story, idx) => {
            const isEven = idx % 2 === 0;
            const isActive = activeStoryId === story.id;
            const isPlaying = playingEraId === story.id;

            return (
              <div
                key={story.id}
                id={story.id}
                data-story-id={story.id}
                className="space-y-10 scroll-mt-24"
              >
                <div
                  className={`story-card transition-all duration-300 grid grid-cols-1 md:grid-cols-12 gap-6 items-center ${
                    isActive ? 'opacity-100 scale-[1.01]' : 'opacity-80'
                  }`}
                >
                  {/* Left Column: Narrative Analysis */}
                  <div className={`md:col-span-6 ${isEven ? 'md:order-1' : 'md:order-2'}`}>
                    <div className="brutal-card-static bg-white p-6 border-2 border-[var(--ink)] space-y-4 relative overflow-hidden">
                      {/* Chapter Header */}
                      <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--ink)] pb-3">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-black text-2xl" style={{ color: story.color }}>
                            {story.year}
                          </span>
                          <span className="tag-chip font-bold text-[10px] bg-[var(--ink)] text-white">
                            {story.chapterNumber}
                          </span>
                        </div>
                        <span className="meta-ink font-bold text-[10px] uppercase">
                          {story.role}
                        </span>
                      </div>

                      {/* Track Title & Artist */}
                      <div>
                        <span className="tag-chip bg-[var(--acid)] text-black font-bold text-[10px] uppercase mb-1 inline-block">
                          {story.title}
                        </span>
                        <h3 className="font-display font-black text-2xl md:text-3xl leading-tight text-[var(--ink)] uppercase">
                          {story.trackTitle}
                        </h3>
                        <p className="font-editorial italic text-lg text-[var(--ink-soft)] font-bold">
                          by {story.artist} <span className="not-italic text-xs font-mono font-normal">({story.album})</span>
                        </p>
                      </div>

                      {/* Studio Gear & Specs */}
                      <div className="p-3 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] space-y-1 font-mono text-xs">
                        <span className="text-[10px] font-bold uppercase block text-[var(--ink-mute)]">STUDIO HARDWARE & SETUP</span>
                        <p className="font-bold text-[var(--ink)]">{story.hardware}</p>
                      </div>

                      {/* Primary Source Quote */}
                      <blockquote className="editorial-prose border-l-4 border-[var(--hyperpop)] pl-3 my-2 text-base italic bg-[#fffdf6] p-2">
                        "{story.primaryQuote}"
                      </blockquote>

                      {/* Narrative Text */}
                      <p className="font-editorial text-lg text-[var(--ink-soft)] leading-relaxed">
                        {story.narrativeText}
                      </p>

                      {/* Controls & Stem Trigger */}
                      <div className="pt-3 border-t-2 border-[var(--ink)] flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
                        <span className="font-bold uppercase">
                          STEM: <span className="underline">{story.stemIsolated}</span>
                        </span>

                        <button
                          onClick={() => handlePlaySampleAudio(story)}
                          className={`brutal-btn sm ${isPlaying ? 'acid' : 'invert'} font-bold uppercase`}
                        >
                          <span>{isPlaying ? 'PAUSE AUDIO' : 'PLAY CHAPTER CLIP'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Center Node Indicator */}
                  <div className="hidden md:flex md:col-span-2 justify-center items-center relative z-20">
                    <div
                      className={`w-14 h-14 border-2 border-[var(--ink)] flex flex-col items-center justify-center font-display font-black text-xs transition-all duration-300 shadow-[4px_4px_0px_#000] ${
                        isActive ? 'bg-[var(--acid)] text-black' : 'bg-white text-black'
                      }`}
                    >
                      <span>{story.year}</span>
                      <span className="text-[9px] font-mono">CH.{idx + 1}</span>
                    </div>
                  </div>

                  {/* Right Column: Album Artwork & Tech Specs */}
                  <div className={`md:col-span-4 ${isEven ? 'md:order-2' : 'md:order-1'}`}>
                    <div className="brutal-card-static bg-black text-white p-4 space-y-3">
                      <img
                        src={story.coverUrl}
                        alt={story.trackTitle}
                        className="w-full h-48 object-cover border border-white"
                      />

                      <div className="space-y-1 font-mono text-xs">
                        <div className="text-[var(--acid)] font-bold uppercase text-[10px]">
                          TEMPO & KEY SHIFT
                        </div>
                        <p className="font-bold">{story.bpm} BPM · {story.keyShift}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Explicit Narrative Downward Arrow & Transition Note */}
                <div className="my-6 p-4 bg-[var(--parchment-deep)] border-2 border-[var(--ink)] shadow-[3px_3px_0_0_var(--ink)] text-center max-w-xl mx-auto space-y-2">
                  <div className="font-display font-black text-2xl text-[var(--hyperpop)]">↓</div>
                  <p className="font-editorial italic text-base text-[var(--ink)] font-bold leading-snug">
                    {story.chapterTransitionNote}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ScrollGenealogyMap;
