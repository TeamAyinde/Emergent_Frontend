import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FeatherIcon from "@react-native-vector-icons/feather";

import { colors, fonts, radius, spacing } from "../theme";

export type CityOption = { city: string; parties: number };

type Props = { city: string; options: CityOption[]; onChange: (city: string) => void; onSearchElsewhere: () => void; headline?: boolean };

/** The pill under the greeting: tap to pick a city and re-filter the whole home screen. */
export function LocationPicker({ city, options, onChange, onSearchElsewhere, headline }: Props) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const pick = (c: string) => {
    onChange(c);
    setOpen(false);
  };
  return (
    <>
      {headline ? (
        <Pressable testID="home-location-btn" onPress={() => setOpen(true)} accessibilityRole="button">
          <Text style={styles.hl}>
            Find your night {city ? "in" : ""}{"\n"}
            <Text style={styles.hlCity}>{city || "everywhere"}</Text>
            <Text>{" "}</Text>
            <FeatherIcon name="chevron-down" size={30} color={colors.onSurface} />
          </Text>
        </Pressable>
      ) : (
        <Pressable testID="home-location-btn" onPress={() => setOpen(true)} style={styles.pill}>
          <FeatherIcon name="map-pin" size={13} color={colors.brandPrimary} />
          <Text style={styles.pillText} numberOfLines={1}>{city || "Everywhere"}</Text>
          <FeatherIcon name="chevron-down" size={14} color={colors.muted} />
        </Pressable>
      )}
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} testID="location-backdrop" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]} testID="location-sheet">
          <View style={styles.grabber} />
          <Text style={styles.title}>Where are you going out?</Text>
          <FlatList
            data={[{ city: "", parties: options.reduce((n, o) => n + o.parties, 0) }, ...options]}
            keyExtractor={(o) => o.city || "everywhere"}
            style={{ maxHeight: 360 }}
            renderItem={({ item }) => {
              const on = item.city === city;
              return (
                <Pressable testID={`location-${item.city || "everywhere"}`} onPress={() => pick(item.city)} style={styles.row}>
                  <FeatherIcon name={item.city ? "map-pin" : "globe"} size={16} color={on ? colors.brandPrimary : colors.muted} />
                  <Text style={[styles.rowText, on && { color: colors.brandPrimary }]}>{item.city || "Everywhere"}</Text>
                  <Text style={styles.count}>{item.parties} {item.parties === 1 ? "party" : "parties"}</Text>
                  {on ? <FeatherIcon name="check" size={16} color={colors.brandPrimary} /> : null}
                </Pressable>
              );
            }}
          />
          <Pressable
            testID="location-search-elsewhere"
            onPress={() => {
              setOpen(false);
              onSearchElsewhere();
            }}
            style={styles.elsewhere}
          >
            <FeatherIcon name="search" size={16} color={colors.onBrandPrimary} />
            <Text style={styles.elsewhereText}>Search another ZIP, city, state or country</Text>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  hl: { color: colors.onSurface, fontFamily: fonts.semi, fontSize: 44, lineHeight: 48, letterSpacing: -0.9 },
  hlCity: { color: colors.brandPrimary },
  pill: {
    flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", minHeight: 44,
    paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.surfaceSecondary, maxWidth: 220,
  },
  pillText: { color: colors.onSurface, fontSize: 13, fontWeight: "700", flexShrink: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: {
    backgroundColor: colors.surfaceSecondary, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md, borderTopWidth: 1, borderColor: colors.border,
  },
  grabber: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong },
  title: { color: colors.onSurface, fontSize: 20, fontWeight: "800" },
  row: {
    flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 52,
    borderBottomWidth: 0.5, borderBottomColor: colors.divider,
  },
  rowText: { color: colors.onSurface, fontSize: 16, fontWeight: "600", flex: 1 },
  count: { color: colors.muted, fontSize: 12 },
  elsewhere: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, minHeight: 48,
    borderRadius: radius.pill, backgroundColor: colors.brandPrimary,
  },
  elsewhereText: { color: colors.onBrandPrimary, fontSize: 14, fontWeight: "800" },
});
