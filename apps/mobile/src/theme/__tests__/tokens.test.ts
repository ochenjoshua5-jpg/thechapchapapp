import { designTokens } from '@/src/theme/tokens';

describe('shared design tokens', () => {
  it('retains the reference primary and accessible minimum target', () => {
    expect(designTokens.verified.colors.primary).toBe('#7957FF');
    expect(designTokens.verified.dimensions.minimumTouchTarget).toBeGreaterThanOrEqual(48);
  });

  it('keeps spacing and type scales ordered and pill radii consistent', () => {
    const { spacing, typography, radius, verified } = designTokens;
    expect([spacing.none, spacing.xs, spacing.sm, spacing.md, spacing.lg, spacing.xl]).toEqual([0, 4, 8, 12, 16, 20]);
    expect(typography.size.caption).toBeLessThan(typography.size.body);
    expect(typography.size.body).toBeLessThan(typography.size.title);
    expect(typography.size.title).toBeLessThan(typography.size.display);
    expect(radius.pill).toBe(verified.dimensions.pillRadius);
  });
});
