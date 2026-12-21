import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, EventChatMessage } from "@/src/api";
import { useAuth } from "@/src/auth-context";
import { colors, radius, spacing } from "@/src/theme";

/** Group chat for an event: everyone with a ticket, plus the host (host messages are highlighted). */
export default function EventChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const listRef = useRef<FlatList<EventChatMessage>>(null);
  const { data: ev } = useQuery({ queryKey: ["event", id, ""], queryFn: () => api.getEvent(id!) });
  const { data, isLoading } = useQuery({
    queryKey: ["event-chat", id], queryFn: () => api.eventChat(id!), enabled: !!user, refetchInterval: 5000,
  });
  const send = useMutation({
    mutationFn: () => api.postChat(id!, text.trim()),
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["event-chat", id] });
    },
  });
  const remove = useMutation({
    mutationFn: (mid: string) => api.deleteChat(id!, mid),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["event-chat", id] }),
  });
  const count = data?.messages.length ?? 0;
  useEffect(() => {
    if (count) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [count]);

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable testID="chat-back" onPress={() => router.back()} style={styles.iconBtn}>
          <FeatherIcon name="chevron-left" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{ev?.title ?? "Guest chat"}</Text>
          <Text style={styles.muted}>Guest chat</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>
      {isLoading ? <ActivityIndicator color={colors.brandPrimary} style={{ marginTop: spacing.xl }} /> : !data?.can_post ? (
        <Text style={[styles.muted, styles.center]}>The chat opens once you have a ticket for this event.</Text>
      ) : (
        <FlatList
          ref={listRef}
          data={data.messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          ListEmptyComponent={<Text style={[styles.muted, styles.center]}>Say hi — everyone going can read this.</Text>}
          renderItem={({ item }) => {
            const mine = item.user_id === user?.id;
            return (
              <Pressable
                onLongPress={() => (mine || data.is_host) && remove.mutate(item.id)}
                style={[styles.msg, mine ? styles.mine : item.host ? styles.host : null]}
                testID={`chat-msg-${item.id}`}
              >
                {!mine ? <Text style={[styles.name, item.host && { color: colors.brandPrimary }]}>{item.name}{item.host ? " · Host" : ""}</Text> : null}
                <Text style={[styles.text, mine && { color: colors.onBrandPrimary }]}>{item.text}</Text>
                <Text style={[styles.time, mine && { color: colors.onBrandPrimary }]}>
                  {new Date(item.created_at).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}
                </Text>
              </Pressable>
            );
          }}
        />
      )}
      {data?.can_post ? (
        <View style={[styles.bar, { paddingBottom: insets.bottom + spacing.sm }]}>
          {send.error ? <Text style={styles.err}>{send.error instanceof Error ? send.error.message : "Couldn't send"}</Text> : null}
          <View style={styles.row}>
            <TextInput testID="chat-input" value={text} onChangeText={setText} placeholder="Message everyone going…"
              placeholderTextColor={colors.muted} style={styles.input} maxLength={500} multiline />
            <Pressable testID="chat-send" disabled={!text.trim() || send.isPending} onPress={() => send.mutate()}
              style={[styles.send, (!text.trim() || send.isPending) && { opacity: 0.5 }]}>
              <FeatherIcon name="send" size={18} color={colors.onBrandPrimary} />
            </Pressable>
          </View>
          <Text style={styles.hint}>Long-press your message to delete it. Be kind — the host can remove messages.</Text>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { color: colors.onSurface, fontSize: 16, fontWeight: "800" },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  muted: { color: colors.muted, fontSize: 12 },
  center: { textAlign: "center", marginTop: spacing.xl, paddingHorizontal: spacing.xl },
  msg: { alignSelf: "flex-start", maxWidth: "82%", padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, gap: 2 },
  mine: { alignSelf: "flex-end", backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  host: { borderColor: colors.brandPrimary },
  name: { color: colors.onSurfaceSecondary, fontSize: 12, fontWeight: "800" },
  text: { color: colors.onSurface, fontSize: 15, lineHeight: 20 },
  time: { color: colors.muted, fontSize: 10, alignSelf: "flex-end" },
  bar: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, gap: spacing.xs },
  row: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-end" },
  input: { flex: 1, maxHeight: 120, backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: 10, color: colors.onSurface, fontSize: 15 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
  hint: { color: colors.muted, fontSize: 11 },
  err: { color: colors.error, fontSize: 12 },
});
