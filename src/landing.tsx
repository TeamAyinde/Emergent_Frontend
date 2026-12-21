import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/text";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DIGITAL_SALES_ALLOWED } from "./store-rules";
import { colors, fonts, radius, spacing } from "./theme";
import { LuxButton } from "./ui";

type Item = { emoji: string; title: string; text: string };

function Section({ title, items }: { title: string; items: Item[] }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={styles.h2}>{title}</Text>
      {items.map((i) => (
        <View key={i.title} style={styles.item}>
          <Text style={styles.emoji}>{i.emoji}</Text>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.itemTitle}>{i.title}</Text>
            <Text style={styles.itemText}>{i.text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function Hero({ eyebrow, title, text, image }: { eyebrow: string; title: string; text: string; image: string }) {
  return (
    <View style={styles.hero}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surfaceSecondary }]} />
      <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient colors={["rgba(9,9,11,0.2)", "rgba(9,9,11,0.75)", "rgba(9,9,11,1)"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.heroText}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={styles.h1}>{title}</Text>
        <Text style={styles.lead}>{text}</Text>
      </View>
    </View>
  );
}

const IMG = (id: string) => `https://images.unsplash.com/${id}?crop=entropy&cs=srgb&fm=jpg&w=900&q=75`;

function Tile({ title, text, image }: { title: string; text: string; image: string }) {
  return (
    <View style={styles.tile}>
      <View style={styles.tileImg}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surfaceSecondary }]} />
        <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        <LinearGradient colors={["transparent", "rgba(9,9,11,0.9)"]} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
        <Text style={styles.tileTitle}>{title}</Text>
      </View>
      <Text style={styles.itemText}>{text}</Text>
    </View>
  );
}

function Big({ kicker, title, children }: { kicker: string; title: string; children?: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.md }}>
      <Text style={styles.kicker}>{kicker}</Text>
      <Text style={styles.big}>{title}</Text>
      {children}
    </View>
  );
}

