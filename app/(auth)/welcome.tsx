import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { SEEN_WELCOME } from "@/src/onboarding";
import { returnTo } from "@/src/sign-in-prompt";
import { colors, fonts, spacing } from "@/src/theme";

// "find your …" — what people come to Nocturne for
const WORDS = ["rooftop bar", "VIP table", "ladies' night", "afterparty", "omakase", "happy hour", "jazz night", "private chef"];

/** First screen: full-bleed night photo, a rotating "find your …" headline, then sign in or just browse. */
export default function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const [fade] = useState(() => new Animated.Value(1));
  const [zoom] = useState(() => new Animated.Value(1));

  useEffect(() => {
    // slow push-in on the photo, like a video
    Animated.loop(Animated.sequence([
      Animated.timing(zoom, { toValue: 1.12, duration: 14000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(zoom, { toValue: 1, duration: 14000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ])).start();
    const t = setInterval(() => {
      Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => {
        setI((x) => (x + 1) % WORDS.length);
        Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: true }).start();
      });
    }, 2200);
    return () => clearInterval(t);
  }, [fade, zoom]);

  const seen = () => AsyncStorage.setItem(SEEN_WELCOME, "1").catch(() => undefined);

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: zoom }] }]}>
        <Image
          source="https://images.unsplash.com/photo-1545128485-c400e7702796?crop=entropy&cs=srgb&fm=jpg&w=1400&q=80"
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      </Animated.View>
      <LinearGradient
        colors={["rgba(9,9,11,0.55)", "rgba(9,9,11,0.15)", "rgba(9,9,11,0.55)", "rgba(9,9,11,0.97)"]}
        locations={[0, 0.3, 0.6, 0.92]}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.content, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.lg }]}>
        <Image source={require("@/assets/images/logo-wordmark.png")} style={styles.wordmark} contentFit="contain" accessibilityLabel="Nocturne" />

        <View style={{ gap: spacing.xl }}>
          <View>
            <Text style={styles.headline}>find your</Text>
            <Animated.Text style={[styles.headline, styles.word, { opacity: fade }]} numberOfLines={2} testID="welcome-word">
              {WORDS[i]}
            </Animated.Text>
          </View>
          <View style={{ gap: spacing.sm }}>
            <Pressable testID="welcome-signup-btn" onPress={() => { seen(); router.push("/(auth)/sign-in"); }} style={styles.primary}>
              <Text style={styles.primaryText}>Login or Sign up</Text>
            </Pressable>
            <Pressable testID="welcome-browse-btn" onPress={() => { seen(); router.replace("/(tabs)"); }} style={styles.ghost}>
              <Text style={styles.ghostText}>Browse events</Text>
            </Pressable>
          </View>
          <Pressable
            testID="welcome-scanner-btn"
            onPress={() => { seen(); returnTo.path = "/checkin"; router.push("/(auth)/sign-in"); }}
            style={styles.scanner}
          >
            <FeatherIcon name="maximize" size={16} color={colors.onSurface} />
            <Text style={styles.scannerText}>Door scanner for venues</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface, overflow: "hidden" },
  content: { flex: 1, justifyContent: "space-between", paddingHorizontal: spacing.xl },
  wordmark: { width: 190, height: 30 },
  headline: { color: colors.onSurface, fontFamily: fonts.black, fontSize: 62, lineHeight: 62, letterSpacing: -1.2 },
  word: { color: colors.brandPrimary, minHeight: 62 },
  primary: { height: 56, borderRadius: 999, backgroundColor: colors.onSurface, alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#0B0B0D", fontFamily: fonts.bold, fontSize: 17 },
  ghost: { height: 52, alignItems: "center", justifyContent: "center" },
  ghostText: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 17 },
  scanner: { flexDirection: "row", gap: spacing.sm, alignItems: "center", justifyContent: "center", minHeight: 44 },
  scannerText: { color: colors.onSurface, fontFamily: fonts.medium, fontSize: 15, opacity: 0.85 },
});
