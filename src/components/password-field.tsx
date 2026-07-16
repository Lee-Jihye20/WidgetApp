import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function PasswordField({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}) {
  const theme = useTheme();
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.field}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoComplete="off"
          placeholder="••••••••"
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, { color: theme.text }]}
        />
        <Pressable
          onPress={() => setVisible((prev) => !prev)}
          hitSlop={8}
          style={styles.eye}
          accessibilityLabel={visible ? 'パスワードを隠す' : 'パスワードを表示'}
        >
          <ThemedText themeColor="textSecondary">{visible ? '🙈' : '👁'}</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Spacing.two,
    paddingRight: Spacing.three,
  },
  input: { flex: 1, padding: Spacing.three, fontSize: 16 },
  eye: { paddingLeft: Spacing.two },
});
