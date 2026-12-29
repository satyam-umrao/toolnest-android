import { useOpenTool } from "./useOpenTool";
import { tools } from "../lib/tools";
import React from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { night, darkCards, darkInks, useTheme } from "./Canvas";
import { ink } from "./ui";
import { library, size } from "../lib/storage";
import { File } from "expo-file-system";
import { displayName } from "../lib/metadata";

export const tones = ["#ECE4C6", "#FFE171", "#C8E99F", "#FFC47D"];
type Icon = React.ComponentProps<typeof Ionicons>["name"];
export const editorPad = {
  paddingHorizontal: 14,
  paddingTop: 6,
  paddingBottom: 22,
  gap: 14,
};
export function Round({
  icon,
  label,
  onPress,
  tint = "#FFFFFF",
  color = ink,
  disabled = false,
}: {
  icon: Icon;
  label: string;
  onPress: () => void;
  tint?: string;
  color?: string;
  disabled?: boolean;
}) {
  const { dark } = useTheme();
  const dim =
    dark &&
    ["#FFFFFF", "white", "#F0EDE4", "#F1EFE7", "#EEEAE0"].includes(tint);
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.round,
        {
          backgroundColor: dim ? night.field : tint,
          opacity: disabled ? 0.38 : pressed ? 0.65 : 1,
        },
      ]}
    >
      <Ionicons name={icon} color={dim ? night.text : color} size={21} />
    </Pressable>
  );
}
export function FileStrip({
  file,
  icon,
  group,
  change,
  more,
  disabled,
  detail,
}: {
  file: File;
  icon: Icon;
  group: number;
  change: () => void;
  more?: () => void;
  disabled?: boolean;
  detail?: string;
}) {
  const { dark } = useTheme();
  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: dark ? darkCards[group] : tones[group],
          padding: 9,
          borderRadius: 25,
        },
      ]}
    >
      <View
        style={[
          styles.round,
          { backgroundColor: dark ? darkInks[group] : "#FFFFFFA8" },
        ]}
      >
        <Ionicons name={icon} color={ink} size={23} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text
          numberOfLines={1}
          ellipsizeMode="middle"
          style={{
            fontWeight: "700",
            fontSize: 16,
            color: dark ? night.text : ink,
          }}
        >
          {displayName(file.name)}
        </Text>
        <Text
          numberOfLines={1}
          style={{ fontSize: 12, color: dark ? night.muted : "#484738" }}
        >
          {detail ?? file.extension.slice(1).toUpperCase()} · {size(file.size)}
        </Text>
      </View>
      <Round
        label="Change file"
        icon="swap-horizontal"
        onPress={change}
        disabled={disabled}
      />
      {more && (
        <Round
          label="File options"
          icon="ellipsis-horizontal"
          tint={dark ? night.field : "#FFFFFFA8"}
          color={dark ? night.text : ink}
          onPress={more}
          disabled={disabled}
        />
      )}
    </View>
  );
}
export function Panel({
  children,
  title,
  icon,
  action,
}: {
  children: React.ReactNode;
  title?: string;
  icon?: Icon;
  action?: React.ReactNode;
}) {
  const { dark } = useTheme();
  const color = dark ? "white" : ink;
  return (
    <View
      style={{
        backgroundColor: dark ? "#252834" : "#FFFEFB",
        gap: 12,
        padding: 15,
        borderRadius: 26,
      }}
    >
      {title && (
        <View style={styles.row}>
          {icon && <Ionicons name={icon} size={19} color={color} />}
          <Text
            style={{
              color,
              fontSize: 17,
              fontWeight: "700",
              letterSpacing: -0.4,
              flex: 1,
            }}
          >
            {title}
          </Text>
          {action}
        </View>
      )}
      {children}
    </View>
  );
}
export function Options({
  items,
  value,
  select,
  tint = "#D9CEFF",
  scroll = false,
}: {
  items: string[][];
  value: string;
  select: (v: string) => void;
  tint?: string;
  scroll?: boolean;
}) {
  const { dark } = useTheme();
  const buttons = items.map(([key, title, icon]) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      accessibilityState={{ selected: key === value }}
      onPress={() => select(key)}
      style={({ pressed }) => [
        styles.choice,
        {
          flexGrow: 1,
          backgroundColor: key === value ? tint : dark ? "#353947" : "#F0EEE7",
          opacity: pressed ? 0.65 : 1,
        },
      ]}
    >
      {icon && (
        <Ionicons
          name={icon as Icon}
          size={18}
          color={key === value || !dark ? ink : "white"}
        />
      )}
      <Text
        style={{
          color: key === value || !dark ? ink : "white",
          fontSize: 14,
          fontWeight: "600",
        }}
      >
        {title}
      </Text>
    </Pressable>
  ));
  return scroll ? (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 6, flexGrow: 1 }}
    >
      {buttons}
    </ScrollView>
  ) : (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {buttons}
    </View>
  );
}
export function Dock({
  label,
  icon = "arrow-forward",
  press,
  disabled,
  secondary,
  group,
}: {
  label: string;
  icon?: Icon;
  press: () => void;
  disabled?: boolean;
  secondary?: React.ReactNode;
  group: number;
}) {
  const { dark } = useTheme();
  return (
    <View style={[styles.row, { marginHorizontal: 14, marginVertical: 8 }]}>
      {secondary}
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={press}
        style={({ pressed }) => [
          styles.row,
          {
            flex: 1,
            backgroundColor: dark ? night.field : "#15161E",
            borderRadius: 35,
            padding: 7,
            paddingLeft: 18,
            opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
          },
        ]}
      >
        <Text
          style={{ flex: 1, fontSize: 16, fontWeight: "700", color: "white" }}
        >
          {label}
        </Text>
        <View style={[styles.round, { backgroundColor: tones[group] }]}>
          <Ionicons name={icon} size={22} color={ink} />
        </View>
      </Pressable>
    </View>
  );
}
export function ScaleBar({
  value,
  change,
  min = 5,
  max = 100,
  step = 5,
  label,
  suffix = "%",
}: {
  value: number;
  change: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  suffix?: string;
}) {
  const { dark } = useTheme();
  return (
    <View style={styles.row}>
      <Round
        label={"Decrease " + label}
        tint="#EEEAE0"
        icon="remove"
        disabled={value <= min}
        onPress={() => change(Math.max(min, value - step))}
      />
      <View style={{ flex: 1, gap: 7 }}>
        <Text
          style={{
            fontWeight: "600",
            color: dark ? "white" : ink,
            textAlign: "center",
          }}
        >
          {label} {value}
          {suffix}
        </Text>
        <View
          style={{ height: 6, borderRadius: 8, backgroundColor: "#E3E0D9" }}
        >
          <View
            style={{
              height: 6,
              borderRadius: 8,
              backgroundColor: "#9983EA",
              width: (Math.max(2, (100 * (value - min)) / (max - min)) +
                "%") as `${number}%`,
            }}
          />
        </View>
      </View>
      <Round
        label={"Increase " + label}
        tint="#EEEAE0"
        icon="add"
        disabled={value >= max}
        onPress={() => change(Math.min(max, value + step))}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  round: {
    width: 46,
    height: 46,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 9 },
  choice: {
    borderRadius: 18,
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 5,
  },
});

