import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { useAuth } from "./auth-context";
import { colors, radius, spacing } from "./theme";

/** Native "Sign in with Apple" — iPhone only; hidden on Android and web (Google + email cover those). */
export function AppleButton({ testID = "apple-signin-btn" }: { testID?: string }) {
  const { signInWithApple } = useAuth();
  const [available, setAvailable] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (Platform.OS !== "ios") return;
    AppleAuthentication.isAvailableAsync().then(setAvailable).catch(() => setAvailable(false));
  }, []);
  if (!available) return null;

  async function onPress() {
    setErr("");
    try {
      const c = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      });
      if (!c.identityToken) throw new Error("Apple sign-in failed — try again");
      // name and email only arrive on the very first Apple sign-in
      const name = [c.fullName?.givenName, c.fullName?.familyName].filter(Boolean).join(" ");
      await signInWithApple(c.identityToken, name || undefined, c.email);
    } catch (e) {
      if ((e as { code?: string }).code === "ERR_REQUEST_CANCELED") return;
      setErr(e instanceof Error ? e.message : "Apple sign-in failed");
    }
  }

  return (
    <View style={{ gap: spacing.xs }} testID={testID}>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
        cornerRadius={radius.pill}
        style={styles.btn}
        onPress={onPress}
      />
      {err ? <Text style={styles.err}>{err}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { width: "100%", height: 52 },
  err: { color: colors.error, fontSize: 13, textAlign: "center" },
});
