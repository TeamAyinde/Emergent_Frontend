import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Switch, View } from "react-native";
import { Text, TextInput } from "@/src/text";

import { api } from "./api";
import { useHostVenueList, VenueSearch } from "./host-venues";
import { colors, radius, spacing } from "./theme";

const day = (d: string) => new Date(d).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric", timeZone: "America/Los_Angeles" }); // venue time

type Suggestion = Awaited<ReturnType<typeof api.updateSuggestions>>[number];

/** Ready-made "tomorrow night" posts for upcoming parties: tweak the text, keep or drop the cover photo, one tap to schedule. */
export function PartyPostsCard() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["update-suggestions"], queryFn: api.updateSuggestions });
  const { venues, shown, many, q, setQ, total } = useHostVenueList();
  const auto = useMutation({
    mutationFn: ({ vid, on }: { vid: string; on: boolean }) => api.setAutoPosts(vid, on),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["host-venues"] }); qc.invalidateQueries({ queryKey: ["update-suggestions"] }); },
  });
  if (!venues?.length) return null;
  return (
    <View style={styles.card} testID="party-posts">
      <Text style={styles.title}>Post before your party</Text>
      <Text style={styles.muted}>Ready-made updates for your followers, sent at 3 PM the afternoon before. Edit anything first.</Text>
      {many ? <VenueSearch q={q} setQ={setQ} total={total} shown={shown?.length ?? 0} testID="auto-posts-search" /> : null}
      {(shown ?? []).map((v) => (
        <View key={v.id} style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.text}>Auto-post for {v.name}</Text>
            <Text style={styles.muted}>Every party gets its post automatically, cover photo included</Text>
          </View>
          <Switch testID={`auto-posts-${v.id}`} hitSlop={12} value={!!v.auto_party_posts} disabled={auto.isPending}
            onValueChange={(on) => auto.mutate({ vid: v.id, on })} trackColor={{ true: colors.brandPrimary, false: colors.border }} />
        </View>
      ))}
      {data?.map((s) => <PartyPost key={s.event_id} s={s} />)}
    </View>
  );
}

function PartyPost({ s }: { s: Suggestion }) {
  const qc = useQueryClient();
  const [text, setText] = useState(s.text);
  const [photo, setPhoto] = useState(!!s.image_url);
  const [done, setDone] = useState("");
  const post = useMutation({
    mutationFn: () => api.postSuggestedUpdate(s.venue_id, text.trim(), s.event_id, s.publish_at, photo ? s.image_url : null),
    onSuccess: () => {
      setDone(s.publish_label ? `Scheduled for ${s.publish_label} ✓` : "Posted ✓");
      qc.invalidateQueries({ queryKey: ["venue-updates-scheduled", s.venue_id] });
      qc.invalidateQueries({ queryKey: ["venue-updates", s.venue_id] });
    },
  });
  return (
    <View style={styles.row} testID={`party-post-${s.event_id}`}>
      <Text style={styles.label}>{s.title} · {day(s.date)}</Text>
      {done ? (
        <>
          <Text style={styles.text}>{text.trim()}</Text>
          <Text style={styles.ok} testID={`party-post-done-${s.event_id}`}>{done}</Text>
        </>
      ) : (
        <>
          <TextInput testID={`party-post-text-${s.event_id}`} value={text} onChangeText={setText} maxLength={280} multiline
            placeholderTextColor={colors.muted} style={styles.input} />
          <Text style={styles.count2}>{text.length}/280</Text>
          {s.image_url ? (
            photo ? (
              <View style={styles.photoRow}>
                <Image source={{ uri: s.image_url }} style={styles.photo} testID={`party-post-photo-${s.event_id}`} />
                <Pressable testID={`party-post-photo-remove-${s.event_id}`} onPress={() => setPhoto(false)} style={styles.link}>
                  <Text style={styles.linkText}>Remove photo</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable testID={`party-post-photo-add-${s.event_id}`} onPress={() => setPhoto(true)} style={styles.link}>
                <Text style={styles.linkText}>+ Add the party cover photo</Text>
              </Pressable>
            )
          ) : null}
          <Pressable testID={`party-post-btn-${s.event_id}`} disabled={post.isPending || !text.trim()} onPress={() => post.mutate()}
            style={[styles.btn, !text.trim() && { opacity: 0.5 }]}>
            <Text style={styles.btnText}>{post.isPending ? "Saving…" : s.publish_label ? `Schedule for ${s.publish_label}` : "Post now"}</Text>
          </Pressable>
          {s.auto ? <Text style={styles.muted} testID={`party-post-auto-${s.event_id}`}>
            {s.publish_label ? `Auto-posts ${s.publish_label} if you don't post it yourself` : "Auto-posting shortly"}</Text> : null}
          {post.error ? <Text style={[styles.muted, { color: colors.error }]}>{post.error.message}</Text> : null}
        </>
      )}
    </View>
  );
}

