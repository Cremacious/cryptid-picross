import { colors, spacing, typography } from '@/theme';

describe('theme tokens via @/ alias', () => {
  it('exposes the paper.cream background', () => {
    expect(colors.paper.cream).toBe('#F1E8D3');
  });

  it('exposes the muted oxblood stamp red (not pure red)', () => {
    expect(colors.accent.stampRed).toBe('#9B3B2E');
    expect(colors.accent.stampRed).not.toBe('#FF0000');
  });

  it('uses a 4-point spacing scale', () => {
    expect(spacing.md).toBe(16);
  });

  it('names the display font Special Elite', () => {
    expect(typography.fontFamily.display).toBe('SpecialElite_400Regular');
  });
});

describe('region identity does not live in the theme', () => {
  it('no longer exposes a region block or its aliases', () => {
    expect((colors as Record<string, unknown>).region).toBeUndefined();
    expect((colors as Record<string, unknown>).pnwMoss).toBeUndefined();
    expect((colors as Record<string, unknown>).appalachiaRust).toBeUndefined();
  });

  it('exposes field accents that tiers and controls build on', () => {
    expect(colors.field.moss).toBe('#5D6B4E');
    expect(colors.field.rust).toBe('#8A5A3B'); // matches appalachia.json, not the old drift
    expect(colors.control.on).toBe(colors.field.moss);
    expect(colors.feedback.success).toBe(colors.field.moss);
  });

  it('maps every difficulty tier to a token', () => {
    expect(colors.tier.Easy).toBe(colors.field.moss);
    expect(colors.tier.Medium).toBe(colors.paper.shadow);
    expect(colors.tier.Hard).toBe(colors.field.rust);
    expect(colors.tier.Expert).toBe(colors.accent.stampRed);
  });
});
