import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DIGITAL_SALES_ALLOWED } from "./store-rules";
import { colors, radius, spacing } from "./theme";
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

/** Profile tab for visitors: what Nocturne is, who it's for and how to join. */
export function AboutNocturne() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const men = DIGITAL_SALES_ALLOWED
    ? "Your first 7 days cost $1. After that, Bronze is $14.99 per month, charged automatically every month to the card you added, until you cancel."
    : "Full access to tables, guest lists, Luxe and concierge with a membership.";
  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingBottom: insets.bottom + spacing["3xl"] }} testID="about-nocturne">
      <Hero
        image="https://images.unsplash.com/photo-1545128485-c400e7702796?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80"
        eyebrow="THE NIGHTLIFE MEMBERS CLUB"
        title="Your night, handled."
        text="Clubs, restaurants, bars, afterhours and afterparties, plus tables, guest lists, Luxe services, concierge and private security. All in one app."
      />
      <View style={styles.body}>
        <View style={styles.ctaBox}>
          <LuxButton testID="about-join" label="Create your free account" onPress={() => router.push("/(auth)/sign-up")} />
          <LuxButton testID="about-signin" variant="secondary" label="I already have an account" onPress={() => router.push("/(auth)/sign-in")} />
        </View>

        <Section title="Membership" items={[
          { emoji: "💃", title: "Ladies: free membership", text: "Women get Bronze membership free, with no card needed and no monthly charge. Free entry on ladies' free guest lists (your own spot) and access to all Bronze clubs, bars, restaurants and events (a few exclusive venues are Silver or Gold only). Bring your ID: the door checks it." },
          { emoji: "🧾", title: "What ladies still pay for", text: "Optional extras you choose: tickets to paid events, table deposits and bottles, plus-ones on a ladies' list, Luxe services and concierge bookings. Silver and Gold are paid upgrades." },
          { emoji: "🕺", title: "Gentlemen", text: men },
          ...(DIGITAL_SALES_ALLOWED ? [{ emoji: "🔁", title: "Renewal & cancelling", text: "Cancel anytime in Profile → Membership → Cancel subscription. Cancel before day 7 and you won't be charged the $14.99 (the $1 isn't refunded). Cancel later and you keep access until the end of the month you paid for; there are no refunds for part months." }] : []),
          { emoji: "⭐", title: "Silver & Gold", text: DIGITAL_SALES_ALLOWED
            ? "Silver $49/month and Gold $149/month: up to 20% off tickets, the most exclusive clubs, limos, yachts, jets and mansions, and lower concierge fees."
            : "Up to 20% off tickets, the most exclusive clubs, limos, yachts, jets and mansions, and lower concierge fees." },
        ]} />

        <Section title="What you can do" items={[
          { emoji: "🪩", title: "Clubs & venues", text: "Every club, lounge and bar in your city: who's playing, tonight's guest lists and bookable tables." },
          { emoji: "🍾", title: "Tables & bottles", text: "Book a table at a club, restaurant or special event in a few taps, with deposits and clear cancellation rules." },
          { emoji: "🍽️", title: "Restaurants", text: "Italian, Mediterranean, Mexican, French, Japanese and more, with health grades and reservations." },
          { emoji: "🍸", title: "Happy hours & offers", text: "Open bars, ladies' nights, DJ sets and happy-hour deals, updated by the venues themselves." },
          { emoji: "🌙", title: "Afterhours & afterparties", text: "Where the night continues: regular afterhours spots and private afterparties from trusted hosts." },
          { emoji: "✈️", title: "Luxe services", text: "Private jets, yachts, exotic cars, mansions, chauffeurs, private chefs and VIP security." },
          { emoji: "🛎️", title: "Concierge", text: "Tell us what you need (a reservation, a private chef, security, a whole night planned) and the team arranges it." },
          { emoji: "🛡️", title: "Private security", text: "Licensed unarmed and armed guards and personal protection for parties, venues and VIPs." },
        ]} />

        <Section title="Earn with Nocturne" items={[
          { emoji: "💸", title: "Promoters", text: "At least $10 for every woman you bring who checks in, 10–20% of the tables and bottles your guests book, and about 6% of every ticket sold with your code. Paid to your bank." },
          { emoji: "🎁", title: "Kickback", text: "Have a ticket? Share your link and earn credit when friends buy through it." },
        ]} />

        <Section title="For businesses, venues & hosts" items={[
          { emoji: "🏢", title: "Get found by the right guests", text: "Clubs, bars, restaurants, hotels, lounges and hosts: claim your page, post events, take table and ticket bookings and reach members directly." },
          { emoji: "📣", title: "Fill your nights", text: "Promoters, boosts, push and email blasts to past guests, discount codes, tracking links and live sales at the door." },
        ]} />
        <LuxButton testID="about-business" variant="secondary" label="List your business: 7 days free" onPress={() => router.push({ pathname: "/(auth)/sign-up", params: { role: "venue_owner" } })} />

        <View style={styles.ctaBox}>
          <Text style={styles.h2}>Ready for tonight?</Text>
          <LuxButton testID="about-join-bottom" label="Join Nocturne" onPress={() => router.push("/(auth)/sign-up")} />
        </View>
      </View>
    </ScrollView>
  );
}

