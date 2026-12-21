import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, Pressable, StyleSheet } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { tokenStore } from "./api";
import { colors, radius, spacing } from "./theme";
import { uploadForm } from "./utils/upload";

const BACKEND = process.env.EXPO_PUBLIC_BACKEND_URL as string;

async function canPick(): Promise<boolean> {
  if (Platform.OS === "web") return true;
  let perm = await ImagePicker.getMediaLibraryPermissionsAsync();
  if (perm.granted) return true;
  if (perm.canAskAgain) {
    perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm.granted) return true;
  }
  if (!perm.canAskAgain) {
    Alert.alert("Photos access is off", "Allow Nocturne to use your photos in Settings to upload pictures. You can still paste an image link.", [
      { text: "Not now", style: "cancel" },
      { text: "Open Settings", onPress: () => Linking.openSettings() },
    ]);
  }
  return false;
}

/** Picks a photo from the phone, uploads it and returns its public link. */
export function PhotoButton({ label = "Upload from phone", onUploaded, testID }: { label?: string; onUploaded: (url: string) => void; testID?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const pick = async () => {
    setErr("");
    try {
      if (!(await canPick())) return;
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7, allowsEditing: true });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      if (a.type && a.type !== "image") throw new Error("Please pick a photo");
      setBusy(true);
      const token = await tokenStore.getItem();
      const r = await uploadForm(`${BACKEND}/api/upload`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        files: { file: { uri: a.uri, name: a.fileName ?? "photo.jpg", mimeType: a.mimeType ?? "image/jpeg" } },
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body?.detail || "Upload failed — try again");
      onUploaded(`${BACKEND}${body.path}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Pressable testID={testID} onPress={pick} disabled={busy} style={styles.btn}>
        {busy ? <ActivityIndicator color={colors.brandPrimary} /> : <FeatherIcon name="camera" size={16} color={colors.brandPrimary} />}
        <Text style={styles.text}>{busy ? "Uploading…" : label}</Text>
      </Pressable>
      {err ? <Text style={styles.err}>{err}</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.brandPrimary, alignSelf: "flex-start" },
  text: { color: colors.brandPrimary, fontSize: 14, fontWeight: "700" },
  err: { color: colors.error, fontSize: 13 },
});
