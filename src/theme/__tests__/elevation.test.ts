import { elevation } from '@/theme';

describe('elevation', () => {
  it('uses the warm shadow colour everywhere, never a cold grey', () => {
    for (const [name, style] of Object.entries(elevation)) {
      if (style.shadowColor === undefined) continue;
      expect([name, style.shadowColor]).toEqual([name, '#8A7443']);
    }
  });

  it('gives raised surfaces a downward offset and real radius', () => {
    expect(elevation.raised.shadowOffset).toEqual({ width: 0, height: 3 });
    expect(elevation.raised.shadowRadius).toBeGreaterThan(0);
  });

  it('distinguishes sheet from tray by shadow depth', () => {
    expect(elevation.tray.shadowRadius).toBeGreaterThan(elevation.sheet.shadowRadius as number);
  });
});
