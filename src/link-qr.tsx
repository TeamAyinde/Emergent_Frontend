import { useState } from "react";
import { Modal, Platform, Pressable, Share, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import FeatherIcon from "@react-native-vector-icons/feather";

import { FlyerPicker } from "./flyer-picker";
import { colors, radius, spacing } from "./theme";

/** Promoter event link as a QR code for flyers or the door (opens the share page with the code built in). */
export function LinkQrButton({ eventId, title, code }: { eventId: string; title: string; code: string }) {
  const [open, setOpen] = useState(false);
  const link = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/invite/${eventId}?code=${encodeURIComponent(code)}`;
  const [note, setNote] = useState("");
  const share = async () => {
    setNote("");
    try {
      if (Platform.OS === "web") {
        await navigator.clipboard.writeText(link);
        setNote("Link copied ✓");
        return;
      }
      await Share.share(Platform.OS === "ios" ? { url: link, message: title } : { message: `${title} ${link}` });
    } catch {
      setNote(Platform.OS === "web" ? "Couldn't copy — select the link above instead." : "Couldn't share — copy the link above instead.");
    }
  };
  return (
    <>
      <Pressable testID={`link-qr-${eventId}`} onPress={() => setOpen(true)} style={styles.btn} hitSlop={6}>
        <FeatherIcon name="grid" size={16} color={colors.brandPrimary} />
        <Text style={styles.btnText}>QR</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.card} onPress={() => {}} testID="link-qr-modal">
            <Text style={styles.title} numberOfLines={2}>{title}</Text>
            <Text style={styles.muted}>Scan to open with code {code}</Text>
            <View style={styles.qr}>
              <QRCode value={link} size={220} backgroundColor="#FFFFFF" color="#000000" />
            </View>
            <Text style={styles.link} numberOfLines={2} selectable testID="link-qr-url">{link}</Text>
            <FlyerPicker eventId={eventId} code={code} testID="link-qr-flyer" />
            <View style={styles.row}>
              <Pressable testID="link-qr-share" style={styles.action}
                onPress={share}>
                <Text style={styles.actionText}>{Platform.OS === "web" ? "Copy link" : "Share link"}</Text>
              </Pressable>
              <Pressable testID="link-qr-close" style={[styles.action, styles.ghost]} onPress={() => setOpen(false)}>
                <Text style={[styles.actionText, { color: colors.onSurface }]}>Close</Text>
              </Pressable>
            </View>
            {note ? <Text style={styles.muted} testID="link-qr-note">{note}</Text> : null}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 36, paddingHorizontal: spacing.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.brandPrimary },
  btnText: { color: colors.brandPrimary, fontWeight: "800", fontSize: 12 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "center", padding: spacing.lg },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, alignItems: "center" },
  title: { color: colors.onSurface, fontSize: 18, fontWeight: "800", textAlign: "center" },
  muted: { color: colors.muted, fontSize: 13 },
  qr: { padding: spacing.md, backgroundColor: "#FFFFFF", borderRadius: radius.md },
  link: { color: colors.onSurfaceSecondary, fontSize: 11, textAlign: "center" },
  row: { flexDirection: "row", gap: spacing.sm, alignSelf: "stretch" },
  action: { flex: 1, minHeight: 48, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
  ghost: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.border },
  actionText: { color: colors.onBrandPrimary, fontWeight: "800" },
});
