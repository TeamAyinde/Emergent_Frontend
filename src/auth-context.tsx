import { queryClient } from "./query-client";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";

import { api, SignUpBody, tokenStore, User } from "./api";

WebBrowser.maybeCompleteAuthSession();

// Google sign-in runs through our own backend (see /api/auth/google/start)
const AUTH_URL = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/auth/google/start?redirect=`;
const sentSessionIds = new Set<string>();

function sessionIdFrom(url: string | null | undefined): string | null {
  // Stripe also returns a session_id to /payment-result — that one is not a Google login
  if (!url || url.includes("payment-result")) return null;
  const m = url?.match(/[?#&]session_id=([^&#]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

/** Why Google sign-in failed, in words people understand (the backend sends google_error=<reason>). */
const GOOGLE_ERRORS: Record<string, string> = {
  denied: "Google sign-in was cancelled. Tap Continue with Google to try again.",
  email: "That Google account has no verified email. Try another account, or sign up with email.",
  failed: "Google sign-in didn't go through. Please try again, or sign in with email.",
};

function googleErrorFrom(url: string | null | undefined): string | null {
  const m = url?.match(/[?#&]google_error=([^&#]+)/);
  return m ? GOOGLE_ERRORS[decodeURIComponent(m[1])] ?? GOOGLE_ERRORS.failed : null;
}

function cleanWebUrl() {
  const url = new URL(window.location.href);
  url.searchParams.delete("session_id");
  url.searchParams.delete("google_error");
  const hash = url.hash.replace(/^#/, "").split("&").filter((p) => p && !p.startsWith("session_id=")).join("&");
  url.hash = hash ? `#${hash}` : "";
  window.history.replaceState(window.history.state, "", url.toString());
}

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (body: SignUpBody) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithApple: (identityToken: string, fullName?: string, email?: string | null) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Message from the last failed Google sign-in (shown under the Google button), or null. */
  authError: string | null;
  clearAuthError: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const clearAuthError = useCallback(() => setAuthError(null), []);

  /** Exchanges a one-time Google session_id (once) for our own token. */
  const exchange = useCallback(async (sessionId: string) => {
    if (sentSessionIds.has(sessionId)) return false;
    sentSessionIds.add(sessionId);
    const res = await api.googleSession(sessionId);
    await tokenStore.setItem(res.access_token);
    setUser(res.user);
    return true;
  }, []);

  const bootstrap = useCallback(async () => {
    try {
      const startUrl = Platform.OS === "web" ? await Promise.resolve(window.location.href) : await Linking.getInitialURL();
      const failed = googleErrorFrom(startUrl);
      if (failed) {
        setAuthError(failed);
        if (Platform.OS === "web") cleanWebUrl();
      }
      const pending = sessionIdFrom(startUrl);
      if (pending) {
        try {
          if (await exchange(pending)) {
            if (Platform.OS === "web") cleanWebUrl();
            return;
          }
        } catch (e) {
          if (Platform.OS === "web") cleanWebUrl();
          setAuthError(e instanceof Error && /expired/i.test(e.message)
            ? "That Google sign-in took too long. Please tap Continue with Google again." : GOOGLE_ERRORS.failed);
        }
      }
      const token = await tokenStore.getItem();
      if (!token) {
        setUser(null);
        return;
      }
      const me = await api.me();
      setUser(me);
    } catch {
      await tokenStore.remove();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [exchange]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  // Hot deep links on phones (Android may deliver the Google callback here)
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = Linking.addEventListener("url", ({ url }) => {
      const sid = sessionIdFrom(url);
      if (sid) exchange(sid).catch(() => {});
    });
    return () => sub.remove();
  }, [exchange]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (!process.env.EXPO_PUBLIC_BACKEND_URL) throw new Error("Google sign-in isn't available right now — please use email.");
    if (Platform.OS === "web") {
      // Come back to the sign-in screen so a failure can be explained there; on success the app moves on by itself.
      window.location.href = AUTH_URL + encodeURIComponent(window.location.origin + "/sign-in");
      return;
    }
    const redirect = Linking.createURL("");
    let captured: string | null = null;
    const sub = Linking.addEventListener("url", ({ url }) => {
      captured = url;
    });
    try {
      const result = await WebBrowser.openAuthSessionAsync(AUTH_URL + encodeURIComponent(redirect), redirect);
      const url = (result.type === "success" ? result.url : null) ?? captured ?? (await Linking.getInitialURL());
      const sid = sessionIdFrom(url);
      if (!sid) {
        if (result.type === "cancel" || result.type === "dismiss") return;
        throw new Error(googleErrorFrom(url) ?? GOOGLE_ERRORS.failed);
      }
      await exchange(sid);
    } finally {
      sub.remove();
    }
  }, [exchange]);

  const signInWithApple = useCallback(async (identityToken: string, fullName?: string, email?: string | null) => {
    const res = await api.appleSignIn(identityToken, fullName, email);
    await tokenStore.setItem(res.access_token);
    setUser(res.user);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    await tokenStore.setItem(res.access_token);
    setUser(res.user);
  }, []);

  const signUp = useCallback<AuthContextValue["signUp"]>(async (body) => {
    const res = await api.register(body);
    await tokenStore.setItem(res.access_token);
    setUser(res.user);
  }, []);

  const signOut = useCallback(async () => {
    await tokenStore.remove();
    queryClient.clear();  // never show the previous account's data
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const me = await api.me();
      setUser(me);
    } catch {}
  }, []);

  const value = useMemo(
    () => ({ user, loading, signIn, signUp, signInWithGoogle, signInWithApple, signOut, refresh, authError, clearAuthError }),
    [user, loading, signIn, signUp, signInWithGoogle, signInWithApple, signOut, refresh, authError, clearAuthError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
