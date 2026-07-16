import { useNavigation } from 'expo-router';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Swipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useMemos } from '@/hooks/use-memos';
import { useTheme } from '@/hooks/use-theme';
import { deleteMemos, type Memo } from '@/store/memos';

export default function MemoListScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const { memos, loading } = useMemos();

  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<Memo | null>(null);

  const toggleSelecting = useCallback(() => {
    setSelecting((prev) => {
      if (prev) setSelected(new Set());
      return !prev;
    });
  }, []);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable onPress={toggleSelecting} hitSlop={8}>
          <ThemedText type="smallBold">{selecting ? 'キャンセル' : '一括選択'}</ThemedText>
        </Pressable>
      ),
    });
  }, [navigation, selecting, toggleSelecting]);

  function toggleSelected(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function onDeleteSelected() {
    const ids = [...selected];
    if (ids.length === 0) return;

    // Mirrors the swipe-to-delete confirmation so neither path deletes outright.
    const target =
      ids.length === 1
        ? `「${memos.find((memo) => memo.id === ids[0])?.title}」`
        : `${ids.length}件のメモ`;

    Alert.alert('メモの削除', `${target}を削除しますか？`, [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: async () => {
          await deleteMemos(ids);
          setSelected(new Set());
          setSelecting(false);
        },
      },
    ]);
  }

  if (loading) return <View style={{ flex: 1, backgroundColor: theme.background }} />;

  if (memos.length === 0) {
    return (
      <View style={[styles.empty, { backgroundColor: theme.background }]}>
        <ThemedText themeColor="textSecondary">メモがありません</ThemedText>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <FlatList
        data={memos}
        keyExtractor={(memo) => memo.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <MemoRow
            memo={item}
            selecting={selecting}
            selected={selected.has(item.id)}
            onPress={() => (selecting ? toggleSelected(item.id) : setPreview(item))}
          />
        )}
      />

      {selecting && (
        <View style={[styles.deleteBar, { borderTopColor: theme.backgroundSelected }]}>
          <Pressable
            onPress={onDeleteSelected}
            disabled={selected.size === 0}
            style={[styles.deleteButton, { opacity: selected.size === 0 ? 0.5 : 1 }]}
          >
            <ThemedText type="default" style={styles.deleteLabel}>
              削除{selected.size > 0 ? ` (${selected.size})` : ''}
            </ThemedText>
          </Pressable>
        </View>
      )}

      <Modal
        visible={preview !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setPreview(null)}
      >
        <Pressable style={styles.backdrop} onPress={() => setPreview(null)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: theme.background }]}
            onPress={(event) => event.stopPropagation()}
          >
            <ThemedText type="smallBold" style={styles.modalTitle}>
              {preview?.title}
            </ThemedText>
            <ScrollView style={styles.modalBody}>
              <ThemedText themeColor={preview?.content ? 'text' : 'textSecondary'}>
                {preview?.content || '(内容なし)'}
              </ThemedText>
            </ScrollView>
            <Pressable
              onPress={() => setPreview(null)}
              style={[styles.closeButton, { backgroundColor: theme.backgroundElement }]}
            >
              <ThemedText type="smallBold">閉じる</ThemedText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function MemoRow({
  memo,
  selecting,
  selected,
  onPress,
}: {
  memo: Memo;
  selecting: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const swipeableRef = useRef<SwipeableMethods | null>(null);

  function confirmDelete() {
    Alert.alert('メモの削除', `「${memo.title}」を削除しますか？`, [
      { text: 'キャンセル', style: 'cancel', onPress: () => swipeableRef.current?.close() },
      { text: '削除', style: 'destructive', onPress: () => deleteMemos([memo.id]) },
    ]);
  }

  const row = (
    <Pressable
      onPress={onPress}
      style={[styles.row, { backgroundColor: theme.backgroundElement }]}
    >
      {selecting && (
        <View
          style={[
            styles.checkbox,
            {
              borderColor: theme.textSecondary,
              backgroundColor: selected ? theme.text : 'transparent',
            },
          ]}
        >
          {selected && (
            <ThemedText type="smallBold" style={{ color: theme.background }}>
              ✓
            </ThemedText>
          )}
        </View>
      )}
      <ThemedText type="default" numberOfLines={1} style={styles.rowTitle}>
        {memo.title}
      </ThemedText>
    </Pressable>
  );

  // Selection mode owns the row's gestures; swiping there would be ambiguous.
  if (selecting) return <View style={styles.rowWrapper}>{row}</View>;

  return (
    <View style={styles.rowWrapper}>
      <Swipeable
        ref={swipeableRef}
        friction={2}
        rightThreshold={40}
        onSwipeableOpen={confirmDelete}
        renderRightActions={() => (
          <View style={styles.swipeAction}>
            <ThemedText type="smallBold" style={styles.deleteLabel}>
              削除
            </ThemedText>
          </View>
        )}
      >
        {row}
      </Swipeable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: Spacing.three, gap: Spacing.two },
  rowWrapper: { borderRadius: Spacing.two, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  rowTitle: { flex: 1 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swipeAction: {
    backgroundColor: '#E5484D',
    justifyContent: 'center',
    alignItems: 'center',
    width: 88,
  },
  deleteLabel: { color: '#ffffff' },
  deleteBar: {
    padding: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  deleteButton: {
    backgroundColor: '#E5484D',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: Spacing.four,
    borderTopRightRadius: Spacing.four,
    padding: Spacing.four,
    maxHeight: '70%',
    gap: Spacing.three,
  },
  modalTitle: { fontSize: 20, lineHeight: 28 },
  modalBody: { flexGrow: 0 },
  closeButton: {
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
  },
});
