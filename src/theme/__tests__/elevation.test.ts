import { elevation } from '@/theme';

describe('elevation', () => {
  it('uses the warm shadow colour everywhere, never a cold grey', () => {
    // `pressed` is the one recipe with no shadowColor — it is the absence of a
    // cast shadow. Every other entry must carry the warm tone, so the loop
    // counts what it actually checked and asserts that count: without this,
    // deleting all three shadow colours would leave an empty loop that passes.
    const checked: string[] = [];
    for (const [name, style] of Object.entries(elevation)) {
      if (style.shadowColor === undefined) {
        expect(name).toBe('pressed');
        continue;
      }
      expect([name, style.shadowColor]).toEqual([name, '#8A7443']);
      checked.push(name);
    }
    expect(checked).toEqual(['raised', 'sheet', 'tray']);
  });

  it('gives raised surfaces a downward offset and real radius', () => {
    expect(elevation.raised.shadowOffset).toEqual({ width: 0, height: 3 });
    expect(elevation.raised.shadowRadius).toBeGreaterThan(0);
  });

  it('distinguishes sheet from tray by shadow depth', () => {
    expect(elevation.tray.shadowRadius).toBeGreaterThan(elevation.sheet.shadowRadius as number);
  });
});