/** The Monday digest, live: last 7 days of followers, top update and best-selling night. */
export function HostDigestCard() {
  const router = useRouter();
  const { data } = useQuery({ queryKey: ["host-digest"], queryFn: api.hostDigest });
  if (!data) return null;
  return (
    <View style={styles.card} testID="host-digest">
      <Text style={styles.title}>Your week</Text>
      <Text style={styles.muted}>Last 7 days · the same summary hosts get by email on Mondays</Text>
      <View style={styles.stats}>
        <Stat label="Gained" value={`+${data.followers_gained}`} testID="digest-followers" />
        <Stat label="Total" value={`${data.followers_total}`} />
        <Stat label="Updates" value={`${data.updates_posted}`} />
      </View>
      <Pressable style={styles.row} disabled={!data.top_update} testID="digest-top-update"
        onPress={() => data.top_update && router.push(`/venue/${data.top_update.venue_id}`)}>
        <Text style={styles.label}>Top update</Text>
        <Text style={styles.text} numberOfLines={4}>
          {data.top_update ? `“${data.top_update.text}” · ♥ ${data.top_update.likes} · 💬 ${data.top_update.reply_count}` : "No updates this week — a quick post before your next party keeps followers excited."}
        </Text>
      </Pressable>
      <Pressable style={styles.row} disabled={!data.best_night} testID="digest-best-night"
        onPress={() => data.best_night && router.push(`/host/event/${data.best_night.id}`)}>
        <Text style={styles.label}>Best-selling night</Text>
        <Text style={styles.text}>{data.best_night ? `${data.best_night.title} · ${day(data.best_night.date)} · ${data.best_night.tickets_sold} tickets` : "No tickets sold last week."}</Text>
      </Pressable>
    </View>
  );
}

