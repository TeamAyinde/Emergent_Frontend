import * as SecureStore from "expo-secure-store";
import { fetch as expoFetch } from "expo/fetch";
import { Platform } from "react-native";

const KEY = "nocturne_token";

async function setItem(value: string) {
  if (Platform.OS === "web") {
    try {
      window.localStorage.setItem(KEY, value);
    } catch {}
    return;
  }
  await SecureStore.setItemAsync(KEY, value);
}
async function getItem(): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return window.localStorage.getItem(KEY);
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(KEY);
}
async function remove() {
  if (Platform.OS === "web") {
    try {
      window.localStorage.removeItem(KEY);
    } catch {}
    return;
  }
  await SecureStore.deleteItemAsync(KEY);
}

export const tokenStore = { setItem, getItem, remove };

const API_BASE = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api`;

export type User = {
  biz_active?: boolean;
  id: string;
  ladies?: boolean;
  bio?: string | null;
  photo_url?: string | null;
  email: string;
  full_name: string;
  role: "guest" | "promoter" | "venue_owner" | "admin";
  membership_tier: string;
  referral_code: string;
  wallet_balance: number;
  marketing_opt_in: boolean;
  level: "bronze" | "silver" | "gold";
  points: number;
  credit_balance: number;
  gift_level?: string | null;
  gift_until?: string | null;
  phone?: string | null;
  city?: string | null;
};

export type SignUpBody = {
  email: string;
  password: string;
  full_name: string;
  role: User["role"];
  membership_tier: string;
  phone?: string;
  city?: string;
  marketing_opt_in: boolean;
  invite_code?: string;
  ladies?: boolean;
};

export type VenueInfo = {
  owner_id?: string | null; gallery?: string[]; address?: string | null; website?: string | null; phone?: string | null;
  email?: string | null; contact_phones?: string[]; promotions?: string | null; happy_hours?: string | null; ladies_fee?: number | null; birthday_perk?: string | null;
  welcome_message?: string | null; auto_party_posts?: boolean; welcome_perk?: string | null;
  health_grade?: string | null; cuisine?: string | null; dinner_settings?: DinnerSettings | null;
  plan_badge?: string | null; plan_rank?: number | null; zip?: string | null; country?: string | null;
  cancel_hours?: number | null; cancel_refund_to?: "card" | "credit"; table_commission_pct?: number | null;
  listing?: boolean; claim_pending?: boolean; verified?: boolean;
};
export type Profile = {
  id: string; full_name: string; role: string; level: string; bio: string | null; photo_url: string | null; gallery: string[];
  instagram: string | null; city: string | null; ladies: boolean;
  badges?: { month: string; rank: number; label: string }[];
  birthday?: string | null;
  nearby_cities?: string[] | null;
};
export type Tally = {
  ladies_checked_in: number; ladies_earnings: number; tickets_sold: number; ticket_earnings: number; tables_booked: number; table_earnings: number; total: number;
};
export type RsvpSummary = { counts: { going: number; maybe: number; no: number }; mine: "going" | "maybe" | "no" | null; going: { user_id: string; name: string }[] };
export type SecurityRequest = {
  id: string; provider_id: string; provider_name: string; owner_id: string | null; user_id: string; user_name: string; user_email: string;
  user_phone: string | null; date: string; location: string; guards: number; armed: boolean; hours: number; notes: string | null;
  status: "requested" | "quoted" | "accepted" | "deposit_paid" | "completed" | "paid"; quote: { price: number; message: string | null } | null;
  deposit?: { amount: number } | null;
  balance?: { amount: number } | null;
  review?: { stars: number; comment: string | null } | null; created_at: string;
};
export type VenueTapKind = "call" | "directions" | "website" | "email";
export type LeadRow = {
  venue_id: string; name: string; city: string; category: string; phone: string | null; email: string | null;
  verified: boolean; claim_pending: boolean; calls: number; directions: number; website: number; email_taps: number;
  total: number; people: number;
};
export type LeadsReport = { days: number; total: number; calls: number; venues: LeadRow[] };
export type Venue = VenueInfo & {
  id: string;
  name: string;
  city: string;
  state: string;
  category: string;
  image_url: string;
  rating: number;
  price_range: string;
  description: string;
  min_level: string;
  featured_until?: string | null;
  featured?: boolean;
  guest_rating?: number | null;
  guest_rating_count?: number;
};

export type EventItem = {
  id: string;
  title: string;
  venue_id: string;
  venue_name: string;
  city: string;
  date: string;
  price: number;
  image_url: string;
  description: string;
  tags: string[];
  tickets_sold: number;
  min_level: string;
  capacity: number;
  approval_required: boolean;
  plus_one_limit: number;
  guest_list_visible: boolean;
  has_tables: boolean;
  featured?: boolean;
  spotlight?: boolean;
  doors_at?: string | null;
  ends_at?: string | null;
  series_id?: string | null;
  tiers?: EventTier[];
  created_by?: string | null;
  kickback_pct?: number | null;
  private?: boolean;
  locked?: boolean; // private and you haven't entered the password
};

export type ConciergeService = "personal" | "reservations" | "private_chef" | "security" | "transport" | "event" | "other";
export type ConciergeRequest = {
  id: string; service: ConciergeService; service_label: string; name: string; phone: string | null; email: string | null; city: string | null;
  date: string | null; guests: number | null; details: string; user_id: string | null; status: "new" | "handled"; created_at: string;
};
export type HappyHour = {
  id: string; venue_id: string; venue_name: string; venue_image: string | null; city: string; category: string; title: string;
  details: string | null; days: number[]; start: string; end: string; from_listing: boolean;
};
export type EventTier = {
  id: string; name: string; price: number; on_sale: boolean; note: string; left: number | null; ends_at: string | null;
};
export type TierEdit = {
  id?: string; name: string; price: number; quantity: number | null; ends_at: string | null; after_previous: boolean; hidden: boolean;
};
export type PricePreview = {
  tier_id: string | null; tier_name: string | null; list_price: number; unit_price: number; promo_code: string | null; promo_label: string | null;
};
export type PromoCode = {
  id: string; code: string; kind: "pct" | "amount"; value: number; event_id: string | null; event_title: string | null;
  max_uses: number | null; uses: number; tickets: number; expires_at: string | null; active: boolean;
};
export type TrackLink = { id: string; code: string; label: string; clicks: number; orders: number; tickets: number; revenue: number; created_at: string };
export type Kickback = { active: boolean; pct: number; code: string | null; can_share: boolean; tickets_sold: number; earned: number };
export type CompGuest = {
  id: string; name: string; email: string | null; quantity: number; note: string | null; ticket_id: string | null; checked_in: boolean; created_at: string;
};
export type BlastAudience = { people: number; email_opt_in: number; sms_opt_in: number; last_sent_at: string | null; next_allowed_at: string | null };
export type EventChatMessage = { id: string; user_id: string; name: string; host: boolean; text: string; created_at: string };
export type SaleOptions = {
  tier_id?: string; discount_code?: string; link_code?: string; password?: string; host_updates?: boolean;
};

export type Ticket = {
  id: string;
  event_id: string;
  event_title: string;
  event_date: string;
  venue_name: string;
  user_id: string;
  promoter_id: string | null;
  quantity: number;
  total_paid: number;
  platform_fee: number;
  promoter_earning: number;
  checked_in: boolean;
  created_at: string;
  status?: "confirmed" | "cancelled" | "refunded";
  ladies_free?: boolean;
  guest_woman?: boolean | null;
  tier_name?: string | null;
  comp?: boolean;
};

export type OrderKind = "ticket" | "table" | "reservation";
export type CancelQuote = {
  kind: OrderKind; id: string; title: string; when: string; can_cancel: boolean; reason: string | null;
  refund_amount: number; credit_back: number; deadline: string | null; policy: string;
};
export type ListingClaim = {
  id: string; venue_id: string; venue_name: string; venue_city: string; venue_phone: string | null; user_id: string;
  user_name: string; user_email: string; user_phone: string | null; note: string; status: string; created_at: string;
};
export type VenueGroup = "clubs" | "bars" | "restaurants" | "hotels" | "afterhours";

export type Reservation = {
  id: string;
  venue_id: string;
  venue_name: string;
  user_id: string;
  date: string;
  party_size: number;
  service_type: string;
  base_price: number;
  platform_fee: number;
  total: number;
  status: string;
  notes: string;
  created_at: string;
};

export type PromoterStats = {
  total_earnings: number;
  tickets_sold: number;
  guests_checked_in: number;
  referral_code: string;
  rank: number;
};

export type LeaderboardEntry = {
  user_id: string;
  full_name: string;
  earnings: number;
  tickets_sold: number;
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await tokenStore.getItem();
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!response.ok) {
    let msg = "Request failed";
    try {
      const data = await response.json();
      const detail = data?.detail;
      msg = typeof detail === "string" ? detail : Array.isArray(detail) ? "Please check your inputs" : msg;
    } catch {}
    throw new Error(msg);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

/** Same as `request` but returns the body as text (CSV downloads). */
async function requestText(path: string): Promise<string> {
  const token = await tokenStore.getItem();
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { headers });
  if (!response.ok) {
    let msg = "Request failed";
    try {
      const d = await response.json();
      if (typeof d?.detail === "string") msg = d.detail;
    } catch {}
    throw new Error(msg);
  }
  return response.text();
}

export const api = {
  register: (body: SignUpBody) =>
    request<{ access_token: string; user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  appleSignIn: (identity_token: string, full_name?: string, email?: string | null) =>
    request<{ access_token: string; user: User }>("/auth/apple", { method: "POST", body: JSON.stringify({ identity_token, full_name: full_name || undefined, email: email || undefined }) }),
  login: (email: string, password: string) =>
    request<{ access_token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<User>("/auth/me"),
  registerPush: (body: { user_id: string; platform: string; device_token: string }) =>
    request<{ status: string }>("/register-push", { method: "POST", body: JSON.stringify(body) }),
  googleSession: (session_id: string) =>
    request<{ access_token: string; user: User }>("/auth/session", {
      method: "POST",
      body: JSON.stringify({ session_id }),
    }),

  checkout: (body: CheckoutBody & { origin_url: string; return_url?: string }) =>
    request<CheckoutResult>("/payments/checkout", { method: "POST", body: JSON.stringify(body) }),
  paymentStatus: (sessionId: string) => request<PaymentStatus>(`/payments/status/${encodeURIComponent(sessionId)}`),
  cancelPayment: (sessionId: string) =>
    request<{ ok: boolean }>(`/payments/cancel/${encodeURIComponent(sessionId)}`, { method: "POST" }),
  adminPayouts: () => request<AdminPayouts>("/admin/payouts"),
  settleVenue: (venueId: string) =>
    request<{ settled: number }>(`/admin/payouts/venues/${venueId}/settle`, { method: "POST" }),
  markWithdrawalPaid: (id: string) => request<{ ok: boolean }>(`/admin/withdrawals/${id}/paid`, { method: "POST" }),
  hostPayouts: () => request<{ owed: number; paid: number }>("/host/payouts"),
  hostEarnings: () => request<HostEarnings>("/host/earnings"),
  hostFeedback: () =>
    request<{ average: number | null; count: number; items: { id: string; event_title: string; rating: number; comment: string | null; guest: string; created_at: string; reply?: { text: string; at: string } | null }[] }>(
      "/host/feedback",
    ),
  myInvites: () =>
    request<{ code: string; invited: number; rewarded: number; points_earned: number; referrer_points: number; friend_points: number }>("/me/invites"),
  emailPrefs: () => request<EmailPrefs>("/me/email-prefs"),
  saveEmailPrefs: (p: EmailPrefs) => request<EmailPrefs>("/me/email-prefs", { method: "PUT", body: JSON.stringify(p) }),
  pushPrefs: () => request<PushPrefs>("/me/push-prefs"),
  hostLive: (eid: string) => request<HostLive>(`/host/events/${eid}/live`),
  sendDeal: (eid: string, pct: number, hours: number) =>
    request<HostDeal>(`/host/events/${eid}/deal`, { method: "POST", body: JSON.stringify({ pct, hours }) }),
  myDeal: (eid: string) => request<MyDeal>(`/events/${eid}/my-deal`),
  doorStaff: () => request<DoorStaff[]>("/host/staff"),
  addDoorStaff: (venue_id: string, email: string) =>
    request<DoorStaff>("/host/staff", { method: "POST", body: JSON.stringify({ venue_id, email }) }),
  removeDoorStaff: (id: string) => request<{ ok: boolean }>(`/host/staff/${id}`, { method: "DELETE" }),
  doorDuty: () => request<DoorDuty>("/staff/duty"),
  sendReport: (body: { category: ReportCategory; message: string; context?: string }) =>
    request<SupportReport>("/support/reports", { method: "POST", body: JSON.stringify(body) }),
  myReports: () => request<SupportReport[]>("/support/reports/mine"),
  adminReports: (status: "open" | "resolved" | "all") => request<SupportReport[]>(`/admin/reports?status=${status}`),
  setReportStatus: (id: string, status: "open" | "resolved") =>
    request<SupportReport>(`/admin/reports/${id}`, { method: "PUT", body: JSON.stringify({ status }) }),
  searchGuests: (eid: string, q: string) => request<GuestHit[]>(`/host/events/${eid}/guests?q=${encodeURIComponent(q)}`),
  eventSummary: (eid: string) => request<NightSummary>(`/host/events/${eid}/summary`),
  eventShifts: (eid: string) => request<ShiftStaff[]>(`/host/events/${eid}/shifts`),
  setShift: (eid: string, sid: string, on: boolean) =>
    request<ShiftStaff>(`/host/events/${eid}/shifts/${sid}`, { method: "PUT", body: JSON.stringify({ on }) }),
  setEveryNight: (sid: string, every_night: boolean) =>
    request<{ every_night: boolean }>(`/host/staff/${sid}/schedule`, { method: "PUT", body: JSON.stringify({ every_night }) }),
  dealLeaderboard: () => request<DealLevel[]>("/host/deals/leaderboard"),
  flagVip: (vid: string, uid: string, note?: string) =>
    request<{ vip: boolean }>(`/host/venues/${vid}/vips/${uid}`, { method: "PUT", body: JSON.stringify({ note: note ?? null }) }),
  unflagVip: (vid: string, uid: string) => request<{ vip: boolean }>(`/host/venues/${vid}/vips/${uid}`, { method: "DELETE" }),
  hostReport: (month?: string) => request<MonthReport[]>(`/host/report${month ? `?month=${month}` : ""}`),
  savePushPrefs: (p: PushPrefs) => request<PushPrefs>("/me/push-prefs", { method: "PUT", body: JSON.stringify(p) }),
  alertEmails: () => request<PushPrefs>("/me/alert-emails"),
  saveAlertEmails: (p: PushPrefs) => request<PushPrefs>("/me/alert-emails", { method: "PUT", body: JSON.stringify(p) }),
  adminGoogleCheck: () => request<GoogleCheck>("/admin/google-check"),
  testPush: () => request<{ ok: boolean; devices: number; reason: string }>("/me/push/test", { method: "POST" }),
  testAlertEmail: () => request<{ ok: boolean; to: string; reason: string }>("/me/alert-emails/test", { method: "POST" }),
  feedbackInfo: (ticketId: string) =>
    request<{ event_title: string; venue_name: string; event_date: string; submitted: boolean; rating: number | null; points: number; can_rate: boolean }>(
      `/feedback/${ticketId}`,
    ),
  submitFeedback: (ticketId: string, rating: number, comment?: string) =>
    request<{ points: number }>(`/feedback/${ticketId}`, { method: "POST", body: JSON.stringify({ rating, comment }) }),
  monthlyLeaderboard: () => request<MonthlyBoard>("/promoter/leaderboard/monthly"),
  spotlightEligibility: (eventId: string) =>
    request<{ eligible: boolean; reason: string; remaining_today: number }>(`/spotlight/eligibility/${eventId}`),
  myGifts: () => request<Gift[]>("/gifts/mine"),
  redeemGift: (code: string) =>
    request<{ level: string; until: string }>("/gifts/redeem", { method: "POST", body: JSON.stringify({ code }) }),
  emailGift: (id: string, recipient_email?: string) =>
    request<{ email_status: string; recipient_email: string }>(`/gifts/${id}/email`, {
      method: "POST",
      body: JSON.stringify({ recipient_email }),
    }),
  subscription: () => request<Subscription>("/membership/subscription"),
  setRenewal: (action: "cancel" | "resume") =>
    request<Subscription>(`/membership/subscription/${action}`, { method: "POST" }),
  connectStatus: () => request<ConnectStatus>("/connect/status"),
  connectOnboard: (body: { origin_url: string; return_url?: string }) =>
    request<{ url: string }>("/connect/onboard", { method: "POST", body: JSON.stringify(body) }),

  listEvents: () => request<EventItem[]>("/events?upcoming=true"),
  adminEmailTest: () => request<{ ok: boolean; to: string; from: string; reason?: string }>("/admin/email-test", { method: "POST" }),
  requestConcierge: (body: { service: ConciergeService; name: string; phone?: string; email?: string; city?: string; date?: string; guests?: number; details: string }) =>
    request<ConciergeRequest>("/concierge/requests", { method: "POST", body: JSON.stringify(body) }),
  adminConciergeRequests: (status?: "new" | "handled") => request<ConciergeRequest[]>(`/admin/concierge/requests${status ? `?status=${status}` : ""}`),
  markConciergeHandled: (id: string) => request<ConciergeRequest>(`/admin/concierge/requests/${id}/handled`, { method: "PUT" }),
  happyHours: (day?: number, city?: string) => {
    const p = new URLSearchParams();
    if (day !== undefined) p.set("day", String(day));
    if (city) p.set("city", city);
    return request<HappyHour[]>(`/happy-hours${p.toString() ? `?${p}` : ""}`);
  },
  venueHappyHours: (venueId: string) => request<HappyHour[]>(`/venues/${venueId}/happy-hours`),
  addHappyHour: (venueId: string, body: { title: string; details?: string; days: number[]; start: string; end: string }) =>
    request<HappyHour>(`/venues/${venueId}/happy-hours`, { method: "POST", body: JSON.stringify(body) }),
  deleteHappyHour: (venueId: string, id: string) => request<void>(`/venues/${venueId}/happy-hours/${id}`, { method: "DELETE" }),
  getEvent: (id: string, pw?: string) => request<EventItem>(`/events/${id}${pw ? `?pw=${encodeURIComponent(pw)}` : ""}`),
  // ---- selling tools (ticket types, codes, kickback, links, private, comps, export, blasts, chat) ----
  eventPrice: (id: string, body: { tier_id?: string; promo_code?: string; quantity: number; password?: string }) =>
    request<PricePreview>(`/events/${id}/price`, { method: "POST", body: JSON.stringify(body) }),
  unlockEvent: (id: string, password: string) =>
    request<{ ok: boolean }>(`/events/${id}/unlock`, { method: "POST", body: JSON.stringify({ password }) }),
  hostTiers: (id: string) => request<(TierEdit & { id: string; sold: number; on_sale: boolean; note: string })[]>(`/host/events/${id}/tiers`),
  setTiers: (id: string, tiers: TierEdit[]) =>
    request<EventItem>(`/host/events/${id}/tiers`, { method: "PUT", body: JSON.stringify({ tiers }) }),
  salesSettings: (id: string) => request<{ kickback_pct: number; private: boolean }>(`/host/events/${id}/sales-settings`),
  saveSalesSettings: (id: string, body: { kickback_pct?: number; password?: string }) =>
    request<{ kickback_pct: number; private: boolean }>(`/host/events/${id}/sales-settings`, { method: "PUT", body: JSON.stringify(body) }),
  promoCodes: (eventId?: string) => request<PromoCode[]>(`/host/promo-codes${eventId ? `?event_id=${eventId}` : ""}`),
  createPromo: (body: { code: string; kind: "pct" | "amount"; value: number; event_id?: string | null; max_uses?: number | null; expires_at?: string | null }) =>
    request<PromoCode>("/host/promo-codes", { method: "POST", body: JSON.stringify(body) }),
  endPromo: (id: string) => request<void>(`/host/promo-codes/${id}`, { method: "DELETE" }),
  trackLinks: (eventId: string) => request<TrackLink[]>(`/host/events/${eventId}/links`),
  createTrackLink: (eventId: string, label: string) =>
    request<TrackLink>(`/host/events/${eventId}/links`, { method: "POST", body: JSON.stringify({ label }) }),
  deleteTrackLink: (eventId: string, id: string) => request<void>(`/host/events/${eventId}/links/${id}`, { method: "DELETE" }),
  myKickback: (eventId: string) => request<Kickback>(`/events/${eventId}/kickback`),
  comps: (eventId: string) => request<CompGuest[]>(`/host/events/${eventId}/comps`),
  addComp: (eventId: string, body: { name: string; email?: string; quantity: number; note?: string }) =>
    request<CompGuest>(`/host/events/${eventId}/comps`, { method: "POST", body: JSON.stringify(body) }),
  toggleCompCheckin: (eventId: string, id: string) => request<CompGuest>(`/host/events/${eventId}/comps/${id}/checkin`, { method: "PUT" }),
  removeComp: (eventId: string, id: string) => request<void>(`/host/events/${eventId}/comps/${id}`, { method: "DELETE" }),
  attendeesCsv: (eventId: string) => requestText(`/host/events/${eventId}/attendees.csv`),
  blastAudience: (venueId: string, onlyEventId?: string) =>
    request<BlastAudience>(`/host/blasts/audience?venue_id=${venueId}${onlyEventId ? `&only_event_id=${onlyEventId}` : ""}`),
  sendBlast: (body: { venue_id: string; title: string; message: string; event_id?: string; only_event_id?: string }) =>
    request<BlastAudience>("/host/blasts", { method: "POST", body: JSON.stringify(body) }),
  eventChat: (eventId: string) => request<{ can_post: boolean; is_host: boolean; messages: EventChatMessage[] }>(`/events/${eventId}/chat`),
  postChat: (eventId: string, text: string) =>
    request<EventChatMessage>(`/events/${eventId}/chat`, { method: "POST", body: JSON.stringify({ text }) }),
  deleteChat: (eventId: string, id: string) => request<void>(`/events/${eventId}/chat/${id}`, { method: "DELETE" }),

  listVenues: (q?: string, section?: string, group?: VenueGroup, bookable?: boolean) => {
    const p = new URLSearchParams();
    if (bookable) p.set("bookable", "true");
    if (q) p.set("q", q);
    if (section) p.set("section", section);
    if (group) p.set("group", group);
    const s = p.toString();
    return request<Venue[]>(`/venues${s ? `?${s}` : ""}`);
  },
  getVenue: (id: string) => request<Venue>(`/venues/${id}`),
  sections: () => request<string[]>("/sections"),
  myProfile: () => request<Profile>("/me/profile"),
  saveProfile: (p: Partial<Omit<Profile, "id" | "full_name" | "role" | "level">>) =>
    request<Profile>("/me/profile", { method: "PUT", body: JSON.stringify(p) }),
  userProfile: (uid: string) => request<Profile>(`/users/${uid}/profile`),
  saveVenueInfo: (vid: string, info: Record<string, unknown>) =>
    request<Venue>(`/host/venues/${vid}/info`, { method: "PUT", body: JSON.stringify(info) }),
  promoterTally: () => request<Tally>("/promoter/tally"),
  rsvps: (eid: string) => request<RsvpSummary>(`/events/${eid}/rsvps`),
  rsvp: (eid: string, status: "going" | "maybe" | "no") =>
    request<RsvpSummary>(`/events/${eid}/rsvp`, { method: "POST", body: JSON.stringify({ status }) }),
  emailInvites: (eid: string, emails: string[], note?: string) =>
    request<{ sent: number; failed?: string[] }>(`/events/${eid}/invite`, { method: "POST", body: JSON.stringify({ emails, note }) }),
  securityRequests: () => request<SecurityRequest[]>("/security/requests"),
  requestSecurity: (body: { provider_id: string; date: string; location: string; guards: number; armed: boolean; hours: number; notes?: string }) =>
    request<SecurityRequest>("/security/requests", { method: "POST", body: JSON.stringify(body) }),
  quoteSecurity: (rid: string, price: number, message?: string) =>
    request<SecurityRequest>(`/security/requests/${rid}/quote`, { method: "PUT", body: JSON.stringify({ price, message }) }),
  reviewSecurity: (rid: string, stars: number, comment?: string) =>
    request<SecurityRequest>(`/security/requests/${rid}/review`, { method: "POST", body: JSON.stringify({ stars, comment }) }),
  providerReviews: (vid: string) => request<ProviderReviewList>(`/venues/${vid}/reviews`),
  guestReviews: (vid: string) => request<GuestReviewList>(`/venues/${vid}/guest-reviews`),
  replyFeedback: (tid: string, reply: string) => request<{ reply: unknown }>(`/host/feedback/${tid}/reply`, { method: "PUT", body: JSON.stringify({ reply }) }),
  replySecurityReview: (rid: string, reply: string) => request<{ reply: unknown }>(`/security/reviews/${rid}/reply`, { method: "PUT", body: JSON.stringify({ reply }) }),
  birthdayWeek: () => request<{ active: boolean; days_until: number | null; venues: { id: string; name: string; city: string; image_url: string; birthday_perk: string }[] }>("/me/birthday-week"),
  linkStats: () => request<{ code: string; total_opens: number; total_buyers: number; events: { event_id: string; title: string; date: string | null; opens: number; buyers: number; tickets: number; earnings: number; conversion: number | null }[] }>("/promoter/link-stats"),
  rewardRegulars: (eid: string, perk: "entry" | "drink", top = 5, note?: string) =>
    request<{ sent: number; skipped: number }>(`/host/events/${eid}/regulars/reward`, { method: "POST", body: JSON.stringify({ perk, top, note: note || undefined }) }),
  hostDigest: () => request<{ venues: string[]; since: string; followers_gained: number; followers_total: number; updates_posted: number;
    top_update: { id: string; venue_id: string; venue_name: string; text: string; likes: number; reply_count: number; created_at: string } | null;
    best_night: { id: string; title: string; date: string; tickets_sold: number; venue_name?: string } | null } | null>("/host/digest"),
  updateSuggestions: () => request<{ event_id: string; venue_id: string; title: string; date: string; text: string; publish_at: string | null; publish_label: string | null; image_url: string | null; auto: boolean }[]>("/host/update-suggestions"),
  postSuggestedUpdate: (vid: string, text: string, event_id: string, publish_at?: string | null, image_url?: string | null) =>
    request<VenueUpdate>(`/host/venues/${vid}/updates`, { method: "POST", body: JSON.stringify({ text, event_id, publish_at: publish_at || undefined, image_url: image_url || undefined }) }),
  scheduleSlots: (vid: string) => request<{ key: string; label: string; at: string | null; full: string | null }[]>(`/host/venues/${vid}/schedule-slots`),
  thankFollowers: (eid: string, perk: "entry" | "drink" = "drink", note?: string) =>
    request<{ thanked: number; drinks: number; already_had_reward: number }>(`/host/events/${eid}/thank-followers`, { method: "POST", body: JSON.stringify({ perk, note: note || undefined }) }),
  giftInvite: (vid: string) => request<{ code: string; url: string; remaining: number }>(`/me/gift-invite/${vid}`, { method: "POST" }),
  giftInfo: (code: string) => request<{ venue_id: string; venue_name: string; from_name: string; perk: string | null; remaining: number }>(`/gift-invites/${code}`),
  claimGift: (code: string) => request<{ ok: boolean; venue_id: string; perk: string }>(`/gift-invites/${code}/claim`, { method: "POST" }),
  gradeChecks: () => request<{ id: string; name: string; city: string; category: string; health_grade: string; image_url?: string; website?: string; phone?: string }[]>("/admin/grade-checks"),
  decideGrade: (vid: string, approve: boolean) => request<{ venue_id: string; grade_verified: boolean }>(`/admin/venues/${vid}/grade`, { method: "POST", body: JSON.stringify({ approve }) }),
  reserveDinner: (vid: string, body: { date: string; time: string; party: number; note?: string; event_id?: string }) =>
    request<Dinner>(`/venues/${vid}/dinner`, { method: "POST", body: JSON.stringify(body) }),
  myDinners: () => request<Dinner[]>("/me/dinners"),
  cancelDinner: (id: string) => request<{ ok: boolean }>(`/me/dinners/${id}/cancel`, { method: "POST" }),
  hostDinners: () => request<Dinner[]>("/host/dinners"),
  decideDinner: (id: string, status: "confirmed" | "declined") => request<{ id: string; status: string }>(`/host/dinners/${id}/status`, { method: "POST", body: JSON.stringify({ status }) }),
  dinnerParties: (date: string, city?: string) =>
    request<{ id: string; title: string; date: string; venue_name: string; venue_id: string; city?: string; image_url?: string; price?: number; has_tables: boolean }[]>(
      `/dinner-club/parties?date=${date}${city ? `&city=${encodeURIComponent(city)}` : ""}`),
  pickupSlots: (pid: string, date: string) => request<{ time: string; left: number }[]>(`/partners/${pid}/pickup-slots?date=${date}`),
  refundPickup: (id: string, reason?: string) => request<{ refund_status: string }>(`/host/pickups/${id}/refund`, { method: "POST", body: JSON.stringify({ reason: reason || undefined }) }),
  dinnerSlots: (vid: string, date: string) => request<{ settings: DinnerSettings; closed: boolean; slots: { time: string; left: number }[] }>(`/venues/${vid}/dinner-slots?date=${date}`),
  joinWaitlist: (vid: string, body: { date: string; time: string; party: number }) =>
    request<{ ok: boolean; position: number }>(`/venues/${vid}/dinner-waitlist`, { method: "POST", body: JSON.stringify(body) }),
  setDinnerSettings: (vid: string, body: DinnerSettings) => request<DinnerSettings>(`/host/venues/${vid}/dinner-settings`, { method: "PUT", body: JSON.stringify(body) }),
  rebookDinner: (id: string) => request<Dinner>(`/me/dinners/${id}/rebook`, { method: "POST" }),
  partyBoxes: (tableId: string) => request<{ partner_id: string; partner_name: string; city?: string; item: MenuItem }[]>(`/party-boxes?table_booking_id=${tableId}`),
  orderPickup: (pid: string, body: { date: string; time: string; items?: string; lines?: { item_id: string; qty: number }[]; table_booking_id?: string }) => request<Pickup>(`/partners/${pid}/pickup`, { method: "POST", body: JSON.stringify(body) }),
  myPickups: () => request<Pickup[]>("/me/pickups"),
  cancelPickup: (id: string) => request<{ ok: boolean }>(`/me/pickups/${id}/cancel`, { method: "POST" }),
  adminPickups: () => request<(Pickup & { guest_name?: string })[]>("/admin/pickups"),
  setPickupStatus: (id: string, status: "ready" | "picked_up" | "cancelled") => request<{ id: string; status: string }>(`/admin/pickups/${id}/status`, { method: "POST", body: JSON.stringify({ status }) }),
  hostPickups: () => request<(Pickup & { guest_name?: string })[]>("/host/pickups"),
  hostPickupStatus: (id: string, status: "ready" | "picked_up" | "delivered" | "cancelled") => request<{ id: string; status: string }>(`/host/pickups/${id}/status`, { method: "POST", body: JSON.stringify({ status }) }),
  myShops: () => request<{ id: string; name: string; city: string; kind: string; menu?: MenuItem[]; owner_id?: string }[]>("/host/shops"),
  setMenu: (pid: string, items: { id?: string; name: string; price: number }[]) => request<{ menu: MenuItem[] }>(`/host/shops/${pid}/menu`, { method: "PUT", body: JSON.stringify({ items }) }),
  assignShopOwner: (pid: string, email: string) => request<{ owner_name?: string }>(`/admin/partners/${pid}/owner`, { method: "POST", body: JSON.stringify({ email }) }),
  reviewDinner: (id: string, rating: number, comment?: string) => request<{ ok: boolean }>(`/me/dinners/${id}/review`, { method: "POST", body: JSON.stringify({ rating, comment: comment || undefined }) }),
  businessPlans: () => request<BusinessPlans>("/business/plans"),
  cancelBusinessPlan: () => request<{ ok: boolean }>("/business/cancel", { method: "POST" }),
  search: (q: string, where: string, type: string) =>
    request<SearchResults>(`/search?q=${encodeURIComponent(q)}&where=${encodeURIComponent(where)}&type=${type}`),
  welcomeResults: () => request<{ venue_id: string; venue_name: string; perk: string | null; gifts: number; used: number; came: number;
    used_rate: number | null; came_rate: number | null }[]>("/host/welcome-results"),
  setAutoPosts: (vid: string, on: boolean) => request<{ venue_id: string; auto_party_posts: boolean }>(`/host/venues/${vid}/auto-posts`, { method: "PUT", body: JSON.stringify({ on }) }),
  partyPostStats: () => request<{ update_id: string; event_id: string; title: string; date: string; text: string; posted_at: string; auto: boolean;
    tickets_after: number; buyers: number; from_followers: number; event_tickets: number; likes: number; replies: number }[]>("/host/party-post-stats"),
  followerInsights: () => request<{ total: number; other: number; parties: { event_id: string; title: string; venue_name: string; date: string; followers: number; unthanked: number }[] }>("/host/follower-insights"),
  useReward: (eid: string, tid: string) => request<{ ok: boolean }>(`/host/events/${eid}/guests/${tid}/reward-used`, { method: "POST" }),
  venueUpdates: (vid: string) => request<VenueUpdate[]>(`/venues/${vid}/updates`),
  followingUpdates: () => request<VenueUpdate[]>("/me/following/updates"),
  postUpdate: (vid: string, text: string, image_url?: string, publish_at?: string) =>
    request<VenueUpdate>(`/host/venues/${vid}/updates`, { method: "POST", body: JSON.stringify({ text, image_url: image_url || undefined, publish_at }) }),
  scheduledUpdates: (vid: string) => request<(VenueUpdate & { publish_label: string })[]>(`/host/venues/${vid}/updates/scheduled`),
  deleteUpdate: (vid: string, uid: string) => request<{ ok: boolean }>(`/host/venues/${vid}/updates/${uid}`, { method: "DELETE" }),
  updatesInsights: () => request<{ month: string; posts: number; likes: number; replies: number;
    top: { id: string; venue_id: string; venue_name: string; text: string; image_url: string | null; created_at: string; likes: number; reply_count: number; score: number }[] }>("/host/updates/insights"),
  myWallet: () => request<WalletItem[]>("/me/wallet"),
  likeUpdate: (uid: string, on: boolean) => request<VenueUpdate>(`/venue-updates/${uid}/like`, { method: on ? "POST" : "DELETE" }),
  replyUpdate: (uid: string, text: string) => request<VenueUpdate>(`/venue-updates/${uid}/replies`, { method: "POST", body: JSON.stringify({ text }) }),
  deleteUpdateReply: (uid: string, rid: string) => request<VenueUpdate>(`/venue-updates/${uid}/replies/${rid}`, { method: "DELETE" }),
  myFollowing: () => request<{ venue_ids: string[] }>("/me/following"),
  savedEvents: () => request<{ event_ids: string[] }>("/me/saved"),
  saveEvent: (eid: string, saved: boolean) => request<{ saved: boolean }>(`/events/${eid}/save`, { method: "PUT", body: JSON.stringify({ saved }) }),
  regulars: (eid: string) => request<{ venue_id: string; weeks: number; regulars: { user_id: string; name: string; photo_url: string | null; nights: number; last: string; vip: boolean }[] }>(`/host/events/${eid}/regulars`),
  followState: (vid: string) => request<{ following: boolean; followers: number }>(`/venues/${vid}/follow`),
  follow: (vid: string, on: boolean) => request<{ following: boolean; followers: number }>(`/venues/${vid}/follow`, { method: on ? "POST" : "DELETE" }),
  promoterByCode: (code: string) =>
    request<{ user_id: string; name: string; photo_url: string | null; badges: { month: string; rank: number; label: string }[] }>(`/promoters/by-code/${encodeURIComponent(code)}`),
  birthdayPerk: (eid: string, tid: string, perk: "bottle" | "entry") =>
    request<{ birthday_perk: unknown }>(`/host/events/${eid}/guests/${tid}/birthday-perk`, { method: "PUT", body: JSON.stringify({ perk }) }),
  editSeries: (eid: string, body: Record<string, unknown>) =>
    request<{ updated: number }>(`/host/events/${eid}/series`, { method: "PUT", body: JSON.stringify(body) }),
  repeatEvent: (eid: string, weeks: number) =>
    request<{ created: number; skipped: number; events: EventItem[] }>(`/host/events/${eid}/repeat`, { method: "POST", body: JSON.stringify({ weeks }) }),
  duplicateEvent: (eid: string) => request<EventItem>(`/host/events/${eid}/duplicate`, { method: "POST", body: JSON.stringify({}) }),
  statementCsv: async (year: number) => {
    const token = await tokenStore.getItem();
    const res = await fetch(`${API_BASE}/promoter/statement.csv?year=${year}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error("Couldn't build your statement");
    return res.text();
  },
  editEvent: (eid: string, body: Record<string, unknown>) => request<EventItem>(`/host/events/${eid}`, { method: "PUT", body: JSON.stringify(body) }),
  saveGuestNote: (eid: string, tid: string, note: string) =>
    request<{ note: string }>(`/host/events/${eid}/guests/${tid}/note`, { method: "PUT", body: JSON.stringify({ note }) }),
  completeSecurity: (rid: string) => request<SecurityRequest>(`/security/requests/${rid}/complete`, { method: "PUT" }),
  promoterPayouts: () => request<PromoterPayouts>("/promoter/payouts"),
  setPayoutSchedule: (schedule: "weekly" | "biweekly") =>
    request<{ schedule: string; next_payout: string }>("/promoter/payout-schedule", { method: "PUT", body: JSON.stringify({ schedule }) }),
  acceptSecurity: (rid: string) => request<SecurityRequest>(`/security/requests/${rid}/accept`, { method: "PUT" }),

  purchaseTicket: (body: {
    event_id: string;
    promoter_code?: string;
    quantity: number;
  }) =>
    request<Ticket>("/tickets/purchase", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  myTickets: () => request<Ticket[]>("/tickets/mine"),
  checkInTicket: (id: string) =>
    request<Ticket>(`/tickets/${encodeURIComponent(id)}/checkin`, { method: "POST" }),

  createReservation: (body: {
    venue_id: string;
    date: string;
    party_size: number;
    service_type: string;
    base_price: number;
    notes?: string;
  }) =>
    request<Reservation>("/reservations", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  myReservations: () => request<Reservation[]>("/reservations/mine"),

  promoterStats: () => request<PromoterStats>("/promoter/stats"),
  leaderboard: () => request<LeaderboardEntry[]>("/promoter/leaderboard"),
  withdraw: (amount: number) =>
    request<{ withdrawn: number; fee: number; net: number; status: string }>(
      "/promoter/withdraw",
      { method: "POST", body: JSON.stringify({ amount }) },
    ),

  becomePromoter: () => request<User>("/auth/me/become-promoter", { method: "POST" }),
  upgrade: (level: string) =>
    request<User>("/membership/upgrade", { method: "POST", body: JSON.stringify({ level }) }),

  rewards: () => request<Rewards>("/rewards"),
  redeem: (points: number) => request<Rewards>("/rewards/redeem", { method: "POST", body: JSON.stringify({ points }) }),
  perks: () => request<Perk[]>("/perks"),
  claimPerk: (id: string) => request<Perk>(`/perks/${id}/claim`, { method: "POST" }),

  conciergeMessages: () => request<ChatMessage[]>("/concierge/messages"),
  conciergeUnread: () => request<{ unread: number }>("/concierge/unread"),
  sendConcierge: (text: string) =>
    request<ChatMessage>("/concierge/messages", { method: "POST", body: JSON.stringify({ text }) }),
  adminThreads: () => request<ChatThread[]>("/admin/concierge/threads"),
  adminThreadMessages: (memberId: string) => request<ChatMessage[]>(`/admin/concierge/${memberId}/messages`),
  adminReply: (memberId: string, text: string) =>
    request<ChatMessage>(`/admin/concierge/${memberId}/messages`, { method: "POST", body: JSON.stringify({ text }) }),

  eventTables: (eventId: string) => request<EventTable[]>(`/events/${eventId}/tables`),
  bookTable: (eventId: string, tableId: string, party_size: number) =>
    request<TableBooking>(`/events/${eventId}/tables/${tableId}/book`, { method: "POST", body: JSON.stringify({ party_size }) }),
  myTables: () => request<TableBooking[]>("/table-bookings/mine"),
  cancelQuote: (kind: OrderKind, id: string) => request<CancelQuote>(`/orders/${kind}/${id}/cancel`),
  cancelOrder: (kind: OrderKind, id: string) => request<CancelQuote>(`/orders/${kind}/${id}/cancel`, { method: "POST" }),
  claimListing: (venueId: string, note: string) =>
    request<ListingClaim>(`/venues/${venueId}/claim`, { method: "POST", body: JSON.stringify({ note }) }),
  /** Counts the people Nocturne sends to a business (never blocks the tap). */
  logVenueTap: (venueId: string, kind: VenueTapKind) =>
    request<void>(`/venues/${venueId}/tap`, { method: "POST", body: JSON.stringify({ kind }) }).catch(() => undefined),
  adminLeads: (days = 30, unclaimedOnly = false) =>
    request<LeadsReport>(`/admin/leads?days=${days}${unclaimedOnly ? "&unclaimed_only=true" : ""}`),
  adminClaims: (status = "pending") => request<ListingClaim[]>(`/admin/claims?status=${status}`),
  adminDecideClaim: (id: string, decision: "approve" | "reject") =>
    request<ListingClaim>(`/admin/claims/${id}/${decision}`, { method: "POST" }),
  adminImportPartners: (text: string) =>
    request<{ created: number; updated: number; skipped: string[] }>("/admin/partners/import", { method: "POST", body: JSON.stringify({ text }) }),
  adminImportListings: (text: string, default_city?: string) =>
    request<{ created: number; updated: number; skipped: string[] }>("/admin/listings/import", {
      method: "POST", body: JSON.stringify({ text, default_city: default_city || undefined }),
    }),
  joinEvent: (eventId: string, body: { quantity: number; promoter_code?: string; note?: string } & SaleOptions) =>
    request<JoinResult>(`/events/${eventId}/join`, { method: "POST", body: JSON.stringify(body) }),
  myRequests: () => request<EventRequest[]>("/event-requests/mine"),
  eventGuests: (eventId: string) => request<{ count: number; visible: boolean; names: string[] }>(`/events/${eventId}/guests`),

  hostVenues: () => request<Venue[]>("/host/venues"),
  createVenue: (body: { name: string; city: string; category: string; image_url: string; description: string }) =>
    request<Venue>("/host/venues", { method: "POST", body: JSON.stringify(body) }),
  hostEvents: () => request<HostEvent[]>("/host/events"),
  hostEventDetail: (id: string) => request<HostEventDetail>(`/host/events/${id}`),
  createEvent: (body: Record<string, unknown>) =>
    request<EventItem>("/events", { method: "POST", body: JSON.stringify(body) }),
  decideRequest: (id: string, action: "approve" | "decline") =>
    request<EventRequest>(`/host/requests/${id}`, { method: "POST", body: JSON.stringify({ action }) }),
  updatePrefs: (marketing_opt_in: boolean) =>
    request<User>("/me/preferences", { method: "PATCH", body: JSON.stringify({ marketing_opt_in }) }),

  listPartners: (category?: string, kind?: string, q?: string) => {
    const p = new URLSearchParams();
    if (category) p.set("category", category);
    if (kind) p.set("kind", kind);
    if (q) p.set("q", q);
    const s = p.toString();
    return request<Partner[]>(`/partners${s ? `?${s}` : ""}`);
  },
  getPartner: (id: string) => request<Partner>(`/partners/${id}`),
  requestPartnerBooking: (body: { partner_id: string; date: string; units: number; guests: number; notes?: string }) =>
    request<PartnerBooking>("/partner-bookings", { method: "POST", body: JSON.stringify(body) }),
  myPartnerBookings: () => request<PartnerBooking[]>("/partner-bookings/mine"),

  listArticles: () => request<Article[]>("/journal"),
  getArticle: (id: string) => request<Article>(`/journal/${id}`),

  adminOverview: () => request<AdminOverview>("/admin/overview"),
  adminArticles: () => request<Article[]>("/admin/journal"),
  createArticle: (body: ArticleInput) =>
    request<Article>("/admin/journal", { method: "POST", body: JSON.stringify(body) }),
  updateArticle: (id: string, body: ArticleInput) =>
    request<Article>(`/admin/journal/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  adminCreatePartner: (body: PartnerInput) =>
    request<Partner>("/admin/partners", { method: "POST", body: JSON.stringify(body) }),
  adminUpdatePartner: (id: string, body: PartnerInput) =>
    request<Partner>(`/admin/partners/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  adminDeletePartner: (id: string) => request<void>(`/admin/partners/${id}`, { method: "DELETE" }),
  adminPartnerBookings: () => request<PartnerBooking[]>("/admin/partner-bookings"),
  setPartnerBookingStatus: (id: string, status: "confirmed" | "declined") =>
    request<PartnerBooking>(`/admin/partner-bookings/${id}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  exportMembersCsv: async () => {
    const token = await tokenStore.getItem();
    const res = await fetch(`${API_BASE}/admin/members/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Export failed");
    return res.text();
  },
  exportMyData: async () => {
    const token = await tokenStore.getItem();
    const res = await fetch(`${API_BASE}/me/export`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error("Couldn't prepare your data");
    return res.text();
  },
  deleteMyAccount: () => request<{ deleted: boolean }>("/me", { method: "DELETE", body: JSON.stringify({ confirm: "DELETE" }) }),
  hostReportCsv: async (month: string) => {
    const token = await tokenStore.getItem();
    const res = await fetch(`${API_BASE}/host/report.csv?month=${month}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error("Couldn't build the spreadsheet");
    return res.text();
  },
  streamDraft: async (topic: string, category: string, onChunk: (full: string) => void) => {
    const token = await tokenStore.getItem();
    const res = await expoFetch(`${API_BASE}/admin/journal/draft`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ topic, category }),
    });
    if (!res.ok || !res.body) throw new Error("Draft failed");
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let full = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      full += decoder.decode(value, { stream: true });
      onChunk(full);
    }
    return full;
  },
};

export type CheckoutBody =
  | ({ kind: "ticket"; event_id: string; quantity: number; promoter_code?: string } & SaleOptions)
  | { kind: "table"; event_id: string; table_id: string; party_size: number }
  | { kind: "reservation"; venue_id: string; date: string; party_size: number; service_type: string; notes?: string }
  | { kind: "membership"; level: string; interval?: "month" | "year" }
  | { kind: "boost"; venue_id: string; plan: "week" | "month" }
  | { kind: "spotlight"; event_id: string; plan: "3days" | "week" }
  | { kind: "gift"; level: "silver" | "gold"; recipient_email?: string; note?: string }
  | { kind: "security"; request_id: string }
  | { kind: "pickup"; request_id: string }
  | { kind: "dinner"; request_id: string }
  | { kind: "business"; plan: string };
export type ProviderReviewList = {
  average: number | null; count: number;
  reviews: { id: string; stars: number; comment: string | null; name: string; created_at: string; reply?: { text: string; at: string } | null }[];
};
export type GuestReviewList = {
  average: number | null; count: number;
  reviews: { id: string; rating: number; comment: string | null; event_title: string; name: string; created_at: string; reply?: { text: string; at: string } | null }[];
};
export type VenueUpdate = {
  id: string; venue_id: string; venue_name: string; venue_image: string | null; text: string; image_url: string | null; created_at: string;
  likes: number; liked: boolean; reply_count: number; replies: { id: string; name: string; text: string; created_at: string; mine: boolean }[];
};
export type WalletItem = { kind: "regular" | "birthday"; id: string; venue_id: string; venue_name: string; perk: string; title: string; created_at: string; ticket_id: string | null; date?: string; expires_at?: string; note?: string | null; source?: string };
export type PromoterPayouts = {
  schedule: "weekly" | "biweekly"; next_payout: string; balance: number; bank_connected: boolean;
  months: { month: string; ladies: number; ladies_earnings: number; tickets: number; ticket_earnings: number; tables: number; table_earnings: number; total: number; paid_out: number }[];
  payouts: { id: string; amount: number; net: number; status: string; scheduled: boolean; created_at: string }[];
};
export type MonthlyBoard = {
  month: string; bonus: number;
  entries: { user_id: string; full_name: string; guests: number; earnings: number }[];
  last_winner: { month: string; full_name: string; guests: number; bonus: number } | null;
};
export type Gift = {
  id: string; code: string; level: string; days: number; recipient_email: string | null; note: string | null;
  redeemed: boolean; redeemed_by_name: string | null; email_status?: string | null; created_at: string;
};
export type GoogleCheck = {
  ok: boolean; problems: string[]; callback_url: string; web_origin: string; client_id_end: string;
  recent_failures: { reason: string; detail: string; at: string }[];
};
export type PushPrefs = { event_night: boolean; updates: boolean; concierge: boolean; sales: boolean; door_rush: boolean; table_offers: boolean };
export type EmailPrefs = { reminders: boolean; receipts: boolean; feedback: boolean; offers: boolean; recap: boolean; summary: boolean; monthly: boolean; payouts: boolean; newsletter: boolean };
export type HostDeal = {
  pct: number; sent_to: number; sent_at: string; expires_at: string | null; expired: boolean; buyers: number; tickets: number; revenue: number;
};
export type GuestHit = {
  ticket_id: string; name: string; email: string; quantity: number; checked_in: boolean; checked_in_at: string | null;
  vip: boolean; vip_note: string | null; user_id: string | null;
  photo_url?: string | null; bio?: string | null; city?: string | null; ladies?: boolean; ladies_free?: boolean; note?: string | null; visits?: number; last_visit?: string | null; spend?: number | null; favorite_table?: string | null; birthday_soon?: boolean; birthday_perk?: string | null; reward?: string | null;
};
export type ShiftStaff = { staff_id: string; name: string; email: string; status: string; every_night: boolean; on_shift: boolean };
export type DealLevel = { pct: number; deals: number; sent_to: number; buyers: number; tickets: number; revenue: number; conversion: number };
export type MonthStats = { events: number; sold: number; arrived: number; show_rate: number | null; revenue: number; rating: number | null; ratings: number };
export type MonthReport = {
  venue_id: string; venue_name: string; month: string; current: MonthStats; previous: MonthStats;
  change: Partial<Record<"arrived" | "revenue" | "show_rate" | "rating", number>>;
};
export type NightTotals = { sold: number; arrived: number; no_shows: number; tables: number; revenue: number; show_rate: number | null };
export type NightSummary = {
  event_id: string; title: string; date: string; night: NightTotals; peak: string | null;
  baseline: NightTotals | null; compared: number; change: Partial<Record<"arrived" | "revenue" | "show_rate", number>>;
};
export type ReportCategory = "bug" | "payment" | "booking" | "concierge" | "account" | "other";
export type SupportReport = {
  id: string; user_id: string; user_name: string; user_email: string; category: ReportCategory; message: string;
  context: string | null; status: "open" | "resolved"; created_at: string; resolved_at: string | null;
};
export type MyDeal = { pct: number; qty: number; expires_at: string | null };
export type DoorStaff = { id: string; venue_id: string; venue_name: string; user_id: string | null; name: string; email: string; status: "active" | "invited"; every_night: boolean; shift_event_ids: string[]; created_at: string };
export type DoorDuty = {
  venues: string[];
  events: { id: string; title: string; date: string; venue_name: string; tickets_sold: number; capacity: number }[];
};
export type HostLive = {
  event_id: string; title: string; date: string; capacity: number; tickets_sold: number; checked_in: number; waitlist: number;
  by_hour: { hour: string; count: number }[]; recent: { name: string; quantity: number; at: string; vip: boolean }[]; deal: HostDeal | null; is_staff_view: boolean;
};
export type HostEarnings = {
  owed: number; paid: number;
  by_source: Record<string, { count: number; amount: number }>;
  recent: { id: string; venue_name: string; amount: number; source: string; status: string; created_at: string }[];
};
export type Subscription = {
  active: boolean; status: string | null; level: string | null; renews_at: string | null;
  cancel_at_period_end: boolean; trial_available: boolean; manageable: boolean; interval: "month" | "year";
};
export type ConnectStatus = { available: boolean; connected: boolean; payouts_enabled: boolean; details_submitted: boolean };
export type CheckoutResult = { url: string | null; session_id: string; amount: number; paid_with_credit: boolean; result_id: string | null };
export type PaymentStatus = {
  session_id: string; kind: CheckoutBody["kind"]; label: string; amount: number;
  status: "pending" | "paid" | "cancelled" | "expired" | "failed"; result_id: string | null; error: string | null;
};
export type AdminPayouts = {
  card_payments_total: number; venues_owed_total: number; refunds_needed: number;
  venues: { venue_id: string; venue_name: string; owed: number; items: number }[];
  withdrawals: { id: string; user_id: string; user_name: string; amount: number; fee: number; net: number; status: string; created_at: string }[];
};

export type Partner = {
  listing?: boolean; // imported business: price on request, call or ask the concierge
  phone?: string | null; email?: string | null; website?: string | null; address?: string | null;
  menu?: MenuItem[];
  kind?: string | null;
  country?: string | null;
  accolade?: string | null;
  id: string;
  name: string;
  category: string;
  city: string;
  image_url: string;
  description: string;
  base_price: number;
  price_unit: string;
  rating: number;
  public_price: number;
  min_level: string;
};

export type PartnerInput = Omit<Partner, "id">;

export type PartnerBooking = {
  id: string;
  partner_id: string;
  partner_name: string;
  category: string;
  user_id: string;
  user_name: string;
  date: string;
  units: number;
  guests: number;
  price_unit: string;
  base_price: number;
  platform_fee: number;
  total: number;
  status: "requested" | "confirmed" | "declined";
  notes: string;
  created_at: string;
  public_total: number;
  member_savings: number;
};

export type Article = {
  id: string;
  title: string;
  category: "nightlife" | "travel" | "luxury";
  cover_image: string;
  summary: string;
  body: string;
  published: boolean;
  created_at: string;
};

export type ArticleInput = Omit<Article, "id" | "created_at">;

export type AdminOverview = {
  members_total: number;
  members_opted_in: number;
  pending_partner_requests: number;
  members_by_level: { bronze: number; silver: number; gold: number };
  revenue: {
    ticket_fees: number;
    reservation_fees: number;
    partner_fees: number;
    withdrawal_fees: number;
    membership_mrr_estimate: number;
  };
  revenue_total: number;
};

export type Rewards = {
  points: number; credit_balance: number; multiplier: number; points_per_dollar_credit: number;
  history: { id: string; points: number; reason: string; created_at: string }[];
};
export type Perk = {
  id: string; partner_name: string; title: string; description: string; category: string; image_url: string;
  min_level: string; locked: boolean; claimed: boolean; code: string;
};
export type ChatMessage = { id: string; member_id: string; sender: "member" | "concierge"; sender_name: string; text: string; created_at: string };
export type ChatThread = { member_id: string; member_name: string; member_level: string; last_text: string; last_at: string; unread: number };
export type EventTable = { id: string; name: string; section: string; capacity: number; min_spend: number; x: number; y: number; min_level: string; booked: boolean };
export type TableBooking = {
  id: string; event_id: string; event_title: string; event_date: string; venue_name: string; table_id: string; section: string;
  user_id: string; user_name: string; party_size: number; min_spend: number; platform_fee: number; total: number; status: string; created_at: string;
};
export type EventRequest = {
  id: string; event_id: string; event_title: string; user_id: string; user_name: string; user_level: string;
  quantity: number; kind: "approval" | "waitlist"; status: "pending" | "approved" | "declined"; note: string; created_at: string;
};
export type JoinResult = { result: "ticket" | "pending" | "waitlisted" | "payment_required"; ticket: Ticket | null; request: EventRequest | null };
export type HostEvent = {
  id: string; title: string; venue_id?: string | null; venue_name: string; date: string; price: number; tickets_sold: number; capacity: number;
  approval_required: boolean; pending_requests: number; tables_booked: number; tables_total: number; checked_in: number;
};
export type HostEventDetail = {
  requests: EventRequest[];
  guests: { ticket_id: string; user_id: string; name: string; quantity: number; checked_in: boolean; vip: boolean }[];
  tables: TableBooking[];
};

export const PARTNER_LABELS: Record<string, string> = {
  hotel: "Hotels",
  black_car: "Black Cars",
  limo: "Limousines",
  mansion: "Mansions",
  yacht: "Yachts",
  jet: "Private Jets",
  helicopter: "Helicopters",
  exotic_car: "Exotic Cars",
  chef: "Private Chefs",
  security: "VIP Security",
  fine_dining: "Fine Cuisine & Luxe Eateries",
};
export const DINING_KINDS: Record<string, string> = {
  fine_dining: "Fine Dining", bakery: "Bakeries", desserts: "Desserts", patisserie: "Pastries & Patisseries",
};

export type Dinner = { id: string; venue_id: string; venue_name: string; user_id: string; guest_name?: string; date: string; time: string;
  party: number; note?: string | null; status: string; event_id?: string | null; event_title?: string | null; reviewed?: boolean; past?: boolean;
  deposit?: number; deposit_paid?: boolean; deposit_refund?: string | null };
export type Pickup = { id: string; code: string; partner_id: string; partner_name: string; city?: string; date: string; time: string; items: string; status: string;
  total?: number; paid?: boolean; refund_status?: string; table_note?: string | null };
export type MenuItem = { id: string; name: string; price: number; party_box?: boolean };
export type DinnerSettings = { open: string; close: string; max_tables: number; deposit_party?: number; deposit_amount?: number;
  closed_weekdays?: number[]; closed_dates?: string[] };
export type BusinessPlan = { key: string; name: string; price: number; venues: number | null; perks: string[]; badge?: string | null;
  early_price: number; early_life_price: number };
export type BusinessPlans = { plans: BusinessPlan[]; trial_days: number; early_spots_left: number; early_first_months: number;
  me: { active: boolean; plan?: string | null; status?: string | null; comp: boolean; early: boolean; trial_available: boolean; renews_at?: string | null; venue_limit?: number | null } };
export type SearchResults = {
  events: { id: string; title: string; date: string; venue_name: string; venue_id: string; city?: string; image_url?: string; price?: number }[];
  venues: { id: string; name: string; city: string; state?: string; country?: string; zip?: string; category: string; image_url?: string; rating?: number; health_grade?: string; plan_badge?: string | null; cuisine?: string }[];
  luxe: { id: string; name: string; city: string; country?: string; category: string; kind?: string; image_url?: string; rating?: number; accolade?: string; base_price?: number; price_unit?: string }[];
};
