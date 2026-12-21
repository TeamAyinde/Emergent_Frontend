import { useEffect } from "react";
import { Platform, Share, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { colors, radius, spacing } from "./theme";

/** Share a link: the phone's share sheet (WhatsApp, Instagram, Messages…) wherever it exists, including phone
 *  browsers; otherwise copy it. Returns what happened so the screen can say so clearly. */
export async function shareLink(url: string, title: string, text?: string): Promise<"shared" | "copied" | "failed"> {
  try {
    if (Platform.OS !== "web") {
      await Share.share(Platform.OS === "ios" ? { url, message: text ?? title } : { message: `${text ?? title} ${url}` });
      return "shared";
    }
    const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { share?: (d: ShareData) => Promise<void> }) : undefined;
    if (nav?.share) {
      try {
        await nav.share({ url, title, text: text ?? title });
        return "shared";
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return "shared"; // they closed the sheet
      }
    }
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}

/** Big, impossible-to-miss confirmation (red, as the team asked) that hides itself after a few seconds. */
export function CopiedBanner({ show, onHide, text = "✓ Link copied! Now paste it in WhatsApp, Instagram, a text or an email." }: {
  show: boolean; onHide: () => void; text?: string;
}) {
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(onHide, 5000);
    return () => clearTimeout(t);
  }, [show, onHide]);
  if (!show) return null;
  return (
    <View style={styles.banner} testID="copied-banner" accessibilityRole="alert">
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { backgroundColor: colors.error, borderRadius: radius.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  text: { color: "#fff", fontSize: 15, fontWeight: "800", textAlign: "center" },
});
