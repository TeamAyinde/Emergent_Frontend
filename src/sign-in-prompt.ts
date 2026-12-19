import { usePathname, useRouter } from "expo-router";
import { useCallback } from "react";

/** Where to land after sign-in (a deep link, or the page a visitor was browsing). */
export const returnTo: { path: string | null } = { path: null };

/** Visitors browse freely; anything that needs an account sends them to sign in and brings them back. */
export function useRequireSignIn() {
  const router = useRouter();
  const pathname = usePathname();
  return useCallback(
    (path?: string) => {
      const back = path ?? pathname;
      returnTo.path = back && back !== "/" ? back : null;
      router.push("/(auth)/welcome");
    },
    [router, pathname],
  );
}
