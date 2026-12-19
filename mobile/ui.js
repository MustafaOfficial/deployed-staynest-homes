import React, { useState } from "react";
import {
  Pressable,
  View,
  Text,
  TextInput,
  Image,
  StyleSheet,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { origin } from "./api";

export const ink = "#073d39",
  muted = "#526969",
  accent = "#b85223";
export const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#faf9f5" },
  bar: { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
    alignItems: "center",
  },
  title: {
    fontFamily: "serif",
    fontSize: 30,
    fontWeight: "bold",
    color: ink,
    lineHeight: 37,
  },
  h: { fontSize: 19, fontWeight: "700", color: ink },
  p: { fontSize: 15, lineHeight: 22, color: muted },
  tag: { fontSize: 11, fontWeight: "800", letterSpacing: 1.5, color: accent },
  box: {
    padding: 16,
    gap: 12,
    backgroundColor: "white",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e5e8e1",
  },
  input: {
    minHeight: 47,
    backgroundColor: "white",
    borderRadius: 13,
    borderColor: "#ccd9d5",
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
    color: ink,
    fontSize: 16,
  },
  nav: {
    flexDirection: "row",
    backgroundColor: "white",
    borderTopWidth: 1,
    borderColor: "#dce6e2",
    paddingVertical: 6,
  },
  grow: { flex: 1 },
});
export const Icon = ({ name, size = 21, color = ink }) => (
  <Feather name={name} size={size} color={color} />
);
export function Button({
  children,
  onPress,
  light,
  disabled,
  icon,
  danger,
  style,
}) {
  const text = danger ? "#a52d27" : light ? ink : "white";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        S.bar,
        {
          minHeight: 46,
          borderRadius: 14,
          justifyContent: "center",
          paddingHorizontal: 15,
          paddingVertical: 10,
          backgroundColor: danger ? "#ffe9e4" : light ? "#e5efe9" : ink,
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {icon && <Icon name={icon} color={text} size={17} />}
      <Text
        style={{ fontSize: 15, fontWeight: "700", color: text, flexShrink: 1 }}
      >
        {children}
      </Text>
    </Pressable>
  );
}
export function Field({ label, style, ...props }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      {label && <Text style={{ color: ink, fontWeight: "600" }}>{label}</Text>}
      <TextInput
        accessibilityLabel={label || props.placeholder}
        placeholderTextColor="#647776"
        style={S.input}
        {...props}
      />
    </View>
  );
}
export function Cover({ home, large = false }) {
  const [failed, setFailed] = useState("");
  const link = home.photoUrl || "";
  const uri = link.startsWith("/") ? origin + link : link;
  const height = large ? 245 : 184;
  if (uri.startsWith("https://") && uri !== failed)
    return (
      <Image
        source={{ uri }}
        style={{ height, width: "100%", backgroundColor: "#cddfdb" }}
        onError={() => setFailed(uri)}
      />
    );
  // Original landscape for missing photos. Never substitute a different property's photo.
  const [sky, hill, trees] = [
    ["#c8dfe3", "#779d93", "#1e5751"],
    ["#ffdfbd", "#c08b70", "#874a38"],
    ["#d7e3ca", "#839979", "#39594a"],
  ][parseInt(home._id.slice(-1), 16) % 3];
  return (
    <View
      style={{
        backgroundColor: sky,
        height,
        overflow: "hidden",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View
        style={{
          position: "absolute",
          right: "14%",
          top: "13%",
          height: 49,
          width: 49,
          borderRadius: 30,
          backgroundColor: "#fff2c4",
        }}
      />
      <View
        style={{
          position: "absolute",
          width: "104%",
          height: 230,
          left: "-30%",
          top: "43%",
          backgroundColor: hill,
          borderRadius: 115,
          transform: [{ rotate: "15deg" }],
        }}
      />
      <View
        style={{
          position: "absolute",
          width: "124%",
          height: 260,
          right: "-40%",
          top: "51%",
          backgroundColor: trees,
          borderRadius: 130,
          transform: [{ rotate: "-13deg" }],
        }}
      />
      <View
        style={{
          marginTop: 30,
          backgroundColor: "#fff4db",
          height: 61,
          width: 102,
          alignItems: "center",
          justifyContent: "flex-end",
        }}
      >
        <View
          style={{
            position: "absolute",
            top: -46,
            borderBottomColor: "#95462f",
            borderBottomWidth: 47,
            borderLeftWidth: 62,
            borderRightWidth: 62,
            borderLeftColor: "transparent",
            borderRightColor: "transparent",
          }}
        />
        <View style={S.bar}>
          <View style={{ width: 17, height: 19, backgroundColor: hill }} />
          <View style={{ width: 21, height: 41, backgroundColor: trees }} />
          <View style={{ width: 17, height: 19, backgroundColor: hill }} />
        </View>
      </View>
      <Text
        style={{
          position: "absolute",
          bottom: 10,
          left: 14,
          fontSize: 11,
          color: "#fff",
          backgroundColor: "#163932bc",
          borderRadius: 8,
          paddingVertical: 4,
          paddingHorizontal: 8,
        }}
      >
        {home.photoUrl ? "Photo unavailable" : "Illustration"}
      </Text>
    </View>
  );
}
