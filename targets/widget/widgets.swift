import WidgetKit
import SwiftUI

// Must match `ios.entitlements` in app.json and the entitlements in
// expo-target.config.js. A mismatch silently yields an empty widget.
let appGroup = "group.com.taiyoaiyu.widgetapp"
let memosKey = "memos"

struct Memo: Codable {
    let id: String
    let title: String
    // Older payloads written before the widget showed bodies have no content key.
    var content: String = ""

    enum CodingKeys: String, CodingKey {
        case id, title, content
    }

    init(id: String, title: String, content: String = "") {
        self.id = id
        self.title = title
        self.content = content
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        title = try container.decode(String.self, forKey: .title)
        content = try container.decodeIfPresent(String.self, forKey: .content) ?? ""
    }
}

// ExtensionStorage.set(key, array) stores JSON-serialized Data, not a plist
// array, so this reads Data rather than string(forKey:).
func loadMemos() -> [Memo] {
    guard let data = UserDefaults(suiteName: appGroup)?.data(forKey: memosKey),
          let memos = try? JSONDecoder().decode([Memo].self, from: data)
    else {
        return []
    }
    return memos
}

struct MemoEntry: TimelineEntry {
    let date: Date
    let memos: [Memo]
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> MemoEntry {
        MemoEntry(date: Date(), memos: [
            Memo(id: "0", title: "買い物リスト", content: "牛乳、卵、パン"),
            Memo(id: "1", title: "打ち合わせメモ", content: "水曜 14:00 から"),
        ])
    }

    func getSnapshot(in context: Context, completion: @escaping (MemoEntry) -> Void) {
        completion(MemoEntry(date: Date(), memos: loadMemos()))
    }

    // The app calls ExtensionStorage.reloadWidget() after every write, so there
    // is nothing to schedule ahead of time.
    func getTimeline(in context: Context, completion: @escaping (Timeline<MemoEntry>) -> Void) {
        completion(Timeline(entries: [MemoEntry(date: Date(), memos: loadMemos())], policy: .never))
    }
}

struct MemoWidgetEntryView: View {
    @Environment(\.widgetFamily) var family
    var entry: MemoEntry

    // Each memo now costs a title plus body lines, so fewer fit than when the
    // widget rendered titles alone.
    var maxCount: Int {
        switch family {
        case .systemSmall: return 2
        case .systemMedium: return 3
        case .systemLarge: return 6
        default: return 2
        }
    }

    var contentLines: Int {
        family == .systemSmall ? 1 : 2
    }

    var body: some View {
        VStack(alignment: .leading, spacing: family == .systemSmall ? 4 : 6) {
            HStack(spacing: 4) {
                Image(systemName: "note.text")
                Text("メモ")
                Spacer()
                if entry.memos.count > maxCount {
                    Text("+\(entry.memos.count - maxCount)")
                }
            }
            .font(.caption2)
            .foregroundStyle(.secondary)

            if entry.memos.isEmpty {
                Spacer()
                HStack {
                    Spacer()
                    Text("メモがありません")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    Spacer()
                }
                Spacer()
            } else {
                ForEach(entry.memos.prefix(maxCount), id: \.id) { memo in
                    VStack(alignment: .leading, spacing: 1) {
                        Text(memo.title)
                            .font(family == .systemSmall ? .caption : .subheadline)
                            .fontWeight(.semibold)
                            .lineLimit(1)
                        if !memo.content.isEmpty {
                            Text(memo.content)
                                .font(family == .systemSmall ? .caption2 : .caption)
                                .foregroundStyle(.secondary)
                                .lineLimit(contentLines)
                        }
                    }
                }
                Spacer(minLength: 0)
            }
        }
    }
}

struct MemoWidget: Widget {
    let kind: String = "MemoWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            MemoWidgetEntryView(entry: entry)
                .containerBackground(.fill.tertiary, for: .widget)
        }
        .configurationDisplayName("メモ")
        .description("最近のメモをホーム画面に表示します。")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

#Preview(as: .systemSmall) {
    MemoWidget()
} timeline: {
    MemoEntry(date: .now, memos: [Memo(id: "0", title: "買い物リスト")])
    MemoEntry(date: .now, memos: [])
}
