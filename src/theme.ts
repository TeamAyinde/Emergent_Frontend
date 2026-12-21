// Nocturne — Luxe Dark nightlife theme. Dark-only.
import { useMemo } from "react";
import { Appearance, StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from "react-native";

export type ColorScheme = "light" | "dark";

const dark = {
  // Surfaces
  surface: "#08070C",
  onSurface: "#FAFAFA",
  surfaceSecondary: "#141219",
  onSurfaceSecondary: "#E4E4E7",
  surfaceTertiary: "#221F2A",
  onSurfaceTertiary: "#D4D4D8",
  surfaceInverse: "#FFFFFF",
  onSurfaceInverse: "#000000",
  muted: "#A6A3B3",

  // Brand (amber/gold)
  brand: "#F5B041",
  onBrand: "#452800",
  brandPrimary: "#E5A93C",
  onBrandPrimary: "#452800",
  // Secondary (crimson red)
  brandSecondary: "#DC2626",
  onBrandSecondary: "#FFFFFF",
  // Tertiary (dark gold tint for stat cards)
  brandTertiary: "#451A03",
  onBrandTertiary: "#FDE68A",

  // Status
  success: "#10B981",
  onSuccess: "#022C22",
  warning: "#F59E0B",
  onWarning: "#451A03",
  error: "#EF4444",
  onError: "#450A0A",
  info: "#3B82F6",
  onInfo: "#FAFAFA",

  // Lines
  border: "#26232F",
  borderStrong: "#3A3646",
  divider: "#221F2A",
};

export type ThemeColors = typeof dark;

export const defaultScheme = "dark" satisfies ColorScheme;

export const themes: { light?: ThemeColors; dark: ThemeColors } = { dark };

export function setColorScheme(scheme: ColorScheme | null) {
  Appearance.setColorScheme?.(scheme ?? "unspecified");
}

// Force dark across native chrome.
setColorScheme?.(defaultScheme);

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  const system = useColorScheme();
  // Always dark for this app.
  return { scheme: "dark", colors: themes.dark };
}

export const colors = dark;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  "2xl": 32,
  "3xl": 48,
} as const;

export const radius = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 999,
} as const;

export const typography = {
  display: "PlusJakartaSans_700Bold",
  displayBold: "PlusJakartaSans_800ExtraBold",
  text: "PlusJakartaSans_400Regular",
  textMedium: "PlusJakartaSans_500Medium",
  textBold: "PlusJakartaSans_700Bold",
} as const;

export function makeStyles<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(
  factory: (colors: ThemeColors) => T,
): () => T {
  return function useStyles(): T {
    const { colors } = useTheme();
    return useMemo(() => StyleSheet.create(factory(colors)), [colors]);
  };
}

/** Display type (big editorial headlines, poster titles). Loaded in the root layout; falls back to the system font
 *  until it arrives, so nothing waits on it. */
export const fonts = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semi: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  heavy: "PlusJakartaSans_800ExtraBold",
  black: "PlusJakartaSans_800ExtraBold",
};