/** Which parties brought in the most new followers (last 90 days). */
export function FollowerInsightsCard() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["follower-insights"], queryFn: api.followerInsights });
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [perk, setPerk] = useState<"drink" | "entry">("drink");
  const [note, setNote] = useState("");
  const thank = useMutation({
    mutationFn: (eid: string) => api.thankFollowers(eid, perk, note.trim()),
    onSuccess: (r, eid) => {
      setMsg((m) => ({ ...m, [eid]: r.thanked ? `Thanked ${r.thanked} ✓${r.drinks ? ` · ${r.drinks} free ${perk === "drink" ? `drink${r.drinks === 1 ? "" : "s"}` : "entr" + (r.drinks === 1 ? "y" : "ies")}` : ""}` : "Everyone's already been thanked" }));
      setOpen(null); setNote("");
      qc.invalidateQueries({ queryKey: ["follower-insights"] });
    },
    onError: (e: Error, eid) => setMsg((m) => ({ ...m, [eid]: e.message })),
  });
  if (!data) return null;
  return (
    <View style={styles.card} testID="follower-insights">
      <Text style={styles.title}>Parties that grew your following</Text>
      <Text style={styles.muted}>{data.total} new follower{data.total === 1 ? "" : "s"} in the last 90 days</Text>
      {data.parties.length === 0 ? <Text style={styles.muted}>{"Once guests follow you after a party, you'll see which nights won them over."}</Text> : null}
      {data.parties.map((p, i) => (
        <View key={p.event_id}>
          <Pressable testID={`follower-party-${p.event_id}`} onPress={() => router.push(`/host/event/${p.event_id}`)} style={styles.line}>
            <Text style={styles.rank}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.text} numberOfLines={1}>{p.title}</Text>
              <Text style={styles.muted}>{p.venue_name} · {day(p.date)}</Text>
            </View>
            <Text style={styles.count}>+{p.followers}</Text>
          </Pressable>
          {p.unthanked > 0 && !msg[p.event_id] && open !== p.event_id ? (
            <Pressable testID={`thank-followers-${p.event_id}`} onPress={() => { setOpen(p.event_id); setPerk("drink"); setNote(""); }} style={styles.thankBtn}>
              <Text style={styles.linkText}>🥂 Thank {p.unthanked} new follower{p.unthanked === 1 ? "" : "s"}</Text>
            </Pressable>
          ) : null}
          {open === p.event_id ? (
            <View style={styles.thankForm} testID={`thank-form-${p.event_id}`}>
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                {(["drink", "entry"] as const).map((k) => (
                  <Pressable key={k} testID={`thank-perk-${k}`} onPress={() => setPerk(k)} style={[styles.chip, perk === k && styles.chipOn]}>
                    <Text style={[styles.chipText, perk === k && { color: colors.onBrandPrimary }]}>{k === "drink" ? "🥂 Free drink" : "🎟 Free entry"}</Text>
                  </Pressable>
                ))}
              </View>
              <TextInput testID="thank-note" value={note} onChangeText={setNote} maxLength={140} placeholder="Thanks for following us!"
                placeholderTextColor={colors.muted} style={[styles.input, { minHeight: 44 }]} />
              <View style={{ flexDirection: "row", gap: spacing.sm }}>
                <Pressable testID={`thank-send-${p.event_id}`} disabled={thank.isPending} onPress={() => thank.mutate(p.event_id)} style={[styles.btn, { flex: 1 }]}>
                  <Text style={styles.btnText}>{thank.isPending ? "Sending…" : `Send to ${p.unthanked}`}</Text>
                </Pressable>
                <Pressable testID="thank-cancel" onPress={() => setOpen(null)} style={styles.link}><Text style={styles.linkText}>Cancel</Text></Pressable>
              </View>
            </View>
          ) : null}
          {msg[p.event_id] ? <Text style={styles.ok} testID={`thank-msg-${p.event_id}`}>{msg[p.event_id]}</Text> : null}
        </View>
      ))}
      {data.other ? <Text style={styles.muted}>+{data.other} followed outside a party week</Text> : null}
    </View>
  );
}