/** Join tab for visitors: the Nocturne landing page (copy from the team's landing-page doc, with the exact terms). */
export function AboutNocturne() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const join = () => router.push("/(auth)/sign-up");
  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingBottom: insets.bottom + spacing["3xl"] }} testID="about-nocturne">
      <View style={styles.heroTall}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surfaceSecondary }]} />
        <Image source={IMG("photo-1545128485-c400e7702796")} style={StyleSheet.absoluteFill} contentFit="cover" />
        <LinearGradient colors={["rgba(9,9,11,0.35)", "rgba(9,9,11,0.2)", "rgba(9,9,11,1)"]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
        <View style={[styles.heroText, { paddingTop: insets.top + spacing.xl }]}>
          <Text style={styles.eyebrow}>NOCTURNE</Text>
          <Text style={styles.display}>control{"\n"}your night.</Text>
          <Text style={styles.leadBig}>Savor the experience. Explore your city.</Text>
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.lead}>
          Discover more. Experience more. Connect more. Nocturne is your all-in-one nightlife, entertainment and lifestyle platform: a romantic date,
          the hottest spots, a luxury stay, a VIP table or tonight&apos;s best events, all in one place.
        </Text>
        <Text style={styles.quote}>Your city has something happening. Make sure you&apos;re part of it.</Text>
        <View style={styles.ctaBox}>
          <Pressable testID="about-join" onPress={join} style={styles.white}><Text style={styles.whiteText}>Create your account</Text></Pressable>
          <Pressable testID="about-explore" onPress={() => router.push("/(tabs)")} style={styles.ghost}><Text style={styles.ghostText}>Explore Nocturne</Text></Pressable>
          <Pressable testID="about-signin" onPress={() => router.push("/(auth)/sign-in")} style={styles.ghost}><Text style={styles.ghostMuted}>I already have an account</Text></Pressable>
        </View>

        <Big kicker="EVERYTHING YOU NEED" title="for an unforgettable night">
          <View style={styles.tiles}>
            <Tile title="Clubs, bars & restaurants" image={IMG("photo-1514933651103-005eec06c04b")}
              text="Restaurants, lounges, bars and nightlife that match your mood, occasion and lifestyle." />
            <Tile title="Tables & VIP" image={IMG("photo-1572116469696-31de0f17cc34")}
              text="Reserve tables and VIP experiences for birthdays, celebrations, dates and nights out with friends." />
            <Tile title="Luxury hotels" image={IMG("photo-1566073771259-6a8506099945")}
              text="Hotels for romantic getaways, weekend escapes and celebrations, from rooftops to suites." />
            <Tile title="Events & tickets" image={IMG("photo-1470229722913-7c0e2dbbafd3")}
              text="Concerts, parties and exclusive gatherings near you. Buy tickets right in the app." />
          </View>
          <Text style={styles.itemText}>Plus Luxe services (jets, yachts, chauffeurs, mansions, private chefs), a concierge, private security and happy-hour deals.</Text>
        </Big>

        <Big kicker="A BETTER EXPERIENCE FOR EVERYONE" title="ladies, it's free.">
          <Text style={styles.lead}>
            Women get Bronze membership free: no card and no monthly charge. Discover destinations, explore events, find restaurants and hotels and plan
            your next outing. Your own spot on ladies&apos; free guest lists is free; bring your ID to the door.
          </Text>
          <Text style={styles.small}>
            You only pay for extras you choose: paid-event tickets, table deposits and bottles, plus-ones, Luxe and concierge bookings, or a
            Silver/Gold upgrade. A few exclusive venues are Silver or Gold only.
          </Text>
        </Big>

        <Big kicker="GENTLEMEN" title="your next great night starts here.">
          {DIGITAL_SALES_ALLOWED ? (
            <>
              <View style={styles.priceRow}>
                <Text style={styles.priceBig}>$1</Text>
                <Text style={styles.priceSub}>for your first 7 days,{"\n"}then $14.99 a month</Text>
              </View>
              <Text style={styles.small}>
                Charged monthly to your card until you cancel (Profile → Membership). Cancel during the first 7 days and you won&apos;t pay the
                $14.99; the $1 isn&apos;t refunded. Cancel later and you keep access to the end of the month you paid for. Silver $49/mo, Gold $149/mo.
              </Text>
            </>
          ) : (
            <Text style={styles.lead}>Venues, events, dates, luxury stays and reservations through one membership.</Text>
          )}
        </Big>

        <Big kicker="PROMOTERS" title="turn your network into earnings.">
          {[
            ["$10+", "for every woman you bring who checks in (the venue sets it, usually $10–$20)"],
            ["10–20%", "of the tables and bottles your guests book"],
            ["~6%", "of every ticket sold with your code (40% of Nocturne's booking fee)"],
            ["$100", "monthly bonus for the promoter who brings the most guests"],
          ].map(([n, t]) => (
            <View key={n} style={styles.stat}><Text style={styles.statN}>{n}</Text><Text style={[styles.itemText, { flex: 1 }]}>{t}</Text></View>
          ))}
          <Text style={styles.small}>Paid to your bank every Monday (weekly or every 2 weeks), $2 transfer fee. Refunded or cancelled bookings don&apos;t earn.</Text>
          <Pressable testID="about-promoter" onPress={() => router.push({ pathname: "/(auth)/sign-up", params: { role: "promoter" } })} style={styles.outline}>
            <Text style={styles.outlineText}>Join as a promoter</Text>
          </Pressable>
        </Big>

        <Big kicker="BUSINESSES, VENUES & HOSTS" title="put your business in the spotlight.">
          <Text style={styles.lead}>Your next customer could be looking for you right now.</Text>
          {[
            ["Showcase your business", "Your venue, services and experiences in front of people choosing where to go."],
            ["Promote your events", "Parties, concerts and special nights, with ticket types, discount codes and tracking links."],
            ["Take more reservations", "Tables, VIP and bottle bookings paid in the app, with your own cancellation rules."],
            ["Promote exclusive experiences", "VIP packages, happy hours, ladies' nights and offers."],
            ["Reach a wider audience", "Boosts, push and email to past guests, and members across the city."],
            ["Work with promoters", "Promoters bring guests and are paid only for real results."],
          ].map(([t, d], i) => (
            <View key={t} style={styles.numRow}>
              <Text style={styles.num}>{i + 1}</Text>
              <View style={{ flex: 1 }}><Text style={styles.itemTitle}>{t}</Text><Text style={styles.itemText}>{d}</Text></View>
            </View>
          ))}
          <Pressable testID="about-business" onPress={() => router.push({ pathname: "/(auth)/sign-up", params: { role: "venue_owner" } })} style={styles.outline}>
            <Text style={styles.outlineText}>Partner with Nocturne: 7 days free</Text>
          </Pressable>
        </Big>

        <Big kicker="WHY NOCTURNE?" title="one app for the whole night.">
          <Text style={styles.lead}>Because planning a great night shouldn&apos;t mean jumping between countless apps and websites.</Text>
        </Big>

        <View style={styles.final}>
          <Text style={styles.display}>your next{"\n"}night is waiting.</Text>
          <Text style={styles.lead}>Don&apos;t just hear about the night. Be part of it.</Text>
          <Pressable testID="about-join-bottom" onPress={join} style={styles.white}><Text style={styles.whiteText}>Join Nocturne today</Text></Pressable>
          <Text style={styles.sign}>Discover. Book. Experience. Earn.</Text>
        </View>
      </View>
    </ScrollView>
  );
}

