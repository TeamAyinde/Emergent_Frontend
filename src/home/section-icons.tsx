import Svg, { Circle, Path } from "react-native-svg";

import { colors } from "../theme";

const G = colors.brandPrimary;

/** Tables: two booth benches facing a table with bottles. */
export function BoothIcon({ size = 30 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke={G} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3 9.5 q0-2 2-2 q2 0 2 2 V19 h3 v7.5 M3 9.5 V26.5" />
      <Path d="M29 9.5 q0-2 -2-2 q-2 0 -2 2 V19 h-3 v7.5 M29 9.5 V26.5" />
      <Path d="M10.5 16.5 h11" />
      <Path d="M16 16.5 V26.5 M13.5 26.5 h5" />
      <Path d="M12.3 16.5 l.5-3.6 h3.4 l.5 3.6" strokeWidth={1.3} />
      <Path d="M13.4 12.9 v-2.6 q0-.8 .5-1.2 v-2.4 h1.2 v2.4 q.5 .4 .5 1.2 v2.6" fill={G} strokeWidth={1} />
      <Path d="M18.6 16.5 v-3.4 q0-.8 .6-1.2 v-2.2 h1.1 v2.2 q.6 .4 .6 1.2 v3.4 z" fill={G} strokeWidth={1} />
    </Svg>
  );
}

/** Concierge: a service bell with a small message window. */
export function ConciergeIcon({ size = 30 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke={G} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 25.5 h18" />
      <Path d="M5.5 23.5 Q5.5 14.5 13 14.5 Q20.5 14.5 20.5 23.5 Z" />
      <Path d="M13 14.5 v-1.6" />
      <Circle cx={13} cy={11.9} r={1.1} fill={G} />
      <Path d="M20 3 h7.5 a2.5 2.5 0 0 1 2.5 2.5 v4 a2.5 2.5 0 0 1 -2.5 2.5 h-4.5 l-3 2.6 v-2.6 a2.5 2.5 0 0 1 -2.5 -2.5 v-4 a2.5 2.5 0 0 1 2.5 -2.5 z" fill={G} stroke="none" />
      <Circle cx={20.8} cy={7.5} r={0.95} fill={colors.surface} stroke="none" />
      <Circle cx={23.8} cy={7.5} r={0.95} fill={colors.surface} stroke="none" />
      <Circle cx={26.8} cy={7.5} r={0.95} fill={colors.surface} stroke="none" />
    </Svg>
  );
}
