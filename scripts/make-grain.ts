import { PNG } from 'pngjs';
import { createWriteStream } from 'node:fs';

/**
 * A 128x128 tiling monochrome noise tile. Deterministic (seeded LCG) so the
 * asset is reproducible and a rebuild produces no spurious diff.
 */
const SIZE = 128;
let seed = 0x5f3a9b21;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 0xffffffff);

const png = new PNG({ width: SIZE, height: SIZE });
for (let i = 0; i < SIZE * SIZE; i += 1) {
  const v = Math.round(rand() * 255);
  const o = i * 4;
  png.data[o] = png.data[o + 1] = png.data[o + 2] = v;
  png.data[o + 3] = 26; // ~10% — grain should be felt, not seen
}
png.pack().pipe(createWriteStream('assets/images/grain.png'));
