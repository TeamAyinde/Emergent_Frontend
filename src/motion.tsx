import { LinearGradient } from "expo-linear-gradient";
import FeatherIcon from "@react-native-vector-icons/feather";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { Text } from "./text";
import { colors, fonts, spacing } from "./theme";

const native = Platform.OS !== "web";

/** Accent colours for icon badges, so each card has its own lovely tint. */
export const tints = {
  gold: ["#F6C866", "#C98A1E"],
  rose: ["#F9A8D4", "#DB2777"],
  violet: ["#C4B5FD", "#7C3AED"],
  sky: ["#7DD3FC", "#0284C7"],
  mint: ["#6EE7B7", "#059669"],
  coral: ["#FDA4AF", "#E11D48"],
  slate: ["#CBD5E1", "#475569"],
} as const;
export type Tint = keyof typeof tints;

/** Fades and rises into place when it first appears; `index` staggers a list of cards. */
export function FadeIn({ index = 0, children, style }: { index?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 460, delay: Math.min(index, 12) * 55, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [v, index]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

const OUTER_KEYS = new Set(["flex", "flexGrow", "flexShrink", "flexBasis", "width", "minWidth", "maxWidth", "alignSelf", "position", "top", "left", "right", "bottom", "zIndex"]);

/** A Pressable that gently shrinks while pressed. */
export function PressScale({ style, children, onPressIn, onPressOut, ...rest }: ComponentProps<typeof Pressable> & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [s] = useState(() => new Animated.Value(1));
  const to = (n: number) => Animated.spring(s, { toValue: n, useNativeDriver: native, speed: 40, bounciness: 6 }).start();
  // Layout (flex, width, margins…) belongs on the outer Pressable so the card sits in rows and grids as before.
  const flat = (StyleSheet.flatten(style) ?? {}) as ViewStyle & Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(flat)) (OUTER_KEYS.has(k) || k.startsWith("margin") ? outer : inner)[k] = val;
  if (typeof flat.width === "number" || typeof flat.width === "string") inner.width = "100%";
  if (flat.flex != null || flat.flexGrow != null) inner.flexGrow = 1;
  return (
    <Pressable {...rest} style={outer as ViewStyle} onPressIn={(e) => { to(0.965); onPressIn?.(e); }} onPressOut={(e) => { to(1); onPressOut?.(e); }}>
      <Animated.View style={[inner as ViewStyle, { transform: [{ scale: s }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Round gradient badge holding an icon. */
export function IconBadge({ icon, tint = "gold", size = 44 }: { icon: ComponentProps<typeof FeatherIcon>["name"]; tint?: Tint; size?: number }) {
  return (
    <LinearGradient colors={tints[tint]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size * 0.32, alignItems: "center", justifyContent: "center" }}>
      <FeatherIcon name={icon} size={size * 0.45} color="#FFFFFF" />
    </LinearGradient>
  );
}

/** The standard Nocturne card: soft tinted gradient, icon badge, title and one line. Animates in and on press. */
export function IconTile({ icon, tint = "gold", title, sub, onPress, testID, index = 0, wide, badge }: {
  icon: ComponentProps<typeof FeatherIcon>["name"]; tint?: Tint; title: string; sub?: string; onPress: () => void;
  testID?: string; index?: number; wide?: boolean; badge?: string;
}) {
  return (
    <FadeIn index={index} style={wide ? styles.wide : styles.half}>
      <PressScale testID={testID} onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={styles.tile}>
        <LinearGradient colors={[tints[tint][1] + "2E", "rgba(20,18,25,0)"]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 0.9 }} style={StyleSheet.absoluteFill} />
        <View style={styles.tileTop}>
          <IconBadge icon={icon} tint={tint} />
          {badge ? <Text style={[styles.badge, { backgroundColor: tints[tint][1] }]}>{badge}</Text> : <FeatherIcon name="arrow-up-right" size={18} color={colors.muted} />}
        </View>
        <View style={{ gap: 3 }}>
          <Text style={styles.tileTitle} numberOfLines={1}>{title}</Text>
          {sub ? <Text style={styles.tileSub} numberOfLines={2}>{sub}</Text> : null}
        </View>
      </PressScale>
    </FadeIn>
  );
}

/** Section heading used across the app: big lowercase title with a soft line under it. */
export function SectionHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <View style={styles.head}>
      <View style={{ flex: 1 }}>
        <Text style={styles.h2}>{title}</Text>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
      </View>
      {right ?? null}
    </View>
  );
}

/** Glass card container with a subtle top highlight. */
export function GlowCard({ children, style, tint = "gold", index = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; tint?: Tint; index?: number }) {
  return (
    <FadeIn index={index}>
      <View style={[styles.glow, style]}>
        <LinearGradient colors={[tints[tint][1] + "40", "rgba(20,18,25,0)"]} start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
        {children}
      </View>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  half: { width: "48.5%", flexGrow: 1 },
  wide: { width: "100%" },
  tile: {
    minHeight: 136, padding: spacing.lg, borderRadius: 22, overflow: "hidden", justifyContent: "space-between", gap: spacing.md,
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  tileTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  tileTitle: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 16 },
  tileSub: { color: colors.muted, fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  badge: { color: "#fff", fontFamily: fonts.bold, fontSize: 12, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: "hidden" },
  head: { flexDirection: "row", alignItems: "flex-end", gap: spacing.md },
  h2: { color: colors.onSurface, fontFamily: fonts.heavy, fontSize: 26, letterSpacing: -0.6, lineHeight: 32 },
  sub: { color: colors.muted, fontFamily: fonts.medium, fontSize: 14, marginTop: 2 },
  glow: { borderRadius: 24, padding: spacing.xl, overflow: "hidden", backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.borderStrong },
});
