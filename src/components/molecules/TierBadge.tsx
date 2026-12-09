import React from 'react';
import { View, Text } from 'react-native';
import { colors, typography, spacing, radius } from '@/theme';
import { Tier } from '@/engine';

export interface TierBadgeProps {
  tier: Tier;
  size?: 'sm' | 'md';
  testID?: string;
}

const TIER_BG: Record<Tier, string> = colors.tier;

// Medium's tint (paper.shadow) is light — cream text fails contrast there, so it
// gets ink text. The others are dark enough for cream. (WCAG AA governs over the
// spec's blanket "paper-cream".)
const TIER_TEXT: Record<Tier, string> = {
  Easy: colors.paper.cream,
  Medium: colors.ink.primary,
  Hard: colors.paper.cream,
  Expert: colors.paper.cream,
};

export function TierBadge({ tier, size = 'md', testID }: TierBadgeProps) {
  return (
    <View
      testID={testID}
      style={{
        backgroundColor: TIER_BG[tier],
        borderRadius: radius.full,
        paddingVertical: spacing.xxs,
        paddingHorizontal: spacing.sm + spacing.xxs,
        alignSelf: 'flex-start',
      }}
    >
      <Text
        allowFontScaling={false}
        style={{
          fontFamily: typography.fontFamily.ui,
          fontWeight: typography.weight.semibold,
          fontSize: size === 'sm' ? typography.size.xs : 13,
          color: TIER_TEXT[tier],
        }}
      >
        {tier}
      </Text>
    </View>
  );
}

export default TierBadge;
