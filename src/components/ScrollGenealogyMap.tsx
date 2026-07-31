import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Track } from '../types';
import { usePlayer } from '../lib/player';

gsap.registerPlugin(ScrollTrigger);

interface SampleEraStory {
  id: string;
  year: number;
  decade: string;
  artist: string;
  trackTitle: string;
  album: string;
  coverUrl: string;
  role: 'ORIGINAL SOURCE' | 'EARLY SAMPLER' | 'GOLDEN ERA FLIP' | 'MODERN METAMORPHOSIS';
  technique: string;
  bpm: number;
  keyShift: string;
  loreQuote: string;
  narrativeText: string;
  audioPreviewUrl?: string;
  stemIsolated: 'Drum Break' | 'Vocal Chop' | 'Horn Stab' | 'Bassline';
  color: string;
}

const SAMPLE_GENEALOGY_DATA: SampleEraStory[] = [
  {
    id: 'era-1973',
    year: 1973,
    decade: '1970s Soul',
    artist: 'Isaac Hayes',
    trackTitle: 'Hung Up On My Baby',
    album: 'Tough Guys OST',
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop',
    role: 'ORIGINAL SOURCE',
    technique: 'Lush Orchestral Arrangement & Melancholic Guitar Riff',
    bpm: 72,
    keyShift: 'Original Key (G Minor)',
    loreQuote: 'Isaac Hayes laid down a 4-bar guitar arpeggio that sounded like autumn rain over Stax Studios.',
    narrativeText: 'Recorded in Memphis, Tennessee, Isaac Hayes created a delicate 4-bar acoustic guitar riff layered over warm brass. Little did he know this 12-second phrase would become the emotional backbone for 90s hip-hop anthems.',
    stemIsolated: 'Vocal Chop',
    color: '#D4AF37'
  },
  {
    id: 'era-1988',
    year: 1988,
    decade: '1980s Golden Era',
    artist: 'Geto Boys',
    trackTitle: 'Mind Playing Tricks on Me',
    album: 'We Can\'t Be Stopped',
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop',
    role: 'EARLY SAMPLER',
    technique: 'Direct 4-Bar Loop + Heavy 808 Kick Layering',
    bpm: 94,
    keyShift: '+2 Semitones (A Minor)',
    loreQuote: 'Scarface heard the Hayes record at 3 AM and immediately chopped it on an E-mu SP-1200.',
    narrativeText: 'Producer Willie D and Scarface sped up Isaac Hayes’ original tape by 15%, pitch-shifting it into A Minor. By overlaying a raw TR-808 kick, they created the haunting, paranoid soundscape of Southern Hip Hop history.',
    stemIsolated: 'Drum Break',
    color: '#FF1493'
  },
  {
    id: 'era-2001',
    year: 2001,
    decade: '2000s Soul Chop',
    artist: 'Jay-Z (Prod. Just Blaze)',
    trackTitle: 'Ain\'t No Love (In the Heart of the City)',
    album: 'The Blueprint',
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop',
    role: 'GOLDEN ERA FLIP',
    technique: 'Micro-Chop & Pitch-Shifted Vocal Hook',
    bpm: 88,
    keyShift: '+4 Semitones (B Minor)',
    loreQuote: 'The vocal chop was filtered down to 300Hz to give it that tape-saturated soul texture.',
    narrativeText: 'During the legendary Blueprint sessions, producers took individual 1/16th note slices of the guitar stem, speeding up the vocal hook until it sounded like a choir floating inside a stadium.',
    stemIsolated: 'Bassline',
    color: '#CCFF00'
  },
  {
    id: 'era-2019',
    year: 2019,
    decade: 'Modern Alternative',
    artist: 'Tyler, The Creator',
    trackTitle: 'A BOY IS A GUN*',
    album: 'IGOR',
    coverUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=500&auto=format&fit=crop',
    role: 'MODERN METAMORPHOSIS',
    technique: 'Analog Tape Reverse, Granular Pitch Shift & Polyphonic Synth Overlay',
    bpm: 78,
    keyShift: '-3 Semitones (E Minor)',
    loreQuote: 'Tyler ran the 1973 guitar through a Roland RE-201 Space Echo and reversed the tail end of the phrase.',
    narrativeText: 'In a complete sonic overhaul, Tyler inverted the original melody using reverse granular synthesis. The original 1973 Memphis guitar line was transformed into a shimmering, distorted synth-like tapestry for IGOR.',
    stemIsolated: 'Horn Stab',
    color: '#0055FF'
  }
];

