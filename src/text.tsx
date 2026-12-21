import type { ComponentProps, ComponentRef } from "react";
import {
  Platform,
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type StyleProp,
  type TextStyle,
} from "react-native";

import { fonts } from "./theme";

/**
 * App-wide text: every Text and TextInput in Nocturne uses Plus Jakarta Sans.
 * Custom fonts ship one file per weight, so the fontWeight in a style is turned into the matching font file
 * (setting only fontWeight on a custom font does nothing on Android and fakes bold on iOS).
 */
const OUR_FONTS = new Set<string>(Object.values(fonts));

function familyFor(weight: TextStyle["fontWeight"], italic: boolean): string {
  const w = weight === "bold" ? 700 : weight === "normal" || weight == null ? 400 : Number(weight);
  const base = w >= 800 ? fonts.heavy : w >= 700 ? fonts.bold : w >= 600 ? fonts.semi : w >= 500 ? fonts.medium : fonts.regular;
  return italic && base === fonts.regular ? `${base}_Italic` : base; // only regular italic is loaded
}

export function withFont(style: StyleProp<TextStyle>): StyleProp<TextStyle> {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  const fam = flat.fontFamily;
  if (fam && !OUR_FONTS.has(fam)) return style; // monospace, icon fonts etc. stay as they are
  const family = fam ?? familyFor(flat.fontWeight, flat.fontStyle === "italic");
  // On native the weight is in the file; a leftover fontWeight would make Android fall back to the system font.
  return Platform.OS === "web" ? [style, { fontFamily: family }] : [style, { fontFamily: family, fontWeight: undefined }];
}

// React 19: ref is an ordinary prop, so it passes straight through to the native component.
export function Text(props: ComponentProps<typeof RNText>) {
  return <RNText {...props} style={withFont(props.style)} />;
}
export type Text = ComponentRef<typeof RNText>;

export function TextInput(props: ComponentProps<typeof RNTextInput>) {
  return <RNTextInput {...props} style={withFont(props.style)} />;
}
export type TextInput = ComponentRef<typeof RNTextInput>;
