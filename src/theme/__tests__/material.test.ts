import { material, MATERIAL_NAMES } from '@/theme';

describe('material', () => {
  // The spec names four materials; ink is the fourth but it is a colour, not a
  // surface, so it lives in colors.ts and has no entry here.
  it('defines the three surface materials', () => {
    expect(MATERIAL_NAMES).toEqual(['kraft', 'sheet', 'board']);
  });

  it('gives every material a two-stop gradient and an elevation', () => {
    for (const name of MATERIAL_NAMES) {
      expect(material[name].gradient).toHaveLength(2);
      expect(material[name].elevation).toBeDefined();
    }
  });

  it('keeps board dark enough to carry cream keys', () => {
    const [top] = material.board.gradient;
    const lum = parseInt(top.slice(1, 3), 16) + parseInt(top.slice(3, 5), 16) + parseInt(top.slice(5, 7), 16);
    expect(lum).toBeLessThan(300); // 3 x 100 — comfortably dark
  });
});