export const ScrollGenealogyMap: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineLineRef = useRef<HTMLDivElement>(null);

  const [activeStoryId, setActiveStoryId] = useState<string>(SAMPLE_GENEALOGY_DATA[0].id);
  const [playingEraId, setPlayingEraId] = useState<string | null>(null);

  const { playTrack } = usePlayer();

  // Scroll Progress with Framer Motion
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end']
  });

  const scaleY = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  useEffect(() => {
    if (!containerRef.current) return;

    // GSAP ScrollTrigger for each timeline node card
    const storyElements = containerRef.current.querySelectorAll('.story-card');

    storyElements.forEach((el) => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 60%',
        end: 'bottom 40%',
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

  const handlePlaySampleAudio = (story: SampleEraStory) => {
    if (playingEraId === story.id) {
      setPlayingEraId(null);
    } else {
      setPlayingEraId(story.id);
      // Play dummy track preview or real track via context
      playTrack({
        id: story.id,
        title: story.trackTitle,
        artist_id: story.artist,
        artist_name: story.artist,
        album_id: story.album,
        lore_count: 5,
        duration: '3:30',
        duration_seconds: 210,
        bpm: story.bpm,
        key_signature: story.keyShift,
        audio_url: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3'
      });
    }
  };

  return (
    <div ref={containerRef} className="relative w-full my-12 bg-[#F4F0EA] text-[#111111] py-16 px-4 md:px-8 border-t-2 border-b-2 border-[var(--ink)]">
      {/* Title Header */}
      <div className="max-w-4xl mx-auto text-center mb-16 space-y-3">
        <div className="inline-flex items-center gap-2 tag-chip bg-[#111111] text-[#CCFF00] font-bold">
          <span>Sample Lineage Odyssey</span>
        </div>
        <h2 className="font-display font-black text-4xl md:text-6xl tracking-tighter text-[var(--ink)]">
          Fifty Years of a Single Sample
        </h2>
        <p className="font-editorial italic text-xl md:text-2xl text-[var(--ink-soft)] max-w-2xl mx-auto">
          Scroll through time to trace how Isaac Hayes’ 1973 guitar phrase evolved across five decades of recorded music.
        </p>

        <div className="pt-4 flex justify-center items-center gap-2 text-xs font-mono font-bold uppercase text-[var(--ink-mute)] animate-bounce">
          <span>↓ Scroll to begin narrative voyage</span>
        </div>
      </div>

      {/* Main Timeline Grid */}
      <div className="max-w-5xl mx-auto relative grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Animated Vertical Line in Middle */}
        <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-1 bg-neutral-300 -translate-x-1/2 z-0">
          <motion.div
            style={{ scaleY }}
            className="w-full h-full bg-[var(--ink)] origin-top shadow-sm"
          />
        </div>

        {/* Timeline Story Cards */}
        <div className="md:col-span-12 space-y-24 relative z-10">
          {SAMPLE_GENEALOGY_DATA.map((story, idx) => {
            const isEven = idx % 2 === 0;
            const isActive = activeStoryId === story.id;
            const isPlaying = playingEraId === story.id;

            return (
              <div
                key={story.id}
                data-story-id={story.id}
                className={`story-card transition-all duration-500 grid grid-cols-1 md:grid-cols-12 gap-6 items-center ${
                  isActive ? 'opacity-100 scale-100' : 'opacity-70 scale-98'
                }`}
              >
                {/* Left Column (or Right on alternating) */}
                <div
                  className={`md:col-span-6 ${
                    isEven ? 'md:order-1' : 'md:order-2'
                  }`}
                >
                  <div className="brutal-card-static bg-white p-6 shadow-2xl border-2 border-[var(--ink)] space-y-4 relative overflow-hidden">
                    {/* Top Era Chip & Year */}
                    <div className="flex items-center justify-between gap-2 border-b-2 border-[var(--ink)] pb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-black text-2xl" style={{ color: story.color }}>
                          {story.year}
                        </span>
                        <span className="tag-chip font-bold text-[10px] bg-[var(--parchment)]">
                          {story.decade}
                        </span>
                      </div>
                      <span className="meta-ink font-bold text-[10px] uppercase">
                        {story.role}
                      </span>
                    </div>

                    {/* Artist & Track */}
                    <div>
                      <h3 className="font-display font-black text-2xl md:text-3xl leading-tight text-[var(--ink)]">
                        {story.trackTitle}
                      </h3>
                      <p className="font-editorial italic text-lg text-[var(--ink-soft)] font-bold">
                        by {story.artist} <span className="not-italic text-xs font-mono font-normal">({story.album})</span>
                      </p>
                    </div>

                    {/* Technique Breakdown Badges */}
                    <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                      <div className="p-2 bg-[var(--parchment)] border border-[var(--ink)]">
                        <span className="text-[10px] font-bold uppercase block text-[var(--ink-mute)]">BPM & Tempo</span>
                        <span className="font-bold">{story.bpm} BPM</span>
                      </div>
                      <div className="p-2 bg-[var(--parchment)] border border-[var(--ink)]">
                        <span className="text-[10px] font-bold uppercase block text-[var(--ink-mute)]">Key Pitch Shift</span>
                        <span className="font-bold">{story.keyShift}</span>
                      </div>
                    </div>

                    {/* Lore Quote */}
                    <blockquote className="editorial-prose border-l-4 border-[#FF1493] pl-3 my-2 text-base italic bg-[#fffdf6] p-2">
                      "{story.loreQuote}"
                    </blockquote>

                    {/* Narrative Description */}
                    <p className="font-editorial text-lg text-[var(--ink-soft)] leading-relaxed">
                      {story.narrativeText}
                    </p>

                    {/* Interactive Audio Stem Isolation Button */}
                    <div className="pt-3 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold uppercase">
                          Stem: <span className="underline">{story.stemIsolated}</span>
                        </span>
                      </div>

                      <button
                        onClick={() => handlePlaySampleAudio(story)}
                        className={`brutal-btn brutal-btn-sm ${isPlaying ? 'acid' : 'invert'} font-bold text-xs uppercase`}
                      >
                        <span>{isPlaying ? '❚❚ Pause Sample' : '► Play Sample Clip'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Center Node Indicator (Mobile/Desktop) */}
                <div className="hidden md:flex md:col-span-2 justify-center items-center relative z-20">
                  <div
                    className={`w-12 h-12 rounded-none border-2 border-[var(--ink)] flex items-center justify-center font-display font-black text-sm transition-all duration-300 shadow-[3px_3px_0px_#000] ${
                      isActive ? 'bg-[#CCFF00] text-black scale-125' : 'bg-white text-black'
                    }`}
                  >
                    {story.year.toString().slice(2)}
                  </div>
                </div>

                {/* Right/Left Image & Sonic Wave Visualizer */}
                <div
                  className={`md:col-span-4 ${
                    isEven ? 'md:order-2' : 'md:order-1'
                  }`}
                >
                  <div className="brutal-card-static bg-black text-white p-4 space-y-3">
                    <img
                      src={story.coverUrl}
                      alt={story.trackTitle}
                      className="w-full h-44 object-cover border border-white filter grayscale hover:grayscale-0 transition-all duration-300"
                    />

                    {/* Sonic Transformation Spec */}
                    <div className="meta space-y-1">
                      <div className="text-[var(--acid)] font-bold uppercase flex items-center gap-1">
                        <span>Chop Technique:</span>
                      </div>
                      <p className="font-editorial italic text-sm text-[var(--parchment-deep)]/90">{story.technique}</p>
                    </div>

                    {/* Dynamic Simulated Equalizer Bars when playing */}
                    {isPlaying && (
                      <div className="flex items-end gap-1 h-8 pt-2">
                        {[40, 80, 50, 90, 30, 100, 60, 85, 45, 95, 70, 30].map((h, i) => (
                          <motion.div
                            key={i}
                            animate={{ height: ['20%', `${h}%`, '20%'] }}
                            transition={{ repeat: Infinity, duration: 0.6 + i * 0.1 }}
                            className="flex-1 bg-[#FF1493] border border-black"
                          />
                        ))}
                      </div>
                    )}
                  </div>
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
