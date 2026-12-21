import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import FeatherIcon from "@react-native-vector-icons/feather";

import { colors, radius, spacing } from "../theme";
import { useContentWidth } from "../layout";

const VIDEO = require("../../assets/video/nocturne-intro.mp4");
const POSTER = require("../../assets/video/nocturne-intro-poster.jpg");

/** Brand film on Home: a poster card first (no data used until tapped), then plays inline with sound and controls. */
export function IntroVideo() {
  const { width } = useContentWidth();
  const [started, setStarted] = useState(false);
  const player = useVideoPlayer(VIDEO, (p) => {
    p.loop = false;
  });

  useEffect(() => {
    if (started) player.play();
  }, [started, player]);

  // Portrait 9:16 film: as wide as the column allows, but never taller than ~460 pt (phones, iPad, web)
  const cardWidth = Math.min(width - spacing.lg * 4, 340);
  const cardHeight = (cardWidth * 16) / 9;

  return (
    <View style={styles.wrap} testID="home-intro-video">
      <View style={styles.textCol}>
        <Text style={styles.eyebrow}>NOCTURNE FILM</Text>
        <Text style={styles.title}>Dinner, then the club — one night, planned in one app</Text>
        <Text style={styles.sub}>30 seconds on how Nocturne takes you from your table to the party.</Text>
      </View>
      <View style={[styles.frame, { width: cardWidth, height: cardHeight }]}>
        {started ? (
          <VideoView
            player={player}
            // explicit size: on the web a <video> ignores absolute edges and would overflow (cropped picture, hidden controls)
            style={{ width: cardWidth, height: cardHeight }}
            contentFit="contain"
            playsInline
            nativeControls
            fullscreenOptions={{ enable: true }}
            allowsPictureInPicture={false}
          />
        ) : (
          <Pressable
            testID="home-intro-play"
            accessibilityRole="button"
            accessibilityLabel="Play the Nocturne film"
            onPress={() => setStarted(true)}
            style={StyleSheet.absoluteFill}
          >
            <Image source={POSTER} style={StyleSheet.absoluteFill} contentFit="cover" />
            <View style={styles.shade} />
            <View style={styles.playBtn}>
              <FeatherIcon name="play" size={28} color={colors.onBrandPrimary} />
            </View>
            <Text style={styles.duration}>0:30</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
  },
  textCol: { flexGrow: 1, flexBasis: 220, maxWidth: 420, gap: spacing.sm },
  eyebrow: { color: colors.brandPrimary, fontSize: 12, fontWeight: "800", letterSpacing: 1.5 },
  title: { color: colors.onSurface, fontSize: 20, fontWeight: "800" },
  sub: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  frame: { borderRadius: radius.lg, overflow: "hidden", backgroundColor: "#000" },
  shade: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(0,0,0,0.25)" },
  playBtn: {
    position: "absolute", alignSelf: "center", top: "50%", marginTop: -32,
    width: 64, height: 64, borderRadius: 32, backgroundColor: colors.brandPrimary,
    alignItems: "center", justifyContent: "center", paddingLeft: 4,
  },
  duration: {
    position: "absolute", right: spacing.sm, bottom: spacing.sm, color: "#fff", fontSize: 12, fontWeight: "700",
    backgroundColor: "rgba(0,0,0,0.55)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: "hidden",
  },
});
