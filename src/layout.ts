import { useWindowDimensions } from "react-native";

/** Widest the app column gets. iPad, tablets and desktop web show a centred phone-like column instead of stretched screens. */
export const MAX_CONTENT_WIDTH = 760;

/** Width of the app column (use instead of the window width when sizing carousels and pagers). */
export function useContentWidth() {
  const { width, height } = useWindowDimensions();
  return { width: Math.min(width, MAX_CONTENT_WIDTH), height };
}
