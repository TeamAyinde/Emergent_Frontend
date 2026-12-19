import { Platform } from "react-native";

/**
 * Apple App Store rule 3.1.1: memberships, gift memberships, business plans, boosts and spotlights are
 * digital services, so the iOS app does not sell them (no Stripe checkout on iPhone/iPad).
 * Members who already bought on the web or Android keep everything on iOS.
 * Tickets, tables, dinner deposits, pickups and Luxe bookings are real-world services and stay on Stripe.
 */
export const DIGITAL_SALES_ALLOWED = Platform.OS !== "ios";

export const DIGITAL_KINDS = ["membership", "gift", "business", "boost", "spotlight"] as const;

export const IOS_PLAN_NOTE = "Plans can't be bought or changed in the iOS app. Your account keeps any plan you already have.";
