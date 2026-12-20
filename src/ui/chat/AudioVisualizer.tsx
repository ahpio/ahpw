import { useEffect, useRef, type ReactElement } from 'react';

/** Live oscilloscope waveform canvas driven by a microphone `MediaStream` (doop-style). */
export function AudioVisualizer({ stream }: { stream: MediaStream | null }): ReactElement | null {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (stream === null) return;
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx === undefined) return;
    const audioCtx = new AudioCtx();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    const dataArray = new Uint8Array(analyser.fftSize);
    const canvas = canvasRef.current;
    if (canvas === null) {
      void audioCtx.close();
      return;
    }
    const ctx = canvas.getContext('2d');
    if (ctx === null) {
      void audioCtx.close();
      return;
    }

    let frameId: number | null = null;
    const draw = (): void => {
      frameId = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.beginPath();
      const sliceWidth = canvas.width / dataArray.length;
      let x = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const y = ((dataArray[i]! / 128.0) * canvas.height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    };
    draw();

    const onResize = (): void => {
      const parent = canvas.parentElement;
      if (parent !== null) canvas.width = Math.max(120, parent.offsetWidth);
    };
    window.addEventListener('resize', onResize);
    onResize();

    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      source.disconnect();
      void audioCtx.close();
    };
  }, [stream]);

  if (stream === null) return null;
  return <canvas ref={canvasRef} height={32} style={{ width: '100%', height: 32, display: 'block' }} />;
}
