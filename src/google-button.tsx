import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useAuth } from "./auth-context";
import { Text } from "./text";
import { colors, radius, spacing } from "./theme";

/**
 * Google blocks sign-in inside apps' built-in browsers (Instagram, WhatsApp, TikTok, Facebook…) with
 * "Error 403: disallowed_useragent". People often open our link from those apps, so we catch it first.
 */
function inAppBrowser(): string | null {
  if (Platform.OS !== "web" || typeof navigator === "undefined") return null;
  const ua = navigator.userAgent || "";
  const known: [RegExp, string][] = [
    [/Instagram/i, "Instagram"], [/FBAN|FBAV|FB_IAB|FBIOS/i, "Facebook"], [/WhatsApp/i, "WhatsApp"],
    [/musical_ly|TikTok|BytedanceWebview/i, "TikTok"], [/Snapchat/i, "Snapchat"], [/Twitter/i, "X"],
    [/LinkedInApp/i, "LinkedIn"], [/Line\//i, "LINE"], [/; wv\)/i, "this app"],
  ];
  return known.find(([re]) => re.test(ua))?.[1] ?? null;
}

function GoogleLogo() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </Svg>
  );
}

/** One-tap "Continue with Google" — new Google users join as Bronze guests. */
export function GoogleButton({ testID = "google-signin-btn" }: { testID?: string }) {
  const { signInWithGoogle, authError, clearAuthError } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [blockedBy, setBlockedBy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function onPress() {
    setErr("");
    clearAuthError();
    const app = inAppBrowser();
    if (app) {
      setBlockedBy(app);
      return;
    }
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Google sign-in failed");
    } finally {
      if (Platform.OS !== "web") setBusy(false); // on the web the page is leaving for Google
    }
  }

  async function copyLink() {
    await Clipboard.setStringAsync(window.location.origin + "/sign-in");
    setCopied(true);
  }

  const message = err || authError;
  return (
    <View style={{ gap: spacing.sm }}>
      <Pressable testID={testID} onPress={onPress} disabled={busy} style={styles.btn} accessibilityRole="button" accessibilityLabel="Continue with Google">
        {busy ? (
          <ActivityIndicator color="#1F1F1F" />
        ) : (
          <>
            <GoogleLogo />
            <Text style={styles.label}>Continue with Google</Text>
          </>
        )}
      </Pressable>
      {blockedBy ? (
        <View style={styles.notice} testID="google-inapp-notice">
          <Text style={styles.noticeTitle}>Open Nocturne in Safari or Chrome</Text>
          <Text style={styles.noticeText}>
            Google doesn&apos;t allow sign-in inside {blockedBy}&apos;s built-in browser. Tap ••• or the share icon and choose
            “Open in browser”, or copy the link and paste it into Safari or Chrome. You can also sign in with email below.
          </Text>
          <Pressable testID="google-copy-link" onPress={copyLink} style={styles.copy}>
            <Text style={styles.copyText}>{copied ? "Link copied ✓" : "Copy link"}</Text>
          </Pressable>
        </View>
      ) : null}
      {message ? <Text style={styles.err} testID="google-error">{message}</Text> : null}
    </View>
  );
}

export function OrDivider() {
  return (
    <View style={styles.or}>
      <View style={styles.line} />
      <Text style={styles.orText}>or</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Google's brand rules: white button, the four-colour G, dark label.
  btn: {
    minHeight: 52, borderRadius: radius.pill, backgroundColor: "#FFFFFF",
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm,
  },
  label: { color: "#1F1F1F", fontSize: 16, fontWeight: "600" },
  err: { color: colors.error, fontSize: 13, textAlign: "center", lineHeight: 18 },
  notice: { gap: spacing.sm, padding: spacing.lg, borderRadius: 18, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.brandPrimary },
  noticeTitle: { color: colors.onSurface, fontSize: 16, fontWeight: "700" },
  noticeText: { color: colors.onSurfaceSecondary, fontSize: 13, lineHeight: 19 },
  copy: { alignSelf: "flex-start", paddingHorizontal: spacing.lg, height: 40, borderRadius: 999, backgroundColor: colors.brandPrimary, justifyContent: "center" },
  copyText: { color: colors.onBrandPrimary, fontSize: 14, fontWeight: "700" },
  or: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  line: { flex: 1, height: 0.5, backgroundColor: colors.divider },
  orText: { color: colors.muted, fontSize: 12 },
});
