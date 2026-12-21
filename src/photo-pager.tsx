import { Image } from "expo-image";
import { useState } from "react";
import { NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";

import { colors, radius, spacing } from "./theme";
import { useContentWidth } from "./layout";

/** Full-width swipeable photo pager with dots and a counter (venue hero). */
export function PhotoPager({ photos, height, top, testID }: { photos: string[]; height: number; top: number; testID?: string }) {
  const { width } = useContentWidth();
  const [i, setI] = useState(0);
  const list = photos.filter(Boolean);
  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => setI(Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width)));

  return (
    <View style={[StyleSheet.absoluteFill, { height }]} testID={testID}>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={onEnd} onScroll={onEnd} scrollEventThrottle={64}>
        {list.map((u, n) => (
          <Image key={`${u}-${n}`} testID={`pager-photo-${n}`} source={u} style={{ width, height }} contentFit="cover" transition={150} />
        ))}
      </ScrollView>
      {list.length > 1 ? (
        <>
          <View style={[styles.count, { top }]} pointerEvents="none">
            <View style={styles.dots}>
              {list.map((_, n) => <View key={n} style={[styles.dot, n === i && styles.dotOn]} />)}
            </View>
            <Text style={styles.countText} testID="pager-count">{i + 1}/{list.length}</Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: "row", alignItems: "center", gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.muted },
  dotOn: { width: 18, backgroundColor: colors.brandPrimary },
  count: { position: "absolute", right: spacing.lg, height: 32, flexDirection: "row", alignItems: "center", gap: spacing.sm,
    paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.surface },
  countText: { color: colors.onSurface, fontSize: 12, fontWeight: "700" },
});
