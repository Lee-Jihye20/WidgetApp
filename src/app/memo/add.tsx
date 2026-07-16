import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { addMemo } from '@/store/memos';

export default function AddMemoScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  const canSave = title.trim().length > 0 && !saving;

  async function onSave() {
    if (!canSave) return;
    setSaving(true);
    try {
      await addMemo(title, content);
      router.back();
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.field}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            メモのタイトル
          </ThemedText>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="タイトルを入力"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
          />
        </View>

        <View style={styles.field}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            メモの内容
          </ThemedText>
          <TextInput
            value={content}
            onChangeText={setContent}
            placeholder="内容を入力"
            placeholderTextColor={theme.textSecondary}
            multiline
            textAlignVertical="top"
            style={[
              styles.input,
              styles.contentInput,
              { backgroundColor: theme.backgroundElement, color: theme.text },
            ]}
          />
        </View>

        <Pressable
          onPress={onSave}
          disabled={!canSave}
          style={[
            styles.saveButton,
            { backgroundColor: theme.backgroundElement, opacity: canSave ? 1 : 0.5 },
          ]}
        >
          <ThemedText type="default">メモの追加</ThemedText>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.four },
  field: { gap: Spacing.two },
  input: {
    borderRadius: Spacing.two,
    padding: Spacing.three,
    fontSize: 16,
  },
  contentInput: { minHeight: 220 },
  saveButton: {
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
  },
});
