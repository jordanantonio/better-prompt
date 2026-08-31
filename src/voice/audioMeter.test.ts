import { rmsLevel, smooth, toBars } from './audioMeter';

describe('audioMeter math', () => {
  it('silence is zero', () => {
    expect(rmsLevel(new Uint8Array(64).fill(128))).toBe(0);
    expect(rmsLevel([])).toBe(0);
  });

  it('full-scale square wave is ~1', () => {
    const s = Array.from({ length: 64 }, (_, i) => (i % 2 ? 0 : 255));
    expect(rmsLevel(s)).toBeGreaterThan(0.99);
  });

  it('downsamples into peak bars', () => {
    const s = [128, 128, 255, 128, 0, 128, 128, 128];
    const bars = toBars(s, 4);
    expect(bars).toHaveLength(4);
    expect(bars[0]).toBe(0);
    expect(bars[1]).toBeCloseTo(127 / 128);
    expect(bars[2]).toBe(1);
    expect(bars[3]).toBe(0);
  });

  it('smooths toward the target', () => {
    expect(smooth(0, 1, 0.5)).toBe(0.5);
    expect(smooth(1, 1)).toBe(1);
  });
});