export function EditorLinks({
  file,
  pdf = false,
}: {
  file: File;
  pdf?: boolean;
}) {
  const openTool = useOpenTool();
  const actions = pdf
    ? ["rotate", "note", "pages", "stamp", "optimize"]
    : ["image", "studio", "format", "photos", "palette"];
  return (
    <Options
      scroll
      tint="#FFE171"
      items={actions.map((id) => {
        const tool = tools.find((t) => t.id === id)!;
        return [id, tool.title, tool.icon];
      })}
      value=""
      select={(id) =>
        openTool({
          pathname:
            id === "studio" || id === "palette" ? "/studio" : "/pdf-tools",
          params: { id, source: file.name },
        })
      }
    />
  );
}
export function localSource(name: string | undefined, id: string | undefined) {
  if (!name || !library.exists) return;
  const pdf = ["rotate", "note", "pages", "stamp", "optimize"].includes(
    id ?? "",
  );
  if (
    !pdf &&
    !["studio", "image", "format", "palette", "photos"].includes(id ?? "")
  )
    return;
  const file = library.list().find((f) => f.name === name);
  if (
    !(file instanceof File) ||
    !file.size ||
    file.size > (pdf ? 10 : 32) * 1048576
  )
    return;
  if (
    pdf
      ? !/\.pdf$/i.test(name)
      : !/\.(png|webp|jpe?g|gif|bmp|heic|heif|avif)$/i.test(name)
  )
    return;
  return { file, name: displayName(file.name) };
}
