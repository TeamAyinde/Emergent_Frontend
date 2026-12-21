import { StyleSheet, TextInputProps, View } from "react-native";
import { Text, TextInput } from "@/src/text";

import { colors, radius, spacing } from "./theme";

/** Labelled text input used by the profile / venue info / security forms. */
export function FormField({ label, testID, ...rest }: TextInputProps & { label: string; testID: string }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput testID={testID} placeholderTextColor={colors.muted} style={[styles.input, rest.multiline && styles.multi]} {...rest} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.muted, fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
  input: {
    minHeight: 48, borderRadius: radius.md, paddingHorizontal: spacing.md, color: colors.onSurface, fontSize: 15,
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  multi: { minHeight: 96, paddingTop: spacing.md, textAlignVertical: "top" },
});
