import type { Venue, VenueGroup } from "./api";

/** Same groups as the backend (routes/listings.py GROUPS): sport bars and rooftops sit under bars. */
export const VENUE_GROUPS: { key: VenueGroup; title: string; cats: string[] }[] = [
  { key: "clubs", title: "Clubs", cats: ["Nightclub", "Club"] },
  { key: "bars", title: "Bars & Lounges", cats: ["Bars & Lounges", "Bar", "Sports Bar", "Lounge", "Rooftop", "Rooftop Lounge", "Cocktail Bar"] },
  { key: "restaurants", title: "Restaurants", cats: [] },
  { key: "hotels", title: "Hotels", cats: ["Hotel"] },
  { key: "afterhours", title: "Afterhours spots", cats: ["Afterhours"] },
];

const RESTAURANT_RX = /restaurant|eatery|bistro|grill|steakhouse|trattoria|brasserie|dining|sushi|kitchen/i;

export function inGroup(v: Venue, key: VenueGroup) {
  if (key === "restaurants") return RESTAURANT_RX.test(v.category);
  return VENUE_GROUPS.find((g) => g.key === key)!.cats.includes(v.category);
}

/** "★ 4.6" once rated, otherwise "New" (listings start without a rating). */
export function ratingLabel(v: Venue) {
  const r = v.guest_rating ?? v.rating;
  return r ? `★ ${r.toFixed(1)}` : "New";
}
