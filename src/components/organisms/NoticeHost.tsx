import React from 'react';
import { Modal, View, Text, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, typography, spacing, radius, elevation } from '@/theme';
import { useNoticeStore, NoticeKind } from '@/state';
import { Button } from '@/components/atoms';

const ICON: Record<NoticeKind, { name: React.ComponentProps<typeof Feather>['name']; fg: string; bg: string }> = {
  success: { name: 'check', fg: colors.surface.card, bg: colors.field.moss },
  info: { name: 'info', fg: colors.ink.primary, bg: colors.surface.sunken },
  error: { name: 'alert-triangle', fg: colors.surface.card, bg: colors.accent.stampRed },
};

/**
 * The app's in-app dialog (purchase and restore confirmations). Mounted once
 * in the root layout; anything calls `showNotice(...)`.
 */
export function NoticeHost() {
  const notice = useNoticeStore((s) => s.notice);
  const dismiss = useNoticeStore((s) => s.dismiss);
  const icon = notice ? ICON[notice.kind] : ICON.info;

  return (
    <Modal visible={notice !== null} transparent animationType="fade" onRequestClose={dismiss} statusBarTranslucent>
      <Pressable
        testID="notice-backdrop"
        accessibilityLabel="Dismiss"
        onPress={dismiss}
        style={{ flex: 1, backgroundColor: colors.surface.scrim, alignItems: 'center', justifyContent: 'center', padding: spacing.lg }}
      >
        {notice ? (
          <Pressable
            testID="notice"
            accessibilityViewIsModal
            accessibilityRole="alert"
            onPress={() => {}}
            style={{
              width: '100%',
              maxWidth: 340,
              backgroundColor: colors.surface.card,
              borderRadius: radius.xl,
              padding: spacing.lg,
              alignItems: 'center',
              gap: spacing.md,
              ...elevation.sheet,
            }}
          >
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: icon.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name={icon.name} size={28} color={icon.fg} />
            </View>
            <Text
              testID="notice-title"
              accessibilityRole="header"
              style={{ fontFamily: typography.fontFamily.display, fontSize: typography.size.xl, lineHeight: typography.size.xl * 1.2, color: colors.ink.primary, textAlign: 'center' }}
            >
              {notice.title}
            </Text>
            <Text testID="notice-message" style={{ ...typography.role.body, color: colors.ink.soft, textAlign: 'center' }}>
              {notice.message}
            </Text>
            <Button label={notice.confirmLabel ?? 'OK'} fullWidth onPress={dismiss} testID="notice-ok" />
          </Pressable>
        ) : null}
      </Pressable>
    </Modal>
  );
}

export default NoticeHost;
