/** Shared event-time choices for posting and editing events. `date` = start; doors and end are offsets. */
export const START_HOURS = [18, 19, 20, 21, 22, 23, 0, 1, 2]; // after midnight = early next morning (afterhours)
export const DOORS = [{ key: "0", label: "At start" }, { key: "30", label: "30 min before" }, { key: "60", label: "1 hr before" }, { key: "120", label: "2 hrs before" }];
export const ENDS = [{ key: "0", label: "No set end" }, ...[3, 4, 5, 6, 8].map((h) => ({ key: String(h), label: `${h} hrs later` }))];
export const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`;
export const timeOf = (d: Date) => d.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });

/** Night (calendar day the party belongs to) + start hour + offsets -> concrete start / doors / end. */
export function buildTimes(night: Date, hour: number, doorsMin: string, endHrs: string, minute = 0) {
  const start = new Date(night);
  if (hour < 12) start.setDate(start.getDate() + 1);
  start.setHours(hour, minute, 0, 0);
  const doors = new Date(start.getTime() - Number(doorsMin) * 60000);
  const ends = Number(endHrs) ? new Date(start.getTime() + Number(endHrs) * 3600000) : null;
  return { start, doors, ends };
}

/** Reverse of buildTimes for an existing event; snaps to the nearest offered choice. */
export function readTimes(dateIso: string, doorsIso?: string | null, endsIso?: string | null) {
  const start = new Date(dateIso);
  const night = new Date(start);
  if (start.getHours() < 12) night.setDate(night.getDate() - 1);
  night.setHours(0, 0, 0, 0);
  const snap = (v: number, keys: string[]) => keys.reduce((b, k) => (Math.abs(Number(k) - v) < Math.abs(Number(b) - v) ? k : b), keys[0]);
  const doorsMin = doorsIso ? snap((start.getTime() - new Date(doorsIso).getTime()) / 60000, DOORS.map((d) => d.key)) : "0";
  const endHrs = endsIso ? snap((new Date(endsIso).getTime() - start.getTime()) / 3600000, ENDS.slice(1).map((d) => d.key)) : "0";
  return { night, hour: start.getHours(), minute: start.getMinutes(), doorsMin, endHrs };
}
