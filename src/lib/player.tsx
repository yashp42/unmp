import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Track, TimestampAnnotation } from '../types';

interface PlayerContextType {
  currentTrack: Track | null;
  queue: Track[];
  queueIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  speed: number;
  ambientCrackle: boolean;
  isSynthFallback: boolean;
  activeAnnotation: TimestampAnnotation | null;
  isQueueDrawerOpen: boolean;
  analyserNode: AnalyserNode | null;
  playTrack: (track: Track, newQueue?: Track[]) => void;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  seek: (seconds: number) => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  setSpeed: (speed: number) => void;
  toggleAmbientCrackle: () => void;
  setIsQueueDrawerOpen: (open: boolean) => void;
  jumpToTimestamp: (ts: TimestampAnnotation) => void;
  closePlayer: () => void;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [queueIndex, setQueueIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(240);
  const [volume, setVolumeState] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [speed, setSpeedState] = useState<number>(1.0);
  const [ambientCrackle, setAmbientCrackle] = useState<boolean>(false);
  const [isSynthFallback, setIsSynthFallback] = useState<boolean>(false);
  const [activeAnnotation, setActiveAnnotation] = useState<TimestampAnnotation | null>(null);
  const [isQueueDrawerOpen, setIsQueueDrawerOpen] = useState<boolean>(false);

  // Audio refs & Web Audio API nodes
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const synthOscRef = useRef<OscillatorNode | null>(null);
  const synthGainRef = useRef<GainNode | null>(null);
  const crackleNodeRef = useRef<AudioNode | null>(null);
  const timerRef = useRef<any>(null);

  // Initialize HTMLAudioElement & AudioContext on first user interaction
  const initAudioCtx = () => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyserRef.current = analyser;
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  // Vinyl Crackle Noise Generator using Web Audio API
  useEffect(() => {
    if (ambientCrackle) {
      initAudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx) {
        // Buffer size 2 seconds of noise with random clicks
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          if (Math.random() < 0.002) {
            output[i] = (Math.random() * 2 - 1) * 0.4; // crackle pop
          } else {
            output[i] = (Math.random() * 2 - 1) * 0.015; // tape hiss
          }
        }
        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1200;

        const gain = ctx.createGain();
        gain.gain.value = 0.08 * (isMuted ? 0 : volume);

        whiteNoise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        whiteNoise.start();

        crackleNodeRef.current = whiteNoise;
      }
    } else {
      if (crackleNodeRef.current) {
        try {
          (crackleNodeRef.current as any).stop();
        } catch (e) {}
        crackleNodeRef.current = null;
      }
    }
  }, [ambientCrackle, volume, isMuted]);

  // Handle Play Track
  const playTrack = (track: Track, newQueue?: Track[]) => {
    initAudioCtx();
    setCurrentTrack(track);
    setDuration(track.duration_seconds || 240);
    setCurrentTime(0);
    setActiveAnnotation(null);

    if (newQueue) {
      setQueue(newQueue);
      const idx = newQueue.findIndex((t) => t.id === track.id);
      setQueueIndex(idx !== -1 ? idx : 0);
    } else if (!queue.some((t) => t.id === track.id)) {
      setQueue([track]);
      setQueueIndex(0);
    } else {
      const idx = queue.findIndex((t) => t.id === track.id);
      setQueueIndex(idx !== -1 ? idx : 0);
    }

    const audioUrl = track.audio_url || track.preview_url;

    // Check if audio URL is real
    if (audioUrl) {
      setIsSynthFallback(false);
      stopSynth();

      if (!audioElementRef.current) {
        audioElementRef.current = new Audio();
      }

      const audio = audioElementRef.current;
      audio.src = audioUrl;
      audio.playbackRate = speed;
      audio.volume = isMuted ? 0 : volume;

      audio.play().then(() => {
        setIsPlaying(true);
      }).catch((err) => {
        console.warn('Audio play error, using synth fallback:', err);
        startSynthFallback(track);
      });
    } else {
      // Use Synthesizer Fallback Engine
      startSynthFallback(track);
    }
  };

  const startSynthFallback = (track: Track) => {
    initAudioCtx();
    setIsSynthFallback(true);
    setIsPlaying(true);

    const ctx = audioCtxRef.current;
    if (ctx) {
      stopSynth();

      // Create ambient warm tone oscillator
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      // Frequency based on track title length / hash
      const baseFreq = 180 + ((track.title.length * 17) % 320);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, ctx.currentTime);

      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12 * (isMuted ? 0 : volume), ctx.currentTime + 1);

      osc.connect(filter);
      if (analyserRef.current) {
        filter.connect(analyserRef.current);
        analyserRef.current.connect(ctx.destination);
      } else {
        filter.connect(ctx.destination);
      }

      osc.start();
      synthOscRef.current = osc;
      synthGainRef.current = gain;
    }
  };

  const stopSynth = () => {
    if (synthOscRef.current) {
      try {
        synthOscRef.current.stop();
        synthOscRef.current.disconnect();
      } catch (e) {}
      synthOscRef.current = null;
    }
  };

  // Timer loop for time progress & timestamp tracking
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= duration) {
            nextTrack();
            return 0;
          }
          return prev + 1;
        });
      }, 1000 / speed);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, duration, speed, queueIndex, queue.length]);

  // Check timestamp annotations
  useEffect(() => {
    if (currentTrack?.timestamps && currentTrack.timestamps.length > 0) {
      const matched = currentTrack.timestamps.find(
        (ts) => Math.abs(ts.time_seconds - currentTime) <= 2
      );
      if (matched && matched.id !== activeAnnotation?.id) {
        setActiveAnnotation(matched);
      }
    }
  }, [currentTime, currentTrack]);

  const togglePlay = () => {
    if (!currentTrack) return;
    if (isPlaying) {
      setIsPlaying(false);
      if (audioElementRef.current) audioElementRef.current.pause();
      if (audioCtxRef.current) audioCtxRef.current.suspend();
    } else {
      setIsPlaying(true);
      if (audioCtxRef.current) audioCtxRef.current.resume();
      if (!isSynthFallback && audioElementRef.current) {
        audioElementRef.current.play().catch(() => startSynthFallback(currentTrack));
      } else if (isSynthFallback) {
        startSynthFallback(currentTrack);
      }
    }
  };

  const nextTrack = () => {
    if (queue.length === 0) return;
    const nextIdx = (queueIndex + 1) % queue.length;
    setQueueIndex(nextIdx);
    playTrack(queue[nextIdx], queue);
  };

  const prevTrack = () => {
    if (queue.length === 0) return;
    const prevIdx = (queueIndex - 1 + queue.length) % queue.length;
    setQueueIndex(prevIdx);
    playTrack(queue[prevIdx], queue);
  };

  const addToQueue = (track: Track) => {
    setQueue((prev) => [...prev, track]);
  };

  const removeFromQueue = (index: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== index));
    if (index === queueIndex) {
      nextTrack();
    } else if (index < queueIndex) {
      setQueueIndex((prev) => prev - 1);
    }
  };

  const clearQueue = () => {
    setQueue([]);
    setQueueIndex(0);
  };

  const seek = (seconds: number) => {
    setCurrentTime(seconds);
    if (audioElementRef.current) {
      audioElementRef.current.currentTime = seconds;
    }
  };

  const setVolume = (vol: number) => {
    setVolumeState(vol);
    setIsMuted(vol === 0);
    if (audioElementRef.current) {
      audioElementRef.current.volume = vol;
    }
    if (synthGainRef.current && audioCtxRef.current) {
      synthGainRef.current.gain.setValueAtTime(0.12 * vol, audioCtxRef.current.currentTime);
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      setVolume(volume || 0.8);
    } else {
      setIsMuted(true);
      if (audioElementRef.current) audioElementRef.current.volume = 0;
      if (synthGainRef.current && audioCtxRef.current) {
        synthGainRef.current.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
      }
    }
  };

  const setSpeed = (spd: number) => {
    setSpeedState(spd);
    if (audioElementRef.current) {
      audioElementRef.current.playbackRate = spd;
    }
  };

  const toggleAmbientCrackle = () => {
    setAmbientCrackle(!ambientCrackle);
  };

  const jumpToTimestamp = (ts: TimestampAnnotation) => {
    seek(ts.time_seconds);
    setActiveAnnotation(ts);
    setIsPlaying(true);
  };

  const closePlayer = () => {
    setIsPlaying(false);
    stopSynth();
    if (audioElementRef.current) {
      audioElementRef.current.pause();
    }
    setCurrentTrack(null);
  };

  return (
    <PlayerContext.Provider
      value={{
        currentTrack,
        queue,
        queueIndex,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        speed,
        ambientCrackle,
        isSynthFallback,
        activeAnnotation,
        isQueueDrawerOpen,
        analyserNode: analyserRef.current,
        playTrack,
        togglePlay,
        nextTrack,
        prevTrack,
        addToQueue,
        removeFromQueue,
        clearQueue,
        seek,
        setVolume,
        toggleMute,
        setSpeed,
        toggleAmbientCrackle,
        setIsQueueDrawerOpen,
        jumpToTimestamp,
        closePlayer
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
};
