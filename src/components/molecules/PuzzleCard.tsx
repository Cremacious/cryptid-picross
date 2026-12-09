import React from 'react';
import { Pressable, View, Text } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { PaperSurface } from '@/components/atoms';
import { colors, typography, spacing, layout, elevation } from '@/theme';
import { pluralize } from '@/utils/pluralize';
import { Tier } from '@/engine';
import { formatTime } from '@/utils/formatTime';
import { TierBadge } from './TierBadge';

export interface PuzzleCardProps {
  puzzleNumber: number;
  puzzleName: string;
  size: string;
  tier: Tier;
  isSolved: boolean;
  bestTime?: number;
  bestMistakes?: number;
  onPress: () => void;
  testID?: string;
}

const pad3 = (n: number) => String(n).padStart(3, '0');

export function PuzzleCard({
  puzzleNumber,
  puzzleName,
  size,
  tier,
  isSolved,
  bestTime,
  bestMistakes,
  onPress,
  testID,
}: PuzzleCardProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`Sighting ${pad3(puzzleNumber)}${isSolved ? `, ${puzzleName}, solved` : ', unsolved'}`}
      onPress={onPress}
      style={{ marginVertical: spacing.xs }}
    >
      {/* Solved cards are the bright card; unsolved ones sit back on the
          ground tone with only a hairline — so the two states read apart at a
          glance, alongside the revealed name, best time and check. */}
      <PaperSurface
        variant={isSolved ? 'cream' : 'aged'}
        style={elevation.sheet}
        padding="md"
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: layout.touchTarget + spacing.lg }}>
          <View style={{ flex: 1 }}>
            {/* ink.faded measures 3.77:1 on the unsolved `aged` gradient and
                4.41:1 on the solved `cream` one — both under the 4.5:1 AA
                floor for this xs caption. ink.soft clears 7.38:1 / 9.59:1,
                matching the fix DividerTab already applies on the sheet
                material for the same reason. */}
            <Text style={{ ...typography.role.eyebrow, color: colors.ink.soft }}>
              {`Sighting ${pad3(puzzleNumber)}`}
            </Text>
            <Text style={{ fontFamily: typography.fontFamily.display, fontSize: typography.size.lg, color: colors.ink.primary, marginTop: spacing.xs }}>
              {isSolved ? puzzleName : '???'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs }}>
              <Text style={{ ...typography.role.caption, fontVariant: ['tabular-nums'], color: colors.ink.soft }}>{size}</Text>
              <TierBadge tier={tier} size="sm" />
            </View>
            {isSolved && bestTime !== undefined ? (
              <Text style={{ ...typography.role.caption, fontVariant: ['tabular-nums'], color: colors.ink.soft, marginTop: spacing.xs }}>
                {`Best ${formatTime(bestTime)}${bestMistakes !== undefined ? ` · ${pluralize(bestMistakes, 'mistake')}` : ''}`}
              </Text>
            ) : null}
          </View>
          {isSolved ? <Feather testID={`${testID}-check`} name="check" size={22} color={colors.feedback.success} /> : null}
        </View>
      </PaperSurface>
    </Pressable>
  );
}

export default PuzzleCard;
