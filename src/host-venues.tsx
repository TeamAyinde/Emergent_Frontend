import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { api, Venue } from "./api";
import { useAuth } from "./auth-context";
import { colors, radius, spacing } from "./theme";

const MANY = 8;

/** The host's venues for per-venue settings. Owners see all of theirs. When the list is long (admins see every
 *  listing in the database) only venues with upcoming events, auto-posts on, or that the user owns are shown,
 *  plus whatever matches the search box. */
export function useHostVenueList() {
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [now] = useState(() => Date.now());
  const { data: venues } = useQuery({ queryKey: ["host-venues"], queryFn: () => api.hostVenues() });
  const many = (venues?.length ?? 0) > MANY;
  const { data: events } = useQuery({ queryKey: ["host-events"], queryFn: () => api.hostEvents(), enabled: many });
  if (!venues) return { venues: undefined, shown: undefined, many: false, q, setQ, total: 0 };
  if (!many) return { venues, shown: venues, many: false, q, setQ, total: venues.length };
  const busy = new Set((events ?? []).filter((e) => new Date(e.date).getTime() > now).map((e) => e.venue_id));
  const term = q.trim().toLowerCase();
  const shown: Venue[] = term
    ? venues.filter((v) => v.name.toLowerCase().includes(term) || v.city.toLowerCase().includes(term)).slice(0, 20)
    : venues.filter((v) => busy.has(v.id) || v.auto_party_posts || (user && v.owner_id === user.id));
  return { venues, shown, many: true, q, setQ, total: venues.length };
}

export function VenueSearch({ q, setQ, total, shown, testID }: { q: string; setQ: (s: string) => void; total: number; shown: number; testID?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.box}>
        <FeatherIcon name="search" size={16} color={colors.muted} />
        <TextInput testID={testID} value={q} onChangeText={setQ} placeholder={`Search ${total} venues`} placeholderTextColor={colors.muted} style={styles.input} />
      </View>
      <Text style={styles.muted}>
        {q.trim() ? `${shown} match${shown === 1 ? "" : "es"}${shown === 20 ? " (first 20)" : ""}` : `Showing ${shown} active venue${shown === 1 ? "" : "s"} (upcoming parties or auto-post on) — search to find any other`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  input: { flex: 1, paddingVertical: 10, color: colors.onSurface, fontSize: 15 },
  muted: { color: colors.muted, fontSize: 12 },
});
