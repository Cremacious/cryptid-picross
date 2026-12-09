import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { colors, typography, spacing, radius, border } from '@/theme';

export interface ModeToggleProps {
  mode: 'cozy' | 'classic';
  onChange: (mode: 'cozy' | 'classic') => void;
  testID?: string;
}

const OPTIONS: { key: 'cozy' | 'classic'; name: string; desc: string }[] = [
  { key: 'cozy', name: 'Cozy', desc: 'Wrong cells turn red as you go.' },
  { key: 'classic', name: 'Classic', desc: 'No hints — check your work yourself.' },
];

export function ModeToggle({ mode, onChange, testID }: ModeToggleProps) {
  return (
    <View testID={testID} style={{ flexDirection: 'row', gap: spacing.sm }}>
      {OPTIONS.map((opt) => {
        const active = mode === opt.key;
        return (
          <Pressable
            key={opt.key}
            testID={`${testID}-${opt.key}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.key)}
            style={{
              flex: 1,
              padding: spacing.md,
              borderRadius: radius.md,
              borderWidth: border.hairline,
              borderColor: active ? colors.ink.primary : colors.surface.hairline,
              backgroundColor: active ? colors.ink.primary : colors.surface.ground,
            }}
          >
            <Text style={{ ...typography.role.cardTitle, color: active ? colors.paper.highlight : colors.ink.primary }}>
              {opt.name}
            </Text>
            <Text style={{ ...typography.role.caption, fontSize: 13, color: active ? colors.paper.stained : colors.ink.soft, marginTop: spacing.xs }}>
              {opt.desc}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default ModeToggle;