/** Promote tab for visitors: the promoter job and every way to earn. */
export function PromoterPitch() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingBottom: insets.bottom + spacing["3xl"] }} testID="promoter-pitch">
      <Hero
        image="https://images.unsplash.com/photo-1572116469696-31de0f17cc34?crop=entropy&cs=srgb&fm=jpg&w=1200&q=80"
        eyebrow="BECOME A NOCTURNE PROMOTER"
        title="Bring the crowd. Get paid."
        text="Share your personal link and code. Every guest you bring to a Nocturne venue earns you money, tracked automatically and paid to your bank."
      />
      <View style={styles.body}>
        <LuxButton testID="promoter-join" label="Become a promoter" onPress={() => router.push({ pathname: "/(auth)/sign-up", params: { role: "promoter" } })} />

        <Section title="How you make money" items={[
          { emoji: "💃", title: "Per woman you bring: $10+", text: "Every woman who gets her ticket or guest-list spot with your link or code and is checked in at the door earns you at least $10. Each venue sets its amount, usually $10–$20, shown on the venue's page." },
          { emoji: "🍾", title: "Tables & bottles: 10–20%", text: "A share of every table and bottle booking your guests make: 10% by default, up to 20% where the venue sets a higher rate." },
          { emoji: "🎟️", title: "Tickets: about 6%", text: "40% of Nocturne's 15% booking fee on every ticket sold with your code, about $6 on a $100 ticket." },
          { emoji: "🏆", title: "Monthly bonus: $100", text: "The promoter who brings the most guests each month wins a $100 bonus." },
          { emoji: "🏦", title: "Paid to your bank", text: "Earnings show live in the app. Automatic payouts to your bank every Monday (weekly or every 2 weeks, your choice), with a $2 transfer fee per payout. Refunded or cancelled bookings don't earn." },
        ]} />

        <Section title="How it works" items={[
          { emoji: "1️⃣", title: "Sign up as a promoter", text: "Takes a minute. You get your own code, link and QR." },
          { emoji: "2️⃣", title: "Share it", text: "Instagram, WhatsApp, flyers: guests book tickets, tables and guest lists with your code." },
          { emoji: "3️⃣", title: "Get paid", text: "When they check in or book, it lands in your wallet automatically." },
        ]} />

        <LuxButton testID="promoter-join-bottom" label="Start earning" onPress={() => router.push({ pathname: "/(auth)/sign-up", params: { role: "promoter" } })} />
        <LuxButton testID="promoter-signin" variant="secondary" label="I already have an account" onPress={() => router.push("/(auth)/sign-in")} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  hero: { height: 380, justifyContent: "flex-end" },
  heroText: { padding: spacing.lg, gap: spacing.sm },
  eyebrow: { color: colors.brandPrimary, fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  h1: { color: colors.onSurface, fontSize: 34, fontWeight: "800", lineHeight: 40 },
  lead: { color: colors.onSurfaceSecondary, fontSize: 15, lineHeight: 22 },
  body: { padding: spacing.lg, gap: spacing.xl },
  ctaBox: { gap: spacing.sm },
  h2: { color: colors.onSurface, fontSize: 20, fontWeight: "800" },
  item: {
    flexDirection: "row", gap: spacing.md, alignItems: "flex-start", padding: spacing.md, borderRadius: radius.lg,
    backgroundColor: colors.surfaceSecondary, borderWidth: 1, borderColor: colors.border,
  },
  emoji: { fontSize: 26, width: 34, textAlign: "center" },
  itemTitle: { color: colors.onSurface, fontSize: 15, fontWeight: "800" },
  itemText: { color: colors.onSurfaceSecondary, fontSize: 13, lineHeight: 19 },
});
