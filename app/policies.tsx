import privacy from "../lib/privacy.json";
import { View, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Wallpaper, useTheme, night } from "../components/Canvas";
import { useStyles } from "../components/ui";
import { ElasticScroll } from "../components/ElasticScroll";
import { Round, Panel } from "../components/EditorKit";

const pages = {
  privacy: {
    title: "Privacy policy",
    items: privacy,
  },
  terms: {
    title: "Terms and conditions",
    items: [
      [
        "Using ToolNest",
        "ToolNest is intended for people aged 13 and older. Get a parent or guardian’s permission where required by local law. Use ToolNest only for lawful purposes and with files you have permission to process. If you do not agree with these terms, do not use the app.",
      ],
      [
        "Your content",
        "You keep your rights to your files. Using these tools does not give you rights to someone else’s content. Respect copyrights, licenses, privacy and attribution requirements, including when editing overlays.",
      ],
      [
        "Checking results",
        "Conversions can change formatting, quality, metadata or other details. Some readers display extracted text only. Check the output before relying on it and retain backups of important files.",
      ],
      [
        "Storage and third parties",
        "Keep copies outside the app of files you need. Clearing app data or uninstalling can remove private copies. Third-party providers and destinations you choose have their own terms.",
      ],
      [
        "Availability and rights",
        "Features depend on device resources and file compatibility. Results are not guaranteed to be error-free. These terms do not limit rights or remedies that applicable law protects.",
      ],
    ],
  },
  libraries: {
    title: "Open-source software",
    items: [
      [
        "App framework",
        "Expo, React, React Native, React Native Reanimated and Expo Vector Icons are distributed under the MIT license.",
      ],
      [
        "Files and documents",
        "ToolNest uses pdf-lib, react-native-pdf, react-native-blob-util and fast-xml-parser under the MIT license. JSZip is available under the MIT license or GPL version 3 or later.",
      ],
      [
        "Credits",
        "The respective authors retain their copyrights. These licenses apply to the individual libraries.",
      ],
    ],
  },
};
export default function Policies() {
  const { section } = useLocalSearchParams<{ section: string }>();
  const page =
    section === "terms"
      ? pages.terms
      : section === "libraries"
        ? pages.libraries
        : pages.privacy;
  const { dark } = useTheme(),
    s = useStyles();
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: dark ? night.base : "#F6F3EB" }}
    >
      <Wallpaper subtle />
      <View
        style={{ flex: 1, maxWidth: 640, width: "100%", alignSelf: "center" }}
      >
        <View
          style={{
            padding: 14,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
          }}
        >
          <Round
            label="Back to settings"
            icon="chevron-back"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/settings")
            }
          />
          <Text accessibilityRole="header" style={[s.heading, { flex: 1 }]}>
            {page.title}
          </Text>
        </View>
        <ElasticScroll
          contentContainerStyle={{ padding: 15, gap: 12, paddingBottom: 30 }}
        >
          {page.items.map(([title, text]) => (
            <Panel key={title} title={title}>
              <Text
                selectable
                style={[s.sub, { lineHeight: 23, fontSize: 15 }]}
              >
                {text}
              </Text>
            </Panel>
          ))}
        </ElasticScroll>
      </View>
    </SafeAreaView>
  );
}
