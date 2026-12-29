import { retainTemporary } from "../lib/temporary";
import { useTheme } from "./Canvas";
import React, {
  useCallback,
  useMemo,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  Modal,
  ScrollView,
} from "react-native";
import { Directory, File } from "expo-file-system";
import { Image } from "expo-image";
import { cache, native } from "../lib/storage";
import { ink } from "./ui";
import { Ionicons } from "@expo/vector-icons";

let serial = 0;
type Job<T> = (dir: Directory) => Promise<T>;
export function usePreview<T>(generate: Job<T> | undefined, delay = 320) {
  // Give a resumed preview a fresh identity after its temporary file was cleared.
  const job = useMemo(
    () => generate && ((dir: Directory) => generate(dir)),
    [generate],
  );
  const [result, set] = useState<{ job: Job<T>; value?: T; error?: string }>();
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    if (!job) return;
    let stale = false,
      running = false;
    const dir = new Directory(cache, "live-" + Date.now() + "-" + serial++);
    const release = retainTemporary(dir);
    function clear() {
      release();
      try {
        if (dir.exists) dir.delete();
      } catch {
        // Android may already have evicted cached files.
      }
    }
    const timer = setTimeout(() => {
      queue.current = queue.current.then(async () => {
        if (stale) return;
        running = true;
        try {
          dir.create({ intermediates: true });
          const value = await job(dir);
          if (!stale) set({ job, value });
        } catch (e) {
          if (!stale)
            set({
              job,
              error: e instanceof Error ? e.message : "Preview unavailable",
            });
        } finally {
          running = false;
          if (stale) clear();
        }
      });
    }, delay);
    return () => {
      stale = true;
      clearTimeout(timer);
      if (!running) clear();
    };
  }, [job, delay]);
  return result?.job === job ? result : undefined;
}
export function Picture({ file }: { file: File }) {
  const [full, open] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Enlarge preview"
      onPress={() => open(true)}
      style={{ flex: 1 }}
    >
      <Image
        source={file.uri}
        style={{ flex: 1 }}
        contentFit="contain"
        cachePolicy="none"
      />
      {full && (
        <Modal visible onRequestClose={() => open(false)} animationType="fade">
          <Pressable
            onPress={() => open(false)}
            style={{ flex: 1, backgroundColor: "#151621", padding: 10 }}
            accessibilityLabel="Close preview"
          >
            <Image
              source={file.uri}
              style={{ flex: 1 }}
              contentFit="contain"
              cachePolicy="none"
            />
            <Ionicons
              name="close-circle"
              size={42}
              color="white"
              style={{ alignSelf: "center", marginBottom: 28 }}
            />
          </Pressable>
        </Modal>
      )}
    </Pressable>
  );
}
export function PageImage({
  file,
  selectedPage,
  onPage,
}: {
  file: File;
  selectedPage?: number;
  onPage?: (n: number) => void;
}) {
  const fg = useTheme().dark ? "#F6F7FF" : ink;
  const [internal, go] = useState(0);
  const page = selectedPage ?? internal;
  const job = useCallback(
    async (dir: Directory) => {
      const image = new File(dir, "page.jpg");
      const total = await native().render(file.uri, image.uri, page);
      return { image, total };
    },
    [file.uri, page],
  );
  const result = usePreview(job, 30);
  const data = result?.value;
  return data ? (
    <>
      <Picture file={data.image} />
      {data.total > 1 && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {[-1, 1].map((d) => (
            <React.Fragment key={d}>
              {d === 1 && (
                <Text style={{ color: fg, fontSize: 12 }}>
                  {page + 1} / {data.total}
                </Text>
              )}
              <Pressable
                accessibilityLabel={d === 1 ? "Next page" : "Previous page"}
                disabled={page + d < 0 || page + d >= data.total}
                onPress={() => {
                  go(page + d);
                  onPage?.(page + d);
                }}
                style={{
                  padding: 10,
                  opacity: page + d < 0 || page + d >= data.total ? 0.25 : 1,
                }}
              >
                <Ionicons
                  name={d === 1 ? "chevron-forward" : "chevron-back"}
                  size={20}
                  color={fg}
                />
              </Pressable>
            </React.Fragment>
          ))}
        </View>
      )}
    </>
  ) : (
    <Pending error={result?.error} />
  );
}
export function Pending({ error }: { error?: string }) {
  const fg = useTheme().dark ? "#F6F7FF" : ink;
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 6,
      }}
    >
      {error ? (
        <Text
          numberOfLines={6}
          style={{ color: fg, textAlign: "center", fontSize: 13 }}
        >
          {error}
        </Text>
      ) : (
        <ActivityIndicator color={fg} />
      )}
    </View>
  );
}
export function TextPage({ text }: { text: string }) {
  return (
    <ScrollView nestedScrollEnabled style={{ backgroundColor: "white" }}>
      <Text selectable style={{ fontSize: 11, color: ink, padding: 8 }}>
        {text.slice(0, 4000)}
        {text.length > 4000 ? "…" : ""}
      </Text>
    </ScrollView>
  );
}
export function Comparison({
  original,
  children,
}: {
  original: React.ReactNode;
  children: React.ReactNode;
}) {
  const [focus, select] = useState(-1);
  const { dark } = useTheme();
  return (
    <View
      style={{
        padding: 9,
        borderRadius: 27,
        backgroundColor: dark ? "#292C39" : "#E9E5DA",
        gap: 9,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {["Original", "Preview"].map((name, i) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityState={{ selected: focus === i }}
            onPress={() => select(focus === i ? -1 : i)}
            style={{
              flex: 1,
              flexDirection: "row",
              gap: 6,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 22,
              minHeight: 40,
              backgroundColor:
                focus === i
                  ? dark
                    ? "#59488C"
                    : "#171822"
                  : i
                    ? "#CCEBA6"
                    : "#FFFEFA",
            }}
          >
            <Ionicons
              name={i ? "sparkles-outline" : "layers-outline"}
              size={16}
              color={focus === i ? "white" : ink}
            />
            <Text
              style={{
                fontSize: 14,
                fontWeight: "700",
                color: focus === i ? "white" : ink,
              }}
            >
              {name}
            </Text>
            <Ionicons
              name={focus === i ? "contract-outline" : "expand-outline"}
              size={14}
              color={focus === i ? "white" : ink}
            />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[original, children].map((child, i) => (
          <View
            key={i}
            style={{
              display: focus === -1 || focus === i ? "flex" : "none",
              flex: 1,
              height: focus === -1 ? 203 : 310,
              backgroundColor: dark ? "#141722" : "#FFFEFB",
              borderRadius: 18,
              overflow: "hidden",
            }}
          >
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}