/** Every way a promoter earns (same list on the signed-out page and in the Promoter Studio). */
export const PROMOTER_WAYS: Item[] = [
  { emoji: "💃", title: "Per woman you bring: $10+", text: "Every woman who gets her ticket or guest-list spot with your link or code and is checked in at the door earns you at least $10. Each venue sets its amount, usually $10–$20, shown on the venue's page." },
  { emoji: "🍾", title: "Tables & bottles: 10–20%", text: "A share of every table and bottle booking your guests make: 10% by default, up to 20% where the venue sets a higher rate." },
  { emoji: "🎟️", title: "Tickets: about 6%", text: "40% of Nocturne's 15% booking fee on every ticket sold with your code, about $6 on a $100 ticket." },
  { emoji: "🏆", title: "Monthly bonus: $100", text: "The promoter who brings the most guests each month wins a $100 bonus." },
  { emoji: "🏦", title: "Paid to your bank", text: "Earnings show live in the app. Automatic payouts to your bank every Monday (weekly or every 2 weeks, your choice), with a $2 transfer fee per payout. Refunded or cancelled bookings don't earn." },
];

export const PROMOTER_HERO = "https://images.unsplash.com/photo-1572116469696-31de0f17cc34?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80";
export { Hero as LandingHero, Section as LandingSection };

