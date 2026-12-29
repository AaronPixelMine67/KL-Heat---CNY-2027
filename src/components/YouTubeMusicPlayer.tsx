import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Music, Pause, Play, SkipForward, Volume2, VolumeX } from 'lucide-react';

interface YouTubeMusicPlayerProps {
  active: boolean; // starts playing once player enters game
  muted: boolean;
  onToggleMute: () => void;
}

const PLAYLIST = [
  { id: '-8gCyWvD4OQ', label: 'CNY Track 1' },
  { id: 'YlqrKHO1f4A', label: 'CNY Track 2' },
  { id: 'Hf5ntgVN2mw', label: 'CNY Track 3' },
  { id: 'PK8FFxuNODI', label: 'CNY Track 4' },
  { id: 'CDoDDVeSYxA', label: 'CNY Track 5' },
  { id: 'bGJZrN9tPuI', label: 'CNY Track 6' },
  { id: 'EE0lCL8yQfw', label: 'CNY Track 7' },
  { id: '-TOUWTK762I', label: 'CNY Track 8' },
  { id: 'SYc8p7FmDQA', label: 'CNY Track 9' },
  { id: '7CRrAen8Vdw', label: 'CNY Track 10' },
  { id: 'G9eD9l90VXM', label: 'CNY Track 11' },
  { id: 'Fxqv9xdLMG4', label: 'CNY Track 12' },
  { id: '8cuOdyHO43o', label: 'CNY Track 13' },
];

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          height: string | number;
          width: string | number;
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayer }) => void;
            onStateChange?: (e: { data: number; target: YTPlayer }) => void;
            onError?: () => void;
          };
        },
      ) => YTPlayer;
      PlayerState?: { ENDED: number; PLAYING: number; PAUSED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  nextVideo: () => void;
  loadVideoById: (id: string) => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (vol: number) => void;
  destroy: () => void;
}

export function YouTubeMusicPlayer({ active, muted, onToggleMute }: YouTubeMusicPlayerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const [trackIdx, setTrackIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const trackIdxRef = useRef(0);
  trackIdxRef.current = trackIdx;

  // Load official YouTube IFrame API once and create player
  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    const initPlayer = () => {
      if (cancelled || !hostRef.current || !window.YT?.Player || playerRef.current) return;
      playerRef.current = new window.YT.Player(hostRef.current, {
        width: 220,
        height: 124,
        videoId: PLAYLIST[0].id,
        playerVars: {
          autoplay: 1,
          controls: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            readyRef.current = true;
            e.target.setVolume(45);
            if (muted) e.target.mute();
            else e.target.unMute();
            try {
              e.target.playVideo();
              setPlaying(true);
            } catch {
              setPlaying(false);
            }
          },
          onStateChange: (e) => {
            if (cancelled) return;
            const ENDED = window.YT?.PlayerState?.ENDED ?? 0;
            const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
            const PAUSED = window.YT?.PlayerState?.PAUSED ?? 2;
            if (e.data === PLAYING) setPlaying(true);
            else if (e.data === PAUSED) setPlaying(false);
            else if (e.data === ENDED) {
              const next = (trackIdxRef.current + 1) % PLAYLIST.length;
              setTrackIdx(next);
              e.target.loadVideoById(PLAYLIST[next].id);
            }
          },
          onError: () => {
            if (cancelled) return;
            const next = (trackIdxRef.current + 1) % PLAYLIST.length;
            setTrackIdx(next);
            playerRef.current?.loadVideoById(PLAYLIST[next].id);
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        initPlayer();
      };
      if (!document.getElementById('yt-iframe-api')) {
        const s = document.createElement('script');
        s.id = 'yt-iframe-api';
        s.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(s);
      }
    }

    return () => {
      cancelled = true;
      readyRef.current = false;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => {
    if (!readyRef.current || !playerRef.current) return;
    if (muted) playerRef.current.mute();
    else playerRef.current.unMute();
  }, [muted]);

  const handleTogglePlay = () => {
    const p = playerRef.current;
    if (!p || !readyRef.current) return;
    if (playing) {
      p.pauseVideo();
      setPlaying(false);
    } else {
      p.playVideo();
      setPlaying(true);
    }
  };

  const handleNext = () => {
    const next = (trackIdx + 1) % PLAYLIST.length;
    setTrackIdx(next);
    if (readyRef.current && playerRef.current) {
      playerRef.current.loadVideoById(PLAYLIST[next].id);
      setPlaying(true);
    }
  };

  if (!active) return null;

  return (
    <div
      className="pointer-events-auto fixed bottom-5 right-[216px] z-20 border border-red-500/45 shadow-xl text-slate-100"
      style={{ backgroundColor: 'rgba(24, 8, 10, 0.92)' }}
    >
      {/* Compact bar */}
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px]">
        <Music className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="font-semibold text-amber-200 whitespace-nowrap">
          {PLAYLIST[trackIdx].label}{' '}
          <span className="font-mono-num text-[10px] text-amber-300/75">
            ({trackIdx + 1}/{PLAYLIST.length})
          </span>
        </span>
        <button
          type="button"
          onClick={handleTogglePlay}
          className="p-1 hover:bg-white/10 text-white cursor-pointer"
          title={playing ? 'Pause CNY Music' : 'Play CNY Music'}
          aria-label={playing ? 'Pause music' : 'Play music'}
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="p-1 hover:bg-white/10 text-white cursor-pointer"
          title="Next CNY Song"
          aria-label="Next song"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          className="p-1 hover:bg-white/10 text-white cursor-pointer"
          title={muted ? 'Unmute' : 'Mute'}
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="p-1 hover:bg-white/10 text-amber-300 cursor-pointer"
          title={expanded ? 'Hide Video' : 'Show Video'}
          aria-label={expanded ? 'Hide video' : 'Show video'}
        >
          {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Keep iframe mounted & tiny when collapsed so YouTube background audio continues smoothly */}
      <div
        className="overflow-hidden border-t border-red-500/25 transition-all duration-150"
        style={{
          width: expanded ? 220 : 1,
          height: expanded ? 124 : 1,
          opacity: expanded ? 1 : 0.01,
          position: expanded ? 'relative' : 'absolute',
          pointerEvents: expanded ? 'auto' : 'none',
        }}
      >
        <div ref={hostRef} />
      </div>
    </div>
  );
}
