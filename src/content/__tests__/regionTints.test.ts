import { sampleRegions } from '@/content/sampleRegions';

const REGIONS = sampleRegions;

/** Minimum hue separation, in degrees, for two region spines to be told apart
 *  at 8px. Puzzle Ops settled on 26 for its sector palette after hitting the
 *  same problem; this is that number. */
const MIN_HUE_SEPARATION = 26;

function hue(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function separation(a: number, b: number): number {
  const raw = Math.abs(a - b);
  return Math.min(raw, 360 - raw);
}

describe('region tints', () => {
  it('gives every region its own tint', () => {
    const tints = REGIONS.map((r) => r.tint);
    expect(new Set(tints).size).toBe(tints.length);
  });

  it('separates every pair enough to read at 8px', () => {
    const tooClose: string[] = [];
    for (let i = 0; i < REGIONS.length; i += 1) {
      for (let j = i + 1; j < REGIONS.length; j += 1) {
        const s = separation(hue(REGIONS[i].tint), hue(REGIONS[j].tint));
        if (s < MIN_HUE_SEPARATION) tooClose.push(`${REGIONS[i].id}/${REGIONS[j].id} = ${s.toFixed(1)}deg`);
      }
    }
    expect(tooClose).toEqual([]);
  });
});
