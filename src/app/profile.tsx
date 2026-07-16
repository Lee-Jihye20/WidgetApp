import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useMemos } from '@/hooks/use-memos';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/store/auth';

export default function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { profile, signOut, updateProfile } = useAuth();
  const { memos } = useMemos();

  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftAvatar, setDraftAvatar] = useState<string | null>(null);

  function startEditing() {
    setDraftName(profile?.user_name ?? '');
    setDraftAvatar(null);
    setEditing(true);
  }

  async function pickAvatar() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('写真へのアクセスが必要です', '設定から写真へのアクセスを許可してください。');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled) setDraftAvatar(result.assets[0].uri);
  }

  async function onSave() {
    setBusy(true);
    try {
      await updateProfile({ userName: draftName, avatarUri: draftAvatar });
      setEditing(false);
    } catch (error) {
      Alert.alert('保存に失敗しました', error instanceof Error ? error.message : '再度お試しください。');
    } finally {
      setBusy(false);
    }
  }

  async function onSignOut() {
    await signOut();
    router.replace('/');
  }

  const shownAvatar = editing ? (draftAvatar ?? profile?.avatar_url) : profile?.avatar_url;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
    >
      <Pressable
        onPress={editing ? pickAvatar : undefined}
        style={[styles.avatarWrap, { backgroundColor: theme.backgroundElement }]}
      >
        {shownAvatar ? (
          <Image source={{ uri: shownAvatar }} style={styles.avatar} contentFit="cover" />
        ) : (
          <ThemedText type="subtitle" themeColor="textSecondary">
            {(profile?.user_name ?? '?').slice(0, 1).toUpperCase()}
          </ThemedText>
        )}
      </Pressable>
      {editing && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.centerText}>
          アイコンをタップして変更
        </ThemedText>
      )}

      {editing ? (
        <TextField label="ユーザー名" value={draftName} onChangeText={setDraftName} />
      ) : (
        <View style={styles.centerText}>
          <ThemedText type="subtitle">{profile?.user_name ?? '—'}</ThemedText>
          <ThemedText themeColor="textSecondary">@{profile?.user_id ?? '—'}</ThemedText>
        </View>
      )}

      <View style={[styles.statCard, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText themeColor="textSecondary">メモの合計数</ThemedText>
        <ThemedText type="subtitle">{memos.length}</ThemedText>
      </View>

      {editing ? (
        <View style={styles.actions}>
          <Pressable
            onPress={onSave}
            disabled={busy || draftName.trim().length === 0}
            style={[
              styles.button,
              {
                backgroundColor: theme.backgroundElement,
                opacity: busy || draftName.trim().length === 0 ? 0.5 : 1,
              },
            ]}
          >
            <ThemedText type="default">保存</ThemedText>
          </Pressable>
          <Pressable onPress={() => setEditing(false)} style={styles.button}>
            <ThemedText themeColor="textSecondary">キャンセル</ThemedText>
          </Pressable>
        </View>
      ) : (
        <View style={styles.actions}>
          <Pressable
            onPress={startEditing}
            style={[styles.button, { backgroundColor: theme.backgroundElement }]}
          >
            <ThemedText type="default">編集</ThemedText>
          </Pressable>
          <Pressable onPress={onSignOut} style={styles.button}>
            <ThemedText style={styles.signOut}>ログアウト</ThemedText>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.four, gap: Spacing.three, alignItems: 'stretch' },
  avatarWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatar: { width: '100%', height: '100%' },
  centerText: { alignItems: 'center', gap: Spacing.one },
  statCard: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: { gap: Spacing.two, marginTop: Spacing.two },
  button: { paddingVertical: Spacing.three, borderRadius: Spacing.three, alignItems: 'center' },
  signOut: { color: '#E5484D' },
});
