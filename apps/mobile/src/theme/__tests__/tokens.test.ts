import { designTokens } from '@/src/theme/tokens';

describe('shared design tokens', () => {
  it('retains the reference primary and accessible minimum target', () => {
    expect(designTokens.verified.colors.primary).toBe('#5635B5');
    expect(designTokens.verified.dimensions.minimumTouchTarget).toBeGreaterThanOrEqual(48);
  });

  it('keeps spacing and type scales ordered and pill radii consistent', () => {
    const { spacing, typography, radius, verified } = designTokens;
    expect([spacing.none, spacing.xs, spacing.sm, spacing.md, spacing.lg, spacing.xl]).toEqual([0, 8, 8, 12, 16, 24]);
    expect(typography.size.caption).toBeLessThan(typography.size.body);
    expect(typography.size.body).toBeLessThan(typography.size.title);
    expect(typography.size.title).toBe(typography.size.display);
    expect(new Set(Object.values(typography.size))).toEqual(new Set([12, 14, 16, 24]));
    expect(typography.weights).toEqual({ regular: '400', semibold: '600' });
    expect(radius.pill).toBe(verified.dimensions.pillRadius);
  });
});