/** Promote tab for visitors (and signed-in members who aren't promoters yet): the job and every way to earn. */
export function PromoterPitch({ onBecome, busy, error }: { onBecome?: () => void; busy?: boolean; error?: string } = {}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const join = onBecome ?? (() => router.push({ pathname: "/(auth)/sign-up", params: { role: "promoter" } }));
  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingBottom: insets.bottom + spacing["3xl"] }} testID="promoter-pitch">
      <Hero
        image={PROMOTER_HERO}
        eyebrow="BECOME A NOCTURNE PROMOTER"
        title="Bring the crowd. Get paid."
        text="Share your personal link and code. Every guest you bring to a Nocturne venue earns you money, tracked automatically and paid to your bank."
      />
      <View style={styles.body}>
        <LuxButton testID="promoter-join" label={busy ? "Setting up…" : "Become a promoter"} loading={busy} onPress={join} />
        {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}

        <Section title="How you make money" items={PROMOTER_WAYS} />

        <Section title="How it works" items={[
          { emoji: "1️⃣", title: onBecome ? "Switch on promoter tools" : "Sign up as a promoter", text: onBecome ? "One tap. You keep your membership; you get your own code, link and QR." : "Takes a minute. You get your own code, link and QR." },
          { emoji: "2️⃣", title: "Share it", text: "Instagram, WhatsApp, flyers: guests book tickets, tables and guest lists with your code." },
          { emoji: "3️⃣", title: "Get paid", text: "When they check in or book, it lands in your wallet automatically." },
        ]} />

        <LuxButton testID="promoter-join-bottom" label="Start earning" loading={busy} onPress={join} />
        {!onBecome ? <LuxButton testID="promoter-signin" variant="secondary" label="I already have an account" onPress={() => router.push("/(auth)/sign-in")} /> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  heroTall: { height: 520, justifyContent: "flex-end" },
  display: { color: colors.onSurface, fontFamily: fonts.black, fontSize: 54, lineHeight: 54, letterSpacing: -1.2 },
  leadBig: { color: colors.onSurfaceSecondary, fontFamily: fonts.medium, fontSize: 19, lineHeight: 25 },
  quote: { color: colors.brandPrimary, fontFamily: fonts.semi, fontSize: 18, lineHeight: 24 },
  kicker: { color: colors.brandPrimary, fontFamily: fonts.bold, fontSize: 12, letterSpacing: 2 },
  big: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 34, lineHeight: 37, letterSpacing: -0.9 },
  small: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  white: { height: 56, borderRadius: 999, backgroundColor: colors.onSurface, alignItems: "center", justifyContent: "center" },
  whiteText: { color: "#0B0B0D", fontFamily: fonts.bold, fontSize: 17 },
  ghost: { height: 48, alignItems: "center", justifyContent: "center" },
  ghostText: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 17 },
  ghostMuted: { color: colors.muted, fontFamily: fonts.medium, fontSize: 15 },
  outline: { height: 54, borderRadius: 999, borderWidth: 1.5, borderColor: colors.onSurface, alignItems: "center", justifyContent: "center", marginTop: spacing.sm },
  outlineText: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 16 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  tile: { width: "47.5%", flexGrow: 1, gap: spacing.sm },
  tileImg: { height: 170, borderRadius: 12, overflow: "hidden", justifyContent: "flex-end", padding: spacing.md },
  tileTitle: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 18, letterSpacing: -0.4 },
  priceRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  priceBig: { color: colors.brandPrimary, fontFamily: fonts.semi, fontSize: 72, letterSpacing: -1.2, lineHeight: 76 },
  priceSub: { color: colors.onSurfaceSecondary, fontFamily: fonts.medium, fontSize: 17, lineHeight: 23 },
  stat: { flexDirection: "row", gap: spacing.md, alignItems: "center", paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  statN: { color: colors.brandPrimary, fontFamily: fonts.bold, fontSize: 26, width: 96, letterSpacing: -0.8 },
  numRow: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  num: { color: colors.brandPrimary, fontFamily: fonts.black, fontSize: 24, width: 28 },
  final: { gap: spacing.lg, paddingTop: spacing.xl, borderTopWidth: 1, borderTopColor: colors.border },
  sign: { color: colors.muted, fontFamily: fonts.semi, fontSize: 14, textAlign: "center", letterSpacing: 1 },
  hero: { height: 380, justifyContent: "flex-end" },
  heroText: { padding: spacing.lg, gap: spacing.sm },
  eyebrow: { color: colors.brandPrimary, fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  h1: { color: colors.onSurface, fontFamily: fonts.black, fontSize: 40, lineHeight: 42, letterSpacing: -0.9 },
  lead: { color: colors.onSurfaceSecondary, fontSize: 15, lineHeight: 22 },
  body: { padding: spacing.lg, gap: spacing["3xl"] },
  ctaBox: { gap: spacing.sm },
  h2: { color: colors.onSurface, fontFamily: fonts.bold, fontSize: 24, letterSpacing: -0.6 },
  item: {
    flexDirection: "row", gap: spacing.md, alignItems: "flex-start", padding: spacing.md, borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  emoji: { fontSize: 26, width: 34, textAlign: "center" },
  itemTitle: { color: colors.onSurface, fontSize: 15, fontWeight: "800" },
  itemText: { color: colors.onSurfaceSecondary, fontSize: 13, lineHeight: 19 },
});
