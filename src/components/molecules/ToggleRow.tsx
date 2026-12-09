import React from 'react';
import { View, Text, Switch } from 'react-native';
import { colors, typography, spacing } from '@/theme';

export interface ToggleRowProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  testID?: string;
}

export function ToggleRow({ label, description, value, onValueChange, testID }: ToggleRowProps) {
  return (
    <View testID={testID} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.xs, gap: spacing.md }}>
      <View style={{ flex: 1 }}>
        <Text style={{ ...typography.role.cardTitle, color: colors.ink.primary }}>{label}</Text>
        {description ? (
          <Text style={{ ...typography.role.caption, fontSize: 13, color: colors.ink.soft, marginTop: spacing.xxs }}>{description}</Text>
        ) : null}
      </View>
      <Switch
        testID={`${testID}-switch`}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: colors.control.on, false: colors.surface.sunken }}
        thumbColor={colors.surface.card}
        ios_backgroundColor={colors.surface.sunken}
      />
    </View>
  );
}

export default ToggleRow;
