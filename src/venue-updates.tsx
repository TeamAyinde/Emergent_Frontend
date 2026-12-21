import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";

import FeatherIcon from "@react-native-vector-icons/feather";

import { api, VenueUpdate } from "./api";
import { useAuth } from "./auth-context";
import { colors, radius, spacing } from "./theme";

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  return m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`;
};

function Reactions({ u, isOwner }: { u: VenueUpdate; isOwner: boolean }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [cur, setCur] = useState(u);
  useEffect(() => setCur(u), [u]);
  const done = (n: VenueUpdate) => { setCur(n); qc.invalidateQueries({ queryKey: ["following-updates"] }); qc.invalidateQueries({ queryKey: ["venue-updates", u.venue_id] }); };
  const like = useMutation({ mutationFn: () => api.likeUpdate(u.id, !cur.liked), onSuccess: done });
  const reply = useMutation({ mutationFn: () => api.replyUpdate(u.id, text.trim()), onSuccess: (n) => { setText(""); done(n); } });
  const hide = useMutation({ mutationFn: (rid: string) => api.deleteUpdateReply(u.id, rid), onSuccess: done });
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={styles.reactRow}>
        <Pressable testID={`update-like-${u.id}`} onPress={() => like.mutate()} style={styles.react} hitSlop={6}>
          <FeatherIcon name="heart" size={16} color={cur.liked ? colors.error : colors.muted} />
          <Text style={[styles.reactText, cur.liked && { color: colors.error }]}>{cur.likes}</Text>
        </Pressable>
        <Pressable testID={`update-replies-${u.id}`} onPress={() => setOpen(!open)} style={styles.react} hitSlop={6}>
          <FeatherIcon name="message-circle" size={16} color={colors.muted} />
          <Text style={styles.reactText}>{cur.reply_count}</Text>
        </Pressable>
      </View>
      {like.error ? <Text style={styles.err}>{like.error.message}</Text> : null}
      {open ? (
        <View style={{ gap: spacing.xs }}>
          {cur.replies.map((r) => (
            <View key={r.id} style={styles.reply} testID={`update-reply-${r.id}`}>
              <Text style={[styles.text, { flex: 1 }]}><Text style={styles.venue}>{r.name} </Text>{r.text}</Text>
              {r.mine || isOwner ? (
                <Pressable testID={`update-reply-hide-${r.id}`} onPress={() => hide.mutate(r.id)} style={styles.hide}><Text style={styles.delText}>Hide</Text></Pressable>
              ) : null}
            </View>
          ))}
          <View style={styles.replyBox}>
            <TextInput testID={`update-reply-input-${u.id}`} value={text} onChangeText={setText} maxLength={280} placeholder="Reply…"
              placeholderTextColor={colors.muted} style={[styles.input, { flex: 1, minHeight: 44 }]} />
            <Pressable testID={`update-reply-send-${u.id}`} disabled={!text.trim() || reply.isPending} onPress={() => reply.mutate()} style={styles.send}>
              <FeatherIcon name="send" size={16} color={colors.onBrandPrimary} />
            </Pressable>
          </View>
          {reply.error ? <Text style={styles.err}>{reply.error.message}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

function UpdateItem({ u, showVenue, onDelete, isOwner = false }: { u: VenueUpdate; showVenue: boolean; onDelete?: () => void; isOwner?: boolean }) {
  const router = useRouter();
  const { user } = useAuth();
  return (
    <View style={styles.item} testID={`update-${u.id}`}>
      {showVenue ? (
        <Pressable onPress={() => router.push(`/venue/${u.venue_id}`)} style={styles.head}>
          {u.venue_image ? <Image source={u.venue_image} style={styles.avatar} /> : null}
          <Text style={styles.venue}>{u.venue_name}</Text>
          <Text style={styles.muted}>· {ago(u.created_at)}</Text>
        </Pressable>
      ) : <Text style={styles.muted}>{ago(u.created_at) === "just now" ? "just now" : `${ago(u.created_at)} ago`}</Text>}
      <Text style={styles.text}>{u.text}</Text>
      {u.image_url ? <Image source={u.image_url} style={styles.photo} contentFit="cover" /> : null}
      {user ? <Reactions u={u} isOwner={isOwner} /> : <Text style={styles.muted}>♥ {u.likes} · {u.reply_count} replies</Text>}
      {onDelete ? (
        <Pressable testID={`update-delete-${u.id}`} onPress={onDelete} style={styles.del} hitSlop={6}><Text style={styles.delText}>Remove</Text></Pressable>
      ) : null}
    </View>
  );
}

/** Following tab: latest posts from venues the guest follows. */
export function FollowingUpdates() {
  const { data } = useQuery({ queryKey: ["following-updates"], queryFn: api.followingUpdates });
  if (!data?.length) return null;
  return (
    <View style={styles.card} testID="following-updates">
      <Text style={styles.title}>Updates from venues you follow</Text>
      {data.slice(0, 10).map((u) => <UpdateItem key={u.id} u={u} showVenue />)}
    </View>
  );
}


/** Venue page: recent updates; the owner can post now or schedule for later (text + optional image link) and remove. */
export function VenueUpdates({ venueId, isOwner }: { venueId: string; isOwner: boolean }) {
  const qc = useQueryClient();
  const key = ["venue-updates", venueId];
  const { data } = useQuery({ queryKey: key, queryFn: () => api.venueUpdates(venueId) });
  const [text, setText] = useState("");
  const [img, setImg] = useState("");
  const [when, setWhen] = useState("now");
  // posting slots come from the server in the venue's own time zone (3 PM at the venue, wherever the owner is)
  const { data: opts = [{ key: "now", label: "Now", at: null, full: null }] } = useQuery({
    queryKey: ["schedule-slots", venueId], queryFn: () => api.scheduleSlots(venueId), enabled: isOwner, staleTime: 5 * 60000 });
  const { data: scheduled } = useQuery({ queryKey: ["venue-updates-scheduled", venueId], queryFn: () => api.scheduledUpdates(venueId), enabled: isOwner,
    refetchInterval: 60000 });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: key });
    qc.invalidateQueries({ queryKey: ["following-updates"] });
    qc.invalidateQueries({ queryKey: ["venue-updates-scheduled", venueId] });
  };
  const chips = useRef<ComponentRef<typeof ScrollView>>(null);
  const slot = opts.find((o) => o.key === when);
  const chosen = slot?.at ?? null;
  const post = useMutation({
    mutationFn: () => api.postUpdate(venueId, text.trim(), img.trim(), chosen ?? undefined),
    onSuccess: () => { setText(""); setImg(""); setWhen("now"); chips.current?.scrollTo({ x: 0, animated: true }); refresh(); qc.invalidateQueries({ queryKey: ["schedule-slots", venueId] }); },
  });
  const del = useMutation({ mutationFn: (id: string) => api.deleteUpdate(venueId, id), onSuccess: refresh });
  if (!data || (!data.length && !isOwner)) return null;

  return (
    <View style={styles.card} testID="venue-updates">
      <Text style={styles.title}>Updates</Text>
      {isOwner ? (
        <View style={{ gap: spacing.xs }}>
          <TextInput testID="update-text" value={text} onChangeText={setText} maxLength={280} multiline placeholder="Tonight: DJ lineup, free entry before 11…"
            placeholderTextColor={colors.muted} style={styles.input} />
          <TextInput testID="update-image" value={img} onChangeText={setImg} autoCapitalize="none" placeholder="Image link (optional, https://…)"
            placeholderTextColor={colors.muted} style={[styles.input, { minHeight: 44 }]} />
          <ScrollView ref={chips} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
            {opts.map((o) => (
              <Pressable key={o.key} testID={`update-when-${o.key}`} onPress={() => setWhen(o.key)} style={[styles.whenChip, when === o.key && styles.whenOn]}>
                <Text style={[styles.whenText, when === o.key && { color: colors.onBrandPrimary }]}>{o.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable testID="update-post" disabled={!text.trim() || post.isPending} onPress={() => post.mutate()} style={[styles.btn, !text.trim() && { opacity: 0.5 }]}>
            <Text style={styles.btnText}>{post.isPending ? "Saving…" : chosen ? `Schedule for ${slot?.full}` : "Post to followers"}</Text>
          </Pressable>
          {post.error ? <Text style={styles.err}>{post.error.message}</Text> : null}
          {scheduled?.map((u) => (
            <View key={u.id} style={styles.sched} testID={`update-scheduled-${u.id}`}>
              <Text style={styles.schedLabel}>⏰ Scheduled · {u.publish_label}</Text>
              <Text style={styles.text} numberOfLines={2}>{u.text}</Text>
              <Pressable testID={`update-scheduled-delete-${u.id}`} onPress={() => del.mutate(u.id)} style={styles.del}><Text style={styles.delText}>Cancel</Text></Pressable>
            </View>
          ))}
        </View>
      ) : null}
      {data.map((u) => <UpdateItem key={u.id} u={u} showVenue={false} onDelete={isOwner ? () => del.mutate(u.id) : undefined} isOwner={isOwner} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  item: { gap: spacing.xs, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 32 },
  avatar: { width: 24, height: 24, borderRadius: 12 },
  venue: { color: colors.onSurface, fontWeight: "800", fontSize: 14 },
  text: { color: colors.onSurface, fontSize: 14, lineHeight: 20 },
  photo: { width: "100%", height: 160, borderRadius: radius.md },
  muted: { color: colors.muted, fontSize: 12 },
  input: { minHeight: 64, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.onSurface,
    padding: spacing.md, fontSize: 14, textAlignVertical: "top" },
  btn: { minHeight: 44, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
  btnText: { color: colors.onBrandPrimary, fontWeight: "800" },
  del: { alignSelf: "flex-end", minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  delText: { color: colors.error, fontSize: 12, fontWeight: "700" },
  err: { color: colors.error, fontSize: 13 },
  reactRow: { flexDirection: "row", gap: spacing.lg },
  react: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44, minWidth: 44, paddingHorizontal: spacing.xs },
  reactText: { color: colors.muted, fontSize: 13, fontWeight: "700" },
  reply: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, paddingLeft: spacing.md, borderLeftWidth: 2, borderLeftColor: colors.border },
  whenChip: { minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, justifyContent: "center" },
  whenOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  whenText: { color: colors.onSurfaceSecondary, fontSize: 12, fontWeight: "700" },
  sched: { gap: 2, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderStyle: "dashed", borderColor: colors.brandPrimary },
  schedLabel: { color: colors.brandPrimary, fontSize: 12, fontWeight: "800" },
  hide: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  replyBox: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center" },
});
