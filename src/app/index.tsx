import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/store/auth';

function AccountCorner() {
  const theme = useTheme();
  const { session, profile } = useAuth();

  // <Link asChild> renders through a Slot, which rejects array styles on its child.
  if (!session) {
    return (
      <Link href="/auth" asChild>
        <Pressable
          style={StyleSheet.flatten([styles.loginButton, { backgroundColor: theme.backgroundElement }])}
        >
          <ThemedText type="smallBold">ログイン・登録</ThemedText>
        </Pressable>
      </Link>
    );
  }

  return (
    <Link href="/profile" asChild>
      <Pressable accessibilityLabel="プロフィール">
        {profile?.avatar_url ? (
          <Image source={{ uri: profile.avatar_url }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View
            style={StyleSheet.flatten([
              styles.avatar,
              styles.avatarFallback,
              { backgroundColor: theme.backgroundElement },
            ])}
          >
            <ThemedText type="smallBold">
              {(profile?.user_name ?? '?').slice(0, 1).toUpperCase()}
            </ThemedText>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

export default function HomeScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <View style={styles.header}>
        {/* The account control sits on its own row so it cannot cover the title,
            which is centred across the full width. */}
        <View style={styles.corner}>
          <AccountCorner />
        </View>
        <ThemedText type="smallBold" style={styles.welcome}>
          Welcome WidgetAPP
        </ThemedText>
      </View>

      <View style={styles.center}>
        <Link href="/memo/add" asChild>
          <Pressable style={StyleSheet.flatten([styles.action, { backgroundColor: theme.backgroundElement }])}>
            <ThemedText type="default">メモの追加</ThemedText>
          </Pressable>
        </Link>
        <Link href="/memo/list" asChild>
          <Pressable style={StyleSheet.flatten([styles.action, { backgroundColor: theme.backgroundElement }])}>
            <ThemedText type="default">メモの確認</ThemedText>
          </Pressable>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.two,
  },
  welcome: { textAlign: 'center', fontSize: 18, lineHeight: 26 },
  corner: { alignItems: 'flex-end', minHeight: 36, justifyContent: 'center' },
  loginButton: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
  },
  avatar: { width: 36, height: 36, borderRadius: 18 },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  action: {
    width: '100%',
    maxWidth: 320,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
  },
});
