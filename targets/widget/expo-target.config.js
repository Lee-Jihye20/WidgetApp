/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = config => ({
  type: "widget",
  displayName: "メモ",
  icon: "../../assets/images/icon.png",
  frameworks: ["SwiftUI"],
  colors: {
    $accent: "#208AEF",
    $widgetBackground: { color: "#FFFFFF", darkColor: "#1C1C1E" },
  },
  entitlements: {
    // Mirror the app group declared in app.json so the widget can read the
    // UserDefaults suite the app writes to.
    "com.apple.security.application-groups":
      config.ios.entitlements["com.apple.security.application-groups"],
  },
});
