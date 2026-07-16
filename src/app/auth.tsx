import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { PasswordField } from '@/components/password-field';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/store/auth';

type Mode = 'login' | 'register';

export default function AuthScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState<Mode>('login');
  const [busy, setBusy] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userName, setUserName] = useState('');
  const [userId, setUserId] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);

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
    if (!result.canceled) setAvatarUri(result.assets[0].uri);
  }

  async function onLogin() {
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      router.back();
    } catch (error) {
      Alert.alert('ログインに失敗しました', messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  async function onRegister() {
    if (password !== passwordConfirm) {
      Alert.alert('パスワードが一致しません', 'パスワードと再度パスワードを確認してください。');
      return;
    }
    setBusy(true);
    try {
      const signedIn = await signUp({
        userName: userName.trim(),
        userId: userId.trim(),
        email: email.trim(),
        password,
        avatarUri,
      });
      if (signedIn) {
        router.back();
      } else {
        Alert.alert(
          '確認メールを送信しました',
          'メール内のリンクを開いて登録を完了してから、ログインしてください。'
        );
        setMode('login');
      }
    } catch (error) {
      Alert.alert('登録に失敗しました', messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  const canLogin = email.trim().length > 0 && password.length > 0 && !busy;
  const canRegister =
    userName.trim().length > 0 &&
    userId.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length > 0 &&
    passwordConfirm.length > 0 &&
    !busy;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.tabs, { backgroundColor: theme.backgroundElement }]}>
        {(['login', 'register'] as const).map((value) => (
          <Pressable
            key={value}
            onPress={() => setMode(value)}
            style={[
              styles.tab,
              mode === value && { backgroundColor: theme.backgroundSelected },
            ]}
          >
            <ThemedText
              type="smallBold"
              themeColor={mode === value ? 'text' : 'textSecondary'}
            >
              {value === 'login' ? 'ログイン' : '登録'}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {mode === 'register' && (
          <>
            <TextField
              label="ユーザー名"
              value={userName}
              onChangeText={setUserName}
              placeholder="表示される名前"
            />
            <TextField
              label="ユーザーID"
              value={userId}
              onChangeText={setUserId}
              autoCapitalize="none"
              placeholder="他の人と重複しないID"
            />
          </>
        )}

        <TextField
          label="メールアドレス"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="you@example.com"
        />

        <PasswordField label="パスワード" value={password} onChangeText={setPassword} />

        {mode === 'register' && (
          <>
            <PasswordField
              label="再度パスワード"
              value={passwordConfirm}
              onChangeText={setPasswordConfirm}
            />

            <View style={styles.field}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                アイコン
              </ThemedText>
              <Pressable
                onPress={pickAvatar}
                style={[styles.avatarButton, { backgroundColor: theme.backgroundElement }]}
              >
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatar} contentFit="cover" />
                ) : (
                  <ThemedText themeColor="textSecondary">写真を選ぶ</ThemedText>
                )}
              </Pressable>
            </View>
          </>
        )}

        <Pressable
          onPress={mode === 'login' ? onLogin : onRegister}
          disabled={mode === 'login' ? !canLogin : !canRegister}
          style={[
            styles.submit,
            {
              backgroundColor: theme.backgroundElement,
              opacity: (mode === 'login' ? canLogin : canRegister) ? 1 : 0.5,
            },
          ]}
        >
          <ThemedText type="default">{mode === 'login' ? 'ログイン' : '登録'}</ThemedText>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : '時間をおいて再度お試しください。';
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    margin: Spacing.three,
    borderRadius: Spacing.two,
    padding: Spacing.one,
    gap: Spacing.one,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: Spacing.two,
  },
  content: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.five, gap: Spacing.three },
  field: { gap: Spacing.two },
  avatarButton: {
    height: 96,
    width: 96,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatar: { width: '100%', height: '100%' },
  submit: {
    marginTop: Spacing.two,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
  },
});
