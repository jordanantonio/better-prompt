import { useEffect, useRef } from 'react';
import { toBars, type AudioMeter } from '../voice/audioMeter';

const BARS = 48;

/** Live mic waveform drawn on a canvas each animation frame. */
export function Waveform({ meter, active }: { meter: AudioMeter | null; active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let frame = 0;
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const { clientWidth: w, clientHeight: h } = canvas;
      if (canvas.width !== w * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const level = meter?.level() ?? 0;
      const bars = meter ? toBars(meter.waveform(), BARS) : new Array<number>(BARS).fill(0);
      const gap = 3;
      const bw = (w - gap * (BARS - 1)) / BARS;
      ctx.fillStyle = active ? `rgba(249, 115, 22, ${0.55 + level * 0.45})` : 'rgba(113, 113, 122, 0.5)';
      bars.forEach((b, i) => {
        const bh = Math.max(2, Math.min(h, (b * 0.7 + level * 0.6) * h));
        ctx.beginPath();
        ctx.roundRect(i * (bw + gap), (h - bh) / 2, bw, bh, bw / 2);
        ctx.fill();
      });
      if (meter && active) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [meter, active]);

  return <canvas ref={canvasRef} className="h-10 w-full" aria-hidden="true" />;
}