/** How many tickets each party post sold after it went out (and how many by followers). */
export function PartyPostStatsCard() {
  const { data } = useQuery({ queryKey: ["party-post-stats"], queryFn: api.partyPostStats });
  if (!data?.length) return null;
  return (
    <View style={styles.card} testID="party-post-stats">
      <Text style={styles.title}>Party post results</Text>
      <Text style={styles.muted}>Tickets bought for each party after its post went out</Text>
      {data.map((p) => (
        <View key={p.update_id} style={styles.line} testID={`post-stat-${p.update_id}`}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.text} numberOfLines={1}>{p.title}{p.auto ? " · auto" : ""}</Text>
            <Text style={styles.muted} numberOfLines={1}>{day(p.posted_at)} · ♥ {p.likes} · 💬 {p.replies} · {p.from_followers} from followers</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.count} testID={`post-stat-tickets-${p.update_id}`}>{p.tickets_after}</Text>
            <Text style={styles.muted}>of {p.event_tickets} sold</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Welcome gifts: how many new followers used theirs and came to a party. */
export function WelcomeResultsCard() {
  const router = useRouter();
  const { data } = useQuery({ queryKey: ["welcome-results"], queryFn: api.welcomeResults });
  if (!data?.length) return null;
  return (
    <View style={styles.card} testID="welcome-results">
      <Text style={styles.title}>Welcome gift results</Text>
      <Text style={styles.muted}>New followers who got your welcome gift</Text>
      {data.map((v) => (
        <Pressable key={v.venue_id} testID={`welcome-result-${v.venue_id}`} onPress={() => router.push(`/host/venue-info/${v.venue_id}`)} style={styles.row}>
          <Text style={styles.label}>{v.venue_name}{v.perk ? ` · free ${v.perk}` : " · gift off"}</Text>
          {v.gifts ? (
            <View style={styles.stats}>
              <Stat label="Sent" value={`${v.gifts}`} testID={`welcome-sent-${v.venue_id}`} />
              <Stat label="Used" value={`${v.used} · ${v.used_rate}%`} testID={`welcome-used-${v.venue_id}`} />
              <Stat label="Came" value={`${v.came} · ${v.came_rate}%`} testID={`welcome-came-${v.venue_id}`} />
            </View>
          ) : <Text style={styles.muted}>No gifts sent yet — they go out when someone new follows.</Text>}
        </Pressable>
      ))}
    </View>
  );
}

function Stat({ label, value, testID }: { label: string; value: string; testID?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue} testID={testID}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.onSurface, fontSize: 17, fontWeight: "800" },
  muted: { color: colors.muted, fontSize: 12 },
  row: { gap: 4, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider, minHeight: 44 },
  line: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.divider, minHeight: 44 },
  label: { color: colors.brandPrimary, fontSize: 11, fontWeight: "800", letterSpacing: 0.8, textTransform: "uppercase" },
  text: { color: colors.onSurface, fontSize: 14, lineHeight: 20 },
  ok: { color: colors.brandPrimary, fontWeight: "800", minHeight: 44, textAlignVertical: "center", paddingTop: spacing.sm },
  btn: { minHeight: 44, borderRadius: radius.pill, backgroundColor: colors.brandPrimary, alignItems: "center", justifyContent: "center", marginTop: 4 },
  btnText: { color: colors.onBrandPrimary, fontWeight: "800", fontSize: 13 },
  stats: { flexDirection: "row", marginTop: 4, gap: spacing.md },
  statLabel: { color: colors.muted, fontSize: 10, letterSpacing: 1, fontWeight: "700", textTransform: "uppercase" },
  statValue: { color: colors.onSurface, fontSize: 18, fontWeight: "800", marginTop: 2 },
  rank: { color: colors.brandPrimary, fontWeight: "800", width: 18 },
  count: { color: colors.brandPrimary, fontWeight: "800", fontSize: 16 },
  input: { minHeight: 88, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, color: colors.onSurface,
    backgroundColor: colors.surface, fontSize: 14, textAlignVertical: "top" },
  count2: { color: colors.muted, fontSize: 11, alignSelf: "flex-end" },
  photoRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  photo: { width: 96, height: 64, borderRadius: radius.md, backgroundColor: colors.surfaceTertiary },
  link: { minHeight: 44, justifyContent: "center" },
  linkText: { color: colors.brandPrimary, fontWeight: "800", fontSize: 13 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 48 },
  thankForm: { gap: spacing.sm, marginTop: spacing.sm },
  chip: { minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, justifyContent: "center" },
  chipOn: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  chipText: { color: colors.onSurfaceSecondary, fontWeight: "700", fontSize: 13 },
  thankBtn: { minHeight: 44, justifyContent: "center", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.brandPrimary, paddingHorizontal: spacing.md, marginTop: spacing.xs },
});
