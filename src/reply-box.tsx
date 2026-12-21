import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";

import { colors, radius, spacing } from "./theme";

export type Reply = { text: string; at: string } | null | undefined;

/** Public owner reply under a review; owners can write or edit it inline. */
export function ReplyBox({ reply, canReply, onSave, testID, onSaved }: {
  reply: Reply; canReply: boolean; onSave: (text: string) => Promise<unknown>; testID: string; onSaved?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(reply?.text ?? "");
  const save = useMutation({ mutationFn: () => onSave(text), onSuccess: () => { setOpen(false); onSaved?.(); } });

  return (
    <View style={{ gap: spacing.xs }}>
      {reply?.text && !open ? (
        <View style={styles.reply} testID={`${testID}-text`}>
          <Text style={styles.label}>OWNER REPLY</Text>
          <Text style={styles.text}>{reply.text}</Text>
        </View>
      ) : null}
      {canReply && !open ? (
        <Pressable testID={`${testID}-open`} onPress={() => { setText(reply?.text ?? ""); setOpen(true); }} hitSlop={6} style={styles.link}>
          <Text style={styles.linkText}>{reply?.text ? "Edit reply" : "Reply publicly"}</Text>
        </Pressable>
      ) : null}
      {open ? (
        <View style={{ gap: spacing.xs }}>
          <TextInput testID={`${testID}-input`} value={text} onChangeText={setText} maxLength={500} multiline placeholder="Thank the guest or address their feedback"
            placeholderTextColor={colors.muted} style={styles.input} />
          <View style={styles.row}>
            <Pressable testID={`${testID}-cancel`} onPress={() => setOpen(false)} style={styles.link}><Text style={styles.muted}>Cancel</Text></Pressable>
            <Pressable testID={`${testID}-save`} disabled={save.isPending} onPress={() => save.mutate()} style={styles.link}>
              <Text style={styles.linkText}>{save.isPending ? "Posting…" : text.trim() ? "Post reply" : "Remove reply"}</Text>
            </Pressable>
          </View>
          {save.error ? <Text style={styles.err}>{save.error.message}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  reply: { marginLeft: spacing.md, paddingLeft: spacing.md, borderLeftWidth: 2, borderLeftColor: colors.brandPrimary, gap: 2 },
  label: { color: colors.brandPrimary, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  text: { color: colors.onSurfaceSecondary, fontSize: 13 },
  row: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.md },
  link: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  linkText: { color: colors.brandPrimary, fontSize: 13, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 13 },
  input: { minHeight: 64, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.onSurface,
    padding: spacing.md, fontSize: 14, textAlignVertical: "top" },
  err: { color: colors.error, fontSize: 13 },
});
