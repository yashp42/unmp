import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  SkipForward,
  SkipBack,
  Sparkles,
  Info,
  Radio,
  X,
  ListMusic,
  Trash2,
  Music2,
  Cpu,
  ChevronUp,
  ChevronDown,
  Share2,
  ExternalLink,
  Check
} from 'lucide-react';
import { usePlayer } from '../lib/player';

export const AudioPlayerBar: React.FC = () => {
  const {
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
    analyserNode,
    togglePlay,
    nextTrack,
    prevTrack,
    removeFromQueue,
    clearQueue,
    seek,
    setVolume,
    toggleMute,
    setSpeed,
    toggleAmbientCrackle,
    setIsQueueDrawerOpen,
    jumpToTimestamp,
    closePlayer,
    playTrack
  } = usePlayer();

  const [isMobileExpanded, setIsMobileExpanded] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleExportPlaylist = (platform: 'Spotify' | 'Apple Music') => {
    const trackNames = queue.length > 0 ? queue.map((t) => `${t.title} - ${t.artist_name}`).join('\n') : `${currentTrack?.title} - ${currentTrack?.artist_name}`;
    navigator.clipboard.writeText(trackNames);
    setExportNotice(`Exported breakdown tree to ${platform}! Tracklist copied to clipboard.`);
    setTimeout(() => setExportNotice(''), 3000);
  };


  // Canvas Live Waveform Visualizer
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dataArray = new Uint8Array(32);

    const renderWaveform = () => {
      animationFrameId = requestAnimationFrame(renderWaveform);
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      if (analyserNode && isPlaying) {
        analyserNode.getByteFrequencyData(dataArray);
      } else if (isPlaying) {
        // Fallback synthetic frequency animation
        for (let i = 0; i < 32; i++) {
          dataArray[i] = Math.floor(Math.sin(Date.now() / 150 + i) * 60 + 100);
        }
      } else {
        dataArray.fill(12);
      }

      const barWidth = (width / 32) - 1;
      let x = 0;

      for (let i = 0; i < 32; i++) {
        const barHeight = (dataArray[i] / 255) * height;
        ctx.fillStyle = isSynthFallback ? '#ff1493' : '#e2f952';
        ctx.fillRect(x, height - barHeight, barWidth, barHeight);
        x += barWidth + 1;
      }
    };

    renderWaveform();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [analyserNode, isPlaying, isSynthFallback]);

  if (!currentTrack) return null;

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = Math.floor(secs % 60);
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  const timestamps = currentTrack.timestamps || [];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--ink)] text-[var(--parchment)] border-t-2 border-[var(--ink)] shadow-2xl px-4 py-3 md:px-8">
      {/* Active Timestamp Annotation Banner */}
      {activeAnnotation && (
        <div className="max-w-7xl mx-auto mb-2 bg-[var(--acid)] text-[var(--ink)] px-3 py-1.5 flex items-center justify-between text-xs font-mono border border-[var(--ink)]">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="bg-[var(--ink)] text-[var(--acid)] px-1.5 py-0.5 tag-chip font-bold">
              {activeAnnotation.timestamp}
            </span>
            <span className="font-bold uppercase truncate">{activeAnnotation.title}:</span>
            <span className="truncate italic">{activeAnnotation.annotation}</span>
          </div>
          <button
            onClick={() => jumpToTimestamp({ ...activeAnnotation, id: '' })}
            className="p-0.5 hover:bg-black/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Synthesizer Fallback Warning Badge */}
      {isSynthFallback && (
        <div className="max-w-7xl mx-auto mb-2 bg-[var(--hyperpop)] text-white px-3 py-1 meta flex items-center justify-between border border-[var(--ink)]">
          <div className="flex items-center gap-2">
            <Cpu size={14} className="animate-pulse" />
            <span className="font-bold">SYNTHESIZED AMBIENT AUDIO ENGINE ACTIVE</span>
            <span className="hidden sm:inline italic opacity-90">— Generating live lo-fi harmonic tones for preview</span>
          </div>
        </div>
      )}

      {/* Export Notice Banner */}
      {exportNotice && (
        <div className="max-w-7xl mx-auto mb-2 bg-[#1db954] text-black meta font-bold px-3 py-1.5 flex items-center justify-between border border-[var(--ink)]">
          <div className="flex items-center gap-2">
            <Check size={14} />
            <span>{exportNotice}</span>
          </div>
          <button onClick={() => setExportNotice('')} className="p-0.5 hover:bg-black/10">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Mobile Bar Header (Visible on Mobile) */}
      <div className="flex md:hidden items-center justify-between gap-2 pb-2 mb-2 border-b border-[var(--parchment)]/20">
        <button
          onClick={() => setIsMobileExpanded(!isMobileExpanded)}
          className="flex items-center gap-2 meta-ink text-[var(--acid)] hover:underline"
        >
          {isMobileExpanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          <span>{isMobileExpanded ? 'Hide Full Player' : 'Expand Audio Player & Controls'}</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleExportPlaylist('Spotify')}
            className="brutal-btn sm spotify !py-0.5 !px-2"
            title="Export Breakdown Tree to Spotify"
          >
            Spotify
          </button>
          <button
            onClick={() => handleExportPlaylist('Apple Music')}
            className="brutal-btn sm danger !py-0.5 !px-2"
            title="Export Breakdown Tree to Apple Music"
          >
            Apple
          </button>
        </div>
      </div>

      <div className={`max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 ${isMobileExpanded ? 'flex' : 'hidden md:flex'}`}>

        {/* Track Metadata & Live Waveform Canvas */}
        <div className="flex items-center gap-3 min-w-0 w-full md:w-1/4">
          <div className="w-12 h-12 bg-black/60 border border-[var(--parchment)]/30 flex flex-col items-center justify-center flex-shrink-0 relative group p-1">
            <canvas ref={canvasRef} width={40} height={28} className="w-full h-7 mb-0.5" />
            <div className="flex items-center justify-between w-full meta text-[9px] text-[var(--parchment)]/70 px-0.5">
              <span>{isSynthFallback ? 'SYNTH' : 'PCM'}</span>
              <Radio className={`w-2.5 h-2.5 ${isPlaying ? 'text-[var(--acid)] animate-pulse' : 'opacity-40'}`} />
            </div>
            {ambientCrackle && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[var(--acid)] rounded-full border border-[var(--ink)]" title="Tape Hiss Active" />
            )}
          </div>

          <div className="min-w-0">
            <h4 className="font-display font-bold text-sm truncate text-[var(--parchment)] flex items-center gap-1.5">
              <span>{currentTrack.title}</span>
            </h4>
            <p className="meta text-[var(--parchment)]/70 truncate">
              {currentTrack.artist_name}
            </p>
            {currentTrack.key_line && (
              <p className="font-editorial italic text-xs text-[var(--parchment)]/80 truncate mt-0.5">
                "{currentTrack.key_line}"
              </p>
            )}
          </div>
        </div>

        {/* Controls & Scrubber */}
        <div className="flex flex-col items-center gap-1.5 w-full md:w-2/4">
          <div className="flex items-center gap-4">
            <button
              onClick={prevTrack}
              className="text-neutral-400 hover:text-white transition-colors"
              title="Previous Track"
              aria-label="Previous Track"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-10 h-10 bg-[#e2f952] text-[#111111] hover:bg-white flex items-center justify-center font-bold transition-all transform active:scale-95"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            <button
              onClick={nextTrack}
              className="text-neutral-400 hover:text-white transition-colors"
              title="Next Track"
              aria-label="Next Track"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            {/* Speed Toggle */}
            <button
              onClick={() => {
                const speeds = [0.75, 1.0, 1.25];
                const nextIdx = (speeds.indexOf(speed) + 1) % speeds.length;
                setSpeed(speeds[nextIdx]);
              }}
              className="px-1.5 py-0.5 border border-neutral-700 text-[10px] font-mono text-neutral-300 hover:text-white hover:border-neutral-500 rounded"
              title="Speed Modulator"
              aria-label={`Playback speed: ${speed}x. Click to change.`}
            >
              {speed}x
            </button>
          </div>

          {/* Scrubber */}
          <div className="w-full flex items-center gap-2">
            <span className="text-[11px] font-mono text-neutral-400 w-10 text-right">
              {formatTime(currentTime)}
            </span>

            <div className="relative flex-1 flex items-center">
              <input
                type="range"
                min={0}
                max={duration || 240}
                value={currentTime}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Track progress"
                aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration || 240)}`}
                className="w-full h-1.5 bg-neutral-800 appearance-none cursor-pointer accent-[#e2f952] focus:outline-none"
              />

              {timestamps.map((ts) => {
                const pct = (ts.time_seconds / (duration || 240)) * 100;
                return (
                  <button
                    key={ts.id}
                    onClick={() => jumpToTimestamp(ts)}
                    style={{ left: `${Math.min(96, Math.max(2, pct))}%` }}
                    className="absolute top-1/2 -translate-y-1/2 w-2 h-2 bg-[#ff1493] border border-white hover:scale-150 transition-transform rounded-full group/pin"
                    title={`${ts.timestamp} - ${ts.title}`}
                    aria-label={`Jump to ${ts.timestamp} - ${ts.title}`}
                  >
                    <div className="hidden group-hover/pin:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-black text-white text-[10px] font-mono px-2 py-1 whitespace-nowrap z-50 border border-neutral-700">
                      {ts.timestamp}: {ts.title}
                    </div>
                  </button>
                );
              })}
            </div>

            <span className="text-[11px] font-mono text-neutral-400 w-10">
              {formatTime(duration || 240)}
            </span>
          </div>
        </div>

        {/* Volume & Drawer Toggles */}
        <div className="flex items-center justify-end gap-3 w-full md:w-1/4">
          {/* Volume Control */}
          <div className="hidden sm:flex items-center gap-1.5">
            <button onClick={toggleMute} className="text-neutral-400 hover:text-white" aria-label={isMuted ? 'Unmute' : 'Mute'}>
              {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volume level"
              className="w-16 h-1 bg-neutral-800 appearance-none cursor-pointer accent-[#e2f952]"
            />
          </div>

          {/* Streaming Playlist Export */}
          <div className="hidden xl:flex items-center gap-1 border-r border-neutral-800 pr-2">
            <button
              onClick={() => handleExportPlaylist('Spotify')}
              className="px-2 py-1 bg-[#1db954] text-black text-[10px] font-mono font-bold uppercase rounded hover:opacity-90 flex items-center gap-1"
              title="Export Breakdown Tree / Queue to Spotify Playlist"
            >
              <ExternalLink size={10} />
              <span>Spotify</span>
            </button>
            <button
              onClick={() => handleExportPlaylist('Apple Music')}
              className="px-2 py-1 bg-[#fa243c] text-white text-[10px] font-mono font-bold uppercase rounded hover:opacity-90 flex items-center gap-1"
              title="Export Breakdown Tree / Queue to Apple Music Playlist"
            >
              <ExternalLink size={10} />
              <span>Apple</span>
            </button>
          </div>

          {/* Tape Hiss Toggle */}

          <button
            onClick={toggleAmbientCrackle}
            className={`px-2 py-1 text-xs font-mono border transition-all flex items-center gap-1.5 ${
              ambientCrackle
                ? 'bg-neutral-800 border-[#e2f952] text-[#e2f952]'
                : 'border-neutral-700 text-neutral-400 hover:text-white'
            }`}
            title="Analog Tape Hiss Atmosphere"
          >
            <Radio className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Tape Hiss</span>
          </button>

          {/* Queue Drawer Toggle */}
          <button
            onClick={() => setIsQueueDrawerOpen(!isQueueDrawerOpen)}
            className={`p-1.5 text-xs font-mono border transition-colors flex items-center gap-1 ${
              isQueueDrawerOpen
                ? 'bg-[#e2f952] text-black border-[#e2f952]'
                : 'border-neutral-700 text-neutral-300 hover:text-white'
            }`}
            title="Queue & Upcoming Tracks"
          >
            <ListMusic className="w-4 h-4" />
            {queue.length > 0 && <span className="font-bold text-[10px]">({queue.length})</span>}
          </button>

          {/* Close Player */}
          <button onClick={closePlayer} className="text-neutral-500 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Slide-out Queue Drawer */}
      {isQueueDrawerOpen && (
        <div className="max-w-7xl mx-auto mt-3 pt-3 border-t border-neutral-800 bg-neutral-900/90 p-4 border border-neutral-700 animate-fade-in">
          <div className="flex items-center justify-between mb-3 border-b border-neutral-800 pb-2">
            <div className="flex items-center gap-2">
              <Music2 size={16} className="text-[#e2f952]" />
              <span className="font-bold text-sm tracking-tight">UPCOMING QUEUE ({queue.length})</span>
            </div>
            {queue.length > 0 && (
              <button
                onClick={clearQueue}
                className="text-xs text-neutral-400 hover:text-red-400 flex items-center gap-1"
              >
                <Trash2 size={12} />
                <span>Clear Queue</span>
              </button>
            )}
          </div>

          {queue.length === 0 ? (
            <p className="text-xs font-mono text-neutral-500 italic py-2">No tracks in queue. Play any track or album to add items.</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {queue.map((track, idx) => (
                <div
                  key={`${track.id}-${idx}`}
                  className={`flex items-center justify-between p-2 text-xs border transition-colors ${
                    idx === queueIndex
                      ? 'bg-neutral-800 border-[#e2f952] text-white font-bold'
                      : 'bg-black/40 border-neutral-800 text-neutral-300 hover:bg-neutral-800'
                  }`}
                >
                  <button
                    onClick={() => playTrack(track, queue)}
                    className="flex items-center gap-3 flex-1 text-left truncate"
                  >
                    <span className="font-mono text-[10px] text-neutral-500 w-4">{idx + 1}</span>
                    <span className="truncate">{track.title}</span>
                    <span className="text-[10px] font-mono text-neutral-400 truncate">— {track.artist_name}</span>
                  </button>

                  <button
                    onClick={() => removeFromQueue(idx)}
                    className="text-neutral-500 hover:text-red-400 p-1"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
