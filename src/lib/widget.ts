import { ExtensionStorage } from "@bacons/apple-targets";
import { Platform } from "react-native";

import type { Memo } from "@/store/memos";

// Must match `ios.entitlements` in app.json, the entitlements in
// targets/widget/expo-target.config.js, and `appGroup` in targets/widget/widgets.swift.
const APP_GROUP = "group.com.taiyoaiyu.widgetapp";

// How many memos the largest widget family can show.
const WIDGET_MEMO_LIMIT = 6;

// The widget only ever renders a couple of lines of body text, and the whole
// payload rides in UserDefaults, so long memos are truncated before crossing.
const WIDGET_CONTENT_LIMIT = 200;

const storage = new ExtensionStorage(APP_GROUP);

/**
 * Mirrors the newest memos into the App Group so the iOS widget can render them.
 * The widget has no storage or network of its own — this push is the only way
 * it ever learns about a change.
 */
export function syncMemosToWidget(memos: Memo[]) {
  if (Platform.OS !== "ios") return;

  // ExtensionStorage only accepts string/number values, so the widget gets a
  // trimmed shape rather than the full memo.
  storage.set(
    "memos",
    memos.slice(0, WIDGET_MEMO_LIMIT).map((memo) => ({
      id: memo.id,
      title: memo.title,
      content: memo.content.slice(0, WIDGET_CONTENT_LIMIT),
    }))
  );
  ExtensionStorage.reloadWidget();
}
