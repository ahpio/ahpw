import { useMemo, useRef, useState, type MouseEvent, type ReactElement } from 'react';
import './AudioPlayer.css';

function formatAudioTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${String(m)}:${s}`;
}

/** Deterministic waveform heights seeded from a string so the bars never jump on re-render. */
function seedBars(seed: string, count = 36): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Array.from({ length: count }, (_, i) => {
    h ^= i * 2654435761;
    h = Math.imul(h, 16777619);
    const wave = Math.abs(Math.sin(i * 0.32) * 0.55 + Math.cos(i * 0.71) * 0.45);
    const jitter = ((h >>> 0) % 100) / 300;
    return Math.min(100, Math.max(18, Math.round((wave + jitter) * 100)));
  });
}

/** Reusable doop-style audio message player with clickable waveform seek bar and playback rate toggle. */
export function AudioPlayer({
  src,
  name,
  size,
  seedKey = 'audio',
}: {
  src: string | undefined;
  name?: string;
  size?: number;
  seedKey?: string;
}): ReactElement {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);

  const bars = useMemo(() => seedBars(seedKey), [seedKey]);

  const togglePlay = (): void => {
    const el = audioRef.current;
    if (el === null) return;
    if (el.paused) {
      void el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const seek = (event: MouseEvent<HTMLDivElement>): void => {
    event.stopPropagation();
    const el = audioRef.current;
    if (el === null || !Number.isFinite(duration) || duration <= 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    el.currentTime = (pct / 100) * duration;
    setProgress(pct);
    setCurrent(el.currentTime);
  };

  const cycleRate = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    const el = audioRef.current;
    const next = rate >= 2 ? 0.5 : rate + 0.5;
    if (el !== null) el.playbackRate = next;
    setRate(next);
  };

  return (
    <div className="web-audio-player" onClick={(e) => e.stopPropagation()}>
      <div className="web-audio-player__row">
        <button
          type="button"
          className="web-audio-player__play"
          aria-label={playing ? 'Pause audio' : 'Play audio'}
          onClick={(e) => { e.stopPropagation(); togglePlay(); }}
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <div className="web-audio-player__track">
          <div className="web-audio-player__bars-row">
            <div className="web-audio-player__wave" role="slider" aria-label="Audio progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} onClick={seek}>
              {bars.map((height, idx) => {
                const played = progress >= (idx / bars.length) * 100;
                return (
                  <div
                    key={idx}
                    className={`web-audio-player__bar ${played ? 'web-audio-player__bar--played' : ''}`}
                    style={{ height: `${String(height)}%` }}
                  />
                );
              })}
            </div>
            <button type="button" className="web-audio-player__rate" title="Playback speed" onClick={cycleRate}>
              {`${String(rate)}x`}
            </button>
          </div>
          <div className="web-audio-player__times">
            <span>{formatAudioTime(current)}</span>
            <span>{formatAudioTime(duration)}</span>
          </div>
        </div>
      </div>
      {name ? (
        <div className="web-audio-player__name">
          {name}{size !== undefined ? ` (${(size / 1024).toFixed(1)} KB)` : ''}
        </div>
      ) : null}
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onTimeUpdate={() => {
          const el = audioRef.current;
          if (el === null) return;
          setCurrent(el.currentTime);
          if (Number.isFinite(el.duration) && el.duration > 0) {
            setProgress((el.currentTime / el.duration) * 100);
          }
        }}
        onLoadedMetadata={() => {
          const el = audioRef.current;
          if (el !== null && Number.isFinite(el.duration)) setDuration(el.duration);
        }}
        onEnded={() => {
          setPlaying(false);
          setProgress(0);
          setCurrent(0);
        }}
      />
    </div>
  );
}
