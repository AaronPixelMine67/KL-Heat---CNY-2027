import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Music,
  Pause,
  Play,
  Radio,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { updateCarRadioScreen } from '../game/carInterior';

interface YouTubeMusicPlayerProps {
  active: boolean; // starts playing once player enters game
  muted: boolean;
  onToggleMute: () => void;
  onPlayingChange?: (playing: boolean) => void;
  inVehicle?: boolean;
  vehicleName?: string | null;
}

const PLAYLIST = [
  { id: '-8gCyWvD4OQ', label: 'CNY Track 1', freq: '88.1' },
  { id: 'YlqrKHO1f4A', label: 'CNY Track 2', freq: '89.5' },
  { id: 'Hf5ntgVN2mw', label: 'CNY Track 3', freq: '91.2' },
  { id: 'PK8FFxuNODI', label: 'CNY Track 4', freq: '92.9' },
  { id: 'CDoDDVeSYxA', label: 'CNY Track 5', freq: '94.5' },
  { id: 'bGJZrN9tPuI', label: 'CNY Track 6', freq: '96.3' },
  { id: 'EE0lCL8yQfw', label: 'CNY Track 7', freq: '98.1' },
  { id: '-TOUWTK762I', label: 'CNY Track 8', freq: '99.7' },
  { id: 'SYc8p7FmDQA', label: 'CNY Track 9', freq: '101.3' },
  { id: '7CRrAen8Vdw', label: 'CNY Track 10', freq: '102.9' },
  { id: 'G9eD9l90VXM', label: 'CNY Track 11', freq: '104.5' },
  { id: 'Fxqv9xdLMG4', label: 'CNY Track 12', freq: '106.1' },
  { id: '8cuOdyHO43o', label: 'CNY Track 13', freq: '107.9' },
  { id: 'qUQN8N-KA0s', label: 'CNY Track 14', freq: '108.5' },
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

export function YouTubeMusicPlayer({
  active,
  muted,
  onToggleMute,
  onPlayingChange,
  inVehicle = false,
  vehicleName = null,
}: YouTubeMusicPlayerProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const [trackIdx, setTrackIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

  const trackIdxRef = useRef(0);
  trackIdxRef.current = trackIdx;

  // Keep the 3D in-car dashboard infotainment screen synced live with the playing CNY track!
  useEffect(() => {
    const t = PLAYLIST[trackIdx];
    updateCarRadioScreen({
      trackLabel: t.label,
      trackIdx,
      totalTracks: PLAYLIST.length,
      freq: t.freq,
      playing,
      muted,
    });
  }, [trackIdx, playing, muted, inVehicle, vehicleName]);

  useEffect(() => {
    onPlayingChange?.(playing);
    return () => {
      onPlayingChange?.(false);
    };
  }, [playing, onPlayingChange]);

  // Load official YouTube IFrame API once and create player
  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    const initPlayer = () => {
      if (cancelled || !hostRef.current || !window.YT?.Player || playerRef.current) return;
      playerRef.current = new window.YT.Player(hostRef.current, {
        width: 248,
        height: 139,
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
            else if (e.data === PAUSED || e.data === -1 || e.data === 5) setPlaying(false);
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

  const selectTrack = (idx: number) => {
    const wrapped = (idx + PLAYLIST.length) % PLAYLIST.length;
    setTrackIdx(wrapped);
    if (readyRef.current && playerRef.current) {
      playerRef.current.loadVideoById(PLAYLIST[wrapped].id);
      setPlaying(true);
    }
  };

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

  const handlePrev = () => selectTrack(trackIdx - 1);
  const handleNext = () => selectTrack(trackIdx + 1);

  if (!active) return null;

  const currentTrack = PLAYLIST[trackIdx];

  return (
    <div
      className="pointer-events-auto fixed top-16 right-4 z-20 border border-amber-400/45 shadow-xl text-slate-100"
      style={{ backgroundColor: 'rgba(20, 9, 12, 0.9)' }}
    >
      {/* Ultra-compact top-right bar so the windshield, steering wheel, dashboard & controls stay 100% clear */}
      <div className="flex items-center gap-1.5 px-2 py-1 text-[11px]">
        {inVehicle ? (
          <Radio className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        ) : (
          <Music className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        )}
        <span className="font-mono-num text-[10px] font-bold text-red-400">
          {currentTrack.freq}
        </span>
        <span className="font-semibold text-amber-100 whitespace-nowrap max-w-[96px] truncate">
          {currentTrack.label}
        </span>
        <button
          type="button"
          onClick={handlePrev}
          className="p-0.5 hover:bg-white/15 text-white cursor-pointer"
          title="Previous CNY Song"
          aria-label="Previous song"
        >
          <SkipBack className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={handleTogglePlay}
          className="p-0.5 hover:bg-white/15 text-white cursor-pointer"
          title={playing ? 'Pause CNY Radio' : 'Play CNY Radio'}
          aria-label={playing ? 'Pause music' : 'Play music'}
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="p-0.5 hover:bg-white/15 text-white cursor-pointer"
          title="Next CNY Song"
          aria-label="Next song"
        >
          <SkipForward className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          className="p-0.5 hover:bg-white/15 text-white cursor-pointer"
          title={muted ? 'Unmute' : 'Mute'}
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setPanelOpen((v) => !v)}
          className="p-0.5 hover:bg-white/15 text-amber-300 cursor-pointer"
          title={panelOpen ? 'Close Tuner' : 'Open Tuner'}
          aria-label={panelOpen ? 'Close tuner' : 'Open tuner'}
        >
          {panelOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Expandable FM Presets 1-13 + Video Toggle (opens cleanly downward from top-right) */}
      {panelOpen && (
        <div className="border-t border-amber-400/25 px-2.5 py-2 space-y-2 w-[258px]">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-bold tracking-wider uppercase text-amber-300 truncate max-w-[165px]">
              {inVehicle && vehicleName ? `${vehicleName} · Radio` : 'KL CNY 2027 Radio'}
            </span>
            <button
              type="button"
              onClick={() => setShowVideo((v) => !v)}
              className="px-1.5 py-0.5 bg-white/10 hover:bg-white/20 text-amber-200 border border-white/15 cursor-pointer"
            >
              {showVideo ? 'Hide Video' : 'Show Video'}
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {PLAYLIST.map((t, i) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTrack(i)}
                className={`h-5 text-[9px] font-mono-num font-bold cursor-pointer border transition-colors ${
                  i === trackIdx
                    ? 'bg-red-600 text-amber-100 border-amber-300/80'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/15'
                }`}
                title={`${t.label} (FM ${t.freq})`}
                aria-label={`Play ${t.label}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Keep iframe mounted & tiny when collapsed so YouTube background audio continues smoothly */}
      <div
        className="overflow-hidden border-t border-red-500/25 transition-all duration-150"
        style={{
          width: panelOpen && showVideo ? 248 : 1,
          height: panelOpen && showVideo ? 139 : 1,
          opacity: panelOpen && showVideo ? 1 : 0.01,
          position: panelOpen && showVideo ? 'relative' : 'absolute',
          pointerEvents: panelOpen && showVideo ? 'auto' : 'none',
        }}
      >
        <div ref={hostRef} />
      </div>
    </div>
  );
}
