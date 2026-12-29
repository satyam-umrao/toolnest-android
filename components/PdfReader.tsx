import { showDialog } from "../lib/dialog";
import { retainTemporary } from "../lib/temporary";
import { night, useTheme } from "./Canvas";
import { EditorLinks, FileStrip, Round } from "../components/EditorKit";
import React, { useMemo, useRef, useState } from "react";
import { ActivityIndicator, Text, TextInput, View } from "react-native";

import { Directory, File } from "expo-file-system";
import * as Print from "expo-print";
import Storage from "expo-sqlite/kv-store";
import type { PdfRef } from "react-native-pdf";
import { cache, native, options, report, save } from "../lib/storage";
import { displayName } from "../lib/metadata";
import { ink } from "./ui";
import { useWorkspaceStyles } from "./ToolWorkspace";

// Keep the module in Metro's bundle but initialize it only on first use.
const Pdf = React.lazy(() => import("react-native-pdf"));

export function PdfReader({
  file,
  change,
  deleted,
}: {
  file: File;
  change: () => void;
  deleted: () => void;
}) {
  const s = useWorkspaceStyles();
  const ref = useRef<PdfRef>(null);
  const source = useMemo(() => ({ uri: file.uri, cache: false }), [file.uri]);
  const key = "bookmark:" + file.name;
  const [start] = useState(() => Number(Storage.getItemSync(key)) || 1);
  const [page, setPage] = useState(start),
    [total, count] = useState(0),
    [error, fail] = useState(false),
    [busy, setBusy] = useState(false);
  const { preferences, dark } = useTheme();
  const [paged, toggle] = useState(preferences.paging),
    [marked, mark] = useState(() => Number(Storage.getItemSync(key)) || 0),
    [focus, expand] = useState(false);
  const [modeStart, changeStart] = useState(start);
  const [editing, editTools] = useState(false);
  const [jump, edit] = useState<string>();
  function go(n: number) {
    edit(undefined);
    if (total) ref.current?.setPage(Math.min(total, Math.max(1, n || page)));
  }
  async function jpeg() {
    const dir = new Directory(cache, "reader-" + Date.now());
    const release = retainTemporary(dir);
    setBusy(true);
    try {
      dir.create({ intermediates: true });
      const result = await save(dir, "read", "jpg", async (out) => {
        await native().render(file.uri, out.uri, page - 1);
      });
      showDialog("Saved on device", displayName(result.name));
    } catch (e) {
      report(e);
    } finally {
      release();
      if (dir.exists) dir.delete();
      setBusy(false);
    }
  }
  return (
    <View
      style={{ flex: 1, paddingHorizontal: 12, gap: 10, paddingVertical: 6 }}
    >
      {!focus && (
        <FileStrip
          file={file}
          group={0}
          icon="document-text-outline"
          change={change}
          more={() => options(file, deleted)}
          disabled={busy}
        />
      )}
      <View
        style={{
          flex: 1,
          borderRadius: 23,
          overflow: "hidden",
          backgroundColor: dark ? night.surface : "#DFDBCF",
        }}
      >
        {error ? (
          <View style={{ flex: 1, padding: 24, justifyContent: "center" }}>
            <Text style={s.label}>
              This PDF could not be opened. Check that it is complete and
              unlocked.
            </Text>
          </View>
        ) : (
          <React.Suspense fallback={<ActivityIndicator />}>
            <Pdf
              ref={ref}
              source={source}
              key={String(paged)}
              page={modeStart}
              horizontal={paged}
              enablePaging={paged}
              fitPolicy={0}
              spacing={8}
              maxScale={5}
              style={{
                flex: 1,
                backgroundColor: dark ? night.surface : "#DDDAD2",
              }}
              onLoadComplete={(n) => count(n)}
              onPageChanged={(p, n) => {
                setPage(p);
                count(n);
              }}
              onError={() => fail(true)}
            />
          </React.Suspense>
        )}
      </View>
      {!error && (
        <>
          <View
            style={{
              height: 4,
              borderRadius: 6,
              backgroundColor: dark ? night.line : "#DAD6CE",
            }}
          >
            <View
              style={{
                height: 4,
                borderRadius: 6,
                backgroundColor: "#977AE6",
                width: total ? `${(100 * page) / total}%` : "0%",
              }}
            />
          </View>
          {!focus && editing && (
            <View>
              <EditorLinks file={file} pdf />
            </View>
          )}
          {!focus && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-around",
              }}
            >
              <Round
                icon="create-outline"
                label="Edit PDF"
                disabled={!total}
                tint={editing ? "#FFE171" : "white"}
                onPress={() => {
                  if (file.size > 10 * 1048576) {
                    showDialog("PDF editing supports up to 10 MB");
                    return;
                  }
                  editTools(!editing);
                }}
              />
              <Round
                icon={paged ? "book" : "reader-outline"}
                label={paged ? "Scroll vertically" : "Swipe one page at a time"}
                tint={paged ? "#C8E99F" : "white"}
                onPress={() => {
                  changeStart(page);
                  toggle(!paged);
                }}
              />
              <Round
                icon={marked === page ? "bookmark" : "bookmark-outline"}
                label="Bookmark this page"
                tint={marked === page ? "#FFE171" : "white"}
                disabled={!total}
                onPress={() => {
                  if (marked === page) {
                    Storage.removeItemSync(key);
                    mark(0);
                  } else {
                    Storage.setItemSync(key, String(page));
                    mark(page);
                  }
                }}
              />
              {!!marked && marked !== page && (
                <Round
                  icon="flag-outline"
                  tint="#FFE171"
                  label={"Go to bookmark on page " + marked}
                  onPress={() => go(marked)}
                />
              )}
              <Round
                icon="image-outline"
                label="Save page as JPEG"
                disabled={busy || !total}
                onPress={jpeg}
              />
              <Round
                icon="print-outline"
                label="Print"
                disabled={!total}
                onPress={() =>
                  Print.printAsync({ uri: file.uri }).catch(report)
                }
              />
            </View>
          )}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              padding: 7,
              borderRadius: 34,
              backgroundColor: "#15161E",
              gap: 4,
            }}
          >
            <Round
              icon="chevron-back"
              label="Previous page"
              tint="#30313C"
              color="white"
              disabled={page <= 1}
              onPress={() => go(page - 1)}
            />
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                flex: 1,
                justifyContent: "center",
              }}
            >
              <TextInput
                accessibilityLabel="Jump to page"
                keyboardType="number-pad"
                selectTextOnFocus
                editable={!!total}
                value={jump ?? String(page)}
                onChangeText={edit}
                onEndEditing={(e) => go(Number(e.nativeEvent.text))}
                style={{
                  backgroundColor: "#FFF",
                  borderRadius: 14,
                  minWidth: 48,
                  height: 44,
                  textAlign: "center",
                  color: ink,
                }}
              />

              <Text style={{ color: "white", fontWeight: "600" }}>
                {" "}
                / {total || "…"}
              </Text>
            </View>
            <Round
              icon="chevron-forward"
              label="Next page"
              tint="#30313C"
              color="white"
              disabled={page >= total}
              onPress={() => go(page + 1)}
            />
            <Round
              icon={focus ? "contract-outline" : "expand-outline"}
              label={focus ? "Show toolbar" : "Focus mode"}
              tint="#D9CEFF"
              onPress={() => expand(!focus)}
            />
          </View>
        </>
      )}
    </View>
  );
}
