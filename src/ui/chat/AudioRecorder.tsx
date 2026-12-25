import { useEffect, useRef, useState, type ReactElement } from 'react';
import { EMOJIcon } from '../../resources/emojis.js';
import { Button } from '../control/Button.js';
import { AudioVisualizer } from './AudioVisualizer.js';
import './AudioRecorder.css';

export interface RecordedAudio {
  blob: Blob;
  mime: string;
  filename: string;
  durationSec: number;
}

function pickAudioMime(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = ['audio/ogg;codecs=opus', 'audio/ogg', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
  return candidates.find((one) => MediaRecorder.isTypeSupported(one)) ?? 'audio/webm';
}

function extForAudioMime(mime: string): string {
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('mp4') || mime.includes('m4a')) return 'm4a';
  if (mime.includes('mpeg')) return 'mp3';
  return 'webm';
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Reusable doop-style voice recorder bar with live waveform visualizer, timer, cancel, and stop/use controls. */
export function AudioRecorder({
  onRecorded,
  onCancel,
  onError,
}: {
  onRecorded: (audio: RecordedAudio) => void;
  onCancel: () => void;
  onError?: (message: string) => void;
}): ReactElement {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelledRef = useRef(false);
  const secondsRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setInterval> | null = null;

    const cleanupStream = (): void => {
      if (timer !== null) clearInterval(timer);
      for (const track of streamRef.current?.getTracks() ?? []) track.stop();
      streamRef.current = null;
    };

    const start = async (): Promise<void> => {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        onError?.('Audio recording is not supported in this browser.');
        onCancel();
        return;
      }
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!active) {
          for (const track of mediaStream.getTracks()) track.stop();
          return;
        }
        streamRef.current = mediaStream;
        setStream(mediaStream);
        const mime = pickAudioMime();
        const recorder = new MediaRecorder(mediaStream, mime ? { mimeType: mime } : undefined);
        recorderRef.current = recorder;
        chunksRef.current = [];
        cancelledRef.current = false;
        secondsRef.current = 0;

        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          cleanupStream();
          if (cancelledRef.current) return;
          const finalMime = (recorder.mimeType || mime || 'audio/ogg').split(';')[0] ?? 'audio/ogg';
          const blob = new Blob(chunksRef.current, { type: finalMime });
          if (blob.size === 0) {
            onCancel();
            return;
          }
          onRecorded({
            blob,
            mime: finalMime,
            filename: `voice-${String(Date.now())}.${extForAudioMime(finalMime)}`,
            durationSec: secondsRef.current,
          });
        };

        recorder.start(250);
        timer = setInterval(() => {
          secondsRef.current += 1;
          setSeconds(secondsRef.current);
        }, 1000);
      } catch (err) {
        cleanupStream();
        onError?.(err instanceof Error ? err.message : 'Microphone permission denied.');
        onCancel();
      }
    };

    void start();
    return () => {
      active = false;
      cancelledRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      } else {
        cleanupStream();
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAndKeep = (): void => {
    cancelledRef.current = false;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const cancel = (): void => {
    cancelledRef.current = true;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    onCancel();
  };

  return (
    <div className="web-audio-recorder" role="region" aria-label="Voice recorder">
      <span className="web-audio-recorder__dot" aria-hidden="true" />
      <span className="web-audio-recorder__time">{formatTimer(seconds)}</span>
      <div className="web-audio-recorder__wave">
        <AudioVisualizer stream={stream} />
      </div>
      <Button variant="tool" tone="red" shape="round" size="md" title="Cancel recording" ariaLabel="Cancel recording" onClick={cancel}>{EMOJIcon.trash}</Button>
      <Button variant="filled" shape="round" size="md" title="Finish recording" ariaLabel="Finish recording" onClick={stopAndKeep}>{'\u{25B6}'}</Button>
    </div>
  );
}
